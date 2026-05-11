import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { db } from '@/db'
import { useSettings } from '@/db/hooks'
import { formatMoney } from '@/lib/money'

export default function ProductsListPage() {
  const settings = useSettings()
  const [query, setQuery] = useState('')
  const [showArchived, setShowArchived] = useState(false)

  const products =
    useLiveQuery(
      async () => {
        const all = await db.products.orderBy('name').toArray()
        return all.filter((p) => showArchived || !p.archived)
      },
      [showArchived],
    ) ?? []

  const categories = useLiveQuery(() => db.categories.toArray()) ?? []
  const categoryName = (id?: string) => (id ? (categories.find((c) => c.id === id)?.name ?? '') : '')

  const q = query.trim().toLowerCase()
  const filtered = q
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.barcode?.toLowerCase().includes(q) ?? false),
      )
    : products

  const currency = settings?.currency ?? 'IDR'
  const locale = settings?.locale

  return (
    <>
      <PageHeader
        title="Stock"
        subtitle={`${filtered.length} product${filtered.length === 1 ? '' : 's'}`}
        right={
          <>
            <Link
              to="/stock/categories"
              className="text-sm text-[var(--color-text-muted)] hover:underline"
            >
              Categories
            </Link>
            <Link
              to="/stock/products/new"
              className="text-sm text-[var(--color-text-muted)] hover:underline"
            >
              + Product
            </Link>
            <Link to="/stock/incoming/new">
              <Button size="sm">+ Receive</Button>
            </Link>
          </>
        }
      />
      <div className="mx-auto max-w-2xl space-y-3 px-4 py-4">
        <Input
          placeholder="Search by name, SKU, or barcode"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <label className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
          />
          Show archived
        </label>

        {filtered.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center text-sm text-[var(--color-text-muted)]">
            {q ? 'No matches.' : 'No products yet. Tap + Receive to receive stock (auto-creates products), or + Product to add one manually.'}
          </p>
        ) : (
          <ul className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            {filtered.map((p, i) => {
              const low =
                typeof p.lowStockThreshold === 'number' && p.stockQty <= p.lowStockThreshold
              return (
                <li key={p.id} className={i === 0 ? '' : 'border-t border-[var(--color-border)]'}>
                  <Link
                    to={`/stock/products/${p.id}`}
                    className="flex items-center justify-between gap-3 p-3 hover:bg-[var(--color-surface-2)]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium">{p.name}</p>
                        {p.archived && (
                          <span className="rounded bg-[var(--color-surface-2)] px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-[var(--color-text-muted)]">
                            archived
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-[var(--color-text-muted)]">
                        {p.sku}
                        {categoryName(p.categoryId) ? ` · ${categoryName(p.categoryId)}` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-lg font-semibold tabular-nums ${low ? 'text-[var(--color-warning)]' : ''}`}
                      >
                        {p.stockQty}
                        <span className="ml-1 text-xs font-normal text-[var(--color-text-muted)]">
                          {p.unit}
                          {low ? ' · low' : ''}
                        </span>
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        {formatMoney(p.price, currency, locale)}
                      </p>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )
}
