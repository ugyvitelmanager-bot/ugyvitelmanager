-- Házipénztár egyenleg nézet: a záróállás minden lekérdezéskor a napi adatokból
-- számolódik, nem tárolt másolatból. Egység: fillér (egész forintra kerekítve).
-- Egy sor minden napra, amelyen van napi zárás VAGY készpénzes vásárlás.
-- security_invoker: a táblák RLS szabályai érvényesek (csak admin lát adatot).
-- Kézzel futtatandó a Supabase SQL Editorban.

CREATE OR REPLACE VIEW public.daily_cash_balance
WITH (security_invoker = true) AS
WITH movements AS (
  SELECT
    c.date,
      round((c.halas_pg_cash::bigint + c.bufe_pg_cash + c.reg_pg_cash) / 100.0)
    + round(c.member_loan / 100.0)
    - round(c.petty_cash_movement / 100.0)
    - COALESCE((
        SELECT sum(round(e.amount / 100.0))
        FROM public.daily_closing_expenses e
        WHERE e.daily_closing_id = c.id
      ), 0) AS ft
  FROM public.daily_closings c
  UNION ALL
  SELECT p.date, -round(COALESCE(p.gross_amount, p.total_net, 0) / 100.0)
  FROM public.purchases p
  WHERE p.payment_method = 'cash'
),
daily AS (
  SELECT date, sum(ft) AS ft FROM movements GROUP BY date
)
SELECT
  date,
  (sum(ft) OVER (ORDER BY date) * 100)::bigint AS closing_balance
FROM daily;

REVOKE ALL ON public.daily_cash_balance FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.daily_cash_balance TO authenticated;
