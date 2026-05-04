import { Link, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import PageHeader from '@/components/PageHeader'
import { db } from '@/db'
import { useSettings, useSuppliers } from '@/db/hooks'
import { formatMoney } from '@/lib/money'

export default function IncomingStockDetailPage() {
  const { id } = useParams<{ id: string }>()
  const settings = useSettings()
  const suppliers = useSuppliers() ?? []
  const row = useLiveQuery(() => (id ? db.incomingStock.get(id) : undefined), [id])

  const currency = settings?.currency ?? 'USD'
  const locale = settings?.locale

  if (row === undefined) {
    return (
      <>
        <PageHeader title="Receive stock" />
        <div className="mx-auto max-w-2xl px-4 py-4 text-sm text-[var(--color-text-muted)]">
          Loading…
        </div>
      </>
    )
  }
  if (row === null) {
    return (
      <>
        <PageHeader title="Receive stock" />
        <div className="mx-auto max-w-2xl px-4 py-4 text-sm text-[var(--color-text-muted)]">
          Not found.
        </div>
      </>
    )
  }

  const supplier = suppliers.find((s) => s.id === row.supplierId)

  return (
    <>
      <PageHeader
        title={row.number}
        subtitle={new Date(row.receivedAt).toLocaleString()}
        right={
          <Link
            to="/stock/incoming"
            className="text-sm text-[var(--color-text-muted)] hover:underline"
          >
            Back
          </Link>
        }
      />
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)]">Supplier</p>
          <p className="text-sm">{supplier?.name ?? '—'}</p>
          {row.note && (
            <>
              <p className="mt-3 text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
                Note
              </p>
              <p className="whitespace-pre-wrap text-sm">{row.note}</p>
            </>
          )}
        </section>

        <section>
          <h2 className="mb-2 text-sm font-medium text-[var(--color-text-muted)]">Items</h2>
          <ul className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            {row.items.map((item, i) => (
              <li
                key={i}
                className={`flex items-center justify-between gap-3 p-3 ${i === 0 ? '' : 'border-t border-[var(--color-border)]'}`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.name}</p>
                  <p className="truncate text-xs text-[var(--color-text-muted)]">
                    {item.sku} · {item.qty} × {formatMoney(item.unitCost, currency, locale)}
                  </p>
                </div>
                <span className="text-sm font-semibold">
                  {formatMoney(item.lineTotal, currency, locale)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="flex items-center justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <span className="text-sm text-[var(--color-text-muted)]">Total</span>
          <span className="text-lg font-semibold">{formatMoney(row.total, currency, locale)}</span>
        </div>
      </div>
    </>
  )
}
