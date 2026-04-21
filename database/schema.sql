-- ═══════════════════════════════════════════════════════════════════════════
-- Minimum Cost Assignment Game — MySQL Schema
-- ═══════════════════════════════════════════════════════════════════════════
-- Run this file to manually create the database and table:
--   mysql -u root -p < schema.sql
-- (The FastAPI app also auto-runs init_database() on startup.)
-- ═══════════════════════════════════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS minimum_cost_game
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE minimum_cost_game;

CREATE TABLE IF NOT EXISTS game_rounds (
    -- Primary key
    id                      INT             NOT NULL AUTO_INCREMENT,

    -- Game metadata
    round_number            INT             NOT NULL COMMENT 'Sequential round counter',
    n                       INT             NOT NULL COMMENT 'Matrix size (50–100)',

    -- Full cost matrix stored as JSON  (n × n)
    cost_matrix             JSON            NOT NULL,

    -- Hungarian Algorithm results
    hungarian_assignment    JSON            NOT NULL COMMENT '{employee: task, ...}',
    hungarian_cost          FLOAT           NOT NULL COMMENT 'Total assignment cost ($)',
    hungarian_time_ms       FLOAT           NOT NULL COMMENT 'Execution time in milliseconds',

    -- Greedy Algorithm results
    greedy_assignment       JSON            NOT NULL COMMENT '{employee: task, ...}',
    greedy_cost             FLOAT           NOT NULL COMMENT 'Total assignment cost ($)',
    greedy_time_ms          FLOAT           NOT NULL COMMENT 'Execution time in milliseconds',

    -- Timestamp
    played_at               TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Stores every game round result';

-- ── Useful views for reporting ────────────────────────────────────────────────
CREATE OR REPLACE VIEW v_round_summary AS
SELECT
    id,
    round_number,
    n,
    ROUND(hungarian_cost,  2)  AS hungarian_cost,
    ROUND(hungarian_time_ms,4) AS hungarian_time_ms,
    ROUND(greedy_cost,     2)  AS greedy_cost,
    ROUND(greedy_time_ms,  4)  AS greedy_time_ms,
    ROUND(((greedy_cost - hungarian_cost) / hungarian_cost) * 100, 2)
                               AS cost_diff_pct,
    IF(hungarian_cost <= greedy_cost, 'Hungarian', 'Greedy')
                               AS winner,
    played_at
FROM game_rounds
ORDER BY id DESC;

-- ── Sample queries ────────────────────────────────────────────────────────────
-- SELECT * FROM v_round_summary LIMIT 20;
-- SELECT AVG(hungarian_time_ms), AVG(greedy_time_ms) FROM game_rounds;
-- SELECT COUNT(*), MIN(n), MAX(n) FROM game_rounds;