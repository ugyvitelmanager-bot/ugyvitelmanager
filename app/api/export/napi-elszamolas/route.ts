import { NextRequest, NextResponse } from 'next/server'
import type ExcelJS from 'exceljs'
import { createClient } from '@/lib/supabase/server'
import { buildAccountingWorkbook, EXPORT_COLUMNS, type ExportRow } from '@/modules/daily/lib/exportWorkbook'

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const from = searchParams.get('from')
  const to   = searchParams.get('to')

  if (!from || !to) {
    return NextResponse.json({ error: 'from és to paraméter szükséges (YYYY-MM-DD)' }, { status: 400 })
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: rows, error } = await (supabase.from('daily_closings') as any)
    .select(EXPORT_COLUMNS)
    .gte('date', from)
    .lte('date', to)
    .order('date', { ascending: true })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const wb = buildAccountingWorkbook((rows as ExportRow[]) || [], from, to)

  // ------------------------------------------------------------
  // Válasz
  // ------------------------------------------------------------
  let buffer: ExcelJS.Buffer
  try {
    buffer = await wb.xlsx.writeBuffer()
  } catch {
    return NextResponse.json({ error: 'Export sikertelen' }, { status: 500 })
  }

  const filename = `konyvelesi_export_${from}_${to}.xlsx`

  return new NextResponse(new Uint8Array(buffer as unknown as ArrayBuffer), {
    headers: {
      'Content-Type':        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
