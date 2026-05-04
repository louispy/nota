import { db } from './index'
import { newId } from '@/lib/id'
import type { Cents } from '@/lib/money'
import type { ID, StockMovementType } from './schema'

export interface StockDeltaInput {
  productId: ID
  qty: number
  type: StockMovementType
  refType?: string
  refId?: ID
  unitCost?: Cents
  note?: string
}

export async function applyStockDelta(input: StockDeltaInput): Promise<void> {
  const now = Date.now()
  await db.stockMovements.add({
    id: newId(),
    productId: input.productId,
    qty: input.qty,
    type: input.type,
    refType: input.refType,
    refId: input.refId,
    unitCost: input.unitCost,
    note: input.note,
    createdAt: now,
  })
  await db.products
    .where('id')
    .equals(input.productId)
    .modify((p) => {
      p.stockQty += input.qty
      p.updatedAt = now
    })
}
