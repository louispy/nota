export type Cents = number

export function toCents(major: number): Cents {
  return Math.round(major * 100)
}

export function fromCents(cents: Cents): number {
  return cents / 100
}

export function formatMoney(cents: Cents, currency = 'USD', locale?: string): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(fromCents(cents))
}

/**
 * Pull the currency symbol out of an Intl number format
 * (e.g. "USD" → "$", "EUR" → "€", "IDR" → "Rp"). Falls back to the
 * currency code if the runtime can't resolve a symbol.
 */
export function getCurrencySymbol(currency = 'USD', locale?: string): string {
  try {
    const parts = new Intl.NumberFormat(locale, { style: 'currency', currency }).formatToParts(0)
    return parts.find((p) => p.type === 'currency')?.value ?? currency
  } catch {
    return currency
  }
}
