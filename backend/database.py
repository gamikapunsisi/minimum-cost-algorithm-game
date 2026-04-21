"""
Database Module — Minimum Cost Assignment Game
===============================================
Handles persistence of game rounds to MySQL.
Includes an in-memory fallback if MySQL is unavailable.
"""

import json
import datetime
from typing import Optional

try:
    import mysql.connector
    from mysql.connector import Error
except ImportError:
    mysql = None

# ── Configuration ─────────────────────────────────────────────────────────────
DB_CONFIG = {
    "host":     "localhost",
    "user":     "root",
    "password": "",         # Default for local XAMPP/WAMP
    "database": "minimum_cost_game"
}

# ── In-Memory Fallback ────────────────────────────────────────────────────────
_memory_db: list[dict] = []

def init_database() -> bool:
    """
    Creates the database and table if they don't exist.
    Returns True if MySQL is ready, False otherwise.
    """
    if mysql is None:
        return False

    try:
        # 1. Connect without database to create it
        conn = mysql.connector.connect(
            host=DB_CONFIG["host"],
            user=DB_CONFIG["user"],
            password=DB_CONFIG["password"]
        )
        cursor = conn.cursor()
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS {DB_CONFIG['database']}")
        conn.close()

        # 2. Connect to the specific database
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        # 3. Create table
        # We store assignments as JSON strings
        table_sql = """
        CREATE TABLE IF NOT EXISTS game_rounds (
            id INT AUTO_INCREMENT PRIMARY KEY,
            round_number INT,
            n INT,
            hungarian_cost FLOAT,
            hungarian_time_ms FLOAT,
            greedy_cost FLOAT,
            greedy_time_ms FLOAT,
            played_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """
        cursor.execute(table_sql)
        conn.close()
        return True
    except Exception as e:
        print(f"[DB] Could not initialize MySQL: {e}")
        return False

def save_round(
    round_number: int,
    n: int,
    cost_matrix: list[list[int]],
    h_assignment: dict,
    h_cost: float,
    h_time_ms: float,
    g_assignment: dict,
    g_cost: float,
    g_time_ms: float
) -> bool:
    """Saves a round. Returns True if saved to MySQL, False if saved to memory."""
    
    record = {
        "round_number":   round_number,
        "n":              n,
        "hungarian_cost": h_cost,
        "hungarian_time_ms": h_time_ms,
        "greedy_cost":    g_cost,
        "greedy_time_ms": g_time_ms,
        "played_at":      datetime.datetime.now().isoformat()
    }

    # Attempt MySQL save
    if mysql:
        try:
            conn = mysql.connector.connect(**DB_CONFIG)
            cursor = conn.cursor()
            sql = """
            INSERT INTO game_rounds (round_number, n, hungarian_cost, hungarian_time_ms, greedy_cost, greedy_time_ms)
            VALUES (%s, %s, %s, %s, %s, %s)
            """
            cursor.execute(sql, (round_number, n, h_cost, h_time_ms, g_cost, g_time_ms))
            conn.commit()
            conn.close()
            return True
        except Exception as e:
            print(f"[DB] MySQL Save Error: {e}")

    # Fallback to memory
    _memory_db.append(record)
    return False

def fetch_history(limit: int = 100) -> list[dict]:
    """Fetches past rounds."""
    if mysql:
        try:
            conn = mysql.connector.connect(**DB_CONFIG)
            cursor = conn.cursor(dictionary=True)
            cursor.execute("SELECT * FROM game_rounds ORDER BY played_at DESC LIMIT %s", (limit,))
            rows = cursor.fetchall()
            conn.close()
            return rows
        except:
            pass
    
    return sorted(_memory_db, key=lambda x: x["played_at"], reverse=True)[:limit]

def fetch_stats() -> Optional[dict]:
    """Aggregates stats."""
    history = fetch_history()
    if not history:
        return None
    
    count = len(history)
    avg_h_time = sum(r["hungarian_time_ms"] for r in history) / count
    avg_g_time = sum(r["greedy_time_ms"] for r in history) / count
    h_wins = sum(1 for r in history if r["hungarian_cost"] <= r["greedy_cost"])
    
    return {
        "total_rounds": count,
        "avg_hungarian_time_ms": round(avg_h_time, 4),
        "avg_greedy_time_ms":    round(avg_g_time, 4),
        "hungarian_wins":        h_wins,
        "greedy_wins":           count - h_wins
    }
