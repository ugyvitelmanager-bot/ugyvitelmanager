-- Új pénztárgép E gyűjtője a könyvelőnek külön: TAM és ÁTK. Egység: fillér.
-- Kézzel futtatandó a Supabase SQL Editorban.

ALTER TABLE daily_closings
  ADD COLUMN IF NOT EXISTS reg_tam bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reg_atk bigint NOT NULL DEFAULT 0;
