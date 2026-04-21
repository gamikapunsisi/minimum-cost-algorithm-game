/**
 * TimeChart.jsx
 * =============
 * SVG line chart showing Hungarian vs Greedy execution time
 * across up to 20 game rounds.
 */

const C = {
    border: '#1e2d47', muted: '#64748b',
    accent1: '#00d4ff', accent2: '#7c3aed',
  };
  
  export default function TimeChart({ rounds }) {
    if (!rounds || rounds.length < 1) {
      return (
        <div style={{ color: C.muted, textAlign: 'center', padding: 40, fontSize: 13 }}>
          Play rounds to populate this chart.
        </div>
      );
    }
  
    const W   = 580, H = 260;
    const PAD = { t: 20, r: 20, b: 50, l: 62 };
    const cW  = W - PAD.l - PAD.r;
    const cH  = H - PAD.t - PAD.b;
  
    const maxT = Math.max(
      ...rounds.map(r => Math.max(r.hungarian.time_ms, r.greedy.time_ms)),
      1,
    );
  
    const xStep  = cW / Math.max(rounds.length - 1, 1);
    const yScale = v => (v / maxT) * cH;
  
    const hPts = rounds.map((r, i) =>
      `${PAD.l + i * xStep},${PAD.t + cH - yScale(r.hungarian.time_ms)}`).join(' ');
    const gPts = rounds.map((r, i) =>
      `${PAD.l + i * xStep},${PAD.t + cH - yScale(r.greedy.time_ms)}`).join(' ');
  
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map(p => ({
      val: +(p * maxT).toFixed(2),
      y:   PAD.t + cH - p * cH,
    }));
  
    const lastX = PAD.l + (rounds.length - 1) * xStep;
  
    return (
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ fontFamily: "'Space Mono',monospace" }}>
        {/* Grid lines + Y labels */}
        {yTicks.map((t, i) => (
          <g key={i}>
            <line x1={PAD.l} y1={t.y} x2={W - PAD.r} y2={t.y}
              stroke={C.border} strokeDasharray="4,4" />
            <text x={PAD.l - 6} y={t.y + 4} fill={C.muted} fontSize="9" textAnchor="end">
              {t.val}
            </text>
          </g>
        ))}
  
        {/* Axes */}
        <line x1={PAD.l} y1={PAD.t}      x2={PAD.l}      y2={PAD.t + cH} stroke={C.border} />
        <line x1={PAD.l} y1={PAD.t + cH} x2={W - PAD.r}  y2={PAD.t + cH} stroke={C.border} />
  
        {/* Area fills */}
        <polygon
          points={`${PAD.l},${PAD.t + cH} ${hPts} ${lastX},${PAD.t + cH}`}
          fill={`${C.accent1}14`} />
        <polygon
          points={`${PAD.l},${PAD.t + cH} ${gPts} ${lastX},${PAD.t + cH}`}
          fill={`${C.accent2}14`} />
  
        {/* Lines */}
        <polyline points={hPts} fill="none" stroke={C.accent1} strokeWidth="2.5" strokeLinejoin="round" />
        <polyline points={gPts} fill="none" stroke={C.accent2} strokeWidth="2.5" strokeLinejoin="round" />
  
        {/* Dots + X labels */}
        {rounds.map((r, i) => (
          <g key={i}>
            <circle cx={PAD.l + i * xStep} cy={PAD.t + cH - yScale(r.hungarian.time_ms)} r="4" fill={C.accent1} />
            <circle cx={PAD.l + i * xStep} cy={PAD.t + cH - yScale(r.greedy.time_ms)}    r="4" fill={C.accent2} />
            <text x={PAD.l + i * xStep} y={PAD.t + cH + 16}
              fill={C.muted} fontSize="9" textAnchor="middle">
              R{r.round_number}
            </text>
          </g>
        ))}
  
        {/* Y axis label */}
        <text x={12} y={PAD.t + cH / 2} fill={C.muted} fontSize="9" textAnchor="middle"
          transform={`rotate(-90,12,${PAD.t + cH / 2})`}>
          Time (ms)
        </text>
  
        {/* Legend */}
        <circle cx={PAD.l + 8}   cy={H - 8} r="5" fill={C.accent1} />
        <text   x={PAD.l + 18}   y={H - 3}  fill={C.accent1} fontSize="10">Hungarian O(n³)</text>
        <circle cx={PAD.l + 155} cy={H - 8} r="5" fill={C.accent2} />
        <text   x={PAD.l + 165}  y={H - 3}  fill={C.accent2} fontSize="10">Greedy O(n² log n)</text>
      </svg>
    );
  }