// DB rekord → form state konverzió (pure helper, nem server action)
import type { DailyClosingFormData } from '../types'
import { EMPTY_FORM_DATA } from './calculations'

function fillerToFt(filler: number): number {
  return Math.round(filler / 100)
}

export function dbToFormData(closing: any): DailyClosingFormData {
  if (!closing) return EMPTY_FORM_DATA

  const expenses = ((closing.daily_closing_expenses as any[]) || [])
    .sort((a: any, b: any) => a.sort_order - b.sort_order)
    .map((e: any, i: number) => ({
      id: e.id as string,
      amount: fillerToFt(e.amount || 0),
      note: e.note || '',
      sort_order: i,
    }))

  return {
    halas_27:            fillerToFt(closing.halas_27 || 0),
    halas_18:            fillerToFt(closing.halas_18 || 0),
    halas_5:             fillerToFt(closing.halas_5  || 0),
    halas_am:            fillerToFt(closing.halas_am || 0),
    halas_pg_cash:       fillerToFt(closing.halas_pg_cash || 0),
    halas_pg_card:       fillerToFt(closing.halas_pg_card || 0),
    halas_terminal_card: fillerToFt(closing.halas_terminal_card || 0),
    bufe_27:             fillerToFt(closing.bufe_27  || 0),
    bufe_18:             fillerToFt(closing.bufe_18  || 0),
    bufe_5:              fillerToFt(closing.bufe_5   || 0),
    bufe_am:             fillerToFt(closing.bufe_am  || 0),
    bufe_pg_cash:        fillerToFt(closing.bufe_pg_cash || 0),
    bufe_pg_card:        fillerToFt(closing.bufe_pg_card || 0),
    bufe_terminal_card:  fillerToFt(closing.bufe_terminal_card || 0),
    reg_27:              fillerToFt(closing.reg_27 || 0),
    reg_18:              fillerToFt(closing.reg_18 || 0),
    reg_5:               fillerToFt(closing.reg_5  || 0),
    reg_am:              fillerToFt(closing.reg_am || 0),
    reg_tam:             fillerToFt(closing.reg_tam || 0),
    reg_atk:             fillerToFt(closing.reg_atk || 0),
    reg_pg_cash:         fillerToFt(closing.reg_pg_cash || 0),
    reg_pg_card:         fillerToFt(closing.reg_pg_card || 0),
    reg_terminal_card:   fillerToFt(closing.reg_terminal_card || 0),
    member_loan:         fillerToFt(closing.member_loan || 0),
    member_loan_note:    closing.member_loan_note || '',
    petty_cash_movement: fillerToFt(closing.petty_cash_movement || 0),
    petty_cash_note:     closing.petty_cash_note || '',
    notes:               closing.notes || '',
    expenses,
  }
}
