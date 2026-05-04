import type { Cents } from './money'

export interface TotalsLine {
  lineTotal: Cents
}

export interface Totals {
  subtotal: Cents
  taxAmount: Cents
  total: Cents
}

export function calcTotals(items: TotalsLine[], discount: Cents, taxRate: number): Totals {
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0)
  const base = Math.max(0, subtotal - discount)
  const taxAmount = Math.round(base * taxRate)
  return {
    subtotal,
    taxAmount,
    total: base + taxAmount,
  }
}

export function calcLineTotal(qty: number, unitPrice: Cents): Cents {
  return Math.round(qty * unitPrice)
}
