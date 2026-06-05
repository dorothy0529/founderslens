export default function TamDiagram({ tam, sam, som }: { tam?: string; sam?: string; som?: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingTop: 16 }}>
      {/* Concentric circle diagram */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <svg width="260" height="260" viewBox="0 0 260 260">
          {/* TAM - outer */}
          <circle cx="130" cy="130" r="120" fill="#253A82" />
          <text x="130" y="32" textAnchor="middle" fill="white" fontSize="13" fontWeight="700" fontFamily="Inter, system-ui">TAM</text>
          {/* SAM - middle */}
          <circle cx="130" cy="130" r="82" fill="#3A54B4" />
          <text x="130" y="68" textAnchor="middle" fill="white" fontSize="13" fontWeight="700" fontFamily="Inter, system-ui">SAM</text>
          {/* SOM - inner */}
          <circle cx="130" cy="130" r="46" fill="#E3FC87" />
          <text x="130" y="124" textAnchor="middle" fill="#0D1433" fontSize="13" fontWeight="700" fontFamily="Inter, system-ui">SOM</text>
          <text x="130" y="140" textAnchor="middle" fill="#0D1433" fontSize="11" fontFamily="Inter, system-ui">Near-term</text>
        </svg>
      </div>

      {/* Text breakdown */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[
          { label: 'TAM', subtitle: 'Total Addressable Market', value: tam, color: '#253A82' },
          { label: 'SAM', subtitle: 'Serviceable Addressable Market', value: sam, color: '#3A54B4' },
          { label: 'SOM', subtitle: 'Serviceable Obtainable Market', value: som, color: '#253A82', accent: true },
        ].map(({ label, subtitle, value, color, accent }) => (
          <div key={label} style={{
            border: `1.5px solid ${accent ? '#E3FC87' : '#D8DCF0'}`,
            borderRadius: 10, padding: '14px 16px',
            background: accent ? '#FAFFD6' : '#fff',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ background: color, color: accent ? '#0D1433' : 'white', borderRadius: 4, padding: '2px 8px', fontSize: 11, fontWeight: 700 }}>{label}</span>
              <span style={{ fontSize: 12, color: '#5C6694', fontWeight: 500 }}>{subtitle}</span>
            </div>
            <p style={{ fontSize: 13, color: '#0D1433', lineHeight: 1.6 }}>{value ?? '—'}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
