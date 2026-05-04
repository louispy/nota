import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import { db } from '@/db'
import { useSettings, useSuppliers } from '@/db/hooks'
import { formatMoney } from '@/lib/money'

export default function IncomingStockListPage() {
  const settings = useSettings()
  const suppliers = useSuppliers() ?? []
  const incoming =
    useLiveQuery(async () => {
      const rows = await db.incomingStock.orderBy('receivedAt').toArray()
      return rows.reverse()
    }) ?? []

  const supplierName = (id?: string) => suppliers.find((s) => s.id === id)?.name

  const currency = settings?.currency ?? 'USD'
  const locale = settings?.locale

  return (
    <>
      <PageHeader
        title="Receive stock"
        subtitle={`${incoming.length} record${incoming.length === 1 ? '' : 's'}`}
        right={
          <>
            <Link to="/stock" className="text-sm text-[var(--color-text-muted)] hover:underline">
              Back
            </Link>
            <Link to="/stock/incoming/new">
              <Button size="sm">+ Receive</Button>
            </Link>
          </>
        }
      />
      <div className="mx-auto max-w-2xl space-y-3 px-4 py-4">
        {incoming.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center text-sm text-[var(--color-text-muted)]">
            No goods received yet. Tap + Receive to record incoming stock.
          </p>
        ) : (
          <ul className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            {incoming.map((row, i) => (
              <li key={row.id} className={i === 0 ? '' : 'border-t border-[var(--color-border)]'}>
                <Link
                  to={`/stock/incoming/${row.id}`}
                  className="flex items-center justify-between gap-3 p-3 hover:bg-[var(--color-surface-2)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{row.number}</p>
                    <p className="truncate text-xs text-[var(--color-text-muted)]">
                      {supplierName(row.supplierId) ?? '—'} · {row.items.length} item
                      {row.items.length === 1 ? '' : 's'} ·{' '}
                      {new Date(row.receivedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold">
                    {formatMoney(row.total, currency, locale)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
