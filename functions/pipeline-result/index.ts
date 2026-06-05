export async function handler(req: Request, ctx: any): Promise<Response> {
  const url = new URL(req.url);
  const pipeline = url.searchParams.get('pipeline');
  const body = await req.json();
  const { report_id, idea_id, result } = body;

  if (!pipeline || !report_id || !result) {
    return new Response(JSON.stringify({ error: 'Missing pipeline, report_id, or result' }), { status: 400 });
  }

  if (pipeline === 'market_sizing') {
    await ctx.db.query(
      `UPDATE reports SET tam = $1, sam = $2, som = $3, pipeline_status = pipeline_status || $4 WHERE id = $5`,
      [result.tam, result.sam, result.som, JSON.stringify({ market_sizing: 'complete' }), report_id]
    );
  } else if (pipeline === 'competitor_research') {
    await ctx.db.query(
      `UPDATE reports SET competitors = $1, pipeline_status = pipeline_status || $2 WHERE id = $3`,
      [JSON.stringify(result.competitors), JSON.stringify({ competitor_research: 'complete' }), report_id]
    );
  } else if (pipeline === 'timing_analysis') {
    await ctx.db.query(
      `UPDATE reports SET timing_analysis = $1, pipeline_status = pipeline_status || $2 WHERE id = $3`,
      [JSON.stringify(result), JSON.stringify({ timing_analysis: 'complete' }), report_id]
    );
  } else if (pipeline === 'team_evaluation') {
    await ctx.db.query(
      `UPDATE reports SET team_evaluation = $1, pipeline_status = pipeline_status || $2 WHERE id = $3`,
      [JSON.stringify(result), JSON.stringify({ team_evaluation: 'complete' }), report_id]
    );
  } else if (pipeline === 'viability_scoring') {
    await ctx.db.query(
      `UPDATE reports SET viability_score = $1, viability_reasoning = $2, pipeline_status = pipeline_status || $3 WHERE id = $4`,
      [result.score, result.reasoning, JSON.stringify({ viability_scoring: 'complete' }), report_id]
    );
  }

  // Check if all pipelines are done
  const reportRow = await ctx.db.query(`SELECT pipeline_status FROM reports WHERE id = $1`, [report_id]);
  const ps = reportRow.rows[0]?.pipeline_status ?? {};
  const allDone = Object.values(ps).every((s) => s === 'complete' || s === 'skipped');

  if (allDone) {
    await ctx.db.query(`UPDATE reports SET status = 'complete' WHERE id = $1`, [report_id]);

    // Write key facts to Substrate memory
    const fullReport = await ctx.db.query(`SELECT * FROM reports WHERE id = $1`, [report_id]);
    const r = fullReport.rows[0];

    try {
      await ctx.substrate.propose('record_decision', {
        title: `FounderLens analysis — ${idea_id}`,
        kind: 'operational',
        rationale: JSON.stringify({
          idea_id,
          report_id,
          tam: r.tam,
          sam: r.sam,
          som: r.som,
          competitors: r.competitors,
          timing_verdict: r.timing_analysis?.verdict,
          viability_score: r.viability_score,
          key_risks: r.timing_analysis?.risks,
        }),
      });
    } catch (_) {}
  }

  return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
}
