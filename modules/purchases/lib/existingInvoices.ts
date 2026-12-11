import type { createClient } from '@/lib/supabase/server'
import { invoiceKey } from './invoiceImport'

const CHUNK = 100 // a számlaszámok a lekérdezés URL-jébe kerülnek

/** A megadott számlaszámok közül melyek vannak már fent (szállító + számlaszám kulcsok) */
export async function findExistingInvoiceKeys(
  supabase: Awaited<ReturnType<typeof createClient>>,
  invoiceNumbers: string[],
): Promise<Set<string>> {
  const numbers = [...new Set(invoiceNumbers.map((n) => n.trim()).filter(Boolean))]
  const keys = new Set<string>()

  for (let i = 0; i < numbers.length; i += CHUNK) {
    const { data, error } = await supabase.from('purchases')
      .select('supplier_name, invoice_number')
      .in('invoice_number', numbers.slice(i, i + CHUNK))
    // Ellenőrzés nélkül nem importálunk
    if (error) throw error
    for (const p of data || []) {
      if (p.invoice_number) keys.add(invoiceKey(p.supplier_name, p.invoice_number))
    }
  }
  return keys
}
