import { formatMoney } from '@/lib/money'
import type { PrintData } from './data'
import type { ReceiptWidth } from './render-receipt-html'

/**
 * Render a thermal receipt to a PNG Blob via canvas.
 *
 * Used by the iOS Web Share fallback: iOS Safari has no Web Bluetooth, so
 * we hand a rasterized receipt off to the user's installed BT printer app
 * (NokoPrint, Express Thermal Print, etc.) via navigator.share.
 *
 * Output is a 1-bit-friendly black-on-white image at the printer's pixel
 * width (384px for 58mm, 576px for 80mm — the standard 203 DPI density).
 */
export async function renderReceiptCanvasBlob(
  data: PrintData,
  widthMm: ReceiptWidth = 58,
  scale = 1,
): Promise<Blob> {
  const widthPx = (widthMm === 80 ? 576 : 384) * scale
  const cfg = data.template.config
  const cols = cfg.columns ?? { qty: true, price: true, lineTotal: true }
  const cur = data.meta.currency
  const loc = data.meta.locale
  const fontScale = (cfg.fontScale ?? 1) * scale
  const m = (c: number) => formatMoney(c, cur, loc).replace(/\s/g, '')

  const baseFont = 18 * fontScale
  const smallFont = 14 * fontScale
  const lineHeight = baseFont * 1.4
  const padX = 16 * scale

  // Build a flat list of "line specs" first, then compute height + render.
  type LineSpec =
    | { kind: 'text'; text: string; align: 'left' | 'center' | 'right'; bold?: boolean; size?: number }
    | { kind: 'split'; left: string; right: string; bold?: boolean }
    | { kind: 'rule' }
    | { kind: 'gap'; height: number }

  const lines: LineSpec[] = []
  lines.push({ kind: 'gap', height: 8 * scale })

  // Header
  lines.push({ kind: 'text', text: data.business.name, align: 'center', bold: true, size: baseFont * 1.15 })
  if (data.business.address) {
    for (const ln of data.business.address.split(/\r?\n/)) {
      lines.push({ kind: 'text', text: ln, align: 'center', size: smallFont })
    }
  }
  if (data.business.phone) lines.push({ kind: 'text', text: data.business.phone, align: 'center', size: smallFont })
  if (data.business.taxId)
    lines.push({ kind: 'text', text: `Tax ID: ${data.business.taxId}`, align: 'center', size: smallFont })

  lines.push({ kind: 'gap', height: 6 * scale })
  lines.push({ kind: 'rule' })

  lines.push({ kind: 'text', text: data.meta.number, align: 'left' })
  lines.push({
    kind: 'text',
    text: new Date(data.meta.issuedAt).toLocaleString(loc),
    align: 'left',
    size: smallFont,
  })
  if (data.customer.name) lines.push({ kind: 'text', text: `To: ${data.customer.name}`, align: 'left' })

  lines.push({ kind: 'rule' })

  // Items
  for (const item of data.lines.items) {
    lines.push({ kind: 'text', text: item.name, align: 'left' })
    if (cols.qty || cols.price || cols.lineTotal) {
      const left = [cols.qty ? `${item.qty}` : '', cols.price ? `× ${m(item.unitPrice)}` : '']
        .filter(Boolean)
        .join(' ')
      const right = cols.lineTotal ? m(item.lineTotal) : ''
      lines.push({ kind: 'split', left, right })
    }
  }

  lines.push({ kind: 'rule' })

  // Totals
  lines.push({ kind: 'split', left: 'Subtotal', right: m(data.lines.subtotal) })
  if (data.lines.taxAmount > 0) {
    lines.push({ kind: 'split', left: cfg.taxLabel || 'Tax', right: m(data.lines.taxAmount) })
  }
  lines.push({ kind: 'split', left: 'Total', right: m(data.lines.total), bold: true })
  if (typeof data.lines.paidAmount === 'number' && data.lines.paidAmount > 0) {
    lines.push({ kind: 'split', left: 'Paid', right: m(data.lines.paidAmount) })
  }
  if (typeof data.lines.outstanding === 'number' && data.lines.outstanding > 0) {
    lines.push({ kind: 'split', left: 'Outstanding', right: m(data.lines.outstanding), bold: true })
  }

  if (cfg.footerText) {
    lines.push({ kind: 'gap', height: 8 * scale })
    for (const ln of cfg.footerText.split(/\r?\n/)) {
      lines.push({ kind: 'text', text: ln, align: 'center', size: smallFont })
    }
  }

  lines.push({ kind: 'gap', height: 24 * scale })

  // Compute total height
  const heightFor = (l: LineSpec) =>
    l.kind === 'gap' ? l.height : l.kind === 'rule' ? lineHeight * 0.5 : lineHeight
  const totalHeight = Math.ceil(lines.reduce((s, l) => s + heightFor(l), 0))

  const canvas = document.createElement('canvas')
  canvas.width = widthPx
  canvas.height = totalHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not get 2d context')

  // White background
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#000'
  ctx.textBaseline = 'top'

  let y = 0
  for (const l of lines) {
    if (l.kind === 'gap') {
      y += l.height
      continue
    }
    if (l.kind === 'rule') {
      ctx.strokeStyle = '#000'
      ctx.setLineDash([4 * scale, 4 * scale])
      ctx.beginPath()
      ctx.moveTo(padX, y + lineHeight * 0.25)
      ctx.lineTo(widthPx - padX, y + lineHeight * 0.25)
      ctx.stroke()
      ctx.setLineDash([])
      y += lineHeight * 0.5
      continue
    }
    if (l.kind === 'text') {
      const size = l.size ?? baseFont
      ctx.font = `${l.bold ? '700 ' : ''}${size}px ui-monospace, Menlo, Consolas, monospace`
      const text = l.text
      let x: number
      if (l.align === 'center') {
        const w = ctx.measureText(text).width
        x = (widthPx - w) / 2
      } else if (l.align === 'right') {
        const w = ctx.measureText(text).width
        x = widthPx - padX - w
      } else {
        x = padX
      }
      ctx.fillText(text, x, y + (lineHeight - size) / 2)
      y += lineHeight
      continue
    }
    if (l.kind === 'split') {
      ctx.font = `${l.bold ? '700 ' : ''}${baseFont}px ui-monospace, Menlo, Consolas, monospace`
      const rightW = ctx.measureText(l.right).width
      ctx.fillText(l.left, padX, y + (lineHeight - baseFont) / 2)
      ctx.fillText(l.right, widthPx - padX - rightW, y + (lineHeight - baseFont) / 2)
      y += lineHeight
      continue
    }
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob returned null'))), 'image/png')
  })
}
