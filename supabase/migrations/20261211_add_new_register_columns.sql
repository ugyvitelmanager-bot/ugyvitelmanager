-- Új pénztárgép (AP A23414543) oszlopai — első nap: 2026-11-17.
-- A régi halas_* / bufe_* oszlopok változatlanok. Egység: fillér.
-- Kézzel futtatva a Supabase SQL Editorban.

ALTER TABLE daily_closings
  ADD COLUMN IF NOT EXISTS reg_27            bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reg_18            bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reg_5             bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reg_am            bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reg_pg_cash       bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reg_pg_card       bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reg_terminal_card bigint NOT NULL DEFAULT 0;
