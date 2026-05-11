import type { PrintData } from '@/printing/data'
import type { Settings, Template } from '@/db/schema'

export function buildSamplePrintData(template: Template, settings: Settings | undefined): PrintData {
  const cur = settings?.currency ?? 'IDR'
  const loc = settings?.locale
  return {
    business: {
      name: settings?.businessName || 'Your Business',
      address: settings?.businessAddress || '123 Main Street\nCity, State',
      phone: settings?.businessPhone || '+1 555 0100',
      email: settings?.businessEmail,
      taxId: settings?.taxId,
    },
    customer: {
      name: 'Sample Customer',
      address: '456 Oak Ave\nCity, State',
    },
    lines: {
      items: [
        { productId: 'p1', sku: 'SKU-001', name: 'Espresso', qty: 2, unitPrice: 350, lineTotal: 700 },
        { productId: 'p2', sku: 'SKU-002', name: 'Croissant', qty: 1, unitPrice: 425, lineTotal: 425 },
        { productId: 'p3', sku: 'SKU-003', name: 'Bottled water', qty: 3, unitPrice: 200, lineTotal: 600 },
      ],
      subtotal: 1725,
      taxAmount: 173,
      total: 1898,
      paidAmount: 1898,
      outstanding: 0,
      taxLabel: template.config.taxLabel,
    },
    meta: {
      number: template.kind === 'a4' ? 'INV-PREVIEW' : 'ORD-PREVIEW',
      issuedAt: Date.now(),
      currency: cur,
      locale: loc,
    },
    template,
  }
}
