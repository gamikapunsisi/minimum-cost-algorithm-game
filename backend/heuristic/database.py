"""
Database Module — MySQL Connection & CRUD Operations
=====================================================
Handles all interaction with the `minimum_cost_game` MySQL database.

Table: game_rounds
------------------
id                  INT AUTO_INCREMENT PRIMARY KEY
round_number        INT
n                   INT
cost_matrix         JSON
hungarian_assignment JSON
hungarian_cost      FLOAT
hungarian_time_ms   FLOAT
greedy_assignment   JSON
greedy_cost         FLOAT
greedy_time_ms      FLOAT
played_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP
"""

import json
import mysql.connector
from mysql.connector import Error

# ── Connection config — update credentials as needed ─────────────────────────
DB_CONFIG = {
    "host":     "localhost",
    "port":     3306,
    "user":     "root",
    "password": "",          # ← change to your MySQL root password
    "database": "minimum_cost_game",
    "autocommit": False,
}


# ── Connection factory ────────────────────────────────────────────────────────
def get_connection():
    """Return a live MySQL connection, or None on failure."""
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        return conn
    except Error as e:
        print(f"[DB] Connection error: {e}")
        return None


# ── Schema initialisation ─────────────────────────────────────────────────────
def init_database() -> bool:
    """
    Create the database and the game_rounds table if they don't exist.
    Returns True on success, False on error.
    """
    try:
        # Connect without specifying a database first
        base_cfg = {k: v for k, v in DB_CONFIG.items() if k != "database"}
        conn = mysql.connector.connect(**base_cfg)
        cur  = conn.cursor()

        cur.execute("CREATE DATABASE IF NOT EXISTS minimum_cost_game "
                    "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
        cur.execute("USE minimum_cost_game")

        cur.execute("""
            CREATE TABLE IF NOT EXISTS game_rounds (
                id                   INT          AUTO_INCREMENT PRIMARY KEY,
                round_number         INT          NOT NULL,
                n                    INT          NOT NULL,
                cost_matrix          JSON         NOT NULL,
                hungarian_assignment JSON         NOT NULL,
                hungarian_cost       FLOAT        NOT NULL,
                hungarian_time_ms    FLOAT        NOT NULL,
                greedy_assignment    JSON         NOT NULL,
                greedy_cost          FLOAT        NOT NULL,
                greedy_time_ms       FLOAT        NOT NULL,
                played_at            TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        """)

        conn.commit()
        cur.close()
        conn.close()
        return True

    except Error as e:
        print(f"[DB] Init error: {e}")
        return False


# ── Insert a game round ───────────────────────────────────────────────────────
def save_round(
    round_number:    int,
    n:               int,
    cost_matrix:     list,
    h_assignment:    dict,
    h_cost:          float,
    h_time_ms:       float,
    g_assignment:    dict,
    g_cost:          float,
    g_time_ms:       float,
) -> bool:
    """
    Persist one completed game round to the database.
    Returns True on success.
    """
    conn = get_connection()
    if not conn:
        return False

    try:
        cur = conn.cursor()
        cur.execute("""
            INSERT INTO game_rounds
                (round_number, n, cost_matrix,
                 hungarian_assignment, hungarian_cost, hungarian_time_ms,
                 greedy_assignment,    greedy_cost,    greedy_time_ms)
            VALUES
                (%s, %s, %s,
                 %s, %s, %s,
                 %s, %s, %s)
        """, (
            round_number,
            n,
            json.dumps(cost_matrix),
            json.dumps({str(k): v for k, v in h_assignment.items()}),
            h_cost,
            h_time_ms,
            json.dumps({str(k): v for k, v in g_assignment.items()}),
            g_cost,
            g_time_ms,
        ))
        conn.commit()
        cur.close()
        conn.close()
        return True

    except Error as e:
        print(f"[DB] Save error: {e}")
        return False


# ── Fetch history ─────────────────────────────────────────────────────────────
def fetch_history(limit: int = 100) -> list[dict]:
    """Return up to `limit` most-recent game rounds (without full matrices)."""
    conn = get_connection()
    if not conn:
        return []
    try:
        cur = conn.cursor(dictionary=True)
        cur.execute("""
            SELECT id, round_number, n,
                   hungarian_cost, hungarian_time_ms,
                   greedy_cost,    greedy_time_ms,
                   played_at
            FROM   game_rounds
            ORDER  BY id DESC
            LIMIT  %s
        """, (limit,))
        rows = cur.fetchall()
        cur.close()
        conn.close()
        for r in rows:
            r["played_at"] = str(r["played_at"])
        return rows
    except Error as e:
        print(f"[DB] Fetch error: {e}")
        return []


# ── Aggregate statistics ──────────────────────────────────────────────────────
def fetch_stats() -> dict:
    """Return aggregate statistics across all stored rounds."""
    conn = get_connection()
    if not conn:
        return {}
    try:
        cur = conn.cursor(dictionary=True)
        cur.execute("""
            SELECT
                COUNT(*)                AS total_rounds,
                AVG(n)                  AS avg_n,
                AVG(hungarian_time_ms)  AS avg_hungarian_ms,
                AVG(greedy_time_ms)     AS avg_greedy_ms,
                MIN(hungarian_time_ms)  AS min_hungarian_ms,
                MAX(hungarian_time_ms)  AS max_hungarian_ms,
                MIN(greedy_time_ms)     AS min_greedy_ms,
                MAX(greedy_time_ms)     AS max_greedy_ms,
                AVG(hungarian_cost)     AS avg_hungarian_cost,
                AVG(greedy_cost)        AS avg_greedy_cost
            FROM game_rounds
        """)
        row = cur.fetchone()
        cur.close()
        conn.close()
        return row or {}
    except Error as e:
        print(f"[DB] Stats error: {e}")
        return {}