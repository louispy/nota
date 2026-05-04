import Dexie, { type Table } from 'dexie'
import type {
  Product,
  Category,
  Customer,
  Supplier,
  StockMovement,
  Order,
  IncomingStock,
  Invoice,
  Payment,
  Template,
  PrinterProfile,
  Settings,
  PrintJob,
} from './schema'
import { seedDefaults } from './seed'

export class NotaDB extends Dexie {
  products!: Table<Product, string>
  categories!: Table<Category, string>
  customers!: Table<Customer, string>
  suppliers!: Table<Supplier, string>
  stockMovements!: Table<StockMovement, string>
  orders!: Table<Order, string>
  incomingStock!: Table<IncomingStock, string>
  invoices!: Table<Invoice, string>
  payments!: Table<Payment, string>
  templates!: Table<Template, string>
  printerProfiles!: Table<PrinterProfile, string>
  settings!: Table<Settings, string>
  printJobs!: Table<PrintJob, string>

  constructor() {
    super('nota')
    this.version(1).stores({
      products: 'id, sku, barcode, name, categoryId, archived, updatedAt',
      categories: 'id, name',
      customers: 'id, name, phone, email, createdAt',
      suppliers: 'id, name, phone, email, createdAt',
      stockMovements: 'id, productId, type, refType, refId, createdAt',
      orders: 'id, number, customerId, status, createdAt',
      incomingStock: 'id, number, supplierId, receivedAt, createdAt',
      invoices: 'id, number, orderId, customerId, status, issuedAt, dueDate',
      payments: 'id, invoiceId, paidAt',
      templates: 'id, kind, isDefault',
      printerProfiles: 'id, kind',
      settings: 'id',
      printJobs: 'id, refType, refId, profileId, status, createdAt',
    })
    this.on('populate', (tx) => seedDefaults(tx))
  }
}

export const db = new NotaDB()
