/**
 * MetricCard.jsx
 * Small stat tile used on the Analysis tab.
 */

const C = {
    card: '#141c2e', border: '#1e2d47', muted: '#64748b', text: '#e2e8f0',
  };
  
  export default function MetricCard({ label, value, color, spark }) {
    const sparkData = spark && spark.length > 1 ? spark : null;
  
    return (
      <div style={{
        background: C.card, border: `1px solid ${C.border}`, borderRadius: 12,
        padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 6,
      }}>
        <span style={{ fontSize: 11, color: C.muted, letterSpacing: 2, textTransform: 'uppercase' }}>
          {label}
        </span>
        <span style={{
          fontSize: 26, fontWeight: 800, color: color || C.text,
          fontFamily: "'Space Mono',monospace", lineHeight: 1,
        }}>
          {value}
        </span>
  
        {/* Inline sparkline */}
        {sparkData && (
          <Sparkline data={sparkData} color={color || '#00d4ff'} />
        )}
      </div>
    );
  }
  
  function Sparkline({ data, color, width = 120, height = 32 }) {
    const min   = Math.min(...data);
    const max   = Math.max(...data);
    const range = max - min || 1;
    const pts   = data.map((v, i) => [
      (i / (data.length - 1)) * width,
      height - ((v - min) / range) * height,
    ]);
    const polyPts = pts.map(p => p.join(',')).join(' ');
    const last    = pts[pts.length - 1];
  
    return (
      <svg width={width} height={height} style={{ overflow: 'visible', marginTop: 4 }}>
        <polyline points={polyPts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
        <circle cx={last[0]} cy={last[1]} r="3" fill={color} />
      </svg>
    );
  }