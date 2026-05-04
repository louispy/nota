import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import PageHeader from '@/components/PageHeader'
import { db } from '@/db'
import { useCustomers, useSettings } from '@/db/hooks'
import { formatMoney } from '@/lib/money'
import type { InvoiceStatus } from '@/db/schema'

const statusBadge: Record<InvoiceStatus, { label: string; cls: string }> = {
  unpaid: { label: 'Unpaid', cls: 'bg-[var(--color-warning)]/15 text-[var(--color-warning)]' },
  partial: { label: 'Partial', cls: 'bg-[var(--color-brand)]/15 text-[var(--color-brand)]' },
  paid: { label: 'Paid', cls: 'bg-[var(--color-success)]/15 text-[var(--color-success)]' },
  void: { label: 'Void', cls: 'bg-[var(--color-text-muted)]/15 text-[var(--color-text-muted)]' },
}

export default function InvoicesListPage() {
  const settings = useSettings()
  const customers = useCustomers() ?? []
  const invoices =
    useLiveQuery(async () => {
      const rows = await db.invoices.orderBy('issuedAt').toArray()
      return rows.reverse()
    }) ?? []

  const customerName = (id?: string) => customers.find((c) => c.id === id)?.name ?? 'Walk-in'
  const currency = settings?.currency ?? 'USD'
  const locale = settings?.locale

  return (
    <>
      <PageHeader
        title="Invoices"
        subtitle={`${invoices.length} invoice${invoices.length === 1 ? '' : 's'}`}
      />
      <div className="mx-auto max-w-2xl space-y-3 px-4 py-4">
        {invoices.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center text-sm text-[var(--color-text-muted)]">
            No invoices yet. Confirm an order, then tap "Generate invoice".
          </p>
        ) : (
          <ul className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            {invoices.map((inv, i) => {
              const badge = statusBadge[inv.status]
              return (
                <li key={inv.id} className={i === 0 ? '' : 'border-t border-[var(--color-border)]'}>
                  <Link
                    to={`/invoices/${inv.id}`}
                    className="flex items-center justify-between gap-3 p-3 hover:bg-[var(--color-surface-2)]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium">{inv.number}</p>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] uppercase tracking-wide ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="truncate text-xs text-[var(--color-text-muted)]">
                        {customerName(inv.customerId)} ·{' '}
                        {new Date(inv.issuedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">
                        {formatMoney(inv.total, currency, locale)}
                      </p>
                      {inv.status !== 'paid' && inv.paidAmount > 0 && (
                        <p className="text-xs text-[var(--color-text-muted)]">
                          Paid {formatMoney(inv.paidAmount, currency, locale)}
                        </p>
                      )}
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
