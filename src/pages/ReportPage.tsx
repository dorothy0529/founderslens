import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { getReport, getMessages, sendChat, sendTelegram } from '../api';

type Section = { key: string; label: string; emoji: string };

const SECTIONS: Section[] = [
  { key: 'market', label: 'TAM / SAM / SOM', emoji: '📊' },
  { key: 'competitors', label: 'Competitor Landscape', emoji: '🏢' },
  { key: 'timing', label: 'Timing Analysis', emoji: '⏱' },
  { key: 'team', label: 'Team Evaluation', emoji: '👥' },
  { key: 'viability', label: 'Viability Score', emoji: '🎯' },
];

export default function ReportPage() {
  const { reportId } = useParams<{ reportId: string }>();
  const [params] = useSearchParams();
  const ideaId = params.get('idea_id') ?? '';

  const [report, setReport] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [open, setOpen] = useState<Record<string, boolean>>({ market: true });
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [tgHandle, setTgHandle] = useState('');
  const [tgSent, setTgSent] = useState(false);
  const [showTgModal, setShowTgModal] = useState(false);
  const [affectedSections, setAffectedSections] = useState<string[]>([]);
  const [timedOut, setTimedOut] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<number>(0);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (!reportId) return;
    fetchAll();
    pollRef.current = window.setInterval(() => {
      if (Date.now() - startedAt.current > 90_000) {
        clearInterval(pollRef.current);
        setTimedOut(true);
        return;
      }
      fetchAll();
    }, 3000);
    return () => clearInterval(pollRef.current);
  }, [reportId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function fetchAll() {
    const [r, m] = await Promise.all([
      getReport(reportId!),
      getMessages(reportId!),
    ]);
    setReport(r);
    setMessages(m ?? []);
    if (r?.status === 'complete') clearInterval(pollRef.current);
  }

  async function handleChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    const msg = chatInput.trim();
    setChatInput('');
    setChatLoading(true);
    setMessages((m) => [...m, { role: 'user', content: msg, id: 'tmp' }]);
    try {
      const res = await sendChat({ report_id: reportId!, idea_id: ideaId, message: msg });
      setAffectedSections(res.affected_sections ?? []);
      await fetchAll();
    } finally {
      setChatLoading(false);
    }
  }

  async function handleSendTelegram() {
    if (!tgHandle.trim()) return;
    await sendTelegram({ report_id: reportId!, idea_id: ideaId, telegram_handle: tgHandle });
    setTgSent(true);
    setShowTgModal(false);
  }

  const ps = report?.pipeline_status ?? {};
  const status = report?.status ?? 'pending';

  function sectionStatus(key: string): 'complete' | 'pending' | 'skipped' | 'updated' {
    const map: Record<string, string> = {
      market: 'market_sizing',
      competitors: 'competitor_research',
      timing: 'timing_analysis',
      team: 'team_evaluation',
      viability: 'viability_scoring',
    };
    const pKey = map[key];
    if (affectedSections.includes(pKey) && ps[pKey] === 'pending') return 'updated';
    return ps[pKey] ?? 'pending';
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <nav style={{
        padding: '16px 32px', borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, background: 'var(--bg)', zIndex: 10,
      }}>
        <span style={{ fontSize: 18, fontWeight: 700 }}>
          <span style={{ color: 'var(--accent2)' }}>Founder</span>Lens
        </span>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <StatusBadge status={status} />
          {tgSent
            ? <span style={{ fontSize: 13, color: 'var(--success)' }}>✓ Sent to Telegram</span>
            : <button onClick={() => setShowTgModal(true)} style={btnStyle('var(--accent)')}>
                📱 Send to Telegram
              </button>
          }
        </div>
      </nav>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Report sections */}
        <div style={{ flex: 1, padding: '32px', overflowY: 'auto', paddingBottom: 200 }}>
          <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 24, color: 'var(--text)' }}>
            Analysis Report
          </h2>

          {timedOut && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid var(--danger)', borderRadius: 10, padding: '14px 18px', marginBottom: 20, fontSize: 13, color: 'var(--danger)', lineHeight: 1.6 }}>
              <strong>Pipelines timed out.</strong> This usually means your RocketRide API key hasn't been set yet. Add <code style={{ background: 'rgba(239,68,68,0.15)', padding: '1px 6px', borderRadius: 4 }}>ROCKETRIDE_API_KEY</code> to the <code style={{ background: 'rgba(239,68,68,0.15)', padding: '1px 6px', borderRadius: 4 }}>analyze</code> function in Butterbase, then re-submit your idea.
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {SECTIONS.map((s) => {
              const st = sectionStatus(s.key);
              const isOpen = open[s.key];
              return (
                <div key={s.key} style={{ background: 'var(--surface)', border: `1px solid ${st === 'updated' ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 12, overflow: 'hidden', transition: 'border-color 0.3s' }}>
                  <button
                    onClick={() => setOpen((o) => ({ ...o, [s.key]: !o[s.key] }))}
                    style={{ width: '100%', background: 'none', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text)', fontSize: 15, fontWeight: 600 }}
                  >
                    <span>{s.emoji} {s.label}</span>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <SectionBadge status={st} />
                      <span style={{ color: 'var(--muted)', fontSize: 18 }}>{isOpen ? '▲' : '▼'}</span>
                    </div>
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 20px 20px', borderTop: '1px solid var(--border)' }}>
                      <SectionContent section={s.key} report={report} status={st} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Chat sidebar */}
        <div style={{
          width: 360, borderLeft: '1px solid var(--border)', display: 'flex',
          flexDirection: 'column', position: 'sticky', top: 65, height: 'calc(100vh - 65px)',
        }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 14 }}>
            💬 Refine with AI
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {messages.length === 0 && (
              <p style={{ color: 'var(--muted)', fontSize: 13, textAlign: 'center', marginTop: 24 }}>
                Ask questions or request pivots.<br />e.g. "What if we target enterprise instead?"
              </p>
            )}
            {messages.map((m, i) => (
              <div key={i} style={{
                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                background: m.role === 'user' ? 'var(--accent)' : 'var(--surface2)',
                color: 'var(--text)', borderRadius: 10, padding: '10px 14px',
                maxWidth: '85%', fontSize: 13, lineHeight: 1.5,
              }}>
                {m.content}
              </div>
            ))}
            {chatLoading && (
              <div style={{ alignSelf: 'flex-start', background: 'var(--surface2)', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: 'var(--muted)' }}>
                ⚡ Thinking...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
          <form onSubmit={handleChat} style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8 }}>
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask anything..."
              style={{ flex: 1, fontSize: 13, padding: '8px 12px' }}
              disabled={chatLoading}
            />
            <button type="submit" disabled={chatLoading || !chatInput.trim()} style={btnStyle('var(--accent)')}>
              →
            </button>
          </form>
        </div>
      </div>

      {/* Telegram modal */}
      {showTgModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 32, width: 360, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ fontWeight: 700, fontSize: 18 }}>Send to Telegram</h3>
            <p style={{ color: 'var(--muted)', fontSize: 13 }}>Enter your Telegram username or phone number linked to your account.</p>
            <input
              placeholder="@yourusername"
              value={tgHandle}
              onChange={(e) => setTgHandle(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setShowTgModal(false)} style={{ ...btnStyle('var(--surface2)'), flex: 1 }}>Cancel</button>
              <button onClick={handleSendTelegram} disabled={!tgHandle.trim()} style={{ ...btnStyle('var(--accent)'), flex: 1 }}>Send</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionContent({ section, report, status }: { section: string; report: any; status: string }) {
  if (!report || status === 'pending' || status === 'updated') {
    return (
      <div style={{ paddingTop: 16, display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 13 }}>
        <Spinner /> {status === 'updated' ? 'Updating with new context...' : 'Pipeline running...'}
      </div>
    );
  }
  if (status === 'skipped') {
    return <p style={{ color: 'var(--muted)', fontSize: 13, paddingTop: 12 }}>No pitch deck uploaded — section skipped.</p>;
  }

  switch (section) {
    case 'market':
      return (
        <div style={{ paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[['TAM', report?.tam], ['SAM', report?.sam], ['SOM', report?.som]].map(([label, val]) => (
            <div key={label} style={{ background: 'var(--surface2)', borderRadius: 8, padding: '12px 16px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent2)', marginBottom: 4 }}>{label}</div>
              <p style={{ fontSize: 14, color: 'var(--text)' }}>{val ?? '—'}</p>
            </div>
          ))}
        </div>
      );
    case 'competitors':
      return (
        <div style={{ paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {(report?.competitors ?? []).map((c: any, i: number) => (
            <div key={i} style={{ background: 'var(--surface2)', borderRadius: 8, padding: '12px 16px' }}>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{c.name}</div>
              <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 6 }}>{c.description}</p>
              <div style={{ display: 'flex', gap: 8 }}>
                {c.funding && <Tag>{c.funding}</Tag>}
                {c.differentiator && <Tag accent>{c.differentiator}</Tag>}
              </div>
            </div>
          ))}
        </div>
      );
    case 'timing':
      const t = report?.timing_analysis ?? {};
      return (
        <div style={{ paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {t.verdict && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>Verdict:</span>
              <VerdictBadge verdict={t.verdict} />
            </div>
          )}
          {t.summary && <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 }}>{t.summary}</p>}
          {t.risks?.length > 0 && (
            <div>
              <p style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: 'var(--warning)' }}>KEY RISKS</p>
              <ul style={{ paddingLeft: 18, fontSize: 13, color: 'var(--muted)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                {t.risks.map((r: string, i: number) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          )}
        </div>
      );
    case 'team':
      const team = report?.team_evaluation ?? {};
      return (
        <div style={{ paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {team.summary && <p style={{ fontSize: 13, color: 'var(--muted)' }}>{team.summary}</p>}
          {team.gaps?.length > 0 && (
            <div>
              <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--danger)', marginBottom: 6 }}>GAPS</p>
              <ul style={{ paddingLeft: 18, fontSize: 13, color: 'var(--muted)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                {team.gaps.map((g: string, i: number) => <li key={i}>{g}</li>)}
              </ul>
            </div>
          )}
        </div>
      );
    case 'viability':
      const score = report?.viability_score;
      return (
        <div style={{ paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {score != null && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{
                width: 72, height: 72, borderRadius: '50%',
                background: `conic-gradient(${scoreColor(score)} ${score * 36}deg, var(--surface2) 0deg)`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 20 }}>
                  {score}
                </div>
              </div>
              <div>
                <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>VIABILITY SCORE</p>
                <p style={{ fontWeight: 700, fontSize: 16, color: scoreColor(score) }}>{scoreLabel(score)}</p>
              </div>
            </div>
          )}
          {report?.viability_reasoning && (
            <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.7 }}>{report.viability_reasoning}</p>
          )}
        </div>
      );
    default: return null;
  }
}

function Tag({ children, accent }: { children: React.ReactNode; accent?: boolean }) {
  return (
    <span style={{ background: accent ? 'rgba(108,99,255,0.15)' : 'var(--surface)', border: `1px solid ${accent ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 999, padding: '2px 8px', fontSize: 11, color: accent ? 'var(--accent2)' : 'var(--muted)' }}>
      {children}
    </span>
  );
}

function VerdictBadge({ verdict }: { verdict: string }) {
  const map: Record<string, string> = {
    'Good Timing': 'var(--success)',
    'Too Early': 'var(--warning)',
    'Crowded': 'var(--danger)',
    'Potentially Late': 'var(--muted)',
  };
  return <span style={{ background: map[verdict] ?? 'var(--muted)', color: '#fff', borderRadius: 999, padding: '3px 12px', fontSize: 12, fontWeight: 700 }}>{verdict}</span>;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    pending: ['var(--warning)', '⚡ Analyzing'],
    partial: ['var(--accent2)', '🔄 Updating'],
    complete: ['var(--success)', '✓ Complete'],
  };
  const [color, label] = map[status] ?? ['var(--muted)', status];
  return <span style={{ color, fontSize: 13, fontWeight: 600 }}>{label}</span>;
}

function SectionBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    complete: ['var(--success)', 'Done'],
    pending: ['var(--warning)', 'Running'],
    skipped: ['var(--muted)', 'Skipped'],
    updated: ['var(--accent2)', 'Updating'],
  };
  const [color, label] = map[status] ?? ['var(--muted)', status];
  return <span style={{ color, fontSize: 11, fontWeight: 600, background: `${color}22`, borderRadius: 999, padding: '2px 8px' }}>{label}</span>;
}

function Spinner() {
  return <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite', fontSize: 14 }}>⚙️</span>;
}

function scoreColor(s: number) {
  if (s >= 7) return 'var(--success)';
  if (s >= 5) return 'var(--warning)';
  return 'var(--danger)';
}

function scoreLabel(s: number) {
  if (s >= 8) return 'Strong';
  if (s >= 6) return 'Promising';
  if (s >= 4) return 'Needs Work';
  return 'Risky';
}

function btnStyle(bg: string): React.CSSProperties {
  return {
    background: bg, color: '#fff', borderRadius: 8,
    padding: '8px 16px', fontSize: 13, fontWeight: 600,
  };
}
