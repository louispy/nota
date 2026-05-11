import { lazy, Suspense, useState } from 'react'
import Dialog from '@/components/ui/Dialog'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { useActiveProducts } from '@/db/hooks'
import { useSettings } from '@/db/hooks'
import { findOrCreateProductByCode } from '@/db/products'
import { formatMoney } from '@/lib/money'
import { log } from '@/lib/log'
import type { Product } from '@/db/schema'

// @zxing/browser is large (~700 KB). Load it only when the user opens the scanner.
const Scanner = lazy(() => import('@/components/Scanner'))

interface ProductPickerProps {
  open: boolean
  onPick: (product: Product, opts?: { created?: boolean }) => void
  onClose: () => void
  /** Hide products with stockQty <= 0. Useful for sales. */
  excludeOutOfStock?: boolean
  /**
   * When the search has no match, show a "Create '<query>' as new product"
   * CTA that inserts a product (sku=name=query) and picks it. Useful for the
   * receive-stock flow where the catalog is built up on the fly.
   */
  allowCreate?: boolean
}

export default function ProductPicker({
  open,
  onPick,
  onClose,
  excludeOutOfStock,
  allowCreate,
}: ProductPickerProps) {
  const settings = useSettings()
  const products = useActiveProducts() ?? []
  const [query, setQuery] = useState('')
  const [scanning, setScanning] = useState(false)
  const [creating, setCreating] = useState(false)
  const [lastScannedBarcode, setLastScannedBarcode] = useState<string | null>(null)

  const q = query.trim().toLowerCase()
  const filtered = (
    excludeOutOfStock ? products.filter((p) => p.stockQty > 0) : products
  ).filter((p) =>
    !q
      ? true
      : p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode?.toLowerCase().includes(q) ?? false),
  )

  function handlePick(product: Product, opts?: { created?: boolean }) {
    onPick(product, opts)
    setQuery('')
    setLastScannedBarcode(null)
    onClose()
  }

  function handleScan(code: string) {
    setScanning(false)
    const match = products.find((p) => p.barcode === code)
    if (match && (!excludeOutOfStock || match.stockQty > 0)) {
      handlePick(match)
    } else {
      setQuery(code)
      setLastScannedBarcode(code)
    }
  }

  async function handleCreate() {
    const trimmed = query.trim()
    if (!trimmed) return
    setCreating(true)
    try {
      const isBarcode = trimmed === lastScannedBarcode
      const { product, created } = await findOrCreateProductByCode(trimmed, { isBarcode })
      handlePick(product, { created })
    } catch (e) {
      log.error('picker', 'create-on-the-fly failed', e)
    } finally {
      setCreating(false)
    }
  }

  const currency = settings?.currency ?? 'IDR'
  const locale = settings?.locale

  return (
    <>
      <Dialog open={open} onClose={onClose} title="Pick product">
        <div className="flex gap-2">
          <Input
            placeholder="Search name, SKU, barcode"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <Button variant="secondary" onClick={() => setScanning(true)}>
            Scan
          </Button>
        </div>

        {allowCreate && q && filtered.length === 0 && (
          <Button
            type="button"
            variant="secondary"
            className="mt-3 w-full justify-start"
            onClick={() => void handleCreate()}
            disabled={creating}
          >
            {creating ? 'Creating…' : `+ Create "${query.trim()}" as new product`}
          </Button>
        )}

        <ul className="mt-3 divide-y divide-[var(--color-border)] overflow-hidden rounded-lg border border-[var(--color-border)]">
          {filtered.length === 0 && !(allowCreate && q) && (
            <li className="p-3 text-center text-sm text-[var(--color-text-muted)]">
              {q ? 'No matches.' : 'No products.'}
            </li>
          )}
          {filtered.slice(0, 50).map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => handlePick(p)}
                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-[var(--color-surface-2)]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{p.name}</p>
                  <p className="truncate text-xs text-[var(--color-text-muted)]">
                    {p.sku} · {p.stockQty} {p.unit}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold">
                  {formatMoney(p.price, currency, locale)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Dialog>

      {scanning && (
        <Suspense fallback={null}>
          <Scanner open={scanning} onScan={handleScan} onClose={() => setScanning(false)} />
        </Suspense>
      )}
    </>
  )
}
