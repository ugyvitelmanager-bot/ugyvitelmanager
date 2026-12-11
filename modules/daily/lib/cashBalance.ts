// ============================================================
// Házipénztár egyenleg — a daily_cash_balance nézetből
// ============================================================

import type { createClient } from '@/lib/supabase/server'

type Client = Awaited<ReturnType<typeof createClient>>

/** A megadott nap előtti utolsó záróállás Ft-ban (0, ha nincs korábbi mozgás) */
export async function getOpeningCashBalance(supabase: Client, date: string): Promise<number> {
  const { data, error } = await supabase.from('daily_cash_balance')
    .select('closing_balance')
    .lt('date', date)
    .order('date', { ascending: false })
    .limit(1)
    .maybeSingle()

  // Hibánál ne mutassunk hamis 0 egyenleget
  if (error) throw error
  return Math.round((data?.closing_balance ?? 0) / 100)
}

/** A megadott napig bezárólag érvényes egyenleg Ft-ban */
export async function getCashBalanceAsOf(supabase: Client, date: string): Promise<number> {
  const { data, error } = await supabase.from('daily_cash_balance')
    .select('closing_balance')
    .lte('date', date)
    .order('date', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw error
  return Math.round((data?.closing_balance ?? 0) / 100)
}
