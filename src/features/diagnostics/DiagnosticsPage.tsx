import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import { db } from '@/db'
import { getLogs, type LogEntry } from '@/lib/log'

interface SnapshotState {
  swController: boolean
  swRegistered: boolean
  swScope?: string
  storagePersistent: boolean | null
  storageUsage?: number
  storageQuota?: number
  webBluetooth: boolean
  webShare: boolean
  rowCounts: Record<string, number>
  collectedAt: number
}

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

export default function DiagnosticsPage() {
  const [snap, setSnap] = useState<SnapshotState | null>(null)
  const [logs, setLogs] = useState<readonly LogEntry[]>([])
  const [copied, setCopied] = useState(false)

  const collect = useCallback(async () => {
    const reg = await navigator.serviceWorker?.getRegistration()
    let usage: number | undefined
    let quota: number | undefined
    try {
      const est = await navigator.storage?.estimate?.()
      usage = est?.usage
      quota = est?.quota
    } catch {
      /* ignore */
    }
    let persistent: boolean | null = null
    try {
      persistent = (await navigator.storage?.persisted?.()) ?? null
    } catch {
      persistent = null
    }
    const counts: Record<string, number> = {}
    for (const t of TABLES) {
      counts[t] = await db.table(t).count()
    }
    setSnap({
      swController: !!navigator.serviceWorker?.controller,
      swRegistered: !!reg,
      swScope: reg?.scope,
      storagePersistent: persistent,
      storageUsage: usage,
      storageQuota: quota,
      webBluetooth: 'bluetooth' in navigator,
      webShare: typeof navigator.share === 'function',
      rowCounts: counts,
      collectedAt: Date.now(),
    })
    setLogs(getLogs())
  }, [])

  useEffect(() => {
    void collect()
  }, [collect])

  async function requestPersistent() {
    try {
      const ok = await navigator.storage.persist()
      if (ok) {
        await collect()
      }
    } catch {
      /* ignore */
    }
  }

  async function copySnapshot() {
    if (!snap) return
    const lines = [
      `Nota diagnostics @ ${new Date(snap.collectedAt).toISOString()}`,
      ``,
      `User-Agent: ${navigator.userAgent}`,
      `Service worker: registered=${snap.swRegistered} controller=${snap.swController} scope=${snap.swScope ?? '—'}`,
      `Storage: persistent=${snap.storagePersistent} usage=${formatBytes(snap.storageUsage)} quota=${formatBytes(snap.storageQuota)}`,
      `Web Bluetooth: ${snap.webBluetooth} | Web Share: ${snap.webShare}`,
      ``,
      `Table row counts:`,
      ...Object.entries(snap.rowCounts).map(([k, v]) => `  ${k}: ${v}`),
      ``,
      `Recent logs:`,
      ...logs
        .slice(-50)
        .map(
          (e) =>
            `  ${new Date(e.ts).toISOString()} [${e.level}] [${e.scope}] ${e.msg}` +
            (e.data !== undefined ? ` ${JSON.stringify(e.data)}` : ''),
        ),
    ]
    await navigator.clipboard.writeText(lines.join('\n'))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <>
      <PageHeader
        title="Diagnostics"
        right={
          <Link to="/more" className="text-sm text-[var(--color-text-muted)] hover:underline">
            Back
          </Link>
        }
      />
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="secondary" onClick={() => void collect()}>
            Refresh
          </Button>
          <Button size="sm" onClick={() => void copySnapshot()}>
            {copied ? 'Copied!' : 'Copy snapshot'}
          </Button>
        </div>

        {!snap ? (
          <p className="text-sm text-[var(--color-text-muted)]">Collecting…</p>
        ) : (
          <>
            <Section title="Service worker">
              <Row label="Registered" value={String(snap.swRegistered)} />
              <Row label="Controlling" value={String(snap.swController)} />
              {snap.swScope && <Row label="Scope" value={snap.swScope} />}
            </Section>

            <Section title="Storage">
              <Row label="Persistent" value={String(snap.storagePersistent)} />
              <Row label="Used" value={formatBytes(snap.storageUsage)} />
              <Row label="Quota" value={formatBytes(snap.storageQuota)} />
              {snap.storagePersistent === false && (
                <div className="pt-2">
                  <Button size="sm" variant="secondary" onClick={() => void requestPersistent()}>
                    Request persistent storage
                  </Button>
                  <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                    Browsers grant this silently if your app is installed or has high engagement.
                  </p>
                </div>
              )}
            </Section>

            <Section title="Capabilities">
              <Row label="Web Bluetooth" value={snap.webBluetooth ? 'Available' : 'Unavailable'} />
              <Row label="Web Share" value={snap.webShare ? 'Available' : 'Unavailable'} />
            </Section>

            <Section title="Tables">
              {Object.entries(snap.rowCounts).map(([k, v]) => (
                <Row key={k} label={k} value={String(v)} />
              ))}
            </Section>

            <Section title={`Logs (${logs.length})`}>
              {logs.length === 0 ? (
                <p className="text-xs text-[var(--color-text-muted)]">Nothing logged yet.</p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {logs
                    .slice(-30)
                    .reverse()
                    .map((e, i) => (
                      <li
                        key={i}
                        className="font-mono text-[var(--color-text-muted)]"
                      >
                        <span
                          className={
                            e.level === 'error'
                              ? 'text-[var(--color-danger)]'
                              : e.level === 'warn'
                                ? 'text-[var(--color-warning)]'
                                : ''
                          }
                        >
                          [{e.level}]
                        </span>{' '}
                        <span className="text-[var(--color-text)]">[{e.scope}]</span> {e.msg}
                      </li>
                    ))}
                </ul>
              )}
            </Section>
          </>
        )}
      </div>
    </>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <h2 className="mb-2 text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
        {title}
      </h2>
      <div className="space-y-1">{children}</div>
    </section>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-[var(--color-text-muted)]">{label}</span>
      <span className="break-all text-right">{value}</span>
    </div>
  )
}

function formatBytes(n: number | undefined): string {
  if (typeof n !== 'number') return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`
}
