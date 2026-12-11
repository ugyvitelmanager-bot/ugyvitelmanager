// ============================================================
// Pénztárgép-váltás — egyetlen helyen a dátumhatár és az oszloplogika
// Régi gépek (halas_* / bufe_*) a váltás előtt, az új gép (reg_*) attól kezdve.
// Nincs import más modulokból, nincs mellékhatás
// ============================================================

/** Az új pénztárgép első napja (YYYY-MM-DD) */
export const REGISTER_CUTOVER_DATE = '2026-11-17'

export const NEW_REGISTER = {
  name: 'PÉNZTÁRGÉP',
  ap: 'A23414543',
} as const

export function isNewRegisterDate(date: string): boolean {
  // YYYY-MM-DD string összehasonlítás — időzónától független
  return date >= REGISTER_CUTOVER_DATE
}

/** Minden bevételi oszlop — egy literálban, hogy a Supabase select típusos maradjon */
export const REVENUE_COLUMNS =
  'halas_27, halas_18, halas_5, halas_am, bufe_27, bufe_18, bufe_5, bufe_am, reg_27, reg_18, reg_5, reg_am, reg_tam, reg_atk' as const

const HALAS_REVENUE = ['halas_27', 'halas_18', 'halas_5', 'halas_am'] as const
const BUFE_REVENUE  = ['bufe_27', 'bufe_18', 'bufe_5', 'bufe_am'] as const
const NEW_REVENUE   = ['reg_27', 'reg_18', 'reg_5', 'reg_am', 'reg_tam', 'reg_atk'] as const

const LEGACY_FIELDS = [
  ...HALAS_REVENUE, ...BUFE_REVENUE,
  'halas_pg_cash', 'halas_pg_card', 'halas_terminal_card',
  'bufe_pg_cash', 'bufe_pg_card', 'bufe_terminal_card',
] as const

const NEW_FIELDS = [
  ...NEW_REVENUE, 'reg_pg_cash', 'reg_pg_card', 'reg_terminal_card',
] as const

type AmountRow<K extends string> = Partial<Record<K, number | null>>

function sum<K extends string>(row: AmountRow<K>, keys: readonly K[]): number {
  return keys.reduce((total, key) => total + (row[key] || 0), 0)
}

// Az összegek a bemenet egységében jönnek vissza (DB sorból fillér, form state-ből Ft)

export function halasRevenue(row: AmountRow<(typeof HALAS_REVENUE)[number]>): number {
  return sum(row, HALAS_REVENUE)
}

export function bufeRevenue(row: AmountRow<(typeof BUFE_REVENUE)[number]>): number {
  return sum(row, BUFE_REVENUE)
}

export function newRegisterRevenue(row: AmountRow<(typeof NEW_REVENUE)[number]>): number {
  return sum(row, NEW_REVENUE)
}

export function totalRevenue(
  row: AmountRow<(typeof HALAS_REVENUE | typeof BUFE_REVENUE | typeof NEW_REVENUE)[number]>
): number {
  return halasRevenue(row) + bufeRevenue(row) + newRegisterRevenue(row)
}

/** Van-e bármilyen adat a régi gépek mezőiben */
export function hasLegacyRegisterData(row: AmountRow<(typeof LEGACY_FIELDS)[number]>): boolean {
  return LEGACY_FIELDS.some((key) => !!row[key])
}

/** Van-e bármilyen adat az új gép mezőiben */
export function hasNewRegisterData(row: AmountRow<(typeof NEW_FIELDS)[number]>): boolean {
  return NEW_FIELDS.some((key) => !!row[key])
}
