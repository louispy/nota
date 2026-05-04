import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import PageHeader from '@/components/PageHeader'
import { db } from '@/db'

export default function TemplatesPage() {
  const templates =
    useLiveQuery(() => db.templates.toArray().then((t) => t.sort(byKindThenName))) ?? []

  return (
    <>
      <PageHeader
        title="Templates"
        right={
          <Link to="/more" className="text-sm text-[var(--color-text-muted)] hover:underline">
            Back
          </Link>
        }
      />
      <div className="mx-auto max-w-2xl space-y-3 px-4 py-4">
        <p className="text-sm text-[var(--color-text-muted)]">
          Customize how receipts and A4 invoices look when printed. Built-in templates can be
          edited; their structure is fixed.
        </p>
        <ul className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
          {templates.map((t, i) => (
            <li key={t.id} className={i === 0 ? '' : 'border-t border-[var(--color-border)]'}>
              <Link
                to={`/templates/${t.id}`}
                className="flex items-center justify-between gap-3 p-3 hover:bg-[var(--color-surface-2)]"
              >
                <div>
                  <p className="text-sm font-medium">
                    {t.name}{' '}
                    {t.isDefault && (
                      <span className="ml-1 rounded bg-[var(--color-brand)]/15 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-[var(--color-brand)]">
                        Default
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {t.kind === 'receipt' ? 'Thermal receipt (58mm / 80mm)' : 'A4 invoice'}
                  </p>
                </div>
                <span className="text-[var(--color-text-muted)]">›</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

function byKindThenName(a: { kind: string; name: string }, b: { kind: string; name: string }) {
  if (a.kind !== b.kind) return a.kind === 'receipt' ? -1 : 1
  return a.name.localeCompare(b.name)
}
