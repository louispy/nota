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
