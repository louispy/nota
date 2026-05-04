import ReceiptPrinterEncoder from '@point-of-sale/receipt-printer-encoder'
import { formatMoney } from '@/lib/money'
import type { PrintData } from './data'
import type { PrinterProfile } from '@/db/schema'
import { profileColumns } from './profiles'

/**
 * Render a thermal receipt as ESC/POS bytes ready to send to a Bluetooth
 * thermal printer.
 *
 * Layout is fixed (header + meta + items + totals + footer) but width
 * varies by profile (32 chars for 58mm, 48 chars for 80mm), as do the
 * trailing feed lines and cut behaviour.
 */
export function renderReceiptToEscPos(data: PrintData, profile: PrinterProfile): Uint8Array {
  const columns = profileColumns(profile)
  const cfg = data.template.config
  const cols = cfg.columns ?? { qty: true, price: true, lineTotal: true }
  const cur = data.meta.currency
  const loc = data.meta.locale
  const m = (c: number) => formatMoney(c, cur, loc).replace(/\s/g, '')

  // Use a constructor that picks ESC/POS as the language. We don't use
  // pre-canned printer models here so width comes from `columns`.
  const enc = new ReceiptPrinterEncoder({
    language: 'esc-pos',
    columns,
    wordWrap: true,
  })

  enc.initialize()

  // ---- Header ----
  enc.align('center').bold(true).line(data.business.name).bold(false)
  if (data.business.address) {
    for (const line of data.business.address.split(/\r?\n/)) enc.line(line)
  }
  if (data.business.phone) enc.line(data.business.phone)
  if (data.business.taxId) enc.line(`Tax ID: ${data.business.taxId}`)
  enc.newline()

  // ---- Meta ----
  enc.align('left').rule()
  enc.line(data.meta.number)
  enc.line(new Date(data.meta.issuedAt).toLocaleString(loc))
  if (data.customer.name) enc.line(`To: ${data.customer.name}`)
  enc.rule()

  // ---- Items ----
  for (const item of data.lines.items) {
    enc.line(item.name)
    if (cols.qty || cols.price || cols.lineTotal) {
      const left = [cols.qty ? `${item.qty}` : '', cols.price ? `× ${m(item.unitPrice)}` : '']
        .filter(Boolean)
        .join(' ')
      const right = cols.lineTotal ? m(item.lineTotal) : ''
      enc.table(
        [
          { width: Math.max(1, columns - 12), align: 'left' },
          { width: 12, align: 'right' },
        ],
        [[left, right]],
      )
    }
  }
  enc.rule()

  // ---- Totals ----
  totalRow(enc, columns, 'Subtotal', m(data.lines.subtotal))
  if (data.lines.taxAmount > 0) {
    totalRow(enc, columns, cfg.taxLabel || 'Tax', m(data.lines.taxAmount))
  }
  enc.bold(true)
  totalRow(enc, columns, 'Total', m(data.lines.total))
  enc.bold(false)

  if (typeof data.lines.paidAmount === 'number' && data.lines.paidAmount > 0) {
    totalRow(enc, columns, 'Paid', m(data.lines.paidAmount))
  }
  if (typeof data.lines.outstanding === 'number' && data.lines.outstanding > 0) {
    enc.bold(true)
    totalRow(enc, columns, 'Outstanding', m(data.lines.outstanding))
    enc.bold(false)
  }

  // ---- Footer ----
  if (cfg.footerText) {
    enc.newline()
    enc.align('center')
    for (const line of cfg.footerText.split(/\r?\n/)) enc.line(line)
  }

  // Feed enough so the cut leaves the receipt fully exposed.
  const feed = profile.feedLines ?? 4
  enc.newline(feed)

  // Try a partial cut. Many no-name printers ignore this without complaint.
  try {
    enc.cut('partial')
  } catch {
    /* ignore */
  }

  return enc.encode()
}

function totalRow(
  enc: ReceiptPrinterEncoder,
  columns: number,
  label: string,
  value: string,
): void {
  enc.table(
    [
      { width: Math.max(1, columns - 14), align: 'left' },
      { width: 14, align: 'right' },
    ],
    [[label, value]],
  )
}
