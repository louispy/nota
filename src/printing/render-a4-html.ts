import { formatMoney } from '@/lib/money'
import type { PrintData } from './data'

/**
 * Render an A4 invoice as standalone HTML.
 *
 * Designed to be loaded into a hidden iframe and printed via
 * window.print(). Pure CSS, no external assets, no scripts.
 */
export function renderA4Html(data: PrintData): string {
  const cfg = data.template.config
  const cols = cfg.columns ?? { sku: true, qty: true, price: true, lineTotal: true }
  const cur = data.meta.currency
  const loc = data.meta.locale
  const brand = cfg.brandColor || '#0f172a'
  const taxLabel = cfg.taxLabel || 'Tax'
  const fontScale = cfg.fontScale ?? 1

  const m = (c: number) => formatMoney(c, cur, loc)

  const headerRows = `
    <tr>
      ${cols.sku ? '<th>SKU</th>' : ''}
      <th>Item</th>
      ${cols.qty ? '<th class="r">Qty</th>' : ''}
      ${cols.price ? '<th class="r">Price</th>' : ''}
      ${cols.lineTotal ? '<th class="r">Total</th>' : ''}
    </tr>`

  const itemRows = data.lines.items
    .map(
      (it) => `
      <tr>
        ${cols.sku ? `<td class="muted">${esc(it.sku)}</td>` : ''}
        <td>${esc(it.name)}</td>
        ${cols.qty ? `<td class="r">${it.qty}</td>` : ''}
        ${cols.price ? `<td class="r">${m(it.unitPrice)}</td>` : ''}
        ${cols.lineTotal ? `<td class="r b">${m(it.lineTotal)}</td>` : ''}
      </tr>`,
    )
    .join('')

  const totalRow = (label: string, value: string, bold = false) =>
    `<tr class="${bold ? 'b' : ''}"><td class="r muted">${esc(label)}</td><td class="r">${esc(value)}</td></tr>`

  return `
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${esc(data.meta.number)}</title>
    <style>
      @page { size: A4; margin: 12mm; }
      :root { color-scheme: light; }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        background: #fff;
        color: #111;
        font: ${12 * fontScale}px/1.5 -apple-system, 'Segoe UI', Roboto, ui-sans-serif, sans-serif;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .page { padding: 0; max-width: 186mm; margin: 0 auto; }
      .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 2px solid ${brand}; }
      .biz { font-size: ${18 * fontScale}px; font-weight: 700; color: ${brand}; }
      .biz-meta { color: #555; font-size: ${11 * fontScale}px; white-space: pre-line; }
      .doc-title { font-size: ${24 * fontScale}px; font-weight: 700; color: ${brand}; text-align: right; }
      .doc-meta { text-align: right; color: #555; font-size: ${11 * fontScale}px; }
      .billto { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; }
      .billto h3 { font-size: ${10 * fontScale}px; text-transform: uppercase; letter-spacing: 0.06em; color: #888; margin: 0 0 4px; }
      table.items { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
      table.items th, table.items td { padding: 8px 10px; text-align: left; }
      table.items th { background: ${brand}; color: #fff; font-size: ${10 * fontScale}px; text-transform: uppercase; letter-spacing: 0.06em; }
      table.items tr:nth-child(odd) td { background: #f6f7f9; }
      .r { text-align: right; }
      .b { font-weight: 700; }
      .muted { color: #666; }
      table.totals { margin-left: auto; min-width: 240px; border-collapse: collapse; }
      table.totals td { padding: 4px 10px; }
      table.totals tr.b td { font-size: ${14 * fontScale}px; border-top: 2px solid ${brand}; }
      .footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #ddd; color: #555; white-space: pre-wrap; font-size: ${11 * fontScale}px; }
    </style>
  </head>
  <body>
    <div class="page">
      <div class="top">
        <div>
          <div class="biz">${esc(data.business.name)}</div>
          <div class="biz-meta">${(
            [
              data.business.address,
              data.business.phone,
              data.business.email,
              data.business.taxId ? `Tax ID: ${data.business.taxId}` : '',
            ].filter((v): v is string => Boolean(v)) as string[]
          )
            .map(esc)
            .join('\n')}</div>
        </div>
        <div>
          <div class="doc-title">INVOICE</div>
          <div class="doc-meta">
            <div>${esc(data.meta.number)}</div>
            <div>${new Date(data.meta.issuedAt).toLocaleDateString(loc)}</div>
            ${data.meta.dueDate ? `<div>Due ${new Date(data.meta.dueDate).toLocaleDateString(loc)}</div>` : ''}
          </div>
        </div>
      </div>

      <div class="billto">
        <div>
          <h3>Bill to</h3>
          <div>${esc(data.customer.name ?? 'Walk-in')}</div>
          ${data.customer.address ? `<div class="muted">${esc(data.customer.address)}</div>` : ''}
          ${data.customer.phone ? `<div class="muted">${esc(data.customer.phone)}</div>` : ''}
          ${data.customer.email ? `<div class="muted">${esc(data.customer.email)}</div>` : ''}
          ${data.customer.taxId ? `<div class="muted">Tax ID: ${esc(data.customer.taxId)}</div>` : ''}
        </div>
      </div>

      <table class="items">
        <thead>${headerRows}</thead>
        <tbody>${itemRows}</tbody>
      </table>

      <table class="totals">
        <tbody>
          ${totalRow('Subtotal', m(data.lines.subtotal))}
          ${data.lines.taxAmount > 0 ? totalRow(taxLabel, m(data.lines.taxAmount)) : ''}
          ${totalRow('Total', m(data.lines.total), true)}
          ${typeof data.lines.paidAmount === 'number' && data.lines.paidAmount > 0 ? totalRow('Paid', m(data.lines.paidAmount)) : ''}
          ${typeof data.lines.outstanding === 'number' && data.lines.outstanding > 0 ? totalRow('Outstanding', m(data.lines.outstanding), true) : ''}
        </tbody>
      </table>

      ${cfg.footerText ? `<div class="footer">${esc(cfg.footerText)}</div>` : ''}
    </div>
  </body>
</html>`
}

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
