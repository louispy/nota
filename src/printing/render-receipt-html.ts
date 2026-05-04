import { formatMoney } from '@/lib/money'
import type { PrintData } from './data'

export type ReceiptWidth = 58 | 80

/**
 * Render a thermal receipt as standalone HTML.
 *
 * Used for:
 * - On-screen preview in the Templates editor
 * - Browser-print fallback when no BT printer is available
 * - Canvas raster source for the iOS Web Share fallback (phase 10)
 *
 * Uses a monospace font and a fixed pixel width matching common thermal
 * printer densities (203 DPI): 58mm => 384px, 80mm => 576px.
 */
export function renderReceiptHtml(data: PrintData, widthMm: ReceiptWidth = 58): string {
  const widthPx = widthMm === 80 ? 576 : 384
  const cfg = data.template.config
  const cols = cfg.columns ?? { qty: true, price: true, lineTotal: true }
  const cur = data.meta.currency
  const loc = data.meta.locale
  const fontScale = cfg.fontScale ?? 1

  const moneyShort = (c: number) => formatMoney(c, cur, loc).replace(/\s/g, '')

  const header = `
    <div class="hdr">
      <div class="biz">${esc(data.business.name)}</div>
      ${data.business.address ? `<div class="muted">${esc(data.business.address)}</div>` : ''}
      ${data.business.phone ? `<div class="muted">${esc(data.business.phone)}</div>` : ''}
      ${data.business.taxId ? `<div class="muted">Tax ID: ${esc(data.business.taxId)}</div>` : ''}
    </div>
  `

  const meta = `
    <div class="meta">
      <div>${esc(data.meta.number)}</div>
      <div class="muted">${new Date(data.meta.issuedAt).toLocaleString(loc)}</div>
      ${data.customer.name ? `<div>To: ${esc(data.customer.name)}</div>` : ''}
    </div>
  `

  const items = data.lines.items
    .map((it) => {
      const qtyPriceLine =
        cols.qty || cols.price
          ? `<div class="ln muted">${cols.qty ? `${it.qty}` : ''}${
              cols.qty && cols.price ? ' × ' : ''
            }${cols.price ? moneyShort(it.unitPrice) : ''}${
              cols.lineTotal ? `<span class="r">${moneyShort(it.lineTotal)}</span>` : ''
            }</div>`
          : ''
      return `
        <div class="item">
          <div class="ln">${esc(it.name)}${
            !cols.qty && !cols.price && cols.lineTotal
              ? `<span class="r">${moneyShort(it.lineTotal)}</span>`
              : ''
          }</div>
          ${qtyPriceLine}
        </div>
      `
    })
    .join('')

  const taxLabel = cfg.taxLabel || 'Tax'
  const totalsRows = [
    row('Subtotal', moneyShort(data.lines.subtotal)),
    data.lines.taxAmount > 0 ? row(taxLabel, moneyShort(data.lines.taxAmount)) : '',
    row('Total', moneyShort(data.lines.total), true),
    typeof data.lines.paidAmount === 'number' && data.lines.paidAmount > 0
      ? row('Paid', moneyShort(data.lines.paidAmount))
      : '',
    typeof data.lines.outstanding === 'number' && data.lines.outstanding > 0
      ? row('Outstanding', moneyShort(data.lines.outstanding), true)
      : '',
  ]
    .filter(Boolean)
    .join('')

  const footer = cfg.footerText
    ? `<div class="ftr muted">${esc(cfg.footerText)}</div>`
    : ''

  return `
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${esc(data.meta.number)}</title>
    <style>
      @page { size: ${widthMm}mm auto; margin: 0; }
      body { margin: 0; background: #fff; color: #000; }
      .receipt {
        width: ${widthPx}px;
        padding: 8px 10px;
        font: ${12 * fontScale}px/1.35 ui-monospace, Menlo, Consolas, monospace;
        color: #000;
        background: #fff;
      }
      .hdr { text-align: center; margin-bottom: 6px; }
      .biz { font-weight: 700; font-size: ${14 * fontScale}px; }
      .muted { color: #444; font-size: ${11 * fontScale}px; }
      .meta { border-top: 1px dashed #000; border-bottom: 1px dashed #000; padding: 4px 0; margin: 6px 0; }
      .item { margin-bottom: 3px; }
      .ln { display: flex; justify-content: space-between; gap: 8px; }
      .r { margin-left: auto; }
      .totals { border-top: 1px dashed #000; padding-top: 4px; margin-top: 6px; }
      .row { display: flex; justify-content: space-between; }
      .row.bold { font-weight: 700; }
      .ftr { text-align: center; margin-top: 8px; padding-top: 4px; border-top: 1px dashed #000; }
    </style>
  </head>
  <body>
    <div class="receipt">
      ${header}
      ${meta}
      ${items}
      <div class="totals">${totalsRows}</div>
      ${footer}
    </div>
  </body>
</html>`

  function row(label: string, value: string, bold = false) {
    return `<div class="row${bold ? ' bold' : ''}"><span>${esc(label)}</span><span>${esc(value)}</span></div>`
  }
}

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
