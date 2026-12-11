import { NextRequest, NextResponse } from 'next/server'
import ExcelJS from 'exceljs'
import { createClient } from '@/lib/supabase/server'
import {
  REQUIRED_COLUMNS, headerMap, invoiceKey, markDuplicates, parseInvoiceSheet,
} from '@/modules/purchases/lib/invoiceImport'
import { findExistingInvoiceKeys } from '@/modules/purchases/lib/existingInvoices'


export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const form = await request.formData()
  const file = form.get('file') as File | null
  if (!file) return NextResponse.json({ error: 'Nincs fájl csatolva.' }, { status: 400 })

  const wb = new ExcelJS.Workbook()
  try {
    await wb.xlsx.load(await file.arrayBuffer())
  } catch (err) {
    const isParseError = err instanceof Error && (
      err.message.includes('zip') || err.message.includes('corrupt') || err.message.includes('Invalid')
    )
    return NextResponse.json(
      { error: isParseError ? 'Érvénytelen fájlformátum' : 'Export sikertelen' },
      { status: isParseError ? 400 : 500 },
    )
  }

  const ws = wb.worksheets[0]
  if (!ws) return NextResponse.json({ error: 'A fájlban nincs munkalap.' }, { status: 400 })

  const hdr = headerMap(ws)
  const missing = REQUIRED_COLUMNS.filter(h => !hdr[h])
  if (missing.length > 0) {
    return NextResponse.json({ error: `Hiányzó oszlopok: ${missing.join(', ')}` }, { status: 422 })
  }

  const { rows: parsed, cancellations } = parseInvoiceSheet(ws)

  let existing: Set<string>
  try {
    existing = await findExistingInvoiceKeys(supabase, [
      ...parsed.map((r) => r.invoiceNumber),
      ...cancellations.map((c) => c.invoiceNumber),
    ])
  } catch {
    return NextResponse.json({ error: 'A meglévő számlák ellenőrzése nem sikerült. Próbáld újra.' }, { status: 500 })
  }

  const rows = markDuplicates(parsed, existing)
  // Sztornózott, de korábban már feltöltött számlák: ezeket kézzel kell törölni
  const cancelledUploaded = cancellations.filter((c) =>
    existing.has(invoiceKey(c.supplierName, c.invoiceNumber)))

  return NextResponse.json({ rows, total: rows.length, cancelledUploaded })
}
