import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import { useSettings } from '@/db/hooks'
import { downloadBackup, importBackup, readBackupFromBlob } from '@/db/backup'
import { log } from '@/lib/log'

export default function BackupPage() {
  const settings = useSettings()
  const fileInput = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<'export' | 'import' | null>(null)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const lastBackup = settings?.lastBackupAt
  const stale =
    typeof lastBackup === 'number' && Date.now() - lastBackup > 7 * 24 * 60 * 60 * 1000
  const never = typeof lastBackup !== 'number'

  async function doExport() {
    setBusy('export')
    setMsg(null)
    try {
      await downloadBackup()
      setMsg({ kind: 'ok', text: 'Backup downloaded.' })
    } catch (e) {
      log.error('backup', 'export failed', e)
      setMsg({ kind: 'err', text: e instanceof Error ? e.message : 'Export failed.' })
    } finally {
      setBusy(null)
    }
  }

  async function onFile(file: File) {
    if (
      !confirm(
        'Importing will REPLACE all data in this app with the backup contents. Continue?',
      )
    ) {
      return
    }
    setBusy('import')
    setMsg(null)
    try {
      const data = await readBackupFromBlob(file)
      await importBackup(data)
      setMsg({ kind: 'ok', text: 'Backup imported. Reload to see changes everywhere.' })
    } catch (e) {
      log.error('backup', 'import failed', e)
      setMsg({ kind: 'err', text: e instanceof Error ? e.message : 'Import failed.' })
    } finally {
      setBusy(null)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  return (
    <>
      <PageHeader
        title="Backup"
        right={
          <Link to="/more" className="text-sm text-[var(--color-text-muted)] hover:underline">
            Back
          </Link>
        }
      />
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        <p className="text-sm text-[var(--color-text-muted)]">
          Your data lives only in this browser. Export a backup file regularly so you can recover
          if your browser data is cleared or you switch devices.
        </p>

        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
            Last backup
          </p>
          <p
            className={`mt-1 text-sm ${stale || never ? 'text-[var(--color-warning)]' : ''}`}
          >
            {never
              ? 'Never. Export a backup now.'
              : new Date(lastBackup).toLocaleString(settings?.locale)}
          </p>
          {(stale || never) && (
            <p className="mt-1 text-xs text-[var(--color-warning)]">
              {never
                ? "You haven't exported a backup yet."
                : 'Last backup is more than 7 days old.'}
            </p>
          )}
        </section>

        <section className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div>
            <h2 className="text-sm font-medium">Export</h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              Saves a single JSON file with all products, customers, orders, invoices, payments,
              and settings.
            </p>
          </div>
          <Button onClick={() => void doExport()} disabled={busy !== null}>
            {busy === 'export' ? 'Exporting…' : 'Download backup'}
          </Button>
        </section>

        <section className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div>
            <h2 className="text-sm font-medium">Import</h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              Restores data from a previously exported file. <strong>Replaces everything</strong>{' '}
              currently in the app.
            </p>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="block text-sm text-[var(--color-text-muted)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--color-surface-2)] file:px-3 file:py-2 file:text-sm file:text-[var(--color-text)]"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void onFile(f)
            }}
            disabled={busy !== null}
          />
        </section>

        {msg && (
          <p
            className={`rounded-lg p-3 text-sm ${
              msg.kind === 'ok'
                ? 'bg-[var(--color-success)]/15 text-[var(--color-success)]'
                : 'bg-[var(--color-danger)]/15 text-[var(--color-danger)]'
            }`}
          >
            {msg.text}
          </p>
        )}
      </div>
    </>
  )
}
