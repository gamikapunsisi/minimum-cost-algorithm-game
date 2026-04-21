"""
FastAPI Backend — Minimum Cost Assignment Game
===============================================
Exposes REST endpoints consumed by the React frontend.

Endpoints
---------
GET  /health         Health check + DB status
POST /play           Run one game round (Hungarian + Greedy) and save to DB
GET  /history        Fetch past rounds from DB
GET  /stats          Aggregate statistics from DB
POST /test           Run all unit tests and return results

Start:
    uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

import random
import time
import json

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional

from hungarian import hungarian_algorithm
from greedy    import greedy_algorithm
from database  import init_database, save_round, fetch_history, fetch_stats
from tests     import run_all_tests


# ── App setup ─────────────────────────────────────────────────────────────────
app = FastAPI(
    title       = "Minimum Cost Assignment Game API",
    description = "Hungarian vs Greedy Assignment Algorithms",
    version     = "1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins  = ["*"],
    allow_methods  = ["*"],
    allow_headers  = ["*"],
)


# ── Startup ───────────────────────────────────────────────────────────────────
@app.on_event("startup")
async def on_startup():
    ok = init_database()
    status = "connected" if ok else "unavailable (running in-memory mode)"
    print(f"[STARTUP] Database: {status}")


# ── Request / Response models ─────────────────────────────────────────────────
class PlayRequest(BaseModel):
    n: Optional[int] = Field(
        default=None,
        ge=50, le=100,
        description="Number of tasks / employees. Omit for random 50–100."
    )
    round_number: int = Field(default=1, ge=1)


class TestRequest(BaseModel):
    filter: Optional[str] = Field(
        default="all",
        description="'all' | 'hungarian' | 'greedy'"
    )


# ── Routes ────────────────────────────────────────────────────────────────────
@app.get("/health", tags=["Meta"])
def health_check():
    db_ok = init_database()
    return {
        "status": "ok",
        "database": "connected" if db_ok else "unavailable",
    }


@app.post("/play", tags=["Game"])
def play_round(req: PlayRequest):
    """
    Run one game round:
      1. Generate random N×N cost matrix (costs $20–$200)
      2. Run Hungarian Algorithm   → measure time
      3. Run Greedy Algorithm      → measure time
      4. Persist results to MySQL
      5. Return full result payload to frontend
    """
    # Determine N
    n = req.n if req.n else random.randint(50, 100)

    # Generate cost matrix  O(n²)
    cost_matrix = [
        [random.randint(20, 200) for _ in range(n)]
        for _ in range(n)
    ]

    # ── Hungarian ──────────────────────────────────────────────────────────
    t0 = time.perf_counter()
    h_assignment, h_cost = hungarian_algorithm(cost_matrix)
    hungarian_time_ms    = (time.perf_counter() - t0) * 1000

    # ── Greedy ────────────────────────────────────────────────────────────
    t0 = time.perf_counter()
    g_assignment, g_cost = greedy_algorithm(cost_matrix)
    greedy_time_ms       = (time.perf_counter() - t0) * 1000

    # ── Persist to DB ─────────────────────────────────────────────────────
    db_saved = save_round(
        round_number  = req.round_number,
        n             = n,
        cost_matrix   = cost_matrix,
        h_assignment  = h_assignment,
        h_cost        = h_cost,
        h_time_ms     = hungarian_time_ms,
        g_assignment  = g_assignment,
        g_cost        = g_cost,
        g_time_ms     = greedy_time_ms,
    )

    # ── Build response ────────────────────────────────────────────────────
    cost_diff_pct = ((g_cost - h_cost) / h_cost) * 100 if h_cost else 0

    return {
        "round_number": req.round_number,
        "n": n,
        "sample_matrix": [row[:5] for row in cost_matrix[:5]],   # 5×5 preview
        "hungarian": {
            "assignment":  {str(k): v for k, v in list(h_assignment.items())[:10]},
            "total_cost":  round(h_cost, 2),
            "time_ms":     round(hungarian_time_ms, 4),
        },
        "greedy": {
            "assignment":  {str(k): v for k, v in list(g_assignment.items())[:10]},
            "total_cost":  round(g_cost, 2),
            "time_ms":     round(greedy_time_ms, 4),
        },
        "cost_diff_percent": round(cost_diff_pct, 2),
        "winner":            "Hungarian" if h_cost <= g_cost else "Greedy",
        "db_saved":          db_saved,
    }


@app.get("/history", tags=["Database"])
def get_history(limit: int = 100):
    """Return the most recent game rounds stored in MySQL."""
    rounds = fetch_history(limit=limit)
    return {"rounds": rounds, "count": len(rounds)}


@app.get("/stats", tags=["Database"])
def get_stats():
    """Return aggregate statistics from all stored rounds."""
    stats = fetch_stats()
    if not stats:
        return {"error": "No data or DB unavailable"}
    return stats


@app.post("/test", tags=["Testing"])
def run_tests(req: TestRequest):
    """
    Execute the unit test suite and return pass / fail results.
    Filter by 'all', 'hungarian', or 'greedy'.
    """
    summary = run_all_tests()

    # Optional filter
    if req.filter and req.filter != "all":
        keyword = req.filter.lower()
        summary["results"] = [
            r for r in summary["results"]
            if keyword in r["test"].lower()
        ]
        summary["total"]  = len(summary["results"])
        summary["passed"] = sum(1 for r in summary["results"] if r["status"] == "PASS")
        summary["failed"] = summary["total"] - summary["passed"]

    return summary