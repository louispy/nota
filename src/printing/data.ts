import type { Cents } from '@/lib/money'
import type { Customer, Invoice, LineItem, Settings, Template } from '@/db/schema'

export interface DocBusiness {
  name: string
  address?: string
  phone?: string
  email?: string
  taxId?: string
}

export interface DocCustomer {
  name?: string
  address?: string
  phone?: string
  email?: string
  taxId?: string
}

export interface DocLines {
  items: LineItem[]
  subtotal: Cents
  taxAmount: Cents
  total: Cents
  paidAmount?: Cents
  outstanding?: Cents
  taxLabel?: string
}

export interface DocMeta {
  number: string
  issuedAt: number
  dueDate?: number
  currency: string
  locale?: string
}

export interface PrintData {
  business: DocBusiness
  customer: DocCustomer
  lines: DocLines
  meta: DocMeta
  template: Template
}

export function buildInvoicePrintData(opts: {
  invoice: Invoice
  customer: Customer | undefined
  settings: Settings
  template: Template
}): PrintData {
  const { invoice, customer, settings, template } = opts
  const outstanding = Math.max(0, invoice.total - invoice.paidAmount)

  return {
    business: {
      name: settings.businessName,
      address: settings.businessAddress,
      phone: settings.businessPhone,
      email: settings.businessEmail,
      taxId: settings.taxId,
    },
    customer: {
      name: customer?.name,
      address: customer?.address,
      phone: customer?.phone,
      email: customer?.email,
      taxId: customer?.taxId,
    },
    lines: {
      items: invoice.items,
      subtotal: invoice.subtotal,
      taxAmount: invoice.taxAmount,
      total: invoice.total,
      paidAmount: invoice.paidAmount,
      outstanding,
      taxLabel: template.config.taxLabel,
    },
    meta: {
      number: invoice.number,
      issuedAt: invoice.issuedAt,
      dueDate: invoice.dueDate,
      currency: settings.currency,
      locale: settings.locale,
    },
    template,
  }
}
