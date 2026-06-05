export async function handler(req: Request, ctx: any): Promise<Response> {
  const body = await req.json();
  const { description, target_customer, industry, stage, pitch_deck_url } = body;

  if (!description || !target_customer || !industry || !stage) {
    return new Response(JSON.stringify({ error: 'Missing required fields' }), { status: 400 });
  }

  // Save idea to DB
  const ideaResult = await ctx.db.query(
    `INSERT INTO ideas (description, target_customer, industry, stage, pitch_deck_url)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [description, target_customer, industry, stage, pitch_deck_url ?? null]
  );
  const ideaId = ideaResult.rows[0].id;

  // Create pending report
  const reportResult = await ctx.db.query(
    `INSERT INTO reports (idea_id, status, pipeline_status)
     VALUES ($1, 'pending', $2) RETURNING id`,
    [ideaId, JSON.stringify({
      market_sizing: 'pending',
      competitor_research: 'pending',
      timing_analysis: 'pending',
      team_evaluation: pitch_deck_url ? 'pending' : 'skipped',
      viability_scoring: 'pending',
    })]
  );
  const reportId = reportResult.rows[0].id;

  const callbackBase = ctx.env.BB_API_URL + '/fn/pipeline-result';
  const rocketBase = ctx.env.ROCKETRIDE_BASE_URL;
  const rocketKey = ctx.env.ROCKETRIDE_API_KEY;

  const headers = {
    'Authorization': `Bearer ${rocketKey}`,
    'Content-Type': 'application/json',
  };

  const basePayload = { report_id: reportId, idea_id: ideaId, description, target_customer, industry, stage };

  // Fire all applicable pipelines simultaneously
  const pipelines: Promise<any>[] = [
    fetch(`${rocketBase}/pipelines/market-sizing/run`, {
      method: 'POST', headers,
      body: JSON.stringify({ ...basePayload, callback_url: `${callbackBase}?pipeline=market_sizing` }),
    }),
    fetch(`${rocketBase}/pipelines/competitor-research/run`, {
      method: 'POST', headers,
      body: JSON.stringify({ ...basePayload, callback_url: `${callbackBase}?pipeline=competitor_research` }),
    }),
    fetch(`${rocketBase}/pipelines/timing-analysis/run`, {
      method: 'POST', headers,
      body: JSON.stringify({ ...basePayload, callback_url: `${callbackBase}?pipeline=timing_analysis` }),
    }),
    fetch(`${rocketBase}/pipelines/viability-scoring/run`, {
      method: 'POST', headers,
      body: JSON.stringify({ ...basePayload, callback_url: `${callbackBase}?pipeline=viability_scoring` }),
    }),
  ];

  if (pitch_deck_url) {
    pipelines.push(fetch(`${rocketBase}/pipelines/team-evaluation/run`, {
      method: 'POST', headers,
      body: JSON.stringify({ ...basePayload, pitch_deck_url, callback_url: `${callbackBase}?pipeline=team_evaluation` }),
    }));
  }

  await Promise.allSettled(pipelines);

  return new Response(JSON.stringify({ idea_id: ideaId, report_id: reportId, status: 'pending' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
