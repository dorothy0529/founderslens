import { Spectrum } from 'spectrum-ts';

export async function handler(req: Request, ctx: any): Promise<Response> {
  const { report_id, idea_id, telegram_handle } = await req.json();

  if (!report_id || !telegram_handle) {
    return new Response(JSON.stringify({ error: 'Missing report_id or telegram_handle' }), { status: 400 });
  }

  const [reportRes, ideaRes] = await Promise.all([
    ctx.db.query(`SELECT * FROM reports WHERE id = $1`, [report_id]),
    ctx.db.query(`SELECT * FROM ideas WHERE id = $1`, [idea_id]),
  ]);
  const report = reportRes.rows[0];
  const idea = ideaRes.rows[0];

  const competitors = Array.isArray(report.competitors)
    ? report.competitors.slice(0, 3).map((c: any) => `• ${c.name}: ${c.description}`).join('\n')
    : 'N/A';

  const reportUrl = `https://founderlens.butterbase.dev/report/${report_id}`;

  const spectrum = new Spectrum({
    projectId: ctx.env.PHOTON_PROJECT_ID,       // 72ba7709-2bec-4096-add0-538f9cb704bf
    projectSecret: ctx.env.PHOTON_PROJECT_SECRET, // EEXiddIsEvJJybOhzoLiQzyAolHdihRc9DIW-wc9dfo
  });

  await spectrum.send({
    to: telegram_handle,
    channel: 'telegram',
    message: `🚀 *FounderLens Report*\n\n*Idea:* ${idea.description}\n*Target Customer:* ${idea.target_customer}\n\n📊 *Viability Score:* ${report.viability_score ?? 'N/A'}/10\n\n⏱ *Timing Verdict:* ${report.timing_analysis?.verdict ?? 'N/A'}\n\n🏢 *Top Competitors:*\n${competitors}\n\n🔗 [View Full Report](${reportUrl})`,
  });

  return new Response(JSON.stringify({ sent: true }), { headers: { 'Content-Type': 'application/json' } });
}
