import type { Transaction } from 'dexie'
import { newId } from '@/lib/id'
import type { PrinterProfile, Settings, Template } from './schema'

export function seedDefaults(tx: Transaction): void {
  const receiptTemplate: Template = {
    id: newId(),
    kind: 'receipt',
    name: 'Classic',
    isDefault: true,
    config: {
      showLogo: false,
      columns: { qty: true, price: true, lineTotal: true },
      footerText: 'Thank you!',
      taxLabel: 'Tax',
      fontScale: 1,
    },
  }

  const a4Template: Template = {
    id: newId(),
    kind: 'a4',
    name: 'Classic',
    isDefault: true,
    config: {
      showLogo: true,
      brandColor: '#6366f1',
      columns: { sku: true, qty: true, price: true, lineTotal: true },
      footerText: '',
      taxLabel: 'Tax',
      fontScale: 1,
    },
  }

  const profileBt58: PrinterProfile = {
    id: newId(),
    name: 'Generic 58mm Bluetooth',
    kind: 'bt-58',
    mtuChunkSize: 100,
    feedLines: 4,
    imageCommand: 'gs-v',
  }

  const profileBt80: PrinterProfile = {
    id: newId(),
    name: 'Generic 80mm Bluetooth',
    kind: 'bt-80',
    mtuChunkSize: 100,
    feedLines: 4,
    imageCommand: 'gs-v',
  }

  const profileA4: PrinterProfile = {
    id: newId(),
    name: 'Browser A4 print',
    kind: 'browser-a4',
  }

  const settings: Settings = {
    id: 'singleton',
    businessName: 'My Business',
    currency: 'USD',
    locale: undefined,
    defaultReceiptTemplateId: receiptTemplate.id,
    defaultA4TemplateId: a4Template.id,
    defaultPrinterProfileId: profileBt58.id,
  }

  void tx.table<Template>('templates').bulkAdd([receiptTemplate, a4Template])
  void tx.table<PrinterProfile>('printerProfiles').bulkAdd([profileBt58, profileBt80, profileA4])
  void tx.table<Settings>('settings').add(settings)
}
