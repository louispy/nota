import type { Cents } from '@/lib/money'

export type ID = string
export type Timestamp = number

export interface Product {
  id: ID
  sku: string
  barcode?: string
  name: string
  unit: string
  price: Cents
  cost: Cents
  stockQty: number
  lowStockThreshold?: number
  categoryId?: ID
  archived: boolean
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface Category {
  id: ID
  name: string
}

export interface Party {
  id: ID
  name: string
  phone?: string
  email?: string
  address?: string
  taxId?: string
  note?: string
  createdAt: Timestamp
}

export type Customer = Party
export type Supplier = Party

export type StockMovementType = 'incoming' | 'sale' | 'adjust'

export interface StockMovement {
  id: ID
  productId: ID
  qty: number
  type: StockMovementType
  refType?: string
  refId?: ID
  unitCost?: Cents
  note?: string
  createdAt: Timestamp
}

export interface LineItem {
  productId: ID
  sku: string
  name: string
  qty: number
  unitPrice: Cents
  lineTotal: Cents
}

export interface IncomingLineItem {
  productId: ID
  sku: string
  name: string
  qty: number
  unitCost: Cents
  lineTotal: Cents
}

export type OrderStatus = 'draft' | 'confirmed' | 'cancelled'

export interface Order {
  id: ID
  number: string
  customerId?: ID
  status: OrderStatus
  items: LineItem[]
  discount: Cents
  taxRate: number
  subtotal: Cents
  taxAmount: Cents
  total: Cents
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface IncomingStock {
  id: ID
  number: string
  supplierId?: ID
  items: IncomingLineItem[]
  total: Cents
  note?: string
  receivedAt: Timestamp
  createdAt: Timestamp
}

export type InvoiceStatus = 'unpaid' | 'partial' | 'paid' | 'void'

export interface Invoice {
  id: ID
  number: string
  orderId?: ID
  customerId?: ID
  items: LineItem[]
  subtotal: Cents
  taxAmount: Cents
  total: Cents
  paidAmount: Cents
  status: InvoiceStatus
  dueDate?: Timestamp
  issuedAt: Timestamp
  createdAt: Timestamp
}

export type PaymentMethod = 'cash' | 'card' | 'transfer' | 'other'

export interface Payment {
  id: ID
  invoiceId: ID
  amount: Cents
  method: PaymentMethod
  paidAt: Timestamp
  note?: string
}

export type TemplateKind = 'receipt' | 'a4'

export interface TemplateConfig {
  showLogo?: boolean
  brandColor?: string
  businessHeader?: string
  footerText?: string
  taxLabel?: string
  columns?: { sku?: boolean; qty?: boolean; price?: boolean; lineTotal?: boolean }
  fontScale?: number
}

export interface Template {
  id: ID
  kind: TemplateKind
  name: string
  isDefault: boolean
  config: TemplateConfig
}

export type PrinterKind = 'bt-58' | 'bt-80' | 'browser-a4'

export interface PrinterProfile {
  id: ID
  name: string
  kind: PrinterKind
  escposDialect?: string
  mtuChunkSize?: number
  imageCommand?: 'gs-v' | 'esc-star'
  feedLines?: number
  btServiceUuid?: string
  btCharUuid?: string
}

export interface Settings {
  id: 'singleton'
  businessName: string
  businessAddress?: string
  businessPhone?: string
  businessEmail?: string
  taxId?: string
  currency: string
  currencySymbol?: string
  locale?: string
  defaultReceiptTemplateId?: ID
  defaultA4TemplateId?: ID
  defaultPrinterProfileId?: ID
  lastBackupAt?: Timestamp
  lastInstallPromptDismissedAt?: Timestamp
}

export type PrintJobStatus = 'pending' | 'sent' | 'failed'

export interface PrintJob {
  id: ID
  refType: 'invoice' | 'order' | 'test'
  refId?: ID
  profileId?: ID
  status: PrintJobStatus
  encodedBytes?: Blob
  printedAt?: Timestamp
  error?: string
  createdAt: Timestamp
}
