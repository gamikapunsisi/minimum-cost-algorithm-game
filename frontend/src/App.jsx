/**
 * App.jsx — Main application component
 * =====================================
 * Tabs:
 *   ⚡ Game       Play rounds, view results, cost matrix preview
 *   📊 Analysis   Metrics, complexity comparison table, history table
 *   📈 Chart      SVG time chart for up to 20 rounds
 *   🧪 Unit Tests Run 10 automated tests, view pass/fail
 *   ℹ  Info       Program logic, schema, setup instructions
 */

import { useState, useRef, useCallback } from 'react';
import { playRound as playRoundEngine } from './gameEngine';
import { runAllTests }      from './unitTests';
import MetricCard           from './components/MetricCard';
import MatrixPreview        from './components/MatrixPreview';
import TimeChart            from './components/TimeChart';

// ── Design tokens ─────────────────────────────────────────────────────────────
const C = {
  bg: '#0a0e1a', surface: '#111827', card: '#141c2e', border: '#1e2d47',
  accent1: '#00d4ff', accent2: '#7c3aed', accent3: '#10b981',
  warn: '#f59e0b', danger: '#ef4444',
  text: '#e2e8f0', muted: '#64748b', dim: '#1e293b',
};

const TABS = [
  { id: 'game',     label: '⚡ Game'      },
  { id: 'analysis', label: '📊 Analysis'  },
  { id: 'chart',    label: '📈 Chart'     },
  { id: 'tests',    label: '🧪 Unit Tests'},
  { id: 'info',     label: 'ℹ Info'      },
];

// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  const [tab,          setTab]          = useState('game');
  const [nInput,       setNInput]       = useState('');
  const [rounds,       setRounds]       = useState([]);
  const [current,      setCurrent]      = useState(null);
  const [loading,      setLoading]      = useState(false);
  const [autoProgress, setAutoProgress] = useState(0);
  const [testResults,  setTestResults]  = useState(null);
  const [testLoading,  setTestLoading]  = useState(false);
  const autoRef = useRef(false);

  // ── Play one round ──────────────────────────────────────────────────────────
  const playRound = useCallback(async (overrideN = null, roundNum = null) => {
    const rn  = roundNum ?? rounds.length + 1;
    const inp = overrideN ?? (nInput ? parseInt(nInput, 10) : null);
    const result = await playRoundEngine(inp, rn);
    setRounds(prev => [...prev.slice(-19), result]);
    setCurrent(result);
    return result;
  }, [nInput, rounds.length]);

  const handlePlay = async () => {
    if (loading || autoRef.current) return;
    setLoading(true);
    await playRound();
    setLoading(false);
  };

  // ── Auto 20 rounds ──────────────────────────────────────────────────────────
  const handleAuto20 = async () => {
    if (autoRef.current) return;
    autoRef.current = true;
    setRounds([]);
    setCurrent(null);
    setAutoProgress(0);

    const fixedN = (nInput && parseInt(nInput, 10) >= 50 && parseInt(nInput, 10) <= 100)
      ? parseInt(nInput, 10) : null;

    for (let i = 1; i <= 20; i++) {
      if (!autoRef.current) break;
      const n      = fixedN ?? (Math.floor(Math.random() * 51) + 50);
      const result = await playRoundEngine(n, i);
      setCurrent(result);
      setRounds(prev => [...prev, result]);
      setAutoProgress(i);
      await new Promise(res => setTimeout(res, 320));
    }
    autoRef.current = false;
    setAutoProgress(0);
  };

  // ── Derived stats ───────────────────────────────────────────────────────────
  const hTimes = rounds.map(r => r.hungarian.time_ms);
  const gTimes = rounds.map(r => r.greedy.time_ms);
  const avg    = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  const avgH   = avg(hTimes);
  const avgG   = avg(gTimes);

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', background: C.bg, color: C.text }}>

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div style={{ background: `linear-gradient(135deg,${C.surface},${C.card})`,
        borderBottom: `1px solid ${C.border}`, padding: '0 20px' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto', display: 'flex',
          alignItems: 'center', gap: 14, padding: '14px 0', flexWrap: 'wrap' }}>
          <div style={{ width: 38, height: 38, borderRadius: 9, flexShrink: 0,
            background: `linear-gradient(135deg,${C.accent1},${C.accent2})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>
            ⚙
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: -0.5 }}>
              Minimum Cost Assignment Game
            </div>
            <div style={{ fontSize: 11, color: C.muted }}>
              Hungarian O(n³) vs Greedy O(n² log n) · N = 50–100 tasks · Cost $20–$200
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                padding: '6px 12px', borderRadius: 7, cursor: 'pointer', fontSize: 12,
                fontWeight: tab === t.id ? 700 : 400, transition: 'all .2s',
                border:     `1px solid ${tab === t.id ? C.accent1 : C.border}`,
                background: tab === t.id ? `${C.accent1}22` : C.surface,
                color:      tab === t.id ? C.accent1 : C.text,
              }}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Body ─────────────────────────────────────────────────────────────── */}
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: 20 }}>

        {/* ══════════════════════ GAME TAB ══════════════════════════════════ */}
        {tab === 'game' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Controls */}
            <div style={{ background: C.card, border: `1px solid ${C.border}`,
              borderRadius: 12, padding: '16px 20px',
              display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontSize: 11, color: C.muted, letterSpacing: 1 }}>
                  NUMBER OF TASKS (50–100)
                </label>
                <input
                  type="number" min={50} max={100}
                  value={nInput} onChange={e => setNInput(e.target.value)}
                  placeholder="Auto random"
                  style={{ background: C.surface, border: `1px solid ${C.border}`,
                    borderRadius: 7, padding: '8px 12px', color: C.text,
                    fontSize: 13, width: 140 }}
                />
              </div>

              <button onClick={handlePlay} disabled={loading || autoRef.current} style={{
                padding: '9px 22px', borderRadius: 8, border: 'none', cursor: 'pointer',
                background: `linear-gradient(135deg,${C.accent1},${C.accent2})`,
                color: '#fff', fontWeight: 700, fontSize: 13,
                opacity: loading ? 0.6 : 1,
              }}>
                {loading ? 'Running…' : '▶ Play Round'}
              </button>

              <button onClick={handleAuto20} disabled={autoRef.current} style={{
                padding: '9px 20px', borderRadius: 8, cursor: 'pointer',
                border: `1px solid ${C.accent3}`, background: `${C.accent3}22`,
                color: C.accent3, fontWeight: 700, fontSize: 13,
              }}>
                {autoProgress > 0 ? `Playing ${autoProgress}/20…` : '⚡ Auto 20 Rounds'}
              </button>

              {autoRef.current && (
                <button onClick={() => { autoRef.current = false; setAutoProgress(0); }} style={{
                  padding: '9px 14px', borderRadius: 8, cursor: 'pointer',
                  border: `1px solid ${C.danger}`, background: `${C.danger}22`,
                  color: C.danger, fontWeight: 700, fontSize: 12,
                }}>
                  ⏹ Stop
                </button>
              )}

              <button onClick={() => { setRounds([]); setCurrent(null); }} style={{
                padding: '9px 14px', borderRadius: 8, cursor: 'pointer', marginLeft: 'auto',
                border: `1px solid ${C.muted}`, background: 'transparent', color: C.muted, fontSize: 12,
              }}>
                🗑 Clear
              </button>
            </div>

            {/* Progress bar */}
            {autoProgress > 0 && (
              <div style={{ background: C.card, borderRadius: 9, padding: '11px 16px',
                border: `1px solid ${C.border}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between',
                  marginBottom: 5, fontSize: 11, color: C.muted }}>
                  <span>Auto Play Progress</span>
                  <span style={{ color: C.accent1, fontWeight: 700 }}>{autoProgress}/20</span>
                </div>
                <div style={{ height: 5, background: C.dim, borderRadius: 3 }}>
                  <div style={{ height: '100%', borderRadius: 3, transition: 'width .3s',
                    width: `${(autoProgress / 20) * 100}%`,
                    background: `linear-gradient(90deg,${C.accent1},${C.accent2})` }} />
                </div>
              </div>
            )}

            {/* Result cards */}
            {current && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  {[
                    { label: 'Hungarian Algorithm', d: current.hungarian, color: C.accent1, tag: 'O(n³) — Globally Optimal'    },
                    { label: 'Greedy Algorithm',    d: current.greedy,    color: C.accent2, tag: 'O(n² log n) — Heuristic'     },
                  ].map(({ label, d, color, tag }) => (
                    <div key={label} style={{ background: C.card, borderRadius: 12, padding: 18,
                      border: `2px solid ${color}33` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between',
                        alignItems: 'start', marginBottom: 14 }}>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 15, color }}>{label}</div>
                          <div style={{ fontSize: 11, color: C.muted, marginTop: 1 }}>{tag}</div>
                        </div>
                        {current.winner === label.split(' ')[0] && (
                          <span style={{ background: `${C.accent3}33`, color: C.accent3,
                            fontSize: 10, fontWeight: 700, padding: '2px 9px', borderRadius: 20 }}>
                            ✓ WINS
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        {[['Total Cost', `$${d.total_cost.toLocaleString()}`],
                          ['Time',       `${d.time_ms.toFixed(2)} ms`]].map(([k, v]) => (
                          <div key={k} style={{ background: C.surface, borderRadius: 9, padding: 12 }}>
                            <div style={{ fontSize: 10, color: C.muted }}>{k}</div>
                            <div style={{ fontSize: 20, fontWeight: 800, color,
                              fontFamily: "'Space Mono',monospace" }}>{v}</div>
                          </div>
                        ))}
                      </div>
                      <div style={{ marginTop: 10, background: C.surface, borderRadius: 9, padding: 10 }}>
                        <div style={{ fontSize: 10, color: C.muted, marginBottom: 5 }}>
                          Sample assignments (first 5)
                        </div>
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          {Object.entries(d.assignment).slice(0, 5).map(([e, t]) => (
                            <span key={e} style={{ background: `${color}22`, color,
                              fontSize: 10, padding: '2px 7px', borderRadius: 5,
                              fontFamily: "'Space Mono',monospace" }}>
                              E{e}→T{t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick stats row */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
                  {[
                    { l: 'Round',          v: `#${current.round_number}`, c: C.accent1 },
                    { l: 'N (Tasks)',       v: current.n,                  c: C.text    },
                    { l: 'Greedy Overhead',v: `${current.cost_diff_percent > 0 ? '+' : ''}${current.cost_diff_percent}%`, c: current.cost_diff_percent > 0 ? C.warn : C.accent3 },
                    { l: 'Winner',         v: current.winner,             c: C.accent3 },
                  ].map(({ l, v, c }) => (
                    <div key={l} style={{ background: C.card, border: `1px solid ${C.border}`,
                      borderRadius: 10, padding: '13px 16px' }}>
                      <div style={{ fontSize: 10, color: C.muted, letterSpacing: 1 }}>{l}</div>
                      <div style={{ fontSize: 20, fontWeight: 800, color: c,
                        fontFamily: "'Space Mono',monospace" }}>{v}</div>
                    </div>
                  ))}
                </div>

                {/* Matrix preview */}
                <div style={{ background: C.card, border: `1px solid ${C.border}`,
                  borderRadius: 12, padding: 18 }}>
                  <div style={{ fontWeight: 700, marginBottom: 10, color: C.accent1, fontSize: 13 }}>
                    Cost Matrix Preview — 5×5 sample of {current.n}×{current.n} matrix
                  </div>
                  <MatrixPreview matrix={current.sample_matrix} />
                </div>
              </>
            )}

            {!current && (
              <div style={{ background: C.card, border: `1px solid ${C.border}`,
                borderRadius: 12, padding: 60, textAlign: 'center', color: C.muted }}>
                <div style={{ fontSize: 52, marginBottom: 12 }}>⚙</div>
                <div style={{ fontSize: 17, fontWeight: 700, color: C.text, marginBottom: 8 }}>
                  Ready to Play
                </div>
                <div style={{ fontSize: 12 }}>
                  Enter a task count (50–100) or leave blank for random, then click Play Round.
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════ ANALYSIS TAB ══════════════════════════════ */}
        {tab === 'analysis' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(155px,1fr))', gap: 12 }}>
              <MetricCard label="Rounds"          value={rounds.length}                                     color={C.accent1} spark={hTimes} />
              <MetricCard label="Avg Hungarian"   value={`${avgH.toFixed(2)}ms`}                            color={C.accent1} />
              <MetricCard label="Avg Greedy"      value={`${avgG.toFixed(2)}ms`}                            color={C.accent2} />
              <MetricCard label="Hungarian Wins"  value={rounds.filter(r => r.winner === 'Hungarian').length} color={C.accent3} />
              <MetricCard label="Avg Cost Diff"   value={rounds.length ? `+${(rounds.reduce((s,r)=>s+r.cost_diff_percent,0)/rounds.length).toFixed(1)}%` : '—'} color={C.warn} />
            </div>

            {/* Complexity cards */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {[
                { name: 'Hungarian Algorithm', complexity: 'O(n³)', space: 'O(n²)', color: C.accent1,
                  pts: ['Row reduction: subtract row minimum → O(n²)','Column reduction: subtract col minimum → O(n²)','Cover zeros with minimum number of lines','Augment uncovered zeros iteratively','Read assignment from final starred zeros','Guarantees globally optimal solution'] },
                { name: 'Greedy Algorithm',    complexity: 'O(n² log n)', space: 'O(n²)', color: C.accent2,
                  pts: ['Generate all n² (cost, employee, task) triples','Sort ascending by cost → O(n² log n)','Greedily assign if both are free → O(n²)','Uses hash sets for O(1) membership tests','Fast heuristic — not always globally optimal','Typically 1–15% above Hungarian cost'] },
              ].map(a => (
                <div key={a.name} style={{ background: C.card, border: `1px solid ${a.color}44`,
                  borderRadius: 12, padding: 18 }}>
                  <div style={{ fontWeight: 800, fontSize: 15, color: a.color, marginBottom: 8 }}>{a.name}</div>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                    <span style={{ background: `${a.color}22`, color: a.color,
                      padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>
                      ⏱ {a.complexity}
                    </span>
                    <span style={{ background: C.dim, color: C.muted,
                      padding: '3px 10px', borderRadius: 20, fontSize: 12 }}>
                      💾 {a.space}
                    </span>
                  </div>
                  <ul style={{ margin: 0, padding: '0 0 0 16px', display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {a.pts.map((p, i) => <li key={i} style={{ fontSize: 12, color: C.text, lineHeight: 1.6 }}>{p}</li>)}
                  </ul>
                </div>
              ))}
            </div>

            {/* Comparison table */}
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 18 }}>
              <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 14 }}>Side-by-Side Comparison</div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ background: C.dim }}>
                    {['Criterion', 'Hungarian', 'Greedy'].map((h, i) => (
                      <th key={i} style={{ padding: '9px 12px', textAlign: 'left', borderBottom: `1px solid ${C.border}`,
                        color: i === 0 ? C.muted : i === 1 ? C.accent1 : C.accent2 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['Optimality',       'Global Optimal ✓',       'Heuristic (near-optimal)'],
                    ['Time Complexity',  'O(n³)',                   'O(n² log n)'],
                    ['Space Complexity', 'O(n²)',                   'O(n²)'],
                    ['Implementation',  'Complex (Munkres)',        'Simple (sort + scan)'],
                    ['Speed (n=100)',    'Slower',                  'Faster'],
                    ['Cost Quality',    'Always minimum',           'May be 1–15 % higher'],
                    ['Best For',        'Exact answer required',    'Speed / scale matters'],
                    ['Data Structures', '2D arrays + bool matrices','Sorted pairs + hash sets'],
                  ].map(([c, h, g], i) => (
                    <tr key={i} style={{ background: i % 2 ? C.surface : 'transparent' }}>
                      <td style={{ padding: '8px 12px', color: C.muted }}>{c}</td>
                      <td style={{ padding: '8px 12px', color: C.accent1, fontFamily: "'Space Mono',monospace", fontSize: 11 }}>{h}</td>
                      <td style={{ padding: '8px 12px', color: C.accent2, fontFamily: "'Space Mono',monospace", fontSize: 11 }}>{g}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* History table */}
            {rounds.length > 0 && (
              <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 18 }}>
                <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 12 }}>
                  Round History ({rounds.length} rounds)
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, fontFamily: "'Space Mono',monospace" }}>
                    <thead>
                      <tr style={{ background: C.dim }}>
                        {['Round','N','H Cost ($)','H Time (ms)','G Cost ($)','G Time (ms)','Diff %','Winner'].map((h, i) => (
                          <th key={i} style={{ padding: '7px 10px', textAlign: 'right',
                            color: C.muted, borderBottom: `1px solid ${C.border}`, whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rounds.map((r, i) => (
                        <tr key={i} style={{ background: i % 2 ? C.surface : 'transparent' }}>
                          <td style={{ padding: '6px 10px', textAlign: 'right', color: C.accent1 }}>#{r.round_number}</td>
                          <td style={{ padding: '6px 10px', textAlign: 'right' }}>{r.n}</td>
                          <td style={{ padding: '6px 10px', textAlign: 'right', color: C.accent1 }}>{r.hungarian.total_cost.toLocaleString()}</td>
                          <td style={{ padding: '6px 10px', textAlign: 'right', color: C.accent1 }}>{r.hungarian.time_ms.toFixed(3)}</td>
                          <td style={{ padding: '6px 10px', textAlign: 'right', color: C.accent2 }}>{r.greedy.total_cost.toLocaleString()}</td>
                          <td style={{ padding: '6px 10px', textAlign: 'right', color: C.accent2 }}>{r.greedy.time_ms.toFixed(3)}</td>
                          <td style={{ padding: '6px 10px', textAlign: 'right', color: r.cost_diff_percent > 5 ? C.warn : C.accent3 }}>
                            {r.cost_diff_percent > 0 ? '+' : ''}{r.cost_diff_percent}%
                          </td>
                          <td style={{ padding: '6px 10px', textAlign: 'right', color: C.accent3, fontWeight: 700 }}>{r.winner}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════ CHART TAB ══════════════════════════════════ */}
        {tab === 'chart' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 22 }}>
              <div style={{ fontWeight: 800, fontSize: 17, marginBottom: 4 }}>
                Algorithm Execution Time per Round
              </div>
              <div style={{ fontSize: 12, color: C.muted, marginBottom: 18 }}>
                Milliseconds per algorithm across game rounds (max 20 shown)
              </div>
              <TimeChart rounds={rounds} />
            </div>

            {rounds.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                {[[C.accent1, 'Hungarian O(n³)', hTimes], [C.accent2, 'Greedy O(n² log n)', gTimes]].map(([color, name, times]) => (
                  <div key={name} style={{ background: C.card, border: `1px solid ${color}44`, borderRadius: 12, padding: 18 }}>
                    <div style={{ color, fontWeight: 700, marginBottom: 12, fontSize: 13 }}>{name} — Time Stats</div>
                    {[
                      ['Minimum', Math.min(...times).toFixed(3) + ' ms'],
                      ['Maximum', Math.max(...times).toFixed(3) + ' ms'],
                      ['Average', avg(times).toFixed(3) + ' ms'],
                      ['Rounds',  times.length],
                    ].map(([k, v]) => (
                      <div key={k} style={{ display: 'flex', justifyContent: 'space-between',
                        padding: '6px 0', borderBottom: `1px solid ${C.border}`, fontSize: 12 }}>
                        <span style={{ color: C.muted }}>{k}</span>
                        <span style={{ color, fontFamily: "'Space Mono',monospace" }}>{v}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════ UNIT TESTS TAB ════════════════════════════ */}
        {tab === 'tests' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between',
                alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 17 }}>Unit Test Suite — 10 Tests</div>
                  <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
                    Correctness, edge cases, performance, and constraint validation
                  </div>
                </div>
                <button
                  onClick={() => { setTestLoading(true); setTimeout(() => { setTestResults(runAllTests()); setTestLoading(false); }, 200); }}
                  disabled={testLoading}
                  style={{ padding: '9px 22px', borderRadius: 8, border: 'none', cursor: 'pointer',
                    background: `linear-gradient(135deg,${C.accent3},#059669)`,
                    color: '#fff', fontWeight: 700 }}>
                  {testLoading ? 'Running…' : '🧪 Run All Tests'}
                </button>
              </div>

              {testResults && (
                <>
                  <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
                    <span style={{ background: `${C.accent3}22`, color: C.accent3,
                      padding: '5px 14px', borderRadius: 20, fontWeight: 700, fontSize: 13 }}>
                      {testResults.passed}/{testResults.total} PASSED
                    </span>
                    {testResults.failed > 0 && (
                      <span style={{ background: `${C.danger}22`, color: C.danger,
                        padding: '5px 14px', borderRadius: 20, fontWeight: 700, fontSize: 13 }}>
                        {testResults.failed} FAILED
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    {testResults.results.map((r, i) => (
                      <div key={i} style={{
                        display: 'flex', alignItems: 'start', gap: 10,
                        background:  r.status === 'PASS' ? `${C.accent3}10` : `${C.danger}10`,
                        border: `1px solid ${r.status === 'PASS' ? C.accent3 + '33' : C.danger + '33'}`,
                        borderRadius: 9, padding: '10px 14px',
                      }}>
                        <span style={{ fontSize: 16, flexShrink: 0 }}>
                          {r.status === 'PASS' ? '✅' : '❌'}
                        </span>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: 12,
                            color: r.status === 'PASS' ? C.accent3 : C.danger }}>{r.test}</div>
                          {r.error && (
                            <div style={{ fontSize: 11, color: C.danger, marginTop: 3,
                              fontFamily: "'Space Mono',monospace" }}>{r.error}</div>
                          )}
                        </div>
                        <span style={{ fontSize: 10, fontWeight: 700, alignSelf: 'center',
                          color: r.status === 'PASS' ? C.accent3 : C.danger }}>{r.status}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {!testResults && (
                <div style={{ textAlign: 'center', padding: 32, color: C.muted }}>
                  <div style={{ fontSize: 36, marginBottom: 8 }}>🧪</div>
                  <div style={{ fontSize: 13 }}>Click "Run All Tests" to execute all 10 unit tests</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══════════════════════ INFO TAB ══════════════════════════════════ */}
        {tab === 'info' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ background: C.card, border: `1px solid ${C.accent1}44`, borderRadius: 12, padding: 22 }}>
              <div style={{ fontWeight: 800, fontSize: 17, color: C.accent1, marginBottom: 16 }}>
                Program Logic & Architecture
              </div>
              {[
                { t: 'Problem Statement',
                  b: 'N employees must each be assigned exactly one unique task. The cost of assigning employee i to task j is cost[i][j] (random $20–$200 per round). Objective: minimise the total assignment cost.' },
                { t: 'Hungarian Algorithm Steps',
                  b: '1. Row reduction — subtract row minimum from each element\n2. Column reduction — subtract column minimum from each element\n3. Star zeros — greedily mark independent zeros\n4. Cover all columns containing a starred zero\n5. If covered columns = n → optimal (read starred zeros)\n6. Find uncovered zero, prime it; augment path; repeat\nTime: O(n³) | Always globally optimal' },
                { t: 'Greedy Algorithm Steps',
                  b: '1. Enumerate all n² (cost, employee, task) triples — O(n²)\n2. Sort ascending by cost — O(n² log n)\n3. Iterate: if employee i AND task j are both free → assign\n4. Stop when all n employees assigned\nTime: O(n² log n) | Heuristic — 1–15% above optimal' },
                { t: 'Data Structures Used',
                  b: '• 2D integer array (cost matrix): O(n²) space, O(1) access\n• 2D bool arrays (starred / primed zeros): O(n²)\n• 1D bool arrays (row/col cover): O(n)\n• Array of triples (greedy): O(n²), sorted in O(n² log n)\n• Hash Sets (assigned tracking): O(1) amortised lookup' },
                { t: 'MySQL Schema (game_rounds)',
                  b: 'id, round_number, n, cost_matrix JSON,\nhungarian_assignment JSON, hungarian_cost FLOAT, hungarian_time_ms FLOAT,\ngreedy_assignment JSON, greedy_cost FLOAT, greedy_time_ms FLOAT,\nplayed_at TIMESTAMP' },
                { t: 'Backend Setup',
                  b: 'cd backend\npip install -r requirements.txt\npython main.py          # starts on http://localhost:8000\n\n# Or run tests directly:\npython tests.py' },
              ].map(({ t, b }) => (
                <div key={t} style={{ marginBottom: 14, borderLeft: `3px solid ${C.accent1}`, paddingLeft: 14 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, color: C.accent1, marginBottom: 5 }}>{t}</div>
                  <div style={{ fontSize: 12, color: C.text, lineHeight: 1.8, whiteSpace: 'pre-line',
                    fontFamily: t.includes('Step') || t.includes('Schema') || t.includes('Backend') || t.includes('Data')
                      ? "'Space Mono',monospace" : 'inherit' }}>
                    {b}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}