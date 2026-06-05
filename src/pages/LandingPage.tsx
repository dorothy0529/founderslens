import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyzeIdea, uploadPitchDeck } from '../api';

const STAGES = ['Idea', 'MVP', 'Revenue'];
const INDUSTRIES = ['SaaS', 'FinTech', 'HealthTech', 'EdTech', 'E-commerce', 'MarketTech', 'LegalTech', 'PropTech', 'CleanTech', 'Other'];

export default function LandingPage() {
  const nav = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ description: '', target_customer: '', industry: '', stage: '' });
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [error, setError] = useState('');

  function set(field: string, val: string) { setForm(f => ({ ...f, [field]: val })); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let pitch_deck_url: string | undefined;
      if (file) {
        setLoadingStep('Uploading pitch deck...');
        pitch_deck_url = await uploadPitchDeck(file);
      }
      setLoadingStep('Launching analysis pipelines...');
      const res = await analyzeIdea({ ...form, pitch_deck_url });
      nav(`/report/${res.report_id}?idea_id=${res.idea_id}`);
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong');
    } finally {
      setLoading(false);
      setLoadingStep('');
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* Nav */}
      <nav style={{ padding: '18px 40px', borderBottom: '1.5px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary)', letterSpacing: -0.5 }}>FounderLens</span>
        <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 500 }}>AI Due Diligence</span>
      </nav>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '60px 24px', display: 'grid', gridTemplateColumns: '1fr 480px', gap: 60, alignItems: 'start' }}>
        {/* Left — hero */}
        <div>
          <div style={{ display: 'inline-block', background: 'var(--accent)', color: 'var(--primary)', borderRadius: 4, padding: '4px 12px', fontSize: 11, fontWeight: 700, marginBottom: 20, letterSpacing: 1, textTransform: 'uppercase' }}>
            Automated Due Diligence
          </div>
          <h1 style={{ fontSize: 'clamp(28px, 4vw, 48px)', fontWeight: 800, lineHeight: 1.1, color: 'var(--text)', marginBottom: 16, letterSpacing: -1 }}>
            Validate your startup idea before building.
          </h1>
          <p style={{ color: 'var(--muted)', fontSize: 16, maxWidth: 440, lineHeight: 1.7, marginBottom: 40 }}>
            Five parallel AI analysis pipelines assess your market, competitors, timing, team, and viability — and deliver a structured report in under 60 seconds.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[
              ['Market Sizing', 'TAM / SAM / SOM with sourced dollar figures'],
              ['Competitor Landscape', 'Real competitors, funding stages, positioning map'],
              ['Timing Analysis', 'Historical precedents and timing verdict'],
              ['Team Evaluation', 'Founder-market fit from your pitch deck'],
              ['Viability Score', 'Composite score across 5 dimensions'],
            ].map(([title, desc]) => (
              <div key={title} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--primary)', marginTop: 6, flexShrink: 0 }} />
                <div>
                  <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{title}</span>
                  <span style={{ color: 'var(--muted)', fontSize: 13 }}> — {desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right — form */}
        <div style={{ background: 'var(--surface)', border: '1.5px solid var(--border)', borderRadius: 14, padding: 32, position: 'sticky', top: 24 }}>
          <h2 style={{ fontWeight: 800, fontSize: 18, marginBottom: 6, color: 'var(--text)' }}>Analyse your idea</h2>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 24 }}>Takes about 30 seconds.</p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <label style={label}>Startup idea *</label>
              <textarea required placeholder="Describe your startup idea in 2–3 sentences..." value={form.description} onChange={e => set('description', e.target.value)} />
            </div>
            <div>
              <label style={label}>Target customer *</label>
              <input required placeholder="e.g. Freelance lawyers, B2B SaaS founders..." value={form.target_customer} onChange={e => set('target_customer', e.target.value)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={label}>Industry *</label>
                <select required value={form.industry} onChange={e => set('industry', e.target.value)}>
                  <option value="">Select</option>
                  {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
                </select>
              </div>
              <div>
                <label style={label}>Stage *</label>
                <select required value={form.stage} onChange={e => set('stage', e.target.value)}>
                  <option value="">Select</option>
                  {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {/* PDF Upload */}
            <div>
              <label style={label}>Pitch deck (optional, PDF)</label>
              <div
                onClick={() => fileRef.current?.click()}
                onDragOver={e => e.preventDefault()}
                onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f?.type === 'application/pdf') setFile(f); }}
                style={{ border: '1.5px dashed var(--border)', borderRadius: 8, padding: '18px 16px', textAlign: 'center', cursor: 'pointer', color: file ? 'var(--primary)' : 'var(--muted)', fontSize: 13, fontWeight: 500 }}
              >
                {file ? file.name : 'Click or drag a PDF file here'}
              </div>
              <input ref={fileRef} type="file" accept="application/pdf" style={{ display: 'none' }} onChange={e => setFile(e.target.files?.[0] ?? null)} />
            </div>

            {error && <p style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</p>}

            <button
              type="submit"
              disabled={loading}
              style={{ background: loading ? 'var(--surface2)' : 'var(--primary)', color: loading ? 'var(--muted)' : 'var(--accent)', fontWeight: 700, fontSize: 15, padding: '13px 24px', borderRadius: 8, transition: 'opacity 0.15s', letterSpacing: -0.2 }}
            >
              {loading ? (loadingStep || 'Launching analysis...') : 'Analyse My Idea'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

const label: React.CSSProperties = { display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.4 };
