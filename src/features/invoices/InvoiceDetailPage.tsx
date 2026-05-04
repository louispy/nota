import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import { db } from '@/db'
import { useCustomers, useSettings } from '@/db/hooks'
import { formatMoney } from '@/lib/money'
import { log } from '@/lib/log'
import { buildInvoicePrintData } from '@/printing/data'
import { getActiveTemplate } from '@/printing/templates'
import PaymentDialog from './PaymentDialog'
import type { InvoiceStatus } from '@/db/schema'

const statusBadge: Record<InvoiceStatus, { label: string; cls: string }> = {
  unpaid: { label: 'Unpaid', cls: 'bg-[var(--color-warning)]/15 text-[var(--color-warning)]' },
  partial: { label: 'Partial', cls: 'bg-[var(--color-brand)]/15 text-[var(--color-brand)]' },
  paid: { label: 'Paid', cls: 'bg-[var(--color-success)]/15 text-[var(--color-success)]' },
  void: { label: 'Void', cls: 'bg-[var(--color-text-muted)]/15 text-[var(--color-text-muted)]' },
}

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [payOpen, setPayOpen] = useState(false)
  const [printing, setPrinting] = useState(false)
  const [printErr, setPrintErr] = useState<string | null>(null)
  const settings = useSettings()
  const customers = useCustomers() ?? []
  const invoice = useLiveQuery(() => (id ? db.invoices.get(id) : undefined), [id])
  const payments =
    useLiveQuery(async () => {
      if (!id) return []
      const rows = await db.payments.where('invoiceId').equals(id).sortBy('paidAt')
      return rows.reverse()
    }, [id]) ?? []

  const currency = settings?.currency ?? 'USD'
  const locale = settings?.locale

  if (invoice === undefined) {
    return (
      <>
        <PageHeader title="Invoice" />
        <div className="mx-auto max-w-2xl px-4 py-4 text-sm text-[var(--color-text-muted)]">
          Loading…
        </div>
      </>
    )
  }
  if (invoice === null) {
    return (
      <>
        <PageHeader title="Invoice" />
        <div className="mx-auto max-w-2xl px-4 py-4 text-sm text-[var(--color-text-muted)]">
          Not found.
        </div>
      </>
    )
  }

  const customer = customers.find((c) => c.id === invoice.customerId)
  const outstanding = Math.max(0, invoice.total - invoice.paidAmount)
  const badge = statusBadge[invoice.status]

  async function printA4() {
    if (!invoice || !settings) return
    setPrinting(true)
    setPrintErr(null)
    try {
      const template = await getActiveTemplate('a4', settings)
      if (!template) throw new Error('No A4 template configured.')
      const data = buildInvoicePrintData({ invoice, customer, settings, template })
      const [{ renderA4Html }, { printHtmlViaIframe }] = await Promise.all([
        import('@/printing/render-a4-html'),
        import('@/printing/transport-a4-browser'),
      ])
      await printHtmlViaIframe(renderA4Html(data))
    } catch (e) {
      log.error('print', 'A4 print failed', e)
      setPrintErr(e instanceof Error ? e.message : 'Print failed.')
    } finally {
      setPrinting(false)
    }
  }

  async function printReceiptBt() {
    if (!invoice || !settings) return
    setPrinting(true)
    setPrintErr(null)
    try {
      const template = await getActiveTemplate('receipt', settings)
      if (!template) throw new Error('No receipt template configured.')
      const profile = settings.defaultPrinterProfileId
        ? await db.printerProfiles.get(settings.defaultPrinterProfileId)
        : await db.printerProfiles.where('kind').equals('bt-58').first()
      if (!profile || profile.kind === 'browser-a4') {
        throw new Error('No Bluetooth printer profile selected. Set one in More → Printers.')
      }
      const data = buildInvoicePrintData({ invoice, customer, settings, template })
      const [{ renderReceiptToEscPos }, { printViaBluetooth }] = await Promise.all([
        import('@/printing/encoder'),
        import('@/printing/transport-bluetooth'),
      ])
      await printViaBluetooth(renderReceiptToEscPos(data, profile), profile)
    } catch (e) {
      log.error('print', 'BT receipt print failed', e)
      setPrintErr(e instanceof Error ? e.message : 'Print failed.')
    } finally {
      setPrinting(false)
    }
  }

  async function shareReceipt() {
    if (!invoice || !settings) return
    setPrinting(true)
    setPrintErr(null)
    try {
      const template = await getActiveTemplate('receipt', settings)
      if (!template) throw new Error('No receipt template configured.')
      const profile = settings.defaultPrinterProfileId
        ? await db.printerProfiles.get(settings.defaultPrinterProfileId)
        : undefined
      const [{ renderReceiptCanvasBlob }, { shareReceiptPng }, { profileWidthMm }] =
        await Promise.all([
          import('@/printing/render-receipt-canvas'),
          import('@/printing/transport-ios-share'),
          import('@/printing/profiles'),
        ])
      const widthMm = profile && profile.kind !== 'browser-a4' ? profileWidthMm(profile) : 58
      const data = buildInvoicePrintData({ invoice, customer, settings, template })
      const blob = await renderReceiptCanvasBlob(data, widthMm, 2)
      await shareReceiptPng(blob, `${invoice.number}.png`)
    } catch (e) {
      log.error('print', 'share receipt failed', e)
      setPrintErr(e instanceof Error ? e.message : 'Share failed.')
    } finally {
      setPrinting(false)
    }
  }

  return (
    <>
      <PageHeader
        title={invoice.number}
        subtitle={new Date(invoice.issuedAt).toLocaleString()}
        right={
          <Link to="/invoices" className="text-sm text-[var(--color-text-muted)] hover:underline">
            Back
          </Link>
        }
      />
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
                Bill to
              </p>
              <p className="text-sm">{customer?.name ?? 'Walk-in'}</p>
              {customer?.address && (
                <p className="whitespace-pre-wrap text-xs text-[var(--color-text-muted)]">
                  {customer.address}
                </p>
              )}
            </div>
            <span
              className={`shrink-0 rounded px-2 py-1 text-xs uppercase tracking-wide ${badge.cls}`}
            >
              {badge.label}
            </span>
          </div>
          {invoice.orderId && (
            <p className="mt-3 text-xs text-[var(--color-text-muted)]">
              From order{' '}
              <Link
                to={`/sell/${invoice.orderId}`}
                className="text-[var(--color-text)] underline"
              >
                {invoice.orderId.slice(0, 6)}…
              </Link>
            </p>
          )}
        </section>

        <section>
          <h2 className="mb-2 text-sm font-medium text-[var(--color-text-muted)]">Items</h2>
          <ul className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            {invoice.items.map((item, i) => (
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
          <Row label="Subtotal" value={formatMoney(invoice.subtotal, currency, locale)} />
          {invoice.taxAmount > 0 && (
            <Row label="Tax" value={formatMoney(invoice.taxAmount, currency, locale)} />
          )}
          <Row label="Total" value={formatMoney(invoice.total, currency, locale)} bold />
          <div className="my-2 border-t border-[var(--color-border)]" />
          <Row label="Paid" value={formatMoney(invoice.paidAmount, currency, locale)} />
          <Row
            label="Outstanding"
            value={formatMoney(outstanding, currency, locale)}
            bold
          />
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-medium text-[var(--color-text-muted)]">Print</h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => void printA4()} disabled={printing}>
              Print A4
            </Button>
            {'bluetooth' in navigator && (
              <Button
                variant="secondary"
                onClick={() => void printReceiptBt()}
                disabled={printing}
              >
                Print receipt (BT)
              </Button>
            )}
            <Button variant="secondary" onClick={() => void shareReceipt()} disabled={printing}>
              Share receipt
            </Button>
          </div>
          {printErr && (
            <p className="rounded-lg bg-[var(--color-surface-2)] p-2 text-xs text-[var(--color-danger)]">
              {printErr}
            </p>
          )}
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--color-text-muted)]">Payments</h2>
            <Button size="sm" onClick={() => setPayOpen(true)} disabled={outstanding === 0}>
              Record payment
            </Button>
          </div>
          {payments.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-center text-sm text-[var(--color-text-muted)]">
              No payments yet.
            </p>
          ) : (
            <ul className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              {payments.map((p, i) => (
                <li
                  key={p.id}
                  className={`flex items-center justify-between gap-3 p-3 text-sm ${i === 0 ? '' : 'border-t border-[var(--color-border)]'}`}
                >
                  <div className="min-w-0">
                    <p className="font-medium capitalize">{p.method}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {new Date(p.paidAt).toLocaleString()}
                      {p.note ? ` · ${p.note}` : ''}
                    </p>
                  </div>
                  <span className="font-semibold">
                    {formatMoney(p.amount, currency, locale)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <PaymentDialog open={payOpen} invoice={invoice} onClose={() => setPayOpen(false)} />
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
