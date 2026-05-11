import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import MoneyInput from '@/components/ui/MoneyInput'
import ProductPicker from '@/components/ProductPicker'
import PartyPicker from '@/components/PartyPicker'
import { db } from '@/db'
import { applyStockDelta } from '@/db/movements'
import { useCustomers, useSettings } from '@/db/hooks'
import { newDocNumber, newId } from '@/lib/id'
import { fromCents, formatMoney, getCurrencySymbol, toCents } from '@/lib/money'
import { calcTotals } from '@/lib/totals'
import type { LineItem, Product } from '@/db/schema'

interface DraftLine {
  productId: string
  sku: string
  name: string
  unit: string
  stockOnHand: number
  qty: string
  unitPrice: string
}

function lineTotalCents(l: DraftLine): number {
  const qty = Number(l.qty) || 0
  const price = Number(l.unitPrice) || 0
  return Math.round(qty * toCents(price))
}

export default function OrderFormPage() {
  const navigate = useNavigate()
  const settings = useSettings()
  const customers = useCustomers() ?? []
  const [customerId, setCustomerId] = useState<string | undefined>(undefined)
  const [lines, setLines] = useState<DraftLine[]>([])
  const [discount, setDiscount] = useState('0')
  const [taxRate, setTaxRate] = useState('0')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const currency = settings?.currency ?? 'IDR'
  const locale = settings?.locale
  const currencySymbol = settings?.currencySymbol || getCurrencySymbol(currency, locale)

  const totals = calcTotals(
    lines.map((l) => ({ lineTotal: lineTotalCents(l) })),
    toCents(Number(discount) || 0),
    (Number(taxRate) || 0) / 100,
  )

  function addProduct(p: Product) {
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === p.id)
      if (existing) {
        return prev.map((l) =>
          l.productId === p.id ? { ...l, qty: String((Number(l.qty) || 0) + 1) } : l,
        )
      }
      return [
        ...prev,
        {
          productId: p.id,
          sku: p.sku,
          name: p.name,
          unit: p.unit,
          stockOnHand: p.stockQty,
          qty: '1',
          unitPrice: p.price ? fromCents(p.price).toString() : '',
        },
      ]
    })
  }

  function patchLine(productId: string, patch: Partial<DraftLine>) {
    setLines((prev) => prev.map((l) => (l.productId === productId ? { ...l, ...patch } : l)))
  }

  function removeLine(productId: string) {
    setLines((prev) => prev.filter((l) => l.productId !== productId))
  }

  async function confirm() {
    setErr(null)
    if (lines.length === 0) {
      setErr('Add at least one item.')
      return
    }
    for (const l of lines) {
      const qty = Number(l.qty)
      const price = Number(l.unitPrice)
      if (!Number.isFinite(qty) || qty <= 0) {
        setErr(`Invalid quantity for ${l.name}.`)
        return
      }
      if (!Number.isFinite(price) || price < 0) {
        setErr(`Invalid price for ${l.name}.`)
        return
      }
      if (qty > l.stockOnHand) {
        setErr(`${l.name}: only ${l.stockOnHand} ${l.unit} on hand.`)
        return
      }
    }

    setSubmitting(true)
    try {
      const now = Date.now()
      const id = newId()
      const number = newDocNumber('ORD')
      const items: LineItem[] = lines.map((l) => {
        const qty = Number(l.qty)
        const unitPrice = toCents(Number(l.unitPrice))
        return {
          productId: l.productId,
          sku: l.sku,
          name: l.name,
          qty,
          unitPrice,
          lineTotal: Math.round(qty * unitPrice),
        }
      })
      const t = calcTotals(items, toCents(Number(discount) || 0), (Number(taxRate) || 0) / 100)

      await db.transaction('rw', db.orders, db.stockMovements, db.products, async () => {
        await db.orders.add({
          id,
          number,
          customerId,
          status: 'confirmed',
          items,
          discount: toCents(Number(discount) || 0),
          taxRate: (Number(taxRate) || 0) / 100,
          subtotal: t.subtotal,
          taxAmount: t.taxAmount,
          total: t.total,
          createdAt: now,
          updatedAt: now,
        })
        for (const item of items) {
          await applyStockDelta({
            productId: item.productId,
            qty: -item.qty,
            type: 'sale',
            refType: 'order',
            refId: id,
          })
        }
      })
      navigate(`/sell/${id}`)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Save failed.')
      setSubmitting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="New order"
        right={
          <Link to="/sell" className="text-sm text-[var(--color-text-muted)] hover:underline">
            Back
          </Link>
        }
      />
      <div className="mx-auto max-w-2xl space-y-4 px-4 pt-4 pb-32">
        <Field label="Customer" hint="Optional. Type to search or add a new one.">
          <PartyPicker
            parties={customers}
            selectedId={customerId}
            onSelect={setCustomerId}
            placeholder="Walk-in"
            noneLabel="— Walk-in —"
            onCreate={async (name) => {
              const newCustomerId = newId()
              await db.customers.add({ id: newCustomerId, name, createdAt: Date.now() })
              return { id: newCustomerId }
            }}
          />
        </Field>

        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--color-text-muted)]">Items</h2>
            <Button size="sm" variant="secondary" onClick={() => setPickerOpen(true)}>
              + Add
            </Button>
          </div>
          {lines.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-center text-sm text-[var(--color-text-muted)]">
              No items yet. Tap + Add or scan a barcode.
            </p>
          ) : (
            <ul className="space-y-2">
              {lines.map((l) => {
                const overstock = (Number(l.qty) || 0) > l.stockOnHand
                return (
                  <li
                    key={l.productId}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{l.name}</p>
                        <p className="truncate text-xs text-[var(--color-text-muted)]">
                          {l.sku} · {l.stockOnHand} {l.unit} on hand
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLine(l.productId)}
                        className="text-xl leading-none text-[var(--color-text-muted)]"
                        aria-label="Remove"
                      >
                        ×
                      </button>
                    </div>
                    <div className="mt-2 grid grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1.4fr)] gap-2">
                      <Field label="Qty" htmlFor={`qty-${l.productId}`}>
                        <Input
                          id={`qty-${l.productId}`}
                          inputMode="numeric"
                          invalid={overstock}
                          value={l.qty}
                          onChange={(e) => patchLine(l.productId, { qty: e.target.value })}
                        />
                      </Field>
                      <Field label="Price" htmlFor={`price-${l.productId}`}>
                        <MoneyInput
                          id={`price-${l.productId}`}
                          symbol={currencySymbol}
                          value={l.unitPrice}
                          onChange={(e) =>
                            patchLine(l.productId, { unitPrice: e.target.value })
                          }
                        />
                      </Field>
                      <Field label="Line total">
                        <div className="flex h-11 items-center justify-end text-right text-sm font-semibold">
                          {formatMoney(lineTotalCents(l), currency, locale)}
                        </div>
                      </Field>
                    </div>
                    {overstock && (
                      <p className="mt-1 text-xs text-[var(--color-danger)]">
                        Exceeds stock on hand.
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-medium text-[var(--color-text-muted)]">Adjustments</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Discount" htmlFor="discount">
              <MoneyInput
                id="discount"
                symbol={currencySymbol}
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
              />
            </Field>
            <Field label="Tax rate %" htmlFor="taxRate">
              <Input
                id="taxRate"
                inputMode="decimal"
                placeholder="0"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
              />
            </Field>
          </div>
        </section>

        {err && (
          <p className="rounded-lg bg-[var(--color-surface-2)] p-3 text-sm text-[var(--color-danger)]">
            {err}
          </p>
        )}

        <div className="sticky bottom-20 space-y-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-3 backdrop-blur">
          <Row label="Subtotal" value={formatMoney(totals.subtotal, currency, locale)} />
          {Number(discount) > 0 && (
            <Row
              label="Discount"
              value={`− ${formatMoney(toCents(Number(discount)), currency, locale)}`}
            />
          )}
          {totals.taxAmount > 0 && (
            <Row label="Tax" value={formatMoney(totals.taxAmount, currency, locale)} />
          )}
          <Row label="Total" value={formatMoney(totals.total, currency, locale)} bold />
          <Button
            className="w-full"
            size="lg"
            onClick={() => void confirm()}
            disabled={submitting || lines.length === 0}
          >
            {submitting ? 'Confirming…' : 'Confirm sale'}
          </Button>
        </div>
      </div>

      <ProductPicker
        open={pickerOpen}
        onPick={addProduct}
        onClose={() => setPickerOpen(false)}
        excludeOutOfStock
      />
    </>
  )
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex items-center justify-between ${bold ? 'text-base font-semibold' : 'text-sm'}`}>
      <span className={bold ? '' : 'text-[var(--color-text-muted)]'}>{label}</span>
      <span>{value}</span>
    </div>
  )
}
