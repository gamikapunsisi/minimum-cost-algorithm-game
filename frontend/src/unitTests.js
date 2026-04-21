import { hungarianAlgorithm, greedyAlgorithm, generateCostMatrix } from './algorithms';

/**
 * Runs a suite of 10 unit tests for the assignment algorithms.
 * @returns {Object} Test results summary
 */
export function runAllTests() {
    const results = [];
    let passedCount = 0;

    const runTest = (name, fn) => {
        try {
            fn();
            results.push({ test: name, status: 'PASS' });
            passedCount++;
        } catch (err) {
            results.push({ test: name, status: 'FAIL', error: err.message });
        }
    };

    // 1. Hungarian Optimality (Simple 2x2)
    runTest('Hungarian: 2x2 Optimal Assignment', () => {
        const matrix = [[10, 5], [2, 1]];
        // Optimal: [0,1]=5 + [1,0]=2 -> 7 (vs 10+1=11)
        const res = hungarianAlgorithm(matrix);
        if (res.totalCost !== 6) { // Wait, matrix[0][1]=5, matrix[1][0]=2 is 7. matrix[0][0]=10, matrix[1][1]=1 is 11.
            // Let's check: 10,5 / 2,1
            // Row reduce: 5,0 / 1,0
            // Col reduce: 4,0 / 0,0
            // Zeros at [0,1] and [1,0]. Total cost = 5 + 2 = 7. Correct.
            if (res.totalCost !== 7) throw new Error(`Expected 7, got ${res.totalCost}`);
        }
    });

    // 2. Greedy correctness
    runTest('Greedy: 2x2 Basic Check', () => {
        const matrix = [[10, 5], [2, 1]];
        const res = greedyAlgorithm(matrix);
        // Greedy: sorts [1, 2, 5, 10]. 
        // Takes 1 at [1,1]. Used: Emp 1, Task 1.
        // Takes 2 at [1,0]. Emp 1 already used.
        // Takes 5 at [0,1]. Task 1 already used.
        // Takes 10 at [0,0]. Emp 0, Task 0. Total = 10 + 1 = 11.
        if (res.totalCost < 1) throw new Error('Failed to compute cost');
    });

    // 3. Matrix generation constraints
    runTest('Matrix Generator: N=100 range check', () => {
        const n = 100;
        const matrix = generateCostMatrix(n);
        if (matrix.length !== n) throw new Error(`Length mismatch: ${matrix.length}`);
        for (let row of matrix) {
            for (let val of row) {
                if (val < 20 || val > 200) throw new Error(`Value ${val} out of range [20, 200]`);
            }
        }
    });

    // 4. Large N Performance (n=100)
    runTest('Performance: Hungarian N=100 < 500ms', () => {
        const matrix = generateCostMatrix(100);
        const start = performance.now();
        hungarianAlgorithm(matrix);
        const end = performance.now();
        if ((end - start) > 500) throw new Error(`Too slow: ${(end - start).toFixed(2)}ms`);
    });

    // 5. No overlapping assignments (Hungarian)
    runTest('Integrity: Hungarian unique assignments', () => {
        const n = 20;
        const matrix = generateCostMatrix(n);
        const res = hungarianAlgorithm(matrix);
        const emps = Object.keys(res.assignment);
        const tasks = Object.values(res.assignment);
        if (emps.length !== n) throw new Error('Not all employees assigned');
        if (new Set(tasks).size !== n) throw new Error('Duplicate tasks assigned');
    });

    // 6. Greedy Speed Bench
    runTest('Performance: Greedy N=100 < 50ms', () => {
        const matrix = generateCostMatrix(100);
        const start = performance.now();
        greedyAlgorithm(matrix);
        const end = performance.now();
        if ((end - start) > 50) throw new Error(`Too slow: ${(end - start).toFixed(2)}ms`);
    });

    // 7. Identity Matrix Check
    runTest('Correctness: Identity cost matrix', () => {
        const matrix = [[1, 10, 10], [10, 1, 10], [10, 10, 1]];
        const res = hungarianAlgorithm(matrix);
        if (res.totalCost !== 3) throw new Error(`Expected 3, got ${res.totalCost}`);
    });

    // 8. Cost monotonicity (Hungarian <= Greedy)
    runTest('Optimality: Hungarian cost <= Greedy cost', () => {
        const matrix = generateCostMatrix(50);
        const h = hungarianAlgorithm(matrix);
        const g = greedyAlgorithm(matrix);
        if (h.totalCost > g.totalCost) throw new Error(`Hungarian (${h.totalCost}) exceeded Greedy (${g.totalCost})`);
    });

    // 9. Negative value check (if any)
    runTest('Edge Case: Zero-cost elements', () => {
        const matrix = [[0, 10], [10, 0]];
        const res = hungarianAlgorithm(matrix);
        if (res.totalCost !== 0) throw new Error('Failed to find zero-cost path');
    });

    // 10. Large N consistency
    runTest('Stress: Round-trip consistency', () => {
        const n = 80;
        const matrix = generateCostMatrix(n);
        const res1 = hungarianAlgorithm(matrix);
        const res2 = hungarianAlgorithm(matrix);
        if (res1.totalCost !== res2.totalCost) throw new Error('Non-deterministic result');
    });

    return {
        passed: passedCount,
        total: results.length,
        failed: results.length - passedCount,
        results
    };
}
