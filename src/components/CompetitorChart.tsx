type Positioning = {
  x_label: string;
  x_low_label: string;
  x_high_label: string;
  y_label: string;
  y_low_label: string;
  y_high_label: string;
  points: { name: string; x: number; y: number }[];
  founder_position?: { x: number; y: number; label: string };
};

export default function CompetitorChart({
  competitors,
  positioning,
  gapAnalysis,
}: {
  competitors: any[];
  positioning?: Positioning;
  gapAnalysis?: string;
}) {
  const W = 340, H = 280, PAD = 44;
  const plotW = W - PAD * 2;
  const plotH = H - PAD * 2;

  function toSvgX(val: number) { return PAD + (val / 10) * plotW; }
  function toSvgY(val: number) { return PAD + ((10 - val) / 10) * plotH; }

  const COLORS = ['#253A82', '#3A54B4', '#5C6694', '#8896C8', '#B0BCDF'];

  return (
    <div style={{ paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 2x2 Chart */}
      {positioning && (
        <div style={{ overflowX: 'auto' }}>
          <svg width={W} height={H} style={{ display: 'block', margin: '0 auto' }}>
            {/* Background quadrants */}
            <rect x={PAD} y={PAD} width={plotW / 2} height={plotH / 2} fill="#F4F5FB" />
            <rect x={PAD + plotW / 2} y={PAD} width={plotW / 2} height={plotH / 2} fill="#ECEFFE" />
            <rect x={PAD} y={PAD + plotH / 2} width={plotW / 2} height={plotH / 2} fill="#ECEFFE" />
            <rect x={PAD + plotW / 2} y={PAD + plotH / 2} width={plotW / 2} height={plotH / 2} fill="#F4F5FB" />

            {/* Axes */}
            <line x1={PAD} y1={PAD + plotH / 2} x2={PAD + plotW} y2={PAD + plotH / 2} stroke="#D8DCF0" strokeWidth="1.5" />
            <line x1={PAD + plotW / 2} y1={PAD} x2={PAD + plotW / 2} y2={PAD + plotH} stroke="#D8DCF0" strokeWidth="1.5" />

            {/* Axis arrows */}
            <polygon points={`${PAD + plotW},${PAD + plotH / 2 - 4} ${PAD + plotW + 6},${PAD + plotH / 2} ${PAD + plotW},${PAD + plotH / 2 + 4}`} fill="#5C6694" />
            <polygon points={`${PAD + plotW / 2 - 4},${PAD} ${PAD + plotW / 2},${PAD - 6} ${PAD + plotW / 2 + 4},${PAD}`} fill="#5C6694" />

            {/* Axis labels */}
            <text x={PAD} y={PAD + plotH / 2 - 6} textAnchor="start" fill="#5C6694" fontSize="9" fontFamily="Inter, system-ui">{positioning.x_low_label}</text>
            <text x={PAD + plotW} y={PAD + plotH / 2 - 6} textAnchor="end" fill="#5C6694" fontSize="9" fontFamily="Inter, system-ui">{positioning.x_high_label}</text>
            <text x={PAD + plotW / 2 + 4} y={PAD + 10} textAnchor="start" fill="#5C6694" fontSize="9" fontFamily="Inter, system-ui">{positioning.y_high_label}</text>
            <text x={PAD + plotW / 2 + 4} y={PAD + plotH} textAnchor="start" fill="#5C6694" fontSize="9" fontFamily="Inter, system-ui">{positioning.y_low_label}</text>

            {/* Axis title */}
            <text x={PAD + plotW / 2} y={H - 4} textAnchor="middle" fill="#253A82" fontSize="10" fontWeight="600" fontFamily="Inter, system-ui">{positioning.x_label}</text>

            {/* Competitor dots */}
            {positioning.points.map((p, i) => (
              <g key={p.name}>
                <circle cx={toSvgX(p.x)} cy={toSvgY(p.y)} r="6" fill={COLORS[i % COLORS.length]} />
                <text x={toSvgX(p.x)} y={toSvgY(p.y) - 10} textAnchor="middle" fill="#0D1433" fontSize="9" fontWeight="600" fontFamily="Inter, system-ui">{p.name}</text>
              </g>
            ))}

            {/* Founder position */}
            {positioning.founder_position && (
              <g>
                <circle cx={toSvgX(positioning.founder_position.x)} cy={toSvgY(positioning.founder_position.y)} r="7" fill="#E3FC87" stroke="#253A82" strokeWidth="2" />
                <text x={toSvgX(positioning.founder_position.x)} y={toSvgY(positioning.founder_position.y) - 12} textAnchor="middle" fill="#253A82" fontSize="9" fontWeight="700" fontFamily="Inter, system-ui">{positioning.founder_position.label}</text>
              </g>
            )}
          </svg>

          {/* Legend */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 8 }}>
            {positioning.points.map((p, i) => (
              <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#0D1433' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[i % COLORS.length] }} />
                {p.name}
              </div>
            ))}
            {positioning.founder_position && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#253A82', fontWeight: 700 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#E3FC87', border: '2px solid #253A82' }} />
                {positioning.founder_position.label}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Competitor cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {(competitors ?? []).map((c: any, i: number) => (
          <div key={i} style={{ border: '1.5px solid #D8DCF0', borderRadius: 10, padding: '12px 16px', background: '#fff' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontWeight: 700, fontSize: 14, color: '#0D1433' }}>{c.name}</span>
              <span style={{ background: '#ECEFFE', color: '#253A82', borderRadius: 4, padding: '2px 8px', fontSize: 11, fontWeight: 600 }}>{c.funding}</span>
            </div>
            <p style={{ fontSize: 13, color: '#5C6694', marginBottom: 6 }}>{c.description}</p>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#FAFFD6', border: '1px solid #C8E84A', borderRadius: 4, padding: '2px 8px', fontSize: 11, color: '#0D1433' }}>
              <span style={{ fontWeight: 600 }}>Differentiator:</span> {c.differentiator}
            </div>
          </div>
        ))}
      </div>

      {/* Gap analysis */}
      {gapAnalysis && (
        <div style={{ background: '#ECEFFE', border: '1.5px solid #253A82', borderRadius: 10, padding: '14px 16px' }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#253A82', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Gap Analysis</p>
          <p style={{ fontSize: 13, color: '#0D1433', lineHeight: 1.6 }}>{gapAnalysis}</p>
        </div>
      )}
    </div>
  );
}
