import { db } from './index'
import type { PrintJob } from './schema'

const BACKUP_VERSION = 1

const TABLES = [
  'products',
  'categories',
  'customers',
  'suppliers',
  'stockMovements',
  'orders',
  'incomingStock',
  'invoices',
  'payments',
  'templates',
  'printerProfiles',
  'settings',
  'printJobs',
] as const

type TableName = (typeof TABLES)[number]

export interface BackupFile {
  version: number
  exportedAt: number
  tables: Record<TableName, unknown[]>
}

export async function exportBackup(): Promise<BackupFile> {
  const tables = {} as Record<TableName, unknown[]>
  for (const name of TABLES) {
    const rows = await db.table(name).toArray()
    if (name === 'printJobs') {
      // Strip Blob bytes — they don't survive JSON. The metadata is enough
      // to re-print in future if needed.
      tables[name] = rows.map((r: PrintJob) => ({ ...r, encodedBytes: undefined }))
    } else {
      tables[name] = rows
    }
  }
  return {
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    tables,
  }
}

export async function downloadBackup(): Promise<void> {
  const data = await exportBackup()
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const stamp = new Date(data.exportedAt).toISOString().replace(/[:.]/g, '-').slice(0, 19)
  a.download = `nota-backup-${stamp}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  await db.settings.update('singleton', { lastBackupAt: data.exportedAt })
}

export async function importBackup(file: BackupFile): Promise<void> {
  if (!file || typeof file !== 'object') throw new Error('Invalid backup file.')
  if (file.version !== BACKUP_VERSION) {
    throw new Error(`Unsupported backup version ${file.version}.`)
  }
  if (!file.tables || typeof file.tables !== 'object') {
    throw new Error('Backup is missing tables data.')
  }
  await db.transaction('rw', TABLES.map((n) => db.table(n)), async () => {
    for (const name of TABLES) {
      await db.table(name).clear()
      const rows = (file.tables[name] ?? []) as Array<Record<string, unknown>>
      if (rows.length > 0) {
        await db.table(name).bulkAdd(rows)
      }
    }
  })
}

export function readBackupFromBlob(blob: Blob): Promise<BackupFile> {
  return blob.text().then((text) => JSON.parse(text) as BackupFile)
}
