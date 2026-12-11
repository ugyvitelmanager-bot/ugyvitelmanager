import { createClient } from '@/lib/supabase/server'
import { Receipt } from 'lucide-react'
import { VatAnalyticsTable } from '@/modules/vat/components/VatAnalyticsTable'
import { REVENUE_COLUMNS } from '@/modules/daily/lib/registers'

export const dynamic = 'force-dynamic'

export default async function AfaPage() {
  const supabase = await createClient()

  const [closingsRes, purchasesRes] = await Promise.all([
    // Összes végleges napi zárás — bevételi ÁFA számításhoz
    (supabase.from('daily_closings') as any)
      .select(`date, ${REVENUE_COLUMNS}`)
      .eq('status', 'final')
      .order('date', { ascending: true }),

    // Összes vásárlás ÁFA adata — teljesítés dátuma szerint
    (supabase.from('purchases') as any)
      .select('performance_date, vat_amount, net_amount')
      .not('performance_date', 'is', null)
      .order('performance_date', { ascending: true }),
  ])

  const closings = (closingsRes.data as any[]) || []
  const purchases = (purchasesRes.data as any[]) || []

  // ─── Bevételi ÁFA havi csoportosítás ───────────────────────────────────────
  // Visszaszámolás: bruttó összegekből ÁFA = bruttó - bruttó/1.xx
  type RevenueVatRow = {
    base27: number; vat27: number
    base18: number; vat18: number
    base5: number;  vat5: number
    baseAm: number
  }
  const revenueByMonth = new Map<string, RevenueVatRow>()

  for (const d of closings) {
    const month = (d.date as string).slice(0, 7)
    if (!revenueByMonth.has(month)) {
      revenueByMonth.set(month, { base27: 0, vat27: 0, base18: 0, vat18: 0, base5: 0, vat5: 0, baseAm: 0 })
    }
    const r = revenueByMonth.get(month)!
    const gross27Fil = (d.halas_27 || 0) + (d.bufe_27 || 0) + (d.reg_27 || 0)  // fillér
    const gross18Fil = (d.halas_18 || 0) + (d.bufe_18 || 0) + (d.reg_18 || 0)  // fillér
    const gross5Fil  = (d.halas_5  || 0) + (d.bufe_5  || 0) + (d.reg_5  || 0)  // fillér
    const grossAmFil = (d.halas_am || 0) + (d.bufe_am || 0) + (d.reg_am || 0)
      + (d.reg_tam || 0) + (d.reg_atk || 0)  // fillér, minden áfa nélküli forgalom

    const net27Fil = Math.round(gross27Fil * 100 / 127)
    const net18Fil = Math.round(gross18Fil * 100 / 118)
    const net5Fil  = Math.round(gross5Fil  * 100 / 105)

    r.base27 += net27Fil / 100
    r.vat27  += (gross27Fil - net27Fil) / 100
    r.base18 += net18Fil / 100
    r.vat18  += (gross18Fil - net18Fil) / 100
    r.base5  += net5Fil / 100
    r.vat5   += (gross5Fil - net5Fil) / 100
    r.baseAm += grossAmFil / 100
  }

  // ─── Visszaigényelhető ÁFA havi csoportosítás ──────────────────────────────
  type InputVatRow = { netAmount: number; vatAmount: number }
  const inputByMonth = new Map<string, InputVatRow>()

  for (const p of purchases) {
    if (!p.performance_date || p.vat_amount == null) continue
    const month = (p.performance_date as string).slice(0, 7)
    if (!inputByMonth.has(month)) inputByMonth.set(month, { netAmount: 0, vatAmount: 0 })
    const r = inputByMonth.get(month)!
    r.netAmount += (p.net_amount || 0) / 100   // fillér → Ft
    r.vatAmount += (p.vat_amount || 0) / 100
  }

  // ─── Összes hónap union ─────────────────────────────────────────────────────
  const allMonths = Array.from(new Set([
    ...revenueByMonth.keys(),
    ...inputByMonth.keys(),
  ])).sort()

  const rows = allMonths.map(month => {
    const rev = revenueByMonth.get(month) ?? { base27: 0, vat27: 0, base18: 0, vat18: 0, base5: 0, vat5: 0, baseAm: 0 }
    const inp = inputByMonth.get(month) ?? { netAmount: 0, vatAmount: 0 }
    const fizetendo = rev.vat27 + rev.vat18 + rev.vat5
    const visszaigenylheto = inp.vatAmount
    return { month, ...rev, ...inp, fizetendo, visszaigenylheto, netto: fizetendo - visszaigenylheto }
  })

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="border-b pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
          <Receipt className="w-8 h-8 text-violet-600" />
          ÁFA Analitika
        </h1>
        <p className="mt-1 text-gray-500 text-sm">
          Havi bevételi és visszaigényelhető ÁFA összesítő · Nettó fizetendő ÁFA
        </p>
      </div>

      <VatAnalyticsTable rows={rows} />
    </div>
  )
}
