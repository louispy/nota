import { lazy, Suspense, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import MoneyInput from '@/components/ui/MoneyInput'
import ProductPicker from '@/components/ProductPicker'
import PartyPicker from '@/components/PartyPicker'
import { db } from '@/db'
import { applyStockDelta } from '@/db/movements'
import { findOrCreateProductByCode } from '@/db/products'
import { useSettings, useSuppliers } from '@/db/hooks'
import { newDocNumber, newId } from '@/lib/id'
import { fromCents, formatMoney, getCurrencySymbol, toCents } from '@/lib/money'
import type { IncomingLineItem, Product } from '@/db/schema'

const Scanner = lazy(() => import('@/components/Scanner'))

interface DraftLine {
  productId: string
  sku: string
  name: string
  unit: string
  qty: string
  unitCost: string
  /** Tagged when this line's product was created on the fly via Quick add. */
  isNew?: boolean
}

function lineTotal(line: DraftLine): number {
  const qty = Number(line.qty) || 0
  const unit = Number(line.unitCost) || 0
  return Math.round(qty * toCents(unit))
}

export default function IncomingStockFormPage() {
  const navigate = useNavigate()
  const settings = useSettings()
  const suppliers = useSuppliers() ?? []
  const [supplierId, setSupplierId] = useState<string | undefined>(undefined)
  const [lines, setLines] = useState<DraftLine[]>([])
  const [note, setNote] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [scanOpen, setScanOpen] = useState(false)
  const [quickValue, setQuickValue] = useState('')
  const [quickBusy, setQuickBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const currency = settings?.currency ?? 'IDR'
  const locale = settings?.locale
  const currencySymbol = settings?.currencySymbol || getCurrencySymbol(currency, locale)
  const total = lines.reduce((s, l) => s + lineTotal(l), 0)

  function addProduct(p: Product, opts: { isNew?: boolean } = {}) {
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
          qty: '1',
          unitCost: p.cost ? fromCents(p.cost).toString() : '',
          isNew: opts.isNew,
        },
      ]
    })
  }

  async function quickAdd(value: string, fromScanner = false) {
    const v = value.trim()
    if (!v) return
    setErr(null)
    setQuickBusy(true)
    try {
      const { product, created } = await findOrCreateProductByCode(v, {
        isBarcode: fromScanner,
      })
      addProduct(product, { isNew: created })
      setQuickValue('')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed.')
    } finally {
      setQuickBusy(false)
    }
  }

  function patchLine(productId: string, patch: Partial<DraftLine>) {
    setLines((prev) => prev.map((l) => (l.productId === productId ? { ...l, ...patch } : l)))
  }

  function removeLine(productId: string) {
    setLines((prev) => prev.filter((l) => l.productId !== productId))
  }

  async function submit() {
    setErr(null)
    if (lines.length === 0) {
      setErr('Add at least one product.')
      return
    }
    for (const l of lines) {
      const qty = Number(l.qty)
      const cost = Number(l.unitCost)
      if (!Number.isFinite(qty) || qty <= 0) {
        setErr(`Invalid quantity for ${l.name}.`)
        return
      }
      if (!Number.isFinite(cost) || cost < 0) {
        setErr(`Invalid unit cost for ${l.name}.`)
        return
      }
    }

    setSubmitting(true)
    try {
      const now = Date.now()
      const id = newId()
      const number = newDocNumber('IN')
      const items: IncomingLineItem[] = lines.map((l) => {
        const qty = Number(l.qty)
        const unitCost = toCents(Number(l.unitCost))
        return {
          productId: l.productId,
          sku: l.sku,
          name: l.name,
          qty,
          unitCost,
          lineTotal: Math.round(qty * unitCost),
        }
      })
      const totalCents = items.reduce((s, i) => s + i.lineTotal, 0)

      await db.transaction(
        'rw',
        db.incomingStock,
        db.stockMovements,
        db.products,
        async () => {
          await db.incomingStock.add({
            id,
            number,
            supplierId,
            items,
            total: totalCents,
            note: note.trim() || undefined,
            receivedAt: now,
            createdAt: now,
          })
          for (const item of items) {
            await applyStockDelta({
              productId: item.productId,
              qty: item.qty,
              type: 'incoming',
              refType: 'incomingStock',
              refId: id,
              unitCost: item.unitCost,
            })
          }
        },
      )
      navigate('/stock/incoming')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Save failed.')
      setSubmitting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Receive stock"
        subtitle="New record"
        right={
          <Link
            to="/stock/incoming"
            className="text-sm text-[var(--color-text-muted)] hover:underline"
          >
            Back
          </Link>
        }
      />
      <div className="mx-auto max-w-2xl space-y-4 px-4 pt-4 pb-32">
        <Field label="Supplier" hint="Optional. Type to search or add a new one.">
          <PartyPicker
            parties={suppliers}
            selectedId={supplierId}
            onSelect={setSupplierId}
            placeholder="Pick supplier"
            onCreate={async (name) => {
              const newSupplierId = newId()
              await db.suppliers.add({ id: newSupplierId, name, createdAt: Date.now() })
              return { id: newSupplierId }
            }}
          />
        </Field>

        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--color-text-muted)]">Items</h2>
            <Button size="sm" variant="secondary" onClick={() => setPickerOpen(true)}>
              Browse
            </Button>
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void quickAdd(quickValue)
            }}
          >
            <Input
              placeholder="Type or scan SKU / barcode"
              autoComplete="off"
              autoCapitalize="characters"
              value={quickValue}
              onChange={(e) => setQuickValue(e.target.value)}
              disabled={quickBusy}
            />
            <Button
              type="button"
              variant="secondary"
              onClick={() => setScanOpen(true)}
              disabled={quickBusy}
            >
              Scan
            </Button>
            <Button type="submit" disabled={quickBusy || !quickValue.trim()}>
              {quickBusy ? '…' : 'Add'}
            </Button>
          </form>
          <p className="text-xs text-[var(--color-text-muted)]">
            New SKU? It's created automatically with the SKU as its name. Edit the product later
            from Stock to set price and unit.
          </p>
          {lines.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-center text-sm text-[var(--color-text-muted)]">
              No items yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {lines.map((l) => (
                <li
                  key={l.productId}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium">{l.name}</p>
                        {l.isNew && (
                          <span className="shrink-0 rounded bg-[var(--color-success)]/15 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-[var(--color-success)]">
                            New
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-[var(--color-text-muted)]">
                        {l.sku} · {l.unit}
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
                        value={l.qty}
                        onChange={(e) => patchLine(l.productId, { qty: e.target.value })}
                      />
                    </Field>
                    <Field label="Unit cost" htmlFor={`cost-${l.productId}`}>
                      <MoneyInput
                        id={`cost-${l.productId}`}
                        symbol={currencySymbol}
                        value={l.unitCost}
                        onChange={(e) => patchLine(l.productId, { unitCost: e.target.value })}
                      />
                    </Field>
                    <Field label="Line total">
                      <div className="flex h-11 items-center justify-end text-right text-sm font-semibold">
                        {formatMoney(lineTotal(l), currency, locale)}
                      </div>
                    </Field>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Field label="Note" htmlFor="note">
          <Textarea
            id="note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>

        {err && (
          <p className="rounded-lg bg-[var(--color-surface-2)] p-3 text-sm text-[var(--color-danger)]">
            {err}
          </p>
        )}

        <div className="sticky bottom-20 flex items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-3 backdrop-blur">
          <div>
            <p className="text-xs text-[var(--color-text-muted)]">Total</p>
            <p className="text-lg font-semibold">{formatMoney(total, currency, locale)}</p>
          </div>
          <Button onClick={() => void submit()} disabled={submitting || lines.length === 0}>
            {submitting ? 'Saving…' : 'Save & receive'}
          </Button>
        </div>
      </div>

      <ProductPicker
        open={pickerOpen}
        onPick={(p, opts) => addProduct(p, { isNew: opts?.created })}
        onClose={() => setPickerOpen(false)}
        allowCreate
      />

      {scanOpen && (
        <Suspense fallback={null}>
          <Scanner
            open={scanOpen}
            onScan={(code) => {
              setScanOpen(false)
              void quickAdd(code, true)
            }}
            onClose={() => setScanOpen(false)}
          />
        </Suspense>
      )}
    </>
  )
}
