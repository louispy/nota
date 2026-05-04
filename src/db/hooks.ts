import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './index'
import type {
  Category,
  Customer,
  Product,
  Settings,
  StockMovement,
  Supplier,
} from './schema'

export function useSettings(): Settings | undefined {
  return useLiveQuery(() => db.settings.get('singleton'))
}

export async function updateSettings(patch: Partial<Omit<Settings, 'id'>>): Promise<void> {
  await db.settings.update('singleton', patch)
}

export function useActiveProducts(): Product[] | undefined {
  return useLiveQuery(async () => {
    const all = await db.products.orderBy('name').toArray()
    return all.filter((p) => !p.archived)
  })
}

export function useProductById(id: string | undefined): Product | undefined {
  return useLiveQuery(() => (id ? db.products.get(id) : undefined), [id])
}

export function useProductByBarcode(barcode: string | undefined): Product | undefined {
  return useLiveQuery(
    () => (barcode ? db.products.where('barcode').equals(barcode).first() : undefined),
    [barcode],
  )
}

export function useCategories(): Category[] | undefined {
  return useLiveQuery(() => db.categories.orderBy('name').toArray())
}

export function useCustomers(): Customer[] | undefined {
  return useLiveQuery(() => db.customers.orderBy('name').toArray())
}

export function useSuppliers(): Supplier[] | undefined {
  return useLiveQuery(() => db.suppliers.orderBy('name').toArray())
}

export function useStockMovementsForProduct(
  productId: string | undefined,
): StockMovement[] | undefined {
  return useLiveQuery(async () => {
    if (!productId) return undefined
    const rows = await db.stockMovements.where('productId').equals(productId).sortBy('createdAt')
    return rows.reverse()
  }, [productId])
}
