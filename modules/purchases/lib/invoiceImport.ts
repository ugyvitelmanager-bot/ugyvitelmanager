// ============================================================
// Számlalista (xlsx) beolvasása — sztornó és duplikátum felismerés
// Pure: nincs Supabase / Next függőség
// ============================================================

import type ExcelJS from 'exceljs'

export type ImportPaymentMethod = 'cash' | 'bank_transfer' | 'card'

export interface ParsedInvoiceRow {
  invoiceNumber: string
  supplierName: string
  performanceDate: string   // purchases.date is based on this
  invoiceDate: string
  dueDate: string
  netAmount: number         // Ft (rounded)
  vatAmount: number         // Ft (rounded)
  grossAmount: number       // Ft (rounded)
  paymentMethod: ImportPaymentMethod
  paymentMethodRaw: string  // original value for warning display
  isUnknownPayment: boolean
  isCancelled: boolean      // a fájl szerint sztornózták
  isDuplicate: boolean      // már fent van, vagy a fájlban másodszor szerepel
}

export interface Cancellation {
  supplierName: string
  invoiceNumber: string     // a sztornózott eredeti
  stornoNumber: string
}

export const REQUIRED_COLUMNS = ['Számlaszám', 'Kiállító', 'Teljesítés', 'Kelt', 'Fiz.határidő', 'Nettó', 'Áfa', 'Bruttó', 'Fiz.mód', 'Típus']

const ACCEPTED_TYPES = ['Számla', 'Elektronikus számla', 'Helyesbítő számla', 'Elektronikus helyesbítő számla']

/** Egy számlát a szállító + számlaszám azonosít */
export function invoiceKey(supplierName: string, invoiceNumber: string): string {
  return `${supplierName.trim().toLowerCase()}|${invoiceNumber.trim().toLowerCase()}`
}

export function headerMap(ws: ExcelJS.Worksheet): Record<string, number> {
  const hdr: Record<string, number> = {}
  ws.getRow(1).eachCell((cell, col) => { hdr[String(cell.value).trim()] = col })
  return hdr
}

function isoDate(val: unknown): string {
  if (!val) return ''
  if (val instanceof Date) return val.toISOString().split('T')[0]
  if (typeof val === 'string' && val.includes('T')) return val.split('T')[0]
  return String(val).slice(0, 10)
}

function mapPayment(raw: string): { method: ImportPaymentMethod; isUnknown: boolean } {
  const s = (raw ?? '').toLowerCase()
  if (s.includes('készpénz') || s === 'kp') return { method: 'cash', isUnknown: false }
  if (s.includes('átutalás') || s.includes('utalás')) return { method: 'bank_transfer', isUnknown: false }
  if (s.includes('bankkártya') || s.includes('kártya') || s.includes('card')) return { method: 'card', isUnknown: false }
  // ismeretlen, egyéb → bank_transfer, jelöljük
  return { method: 'bank_transfer', isUnknown: true }
}

export function parseInvoiceSheet(ws: ExcelJS.Worksheet): {
  rows: ParsedInvoiceRow[]
  cancellations: Cancellation[]
} {
  const hdr = headerMap(ws)
  const text = (row: ExcelJS.Row, column: string) =>
    hdr[column] ? String(row.getCell(hdr[column]).value ?? '').trim() : ''
  const num = (row: ExcelJS.Row, column: string) => Math.round(Number(row.getCell(hdr[column]).value) || 0)

  const rows: ParsedInvoiceRow[] = []
  const cancellations: Cancellation[] = []
  const stornoKeys = new Set<string>()   // a sztornó számlák saját száma
  const linked: string[] = []            // soronként a Kapcs.számlaszám

  ws.eachRow((row, rn) => {
    if (rn === 1) return

    const type = text(row, 'Típus')
    const supplierName = text(row, 'Kiállító')
    if (!supplierName) return  // összesítő sorok

    const invoiceNumber = text(row, 'Számlaszám')

    if (/sztornó/i.test(type)) {
      stornoKeys.add(invoiceKey(supplierName, invoiceNumber))
      for (const original of text(row, 'Hiv.számlaszám').split(/[,;]/).map((s) => s.trim()).filter(Boolean)) {
        cancellations.push({ supplierName, invoiceNumber: original, stornoNumber: invoiceNumber })
      }
      return
    }
    if (!ACCEPTED_TYPES.includes(type)) return

    const grossAmount = num(row, 'Bruttó')
    if (grossAmount === 0) return  // Pontosan 0: kihagyás; negatív (helyesbítő) OK

    const paymentMethodRaw = text(row, 'Fiz.mód')
    const { method, isUnknown } = mapPayment(paymentMethodRaw)

    linked.push(text(row, 'Kapcs.számlaszám'))
    rows.push({
      invoiceNumber,
      supplierName,
      performanceDate: isoDate(row.getCell(hdr['Teljesítés']).value),
      invoiceDate:     isoDate(row.getCell(hdr['Kelt']).value),
      dueDate:         isoDate(row.getCell(hdr['Fiz.határidő']).value),
      netAmount:       num(row, 'Nettó'),
      vatAmount:       num(row, 'Áfa'),
      grossAmount,
      paymentMethod:    method,
      paymentMethodRaw,
      isUnknownPayment: isUnknown,
      isCancelled:      false,
      isDuplicate:      false,
    })
  })

  // A sztornó sor a fájlban az eredeti előtt is állhat, ezért utólag jelölünk
  const cancelledKeys = new Set(cancellations.map((c) => invoiceKey(c.supplierName, c.invoiceNumber)))
  rows.forEach((r, i) => {
    r.isCancelled =
      (!!r.invoiceNumber && cancelledKeys.has(invoiceKey(r.supplierName, r.invoiceNumber))) ||
      (!!linked[i] && stornoKeys.has(invoiceKey(r.supplierName, linked[i])))
  })

  return { rows, cancellations }
}

/** Duplikátum jelölés: már az adatbázisban van, vagy a listában másodszor fordul elő */
export function markDuplicates(rows: ParsedInvoiceRow[], existingKeys: Set<string>): ParsedInvoiceRow[] {
  const seen = new Set(existingKeys)
  return rows.map((r) => {
    if (!r.invoiceNumber) return r
    const key = invoiceKey(r.supplierName, r.invoiceNumber)
    const isDuplicate = seen.has(key)
    seen.add(key)
    return { ...r, isDuplicate }
  })
}
