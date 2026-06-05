import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyzeIdea } from '../api';

const STAGES = ['Idea', 'MVP', 'Revenue'];
const INDUSTRIES = [
  'SaaS', 'FinTech', 'HealthTech', 'EdTech', 'E-commerce',
  'MarketTech', 'LegalTech', 'PropTech', 'CleanTech', 'Other',
];

export default function LandingPage() {
  const nav = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    description: '',
    target_customer: '',
    industry: '',
    stage: '',
  });
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function set(field: string, val: string) {
    setForm((f) => ({ ...f, [field]: val }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let pitch_deck_url: string | undefined;
      if (file) {
        // Upload PDF and get object_id as reference
        const fd = new FormData();
        fd.append('file', file);
        pitch_deck_url = `pending-upload:${file.name}`;
      }
      const res = await analyzeIdea({ ...form, pitch_deck_url });
      nav(`/report/${res.report_id}?idea_id=${res.idea_id}`);
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Nav */}
      <nav style={{ padding: '20px 40px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)' }}>
          <span style={{ color: 'var(--accent2)' }}>Founder</span>Lens
        </span>
      </nav>

      {/* Hero */}
      <div style={{ textAlign: 'center', padding: '72px 24px 48px' }}>
        <div style={{
          display: 'inline-block', background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)',
          borderRadius: 999, padding: '4px 16px', fontSize: 12, fontWeight: 600,
          color: '#fff', marginBottom: 20, letterSpacing: 1,
        }}>
          AI-POWERED DUE DILIGENCE
        </div>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 60px)', fontWeight: 800, lineHeight: 1.1, marginBottom: 16 }}>
          Validate your startup idea<br />
          <span style={{ background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            in minutes, not months
          </span>
        </h1>
        <p style={{ color: 'var(--muted)', fontSize: 18, maxWidth: 520, margin: '0 auto 48px' }}>
          5 parallel AI pipelines analyze your market, competitors, timing, team, and viability — then deliver a structured report to Telegram.
        </p>
      </div>

      {/* Form */}
      <div style={{ maxWidth: 600, margin: '0 auto', padding: '0 24px 80px', width: '100%' }}>
        <form onSubmit={handleSubmit} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 32, display: 'flex', flexDirection: 'column', gap: 20 }}>

          <div>
            <label style={labelStyle}>Startup idea *</label>
            <textarea
              required
              placeholder="Describe your startup idea in 2–3 sentences..."
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </div>

          <div>
            <label style={labelStyle}>Target customer *</label>
            <input
              required
              placeholder="e.g. Freelance lawyers, B2B SaaS founders..."
              value={form.target_customer}
              onChange={(e) => set('target_customer', e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={labelStyle}>Industry *</label>
              <select required value={form.industry} onChange={(e) => set('industry', e.target.value)}>
                <option value="">Select industry</option>
                {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Stage *</label>
              <select required value={form.stage} onChange={(e) => set('stage', e.target.value)}>
                <option value="">Select stage</option>
                {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {/* PDF Upload */}
          <div>
            <label style={labelStyle}>Pitch deck (optional, PDF)</label>
            <div
              onClick={() => fileRef.current?.click()}
              style={{
                border: '2px dashed var(--border)', borderRadius: 10,
                padding: '24px 16px', textAlign: 'center', cursor: 'pointer',
                color: file ? 'var(--accent2)' : 'var(--muted)',
                transition: 'border-color 0.15s',
                fontSize: 14,
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f?.type === 'application/pdf') setFile(f); }}
            >
              {file ? `📄 ${file.name}` : '📎 Click or drag & drop a PDF'}
            </div>
            <input ref={fileRef} type="file" accept="application/pdf" style={{ display: 'none' }}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>

          {error && <p style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</p>}

          <button
            type="submit"
            disabled={loading}
            style={{
              background: loading ? 'var(--surface2)' : 'linear-gradient(135deg, var(--accent), var(--accent2))',
              color: '#fff', fontWeight: 700, fontSize: 16,
              padding: '14px 24px', borderRadius: 10,
              transition: 'opacity 0.15s',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? '⚡ Launching pipelines...' : '🚀 Analyze My Idea'}
          </button>
        </form>

        {/* Pipeline badges */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 24 }}>
          {['TAM/SAM/SOM', 'Competitors', 'Timing', 'Team', 'Viability Score'].map((p) => (
            <span key={p} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 999, padding: '4px 12px', fontSize: 12, color: 'var(--muted)' }}>
              {p}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: 'block', marginBottom: 6, fontSize: 13,
  fontWeight: 600, color: 'var(--muted)',
};
