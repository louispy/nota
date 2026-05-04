import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import { db } from '@/db'
import { useCustomers, useSettings } from '@/db/hooks'
import { newDocNumber, newId } from '@/lib/id'
import { formatMoney } from '@/lib/money'

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const settings = useSettings()
  const customers = useCustomers() ?? []
  const order = useLiveQuery(() => (id ? db.orders.get(id) : undefined), [id])
  const existingInvoice = useLiveQuery(
    () => (id ? db.invoices.where('orderId').equals(id).first() : undefined),
    [id],
  )
  const [generating, setGenerating] = useState(false)

  const currency = settings?.currency ?? 'USD'
  const locale = settings?.locale

  if (order === undefined) {
    return (
      <>
        <PageHeader title="Order" />
        <div className="mx-auto max-w-2xl px-4 py-4 text-sm text-[var(--color-text-muted)]">
          Loading…
        </div>
      </>
    )
  }
  if (order === null) {
    return (
      <>
        <PageHeader title="Order" />
        <div className="mx-auto max-w-2xl px-4 py-4 text-sm text-[var(--color-text-muted)]">
          Not found.
        </div>
      </>
    )
  }

  const customer = customers.find((c) => c.id === order.customerId)

  async function generateInvoice() {
    if (!order || !id) return
    if (existingInvoice) {
      navigate(`/invoices/${existingInvoice.id}`)
      return
    }
    setGenerating(true)
    try {
      const now = Date.now()
      const invId = newId()
      await db.invoices.add({
        id: invId,
        number: newDocNumber('INV'),
        orderId: order.id,
        customerId: order.customerId,
        items: order.items,
        subtotal: order.subtotal,
        taxAmount: order.taxAmount,
        total: order.total,
        paidAmount: 0,
        status: 'unpaid',
        issuedAt: now,
        createdAt: now,
      })
      navigate(`/invoices/${invId}`)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <>
      <PageHeader
        title={order.number}
        subtitle={new Date(order.createdAt).toLocaleString()}
        right={
          <Link to="/sell" className="text-sm text-[var(--color-text-muted)] hover:underline">
            Back
          </Link>
        }
      />
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)]">Customer</p>
          <p className="text-sm">{customer?.name ?? 'Walk-in'}</p>
          <p className="mt-3 text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
            Status
          </p>
          <p className="text-sm capitalize">{order.status}</p>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-medium text-[var(--color-text-muted)]">Items</h2>
          <ul className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            {order.items.map((item, i) => (
              <li
                key={i}
                className={`flex items-center justify-between gap-3 p-3 ${i === 0 ? '' : 'border-t border-[var(--color-border)]'}`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.name}</p>
                  <p className="truncate text-xs text-[var(--color-text-muted)]">
                    {item.sku} · {item.qty} × {formatMoney(item.unitPrice, currency, locale)}
                  </p>
                </div>
                <span className="text-sm font-semibold">
                  {formatMoney(item.lineTotal, currency, locale)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <Row label="Subtotal" value={formatMoney(order.subtotal, currency, locale)} />
          {order.discount > 0 && (
            <Row label="Discount" value={`− ${formatMoney(order.discount, currency, locale)}`} />
          )}
          {order.taxAmount > 0 && (
            <Row label="Tax" value={formatMoney(order.taxAmount, currency, locale)} />
          )}
          <Row label="Total" value={formatMoney(order.total, currency, locale)} bold />
        </section>

        <div className="flex justify-end">
          <Button onClick={() => void generateInvoice()} disabled={generating}>
            {existingInvoice
              ? 'Open invoice'
              : generating
                ? 'Generating…'
                : 'Generate invoice'}
          </Button>
        </div>
      </div>
    </>
  )
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div
      className={`flex items-center justify-between ${bold ? 'text-base font-semibold' : 'text-sm'}`}
    >
      <span className={bold ? '' : 'text-[var(--color-text-muted)]'}>{label}</span>
      <span>{value}</span>
    </div>
  )
}
