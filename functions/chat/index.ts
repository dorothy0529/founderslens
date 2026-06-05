const SECTION_PIPELINE_MAP: Record<string, string> = {
  market_sizing: 'market-sizing',
  competitor_research: 'competitor-research',
  timing_analysis: 'timing-analysis',
  team_evaluation: 'team-evaluation',
  viability_scoring: 'viability-scoring',
};

export async function handler(req: Request, ctx: any): Promise<Response> {
  const { report_id, idea_id, message } = await req.json();

  if (!report_id || !idea_id || !message) {
    return new Response(JSON.stringify({ error: 'Missing report_id, idea_id, or message' }), { status: 400 });
  }

  await ctx.db.query(
    `INSERT INTO messages (report_id, role, content) VALUES ($1, 'user', $2)`,
    [report_id, message]
  );

  // Load prior memory from Substrate
  let memory: any = {};
  try {
    const memResults = await ctx.substrate.searchMemory(`FounderLens analysis — ${idea_id}`, {
      kinds: ['decisions'],
      limit: 1,
    });
    if (memResults?.length > 0) {
      memory = JSON.parse(memResults[0].rationale ?? '{}');
    }
  } catch (_) {}

  const ideaRes = await ctx.db.query(`SELECT * FROM ideas WHERE id = $1`, [idea_id]);
  const idea = ideaRes.rows[0];
  const reportRes = await ctx.db.query(`SELECT * FROM reports WHERE id = $1`, [report_id]);
  const report = reportRes.rows[0];

  // Use Butterbase AI gateway to determine affected sections
  const aiRes = await fetch('https://api.butterbase.ai/v1/app_otviqxz7cmqw/ai/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      messages: [
        {
          role: 'system',
          content: `You are an AI assistant helping a founder refine their startup analysis report.
Current idea: ${idea.description}
Target customer: ${idea.target_customer}
Industry: ${idea.industry}
Stage: ${idea.stage}
Persisted memory: ${JSON.stringify(memory)}
Current report: viability_score=${report.viability_score}, timing_verdict=${report.timing_analysis?.verdict}

Based on the founder's message, respond with a JSON object:
{
  "affected_sections": ["market_sizing"|"competitor_research"|"timing_analysis"|"team_evaluation"|"viability_scoring"],
  "updated_context": { any changed fields like target_customer, industry, etc },
  "reply": "Brief message to the founder explaining what will be updated and why"
}`,
        },
        { role: 'user', content: message },
      ],
      response_format: { type: 'json_object' },
    }),
  });

  const aiData = await aiRes.json();
  const parsed = JSON.parse(aiData.choices[0].message.content);
  const { affected_sections, updated_context, reply } = parsed;

  if (updated_context && Object.keys(updated_context).length > 0) {
    const fields = Object.keys(updated_context);
    const values = Object.values(updated_context);
    const setClauses = fields.map((f, i) => `${f} = $${i + 1}`).join(', ');
    await ctx.db.query(
      `UPDATE ideas SET ${setClauses} WHERE id = $${fields.length + 1}`,
      [...values, idea_id]
    );
  }

  const pendingStatus: Record<string, string> = {};
  for (const s of affected_sections) pendingStatus[s] = 'pending';
  await ctx.db.query(
    `UPDATE reports SET status = 'partial', pipeline_status = pipeline_status || $1 WHERE id = $2`,
    [JSON.stringify(pendingStatus), report_id]
  );

  const rocketBase = ctx.env.ROCKETRIDE_BASE_URL;
  const rocketKey = ctx.env.ROCKETRIDE_API_KEY;
  const callbackBase = ctx.env.BB_API_URL + '/fn/pipeline-result';
  const mergedIdea = { ...idea, ...updated_context };
  const basePayload = {
    report_id, idea_id,
    description: mergedIdea.description,
    target_customer: mergedIdea.target_customer,
    industry: mergedIdea.industry,
    stage: mergedIdea.stage,
    memory,
  };

  const pipelineFires = (affected_sections as string[]).map((section) =>
    fetch(`${rocketBase}/pipelines/${SECTION_PIPELINE_MAP[section]}/run`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${rocketKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...basePayload, callback_url: `${callbackBase}?pipeline=${section}` }),
    })
  );
  ctx.waitUntil(Promise.allSettled(pipelineFires));

  // Update Substrate memory
  try {
    await ctx.substrate.propose('record_decision', {
      title: `FounderLens analysis — ${idea_id}`,
      kind: 'operational',
      rationale: JSON.stringify({ ...memory, ...updated_context, last_chat: message }),
    });
  } catch (_) {}

  await ctx.db.query(
    `INSERT INTO messages (report_id, role, content) VALUES ($1, 'assistant', $2)`,
    [report_id, reply]
  );

  return new Response(JSON.stringify({ reply, affected_sections }), {
    headers: { 'Content-Type': 'application/json' },
  });
}
