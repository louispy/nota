import type { InvoiceStatus } from '@/db/schema'
import type { Cents } from '@/lib/money'

export function computeInvoiceStatus(paidAmount: Cents, total: Cents): InvoiceStatus {
  if (paidAmount <= 0) return 'unpaid'
  if (paidAmount >= total) return 'paid'
  return 'partial'
}
