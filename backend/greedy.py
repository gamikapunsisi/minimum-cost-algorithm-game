"""
Greedy Algorithm for Task Assignment
=====================================
A heuristic approach to the Assignment Problem.

Time Complexity  : O(n² log n)   — dominated by the sort of n² pairs
Space Complexity : O(n²)         — storing all (cost, employee, task) triples

Strategy:
  1. Enumerate ALL n² (cost, i, j) pairs
  2. Sort ascending by cost                 → O(n² log n)
  3. Iterate pairs; if employee i and task j
     are both unassigned → assign them      → O(n²) total with set lookups
  4. Stop when all n employees are assigned

Trade-off:
  - Much faster than Hungarian for large n
  - NOT guaranteed to be globally optimal
  - Practical overhead vs optimal: typically 1 – 15 %
"""


def greedy_algorithm(cost_matrix: list[list[int]]) -> tuple[dict, float]:
    """
    Parameters
    ----------
    cost_matrix : n×n list of lists (integers)

    Returns
    -------
    assignment : dict  {employee_index: task_index}
    total_cost : float
    """
    n = len(cost_matrix)

    # ── Step 1 : Build all n² (cost, employee, task) triples ─────────────────
    pairs: list[tuple[int, int, int]] = []
    for i in range(n):
        for j in range(n):
            pairs.append((cost_matrix[i][j], i, j))

    # ── Step 2 : Sort by cost (ascending) ────────────────────────────────────
    pairs.sort(key=lambda x: x[0])          # O(n² log n)

    # ── Step 3 : Greedy assignment ────────────────────────────────────────────
    assigned_employees: set[int] = set()    # O(1) lookup
    assigned_tasks: set[int]     = set()    # O(1) lookup
    assignment: dict[int, int]   = {}

    for cost_val, emp, task in pairs:
        if emp not in assigned_employees and task not in assigned_tasks:
            assignment[emp] = task
            assigned_employees.add(emp)
            assigned_tasks.add(task)

        if len(assignment) == n:
            break                           # All employees assigned

    # ── Step 4 : Compute total cost ───────────────────────────────────────────
    total_cost = sum(cost_matrix[i][assignment[i]] for i in range(n))
    return assignment, total_cost