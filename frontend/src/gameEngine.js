import { hungarianAlgorithm, greedyAlgorithm, generateCostMatrix } from './algorithms';

/**
 * Runs a single round of the assignment game.
 * First attempts to use the FastAPI backend (which records results in MySQL).
 * Falls back to local browser-side execution if the backend is down.
 * 
 * @param {number|null} n - Number of tasks (50-100).
 * @param {number} roundNumber - Sequence number for the round.
 * @returns {Promise<Object>} Result object for App state
 */
export async function playRound(n, roundNumber) {
    // ── Attempt Backend Call ──────────────────────────────────────────────────
    try {
        const response = await fetch('http://localhost:8000/play', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ n: n, round_number: roundNumber })
        });

        if (response.ok) {
            const data = await response.json();
            console.log("[ENGINE] Backend success:", data);
            return data;
        }
    } catch (err) {
        console.warn("[ENGINE] Backend unreachable, falling back to local:", err.message);
    }

    // ── Local Fallback (Browser-side only, no DB) ─────────────────────────────
    const finalN = n || Math.floor(Math.random() * 51) + 50;
    const matrix = generateCostMatrix(finalN);
    
    const hStart = performance.now();
    const hRes = hungarianAlgorithm(matrix);
    const hTime = performance.now() - hStart;
    
    const gStart = performance.now();
    const gRes = greedyAlgorithm(matrix);
    const gTime = performance.now() - gStart;
    
    const diffPercent = hRes.totalCost > 0 
        ? ((gRes.totalCost - hRes.totalCost) / hRes.totalCost * 100).toFixed(2)
        : 0;
        
    return {
        round_number: roundNumber,
        n: finalN,
        hungarian: {
            total_cost: hRes.totalCost,
            time_ms: hTime,
            assignment: hRes.assignment
        },
        greedy: {
            total_cost: gRes.totalCost,
            time_ms: gTime,
            assignment: gRes.assignment
        },
        winner: hRes.totalCost <= gRes.totalCost ? 'Hungarian' : 'Greedy',
        cost_diff_percent: parseFloat(diffPercent),
        sample_matrix: matrix.slice(0, 5).map(row => row.slice(0, 5)),
        backend: false
    };
}

// Keep the old name for backward compatibility during transition if needed
export const runRoundLocally = playRound;
