import { db } from './index'
import { newId } from '@/lib/id'
import type { Product } from './schema'

export interface FindOrCreateOptions {
  /** Treat the input as a barcode (also writes it to product.barcode). */
  isBarcode?: boolean
}

export interface FindOrCreateResult {
  product: Product
  created: boolean
}

/**
 * Look up a product by SKU first, then by barcode. If neither matches, create
 * a placeholder product using the input as both SKU and name (and barcode if
 * `isBarcode` is set). Default unit "pcs", price/cost/stock all zero.
 *
 * Used by the receive-stock flow so users don't have to pre-create every
 * product before recording incoming inventory.
 */
export async function findOrCreateProductByCode(
  rawValue: string,
  opts: FindOrCreateOptions = {},
): Promise<FindOrCreateResult> {
  const value = rawValue.trim()
  if (!value) throw new Error('Empty SKU/barcode.')

  const bySku = await db.products.where('sku').equals(value).first()
  if (bySku) return { product: bySku, created: false }

  const byBarcode = await db.products.where('barcode').equals(value).first()
  if (byBarcode) return { product: byBarcode, created: false }

  const now = Date.now()
  const product: Product = {
    id: newId(),
    sku: value,
    barcode: opts.isBarcode ? value : undefined,
    name: value,
    unit: 'pcs',
    price: 0,
    cost: 0,
    stockQty: 0,
    archived: false,
    createdAt: now,
    updatedAt: now,
  }
  await db.products.add(product)
  return { product, created: true }
}
