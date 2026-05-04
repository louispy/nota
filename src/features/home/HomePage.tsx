import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import PageHeader from '@/components/PageHeader'
import { db } from '@/db'
import { useSettings } from '@/db/hooks'
import { formatMoney } from '@/lib/money'

const quickActions = [
  { to: '/sell/new', label: 'New Order', icon: '🛒' },
  { to: '/stock/incoming/new', label: 'Receive Stock', icon: '📥' },
  { to: '/invoices', label: 'Invoices', icon: '🧾' },
  { to: '/stock', label: 'Stock', icon: '📦' },
]

export default function HomePage() {
  const settings = useSettings()
  const currency = settings?.currency ?? 'USD'
  const locale = settings?.locale

  const today = useLiveQuery(async () => {
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    const startMs = start.getTime()
    const orders = await db.orders.where('createdAt').aboveOrEqual(startMs).toArray()
    const sales = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0)
    return { count: orders.length, sales }
  })

  const lowStock = useLiveQuery(async () => {
    const all = await db.products.toArray()
    return all.filter(
      (p) =>
        !p.archived &&
        typeof p.lowStockThreshold === 'number' &&
        p.stockQty <= p.lowStockThreshold,
    )
  })

  return (
    <>
      <PageHeader title={settings?.businessName ?? 'Nota'} subtitle="Offline. Mobile. Yours." />
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-4">
        <section>
          <h2 className="mb-3 text-sm font-medium text-[var(--color-text-muted)]">Quick actions</h2>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((a) => (
              <Link
                key={a.to}
                to={a.to}
                className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] text-center transition active:scale-[0.98]"
              >
                <span className="text-3xl" aria-hidden>
                  {a.icon}
                </span>
                <span className="text-sm font-medium">{a.label}</span>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-medium text-[var(--color-text-muted)]">Today</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <p className="text-xs text-[var(--color-text-muted)]">Orders</p>
              <p className="mt-1 text-2xl font-semibold">{today?.count ?? 0}</p>
            </div>
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <p className="text-xs text-[var(--color-text-muted)]">Sales</p>
              <p className="mt-1 text-2xl font-semibold">
                {formatMoney(today?.sales ?? 0, currency, locale)}
              </p>
            </div>
          </div>
        </section>

        {lowStock && lowStock.length > 0 && (
          <section>
            <h2 className="mb-3 text-sm font-medium text-[var(--color-text-muted)]">
              Low stock ({lowStock.length})
            </h2>
            <ul className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              {lowStock.slice(0, 5).map((p, i) => (
                <li
                  key={p.id}
                  className={i === 0 ? '' : 'border-t border-[var(--color-border)]'}
                >
                  <Link
                    to={`/stock/products/${p.id}`}
                    className="flex items-center justify-between gap-3 p-3 hover:bg-[var(--color-surface-2)]"
                  >
                    <span className="truncate text-sm">{p.name}</span>
                    <span className="text-xs text-[var(--color-warning)]">
                      {p.stockQty} {p.unit}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  )
}
