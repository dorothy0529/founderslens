import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { getReport, getMessages, sendChat, sendWhatsApp } from '../api';
import TamDiagram from '../components/TamDiagram';
import CompetitorChart from '../components/CompetitorChart';

type Section = { key: string; label: string };
const SECTIONS: Section[] = [
  { key: 'market', label: 'Market Sizing' },
  { key: 'competitors', label: 'Competitor Landscape' },
  { key: 'timing', label: 'Timing Analysis' },
  { key: 'team', label: 'Team Evaluation' },
  { key: 'viability', label: 'Viability Score' },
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
  const [waNumber, setWaNumber] = useState('');
  const [waSent, setWaSent] = useState(false);
  const [showWaModal, setShowWaModal] = useState(false);
  const [affectedSections, setAffectedSections] = useState<string[]>([]);
  const [timedOut, setTimedOut] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<number>(0);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (!reportId) return;
    fetchAll();
    pollRef.current = window.setInterval(() => {
      if (Date.now() - startedAt.current > 120_000) { clearInterval(pollRef.current); setTimedOut(true); return; }
      fetchAll();
    }, 3000);
    return () => clearInterval(pollRef.current);
  }, [reportId]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  async function fetchAll() {
    const [r, m] = await Promise.all([getReport(reportId!), getMessages(reportId!)]);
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
    setMessages(m => [...m, { role: 'user', content: msg }]);
    try {
      const res = await sendChat({ report_id: reportId!, idea_id: ideaId, message: msg });
      setAffectedSections(res.affected_sections ?? []);
      await fetchAll();
    } finally { setChatLoading(false); }
  }

  async function handleSendWhatsApp() {
    if (!waNumber.trim()) return;
    await sendWhatsApp({ report_id: reportId!, idea_id: ideaId, whatsapp_number: waNumber });
    setWaSent(true); setShowWaModal(false);
  }

  async function handleExportPDF() {
    window.print();
  }

  const ps = report?.pipeline_status ?? {};
  const status = report?.status ?? 'pending';
  function sectionStatus(key: string): 'complete' | 'pending' | 'skipped' | 'updated' {
    const map: Record<string, string> = { market: 'market_sizing', competitors: 'competitor_research', timing: 'timing_analysis', team: 'team_evaluation', viability: 'viability_scoring' };
    const pKey = map[key];
    if (affectedSections.includes(pKey) && ps[pKey] === 'pending') return 'updated';
    return ps[pKey] ?? 'pending';
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <nav className="no-print" style={{ padding: '14px 32px', borderBottom: '1.5px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 10 }}>
        <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--primary)', letterSpacing: -0.5 }}>FounderLens</span>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <StatusPill status={status} />
          <button onClick={handleExportPDF} style={{ ...btn('var(--surface2)', 'var(--primary)'), border: '1.5px solid var(--border)' }}>Export PDF</button>
          {waSent
            ? <span style={{ fontSize: 13, color: 'var(--success)', fontWeight: 600 }}>Sent to WhatsApp</span>
            : <button onClick={() => setShowWaModal(true)} style={btn('var(--primary)', 'var(--accent)')}>Send to WhatsApp</button>
          }
        </div>
      </nav>

      <div style={{ display: 'flex', flex: 1, maxHeight: 'calc(100vh - 57px)' }}>
        {/* Main report */}
        <div id="report-content" style={{ flex: 1, overflowY: 'auto', padding: '32px 40px' }}>

          {/* Report header */}
          <div style={{ marginBottom: 28 }}>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', letterSpacing: -0.5 }}>Analysis Report</h1>
            {report?.created_at && <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>{new Date(report.created_at).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>}
          </div>

          {timedOut && (
            <div style={{ background: '#FEF2F2', border: '1.5px solid var(--danger)', borderRadius: 10, padding: '14px 18px', marginBottom: 20, fontSize: 13, color: 'var(--danger)' }}>
              Analysis timed out. Please go back and try again.
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {SECTIONS.map((s) => {
              const st = sectionStatus(s.key);
              const isOpen = !!open[s.key];
              return (
                <div key={s.key} className="print-section" style={{ background: 'var(--surface)', border: `1.5px solid ${st === 'updated' ? 'var(--primary)' : 'var(--border)'}`, borderRadius: 12, overflow: 'hidden' }}>
                  <button
                    onClick={() => setOpen(o => ({ ...o, [s.key]: !o[s.key] }))}
                    style={{ width: '100%', background: 'none', padding: '15px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text)', fontSize: 14, fontWeight: 700 }}
                  >
                    <span>{s.label}</span>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <SectionPill status={st} />
                      <span style={{ color: 'var(--muted)', fontSize: 12 }}>{isOpen ? '▲' : '▼'}</span>
                    </div>
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 20px 20px', borderTop: '1.5px solid var(--border)' }}>
                      <SectionContent section={s.key} report={report} status={st} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Chat sidebar */}
        <div className="no-print" style={{ width: 340, borderLeft: '1.5px solid var(--border)', background: 'var(--surface)', display: 'flex', flexDirection: 'column', position: 'sticky', top: 57, height: 'calc(100vh - 57px)' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1.5px solid var(--border)', fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>
            Refine with AI
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messages.length === 0 && (
              <p style={{ color: 'var(--muted)', fontSize: 13, textAlign: 'center', marginTop: 20, lineHeight: 1.6 }}>
                Ask questions or request pivots.<br />
                <span style={{ color: 'var(--primary)', fontStyle: 'italic' }}>"What if we target enterprise?"</span>
              </p>
            )}
            {messages.map((m, i) => (
              <div key={i} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', background: m.role === 'user' ? 'var(--primary)' : 'var(--surface2)', color: m.role === 'user' ? 'white' : 'var(--text)', borderRadius: 10, padding: '10px 14px', maxWidth: '90%', fontSize: 13, lineHeight: 1.6 }}>
                {m.role === 'user' ? m.content : (
                  <ReactMarkdown
                    components={{
                      p: ({ children }) => <p style={{ margin: '0 0 6px' }}>{children}</p>,
                      strong: ({ children }) => <strong style={{ fontWeight: 700, color: 'var(--primary)' }}>{children}</strong>,
                      ol: ({ children }) => <ol style={{ paddingLeft: 18, margin: '6px 0', display: 'flex', flexDirection: 'column', gap: 4 }}>{children}</ol>,
                      ul: ({ children }) => <ul style={{ paddingLeft: 18, margin: '6px 0', display: 'flex', flexDirection: 'column', gap: 4 }}>{children}</ul>,
                      li: ({ children }) => <li style={{ fontSize: 13 }}>{children}</li>,
                    }}
                  >
                    {m.content}
                  </ReactMarkdown>
                )}
              </div>
            ))}
            {chatLoading && <div style={{ alignSelf: 'flex-start', background: 'var(--surface2)', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: 'var(--muted)' }}>Thinking...</div>}
            <div ref={chatEndRef} />
          </div>
          <form onSubmit={handleChat} style={{ padding: '12px 14px', borderTop: '1.5px solid var(--border)', display: 'flex', gap: 8 }}>
            <input value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Ask anything..." style={{ flex: 1, fontSize: 13, padding: '8px 12px' }} disabled={chatLoading} />
            <button type="submit" disabled={chatLoading || !chatInput.trim()} style={btn('var(--primary)', 'var(--accent)')}>Send</button>
          </form>
        </div>
      </div>

      {/* WhatsApp modal */}
      {showWaModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: 'var(--surface)', border: '1.5px solid var(--border)', borderRadius: 14, padding: 32, width: 360, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ fontWeight: 800, fontSize: 16, color: 'var(--text)' }}>Send to WhatsApp</h3>
            <p style={{ color: 'var(--muted)', fontSize: 13 }}>Enter your phone number with country code.</p>
            <input placeholder="+1 415 555 0100" value={waNumber} onChange={e => setWaNumber(e.target.value)} />
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setShowWaModal(false)} style={{ ...btn('var(--surface2)', 'var(--text)'), flex: 1, border: '1.5px solid var(--border)' }}>Cancel</button>
              <button onClick={handleSendWhatsApp} disabled={!waNumber.trim()} style={{ ...btn('#25D366', '#fff'), flex: 1 }}>Send</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionContent({ section, report, status }: { section: string; report: any; status: string }) {
  if (!report || status === 'pending' || status === 'updated') {
    return <div style={{ paddingTop: 16, fontSize: 13, color: 'var(--muted)' }}>{status === 'updated' ? 'Updating...' : 'Analysis running...'}</div>;
  }
  if (status === 'skipped') return <p style={{ color: 'var(--muted)', fontSize: 13, paddingTop: 12 }}>No pitch deck uploaded — section skipped.</p>;

  switch (section) {
    case 'market':
      return <TamDiagram tam={report.tam} sam={report.sam} som={report.som} />;
    case 'competitors': {
      const comp = report.competitors ?? [];
      const gapAnalysis = report.gap_analysis ?? null;
      const positioningData = report.competitors_positioning ?? null;
      return <CompetitorChart competitors={comp} positioning={positioningData} gapAnalysis={gapAnalysis} />;
    }
    case 'timing': {
      const t = report.timing_analysis ?? {};
      return (
        <div style={{ paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {t.verdict && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.4 }}>Verdict</span>
              <VerdictBadge verdict={t.verdict} />
            </div>
          )}
          {t.summary && <p style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.7 }}>{t.summary}</p>}
          {t.market_changes && (
            <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '12px 14px' }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--primary)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.4 }}>Market Changes</p>
              <p style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.6 }}>{t.market_changes}</p>
            </div>
          )}
          {t.historical_attempts?.length > 0 && (
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.4 }}>Historical Precedents</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {t.historical_attempts.map((h: any, i: number) => (
                  <div key={i} style={{ border: '1.5px solid var(--border)', borderRadius: 8, padding: '10px 14px', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ background: h.outcome === 'succeeded' ? '#DCFCE7' : '#FEE2E2', color: h.outcome === 'succeeded' ? '#16A34A' : '#DC2626', borderRadius: 4, padding: '2px 8px', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{h.outcome}</span>
                    <div>
                      <span style={{ fontWeight: 700, fontSize: 13 }}>{h.company}</span>
                      <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{h.reason}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {t.risks?.length > 0 && (
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--warning)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.4 }}>Key Risks</p>
              <ul style={{ paddingLeft: 18, fontSize: 13, color: 'var(--text)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                {t.risks.map((r: string, i: number) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          )}
        </div>
      );
    }
    case 'team': {
      const team = report.team_evaluation ?? {};
      return (
        <div style={{ paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {team.summary && <p style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.7 }}>{team.summary}</p>}
          {team.gaps?.length > 0 && (
            <div style={{ background: '#FEF2F2', border: '1.5px solid #FECACA', borderRadius: 8, padding: '12px 14px' }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--danger)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.4 }}>Gaps Identified</p>
              <ul style={{ paddingLeft: 18, fontSize: 13, color: 'var(--text)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                {team.gaps.map((g: string, i: number) => <li key={i}>{g}</li>)}
              </ul>
            </div>
          )}
        </div>
      );
    }
    case 'viability': {
      const score = report.viability_score_decimal ?? report.viability_score;
      const displayScore = score != null ? parseFloat(score).toFixed(1) : null;
      return (
        <div style={{ paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {score != null && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <div style={{ position: 'relative', width: 90, height: 90 }}>
                <svg width="90" height="90" viewBox="0 0 90 90">
                  <circle cx="45" cy="45" r="38" fill="none" stroke="var(--border)" strokeWidth="8" />
                  <circle cx="45" cy="45" r="38" fill="none" stroke={scoreColor(score)} strokeWidth="8"
                    strokeDasharray={`${(score / 10) * 238.8} 238.8`} strokeLinecap="round" transform="rotate(-90 45 45)" />
                </svg>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', letterSpacing: -0.5 }}>{displayScore}</span>
                  <span style={{ fontSize: 9, color: 'var(--muted)', fontWeight: 600 }}>/10</span>
                </div>
              </div>
              <div>
                <p style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.4, fontWeight: 700, marginBottom: 4 }}>Viability Score</p>
                <p style={{ fontSize: 20, fontWeight: 800, color: scoreColor(score) }}>{scoreLabel(score)}</p>
              </div>
            </div>
          )}
          {report.viability_reasoning && <p style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.7 }}>{report.viability_reasoning}</p>}
        </div>
      );
    }
    default: return null;
  }
}

function VerdictBadge({ verdict }: { verdict: string }) {
  const map: Record<string, [string, string]> = {
    'Good Timing': ['#DCFCE7', '#16A34A'],
    'Too Early': ['#FEF9C3', '#CA8A04'],
    'Crowded': ['#FEE2E2', '#DC2626'],
    'Potentially Late': ['#F3F4F6', '#6B7280'],
  };
  const [bg, color] = map[verdict] ?? ['#F3F4F6', '#6B7280'];
  return <span style={{ background: bg, color, borderRadius: 4, padding: '3px 10px', fontSize: 12, fontWeight: 700 }}>{verdict}</span>;
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, [string, string]> = { pending: ['#FEF9C3', '#CA8A04'], partial: ['#DBEAFE', '#1D4ED8'], complete: ['#DCFCE7', '#16A34A'] };
  const [bg, color] = map[status] ?? ['#F3F4F6', '#6B7280'];
  const label = { pending: 'Analysing', partial: 'Updating', complete: 'Complete' }[status] ?? status;
  return <span style={{ background: bg, color, borderRadius: 4, padding: '3px 10px', fontSize: 12, fontWeight: 700 }}>{label}</span>;
}

function SectionPill({ status }: { status: string }) {
  const map: Record<string, [string, string]> = { complete: ['#DCFCE7', '#16A34A'], pending: ['#FEF9C3', '#CA8A04'], skipped: ['#F3F4F6', '#6B7280'], updated: ['#DBEAFE', '#1D4ED8'] };
  const [bg, color] = map[status] ?? ['#F3F4F6', '#6B7280'];
  const label = { complete: 'Done', pending: 'Running', skipped: 'Skipped', updated: 'Updating' }[status] ?? status;
  return <span style={{ background: bg, color, borderRadius: 4, padding: '2px 8px', fontSize: 11, fontWeight: 600 }}>{label}</span>;
}

function scoreColor(s: number) { return s >= 7 ? 'var(--success)' : s >= 5 ? 'var(--warning)' : 'var(--danger)'; }
function scoreLabel(s: number) { return s >= 8 ? 'Strong' : s >= 6 ? 'Promising' : s >= 4 ? 'Needs Work' : 'High Risk'; }

function btn(bg: string, color: string): React.CSSProperties {
  return { background: bg, color, borderRadius: 7, padding: '7px 14px', fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer' };
}
