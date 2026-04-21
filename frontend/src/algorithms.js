/**
 * algorithms.js
 * =============
 * Browser-side implementations of both assignment algorithms.
 * Used when the Python backend is unavailable (standalone / offline mode).
 *
 * These are direct JavaScript ports of the Python modules:
 *   backend/hungarian.py  →  hungarianAlgorithm()
 *   backend/greedy.py     →  greedyAlgorithm()
 */

// ─── Hungarian Algorithm ─────────────────────────────────────────────────────
/**
 * Solves the Assignment Problem optimally using the Munkres method.
 *
 * Time  : O(n³)
 * Space : O(n²)
 *
 * @param {number[][]} costMatrix  n×n integer matrix
 * @returns {{ assignment: Object, totalCost: number }}
 */
export function hungarianAlgorithm(costMatrix) {
    const n   = costMatrix.length;
    const mat = costMatrix.map(row => [...row]);   // deep copy
  
    // Step 1 — Row reduction
    for (let i = 0; i < n; i++) {
      const m = Math.min(...mat[i]);
      mat[i]  = mat[i].map(v => v - m);
    }
  
    // Step 2 — Column reduction
    for (let j = 0; j < n; j++) {
      const m = Math.min(...mat.map(r => r[j]));
      for (let i = 0; i < n; i++) mat[i][j] -= m;
    }
  
    // Auxiliary arrays
    const starred  = Array.from({ length: n }, () => Array(n).fill(false));
    const primed   = Array.from({ length: n }, () => Array(n).fill(false));
    let   rowCover = Array(n).fill(false);
    let   colCover = Array(n).fill(false);
  
    // Step 3 — Star zeros
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (mat[i][j] === 0 && !rowCover[i] && !colCover[j]) {
          starred[i][j] = true;
          rowCover[i]   = true;
          colCover[j]   = true;
        }
      }
    }
    rowCover = Array(n).fill(false);
    colCover = Array(n).fill(false);
  
    // Helpers
    const coverStarredCols = () => {
      colCover.fill(false);
      for (let j = 0; j < n; j++)
        if (starred.some(r => r[j])) colCover[j] = true;
      return colCover.filter(Boolean).length;
    };
  
    const findUncoveredZero = () => {
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++)
          if (mat[i][j] === 0 && !rowCover[i] && !colCover[j]) return [i, j];
      return [-1, -1];
    };
  
    const findStarredInRow = r => { for (let j = 0; j < n; j++) if (starred[r][j]) return j; return -1; };
    const findStarredInCol = c => { for (let i = 0; i < n; i++) if (starred[i][c]) return i; return -1; };
    const findPrimedInRow  = r => { for (let j = 0; j < n; j++) if (primed[r][j])  return j; return -1; };
  
    const augmentMin = () => {
      let mn = Infinity;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++)
          if (!rowCover[i] && !colCover[j]) mn = Math.min(mn, mat[i][j]);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          if (rowCover[i])  mat[i][j] += mn;
          if (!colCover[j]) mat[i][j] -= mn;
        }
    };
  
    // Main loop
    for (let iter = 0; iter < 1000; iter++) {
      if (coverStarredCols() === n) break;
  
      let foundPath = false;
      while (!foundPath) {
        const [r, c] = findUncoveredZero();
        if (r === -1) { augmentMin(); break; }
  
        primed[r][c] = true;
        const sc = findStarredInRow(r);
  
        if (sc === -1) {
          // Build augmenting path
          const path = [[r, c]];
          while (true) {
            const sr = findStarredInCol(path[path.length - 1][1]);
            if (sr === -1) break;
            path.push([sr, path[path.length - 1][1]]);
            const pc = findPrimedInRow(sr);
            path.push([sr, pc]);
          }
          for (const [pi, pj] of path) starred[pi][pj] = !starred[pi][pj];
          for (let i = 0; i < n; i++) primed[i].fill(false);
          rowCover = Array(n).fill(false);
          colCover = Array(n).fill(false);
          foundPath = true;
        } else {
          rowCover[r]  = true;
          colCover[sc] = false;
        }
      }
    }
  
    // Extract assignment
    const assignment = {};
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        if (starred[i][j]) { assignment[i] = j; break; }
  
    const totalCost = Object.keys(assignment)
      .reduce((s, i) => s + costMatrix[i][assignment[i]], 0);
  
    return { assignment, totalCost };
  }
  
  
  // ─── Greedy Algorithm ────────────────────────────────────────────────────────
  /**
   * Heuristic assignment: sort all pairs by cost, assign greedily.
   *
   * Time  : O(n² log n)
   * Space : O(n²)
   *
   * @param {number[][]} costMatrix  n×n integer matrix
   * @returns {{ assignment: Object, totalCost: number }}
   */
  export function greedyAlgorithm(costMatrix) {
    const n = costMatrix.length;
  
    // Step 1 — Build all n² (cost, employee, task) triples
    const pairs = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        pairs.push([costMatrix[i][j], i, j]);
  
    // Step 2 — Sort ascending by cost
    pairs.sort((a, b) => a[0] - b[0]);
  
    // Step 3 — Greedy scan
    const usedEmps  = new Set();
    const usedTasks = new Set();
    const assignment = {};
  
    for (const [, e, t] of pairs) {
      if (!usedEmps.has(e) && !usedTasks.has(t)) {
        assignment[e] = t;
        usedEmps.add(e);
        usedTasks.add(t);
      }
      if (Object.keys(assignment).length === n) break;
    }
  
    const totalCost = Object.keys(assignment)
      .reduce((s, i) => s + costMatrix[i][assignment[i]], 0);
  
    return { assignment, totalCost };
  }
  
  
  // ─── Matrix generator ─────────────────────────────────────────────────────────
  /**
   * Generate a random n×n cost matrix with values in [$20, $200].
   * @param {number} n
   * @returns {number[][]}
   */
  export function generateCostMatrix(n) {
    return Array.from({ length: n }, () =>
      Array.from({ length: n }, () => Math.floor(Math.random() * 181) + 20)
    );
  }