import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import { db } from '@/db'
import { useCustomers, useSettings } from '@/db/hooks'
import { formatMoney } from '@/lib/money'

export default function OrdersListPage() {
  const settings = useSettings()
  const customers = useCustomers() ?? []
  const orders =
    useLiveQuery(async () => {
      const rows = await db.orders.orderBy('createdAt').toArray()
      return rows.reverse()
    }) ?? []

  const customerName = (id?: string) => customers.find((c) => c.id === id)?.name ?? 'Walk-in'
  const currency = settings?.currency ?? 'USD'
  const locale = settings?.locale

  return (
    <>
      <PageHeader
        title="Sell"
        subtitle={`${orders.length} order${orders.length === 1 ? '' : 's'}`}
        right={
          <Link to="/sell/new">
            <Button size="sm">+ New</Button>
          </Link>
        }
      />
      <div className="mx-auto max-w-2xl space-y-3 px-4 py-4">
        {orders.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center text-sm text-[var(--color-text-muted)]">
            No orders yet. Tap + New to start one.
          </p>
        ) : (
          <ul className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            {orders.map((o, i) => (
              <li key={o.id} className={i === 0 ? '' : 'border-t border-[var(--color-border)]'}>
                <Link
                  to={`/sell/${o.id}`}
                  className="flex items-center justify-between gap-3 p-3 hover:bg-[var(--color-surface-2)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{o.number}</p>
                    <p className="truncate text-xs text-[var(--color-text-muted)]">
                      {customerName(o.customerId)} · {o.items.length} item
                      {o.items.length === 1 ? '' : 's'} ·{' '}
                      {new Date(o.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">
                      {formatMoney(o.total, currency, locale)}
                    </p>
                    <p
                      className={`text-xs capitalize ${
                        o.status === 'cancelled'
                          ? 'text-[var(--color-danger)]'
                          : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      {o.status}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
