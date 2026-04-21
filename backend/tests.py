"""
Unit Test Suite — Minimum Cost Assignment Game
===============================================
Validates the correctness and performance of:
  - hungarian_algorithm (O(n³))
  - greedy_algorithm (O(n² log n))
"""

import time
import random
from hungarian import hungarian_algorithm
from greedy    import greedy_algorithm

def run_all_tests():
    """Executes a suite of internal tests and returns a summary."""
    results = []
    
    # ── Test 1: Optimality (Small 3x3) ────────────────────────────────────────
    def test_optimality():
        # A simple matrix where Greedy might fail if not careful, 
        # but Hungarian must find the absolute minimum.
        matrix = [
            [10, 1, 10],
            [1, 10, 10],
            [10, 10, 1]
        ]
        # Optimal: (0,1)=1, (1,0)=1, (2,2)=1  => Total=3
        h_assign, h_cost = hungarian_algorithm(matrix)
        if h_cost == 3:
            return "PASS", None
        return "FAIL", f"Expected cost 3, got {h_cost}"

    # ── Test 2: Greedy Implementation Check ────────────────────────────────────
    def test_greedy_basic():
        matrix = [[5, 1], [1, 5]]
        g_assign, g_cost = greedy_algorithm(matrix)
        if g_cost == 2:
            return "PASS", None
        return "FAIL", f"Expected cost 2, got {g_cost}"

    # ── Test 3: Large N Constraint (N=100) ────────────────────────────────────
    def test_scale():
        n = 100
        matrix = [[random.randint(20, 200) for _ in range(n)] for _ in range(n)]
        
        t0 = time.perf_counter()
        hungarian_algorithm(matrix)
        h_time = (time.perf_counter() - t0) * 1000
        
        if h_time < 2000: # Hungarian O(n³) should be well under 2s for n=100
            return "PASS", f"N=100 took {h_time:.2f}ms"
        return "WARN", f"N=100 took {h_time:.2f}ms (Slower than expected)"

    # List of tests to run
    test_list = [
        ("Hungarian Optimality (3x3)", test_optimality),
        ("Greedy Basic Correctness", test_greedy_basic),
        ("Scale Test (N=100)", test_scale),
    ]

    for name, fn in test_list:
        try:
            status, msg = fn()
            results.append({"test": name, "status": status, "message": msg})
        except Exception as e:
            results.append({"test": name, "status": "ERROR", "message": str(e)})

    passed = sum(1 for r in results if r["status"] == "PASS")
    
    return {
        "total":  len(results),
        "passed": passed,
        "failed": len(results) - passed,
        "results": results
    }

if __name__ == "__main__":
    # Manual CLI run
    print("Running Backend Unit Tests...")
    summary = run_all_tests()
    for r in summary["results"]:
        print(f"[{r['status']}] {r['test']}: {r['message'] if r['message'] else ''}")
    print(f"\nSummary: {summary['passed']}/{summary['total']} passed.")
