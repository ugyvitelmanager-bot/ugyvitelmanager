// ============================================================
// Könyvelői xlsx felépítése nyers DB sorokból (fillér)
// Pure: nincs Supabase / Next függőség
// ============================================================

import ExcelJS from 'exceljs'
import {
  REGISTER_CUTOVER_DATE,
  isNewRegisterDate,
  halasRevenue,
  bufeRevenue,
  newRegisterRevenue,
  hasLegacyRegisterData,
  hasNewRegisterData,
} from './registers'

export const EXPORT_COLUMNS =
  'date, halas_27, halas_18, halas_5, halas_am, halas_pg_cash, halas_pg_card, halas_terminal_card, bufe_27, bufe_18, bufe_5, bufe_am, bufe_pg_cash, bufe_pg_card, bufe_terminal_card, reg_27, reg_18, reg_5, reg_am, reg_tam, reg_atk, reg_pg_cash, reg_pg_card, reg_terminal_card'

type AmountKey =
  | 'halas_27' | 'halas_18' | 'halas_5' | 'halas_am'
  | 'halas_pg_cash' | 'halas_pg_card' | 'halas_terminal_card'
  | 'bufe_27' | 'bufe_18' | 'bufe_5' | 'bufe_am'
  | 'bufe_pg_cash' | 'bufe_pg_card' | 'bufe_terminal_card'
  | 'reg_27' | 'reg_18' | 'reg_5' | 'reg_am' | 'reg_tam' | 'reg_atk'
  | 'reg_pg_cash' | 'reg_pg_card' | 'reg_terminal_card'

export type ExportRow = { date: string } & Partial<Record<AmountKey, number | null>>

interface Column {
  header: string
  value: (row: ExportRow) => number // Forint
}

const NUM_FMT = '#,##0'

function ft(filler: number | null | undefined): number {
  return Math.round((filler || 0) / 100)
}

const field = (header: string, key: AmountKey): Column => ({ header, value: (r) => ft(r[key]) })

function addSheet(
  wb: ExcelJS.Workbook,
  name: string,
  headerColor: string,
  columns: Column[],
  rows: ExportRow[],
  width: number,
) {
  const sheet = wb.addWorksheet(name)
  sheet.columns = [
    { header: 'Dátum', width: 14 },
    ...columns.map((c) => ({ header: c.header, width, style: { numFmt: NUM_FMT } })),
  ]

  const header = sheet.getRow(1)
  header.height = 20
  header.eachCell((cell) => {
    cell.style = {
      font: { bold: true, color: { argb: 'FFFFFFFF' } },
      alignment: { horizontal: 'center', vertical: 'middle' },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: headerColor } },
    }
  })

  for (const row of rows) sheet.addRow([row.date, ...columns.map((c) => c.value(row))])

  if (rows.length > 0) {
    const lastDataRow = rows.length + 1 // +1 mert a header az 1. sor
    const totals = sheet.addRow([
      'ÖSSZESEN',
      ...columns.map((_, i) => {
        const col = sheet.getColumn(i + 2).letter
        return { formula: `SUM(${col}2:${col}${lastDataRow})` }
      }),
    ])
    totals.eachCell((cell, colNum) => {
      cell.style = {
        font: { bold: true },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0FDF4' } },
        numFmt: colNum > 1 ? NUM_FMT : undefined,
      }
    })
  }

  sheet.eachRow((row, rn) => {
    if (rn === 1) return
    row.eachCell((cell, cn) => { if (cn > 1) cell.alignment = { horizontal: 'right' } })
  })
}

const EMERALD = 'FF059669'
const BLUE = 'FF2563EB'
const SLATE = 'FF334155'

/**
 * Csak régi időszak: 2 lap (halas + büfé). Csak új időszak: 2 lap (új gép).
 * Átnyúló időszak: mind a 4 + napi összesítő a teljes intervallumra.
 * Ha egy napon régi és új mezőben is van adat, mindkét helyen megjelenik.
 */
export function buildAccountingWorkbook(rows: ExportRow[], from: string, to: string): ExcelJS.Workbook {
  const legacyRows = rows.filter((r) => !isNewRegisterDate(r.date) || hasLegacyRegisterData(r))
  const newRows    = rows.filter((r) => isNewRegisterDate(r.date)  || hasNewRegisterData(r))

  const includeLegacy = from < REGISTER_CUTOVER_DATE || legacyRows.length > 0
  const includeNew    = isNewRegisterDate(to) || newRows.length > 0

  const wb = new ExcelJS.Workbook()
  wb.creator = 'Ügyvitel Manager'
  wb.created = new Date()

  if (includeLegacy) {
    // Halas 5% és Büfé 18% csak akkor kap oszlopot, ha az időszakban volt ilyen forgalom
    const hasHalas5 = legacyRows.some((r) => !!r.halas_5)
    const hasBufe18 = legacyRows.some((r) => !!r.bufe_18)

    addSheet(wb, 'Bevételek – ÁFA bontás', EMERALD, [
      field('Halas 27%', 'halas_27'),
      field('Halas 18%', 'halas_18'),
      ...(hasHalas5 ? [field('Halas 5%', 'halas_5')] : []),
      field('Halas ÁM', 'halas_am'),
      { header: 'Halas Össz', value: (r) => ft(halasRevenue(r)) },
      field('Büfé 27%', 'bufe_27'),
      ...(hasBufe18 ? [field('Büfé 18%', 'bufe_18')] : []),
      field('Büfé 5%', 'bufe_5'),
      field('Büfé ÁM', 'bufe_am'),
      { header: 'Büfé Össz', value: (r) => ft(bufeRevenue(r)) },
      { header: 'Napi Össz', value: (r) => ft(halasRevenue(r) + bufeRevenue(r)) },
    ], legacyRows, 15)

    // A *_pg_card / *_pg_cash a PG által rögzített forgalom
    addSheet(wb, 'Napi fizetési módok', BLUE, [
      field('Halas BK', 'halas_pg_card'),
      field('Büfé BK', 'bufe_pg_card'),
      { header: 'Össz BK', value: (r) => ft(r.halas_pg_card) + ft(r.bufe_pg_card) },
      field('Halas KP', 'halas_pg_cash'),
      field('Büfé KP', 'bufe_pg_cash'),
      { header: 'Össz KP', value: (r) => ft(r.halas_pg_cash) + ft(r.bufe_pg_cash) },
      { header: 'Össz bevétel', value: (r) => ft(halasRevenue(r) + bufeRevenue(r)) },
    ], legacyRows, 14)
  }

  if (includeNew) {
    addSheet(wb, 'Új PG – ÁFA bontás', EMERALD, [
      field('A: 5%', 'reg_5'),
      field('B: 18%', 'reg_18'),
      field('C: 27%', 'reg_27'),
      field('D: AJT', 'reg_am'),
      field('E: TAM', 'reg_tam'),
      field('E: ÁTK', 'reg_atk'),
      { header: 'Napi Össz', value: (r) => ft(newRegisterRevenue(r)) },
    ], newRows, 15)

    addSheet(wb, 'Új PG – fizetési módok', BLUE, [
      field('BK', 'reg_pg_card'),
      field('KP', 'reg_pg_cash'),
      { header: 'Össz bevétel', value: (r) => ft(newRegisterRevenue(r)) },
    ], newRows, 16)
  }

  if (includeLegacy && includeNew) {
    const rate = (header: string, keys: AmountKey[]): Column => ({
      header,
      value: (r) => keys.reduce((s, k) => s + ft(r[k]), 0),
    })
    addSheet(wb, 'Napi összesítő', SLATE, [
      rate('27%', ['halas_27', 'bufe_27', 'reg_27']),
      rate('18%', ['halas_18', 'bufe_18', 'reg_18']),
      rate('5%',  ['halas_5', 'bufe_5', 'reg_5']),
      rate('ÁM / AJT', ['halas_am', 'bufe_am', 'reg_am']),
      rate('TAM', ['reg_tam']),
      rate('ÁTK', ['reg_atk']),
      { header: 'Össz bevétel', value: (r) => ft(halasRevenue(r) + bufeRevenue(r) + newRegisterRevenue(r)) },
      rate('BK', ['halas_pg_card', 'bufe_pg_card', 'reg_pg_card']),
      rate('KP', ['halas_pg_cash', 'bufe_pg_cash', 'reg_pg_cash']),
    ], rows, 15)
  }

  return wb
}
