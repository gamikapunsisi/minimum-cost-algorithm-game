/**
 * MatrixPreview.jsx
 * Renders a 5×5 colour-coded preview of the cost matrix.
 * Green = cheap ($20), Red = expensive ($200).
 */

export default function MatrixPreview({ matrix }) {
    if (!matrix) return null;
  
    return (
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', fontSize: 11, fontFamily: "'Space Mono',monospace" }}>
          <thead>
            <tr>
              <th style={{ color: '#64748b', padding: '2px 8px' }}>E \ T</th>
              {[0, 1, 2, 3, 4].map(j => (
                <th key={j} style={{ color: '#00d4ff', padding: '2px 8px' }}>T{j}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, i) => (
              <tr key={i}>
                <td style={{ color: '#7c3aed', padding: '2px 8px', fontWeight: 700 }}>E{i}</td>
                {row.map((v, j) => {
                  const pct = (v - 20) / 180;
                  const r   = Math.round(pct * 220);
                  const g   = Math.round((1 - pct) * 200);
                  return (
                    <td key={j} style={{
                      padding: '3px 8px', textAlign: 'right',
                      color:      `rgb(${r},${g},80)`,
                      background: `rgba(${r},${g},80,0.08)`,
                      borderRadius: 4,
                    }}>
                      ${v}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ marginTop: 6, fontSize: 10, color: '#64748b' }}>
          Colour scale:&nbsp;
          <span style={{ color: 'rgb(0,200,80)' }}>$20 (low)</span>
          &nbsp;→&nbsp;
          <span style={{ color: 'rgb(220,0,80)' }}>$200 (high)</span>
        </p>
      </div>
    );
  }