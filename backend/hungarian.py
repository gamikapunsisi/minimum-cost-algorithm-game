"""
Hungarian Algorithm (Munkres / Kuhn-Munkres Method)
====================================================
Solves the Assignment Problem optimally.

Time Complexity  : O(n³)
Space Complexity : O(n²)

Steps:
  1. Row Reduction   – subtract row minimum from each row
  2. Column Reduction– subtract column minimum from each column
  3. Star zeros      – greedily mark independent zeros
  4. Cover columns that contain a starred zero
  5. If covered count == n → DONE (read assignment from starred zeros)
  6. Prime uncovered zeros; augment the path; repeat from step 4
"""


def hungarian_algorithm(cost_matrix: list[list[int]]) -> tuple[dict, float]:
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

    # Work on a deep copy so we don't mutate the original
    mat = [row[:] for row in cost_matrix]

    # ── Step 1 : Row Reduction ────────────────────────────────────────────────
    for i in range(n):
        row_min = min(mat[i])
        mat[i] = [v - row_min for v in mat[i]]

    # ── Step 2 : Column Reduction ─────────────────────────────────────────────
    for j in range(n):
        col_min = min(mat[i][j] for i in range(n))
        for i in range(n):
            mat[i][j] -= col_min

    # ── Auxiliary structures ──────────────────────────────────────────────────
    starred = [[False] * n for _ in range(n)]   # starred zeros
    primed  = [[False] * n for _ in range(n)]   # primed zeros
    row_cover = [False] * n
    col_cover = [False] * n

    # ── Step 3 : Star independent zeros ──────────────────────────────────────
    for i in range(n):
        for j in range(n):
            if mat[i][j] == 0 and not row_cover[i] and not col_cover[j]:
                starred[i][j] = True
                row_cover[i]  = True
                col_cover[j]  = True

    # Reset covers after initial starring
    row_cover = [False] * n
    col_cover = [False] * n

    # ── Helper functions ──────────────────────────────────────────────────────
    def cover_starred_cols() -> int:
        for j in range(n):
            col_cover[j] = any(starred[i][j] for i in range(n))
        return sum(col_cover)

    def find_uncovered_zero():
        for i in range(n):
            for j in range(n):
                if mat[i][j] == 0 and not row_cover[i] and not col_cover[j]:
                    return i, j
        return -1, -1

    def find_starred_in_row(row):
        for j in range(n):
            if starred[row][j]:
                return j
        return -1

    def find_starred_in_col(col):
        for i in range(n):
            if starred[i][col]:
                return i
        return -1

    def find_primed_in_row(row):
        for j in range(n):
            if primed[row][j]:
                return j
        return -1

    def augment_min():
        """Subtract min uncovered value; add to doubly-covered."""
        min_val = float('inf')
        for i in range(n):
            for j in range(n):
                if not row_cover[i] and not col_cover[j]:
                    min_val = min(min_val, mat[i][j])
        for i in range(n):
            for j in range(n):
                if row_cover[i]:
                    mat[i][j] += min_val
                if not col_cover[j]:
                    mat[i][j] -= min_val

    # ── Main loop ─────────────────────────────────────────────────────────────
    iterations = 0
    while iterations < 1000:
        iterations += 1
        if cover_starred_cols() == n:
            break                           # Optimal assignment found

        # Prime uncovered zeros
        while True:
            r, c = find_uncovered_zero()
            if r == -1:
                augment_min()               # No uncovered zero → augment
                break

            primed[r][c] = True
            sc = find_starred_in_row(r)

            if sc == -1:
                # Build augmenting path and flip starred / non-starred
                path = [(r, c)]
                while True:
                    sr = find_starred_in_col(path[-1][1])
                    if sr == -1:
                        break
                    path.append((sr, path[-1][1]))
                    pc = find_primed_in_row(sr)
                    path.append((sr, pc))

                for (pi, pj) in path:
                    starred[pi][pj] = not starred[pi][pj]

                # Reset primes and covers
                for i in range(n):
                    for j in range(n):
                        primed[i][j] = False
                row_cover = [False] * n
                col_cover = [False] * n
                break
            else:
                row_cover[r]  = True
                col_cover[sc] = False

    # ── Extract assignment from starred zeros ─────────────────────────────────
    assignment: dict[int, int] = {}
    for i in range(n):
        for j in range(n):
            if starred[i][j]:
                assignment[i] = j
                break

    total_cost = sum(cost_matrix[i][assignment[i]] for i in range(n))
    return assignment, total_cost