import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useLiveQuery } from 'dexie-react-hooks'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import MoneyInput from '@/components/ui/MoneyInput'
import { db } from '@/db'
import { applyStockDelta } from '@/db/movements'
import { useSettings, useStockMovementsForProduct } from '@/db/hooks'
import { newId } from '@/lib/id'
import { toCents, fromCents, getCurrencySymbol } from '@/lib/money'
import AdjustStockDialog from './AdjustStockDialog'

const moneyString = z
  .string()
  .min(1, 'Required')
  .refine((s) => !Number.isNaN(Number(s)) && Number(s) >= 0, 'Must be a number ≥ 0')

const baseSchema = z.object({
  name: z.string().min(1, 'Required'),
  sku: z.string().min(1, 'Required'),
  barcode: z.string().optional(),
  unit: z.string().min(1, 'Required'),
  price: moneyString,
  cost: moneyString,
  lowStockThreshold: z
    .string()
    .optional()
    .refine(
      (s) => !s || (Number.isInteger(Number(s)) && Number(s) >= 0),
      'Whole number ≥ 0',
    ),
  categoryId: z.string().optional(),
  archived: z.boolean(),
})

const newSchema = baseSchema.extend({
  initialStock: z
    .string()
    .min(1, 'Required')
    .refine((s) => Number.isInteger(Number(s)) && Number(s) >= 0, 'Whole number ≥ 0'),
})

type NewFormValues = z.infer<typeof newSchema>

export default function ProductFormPage() {
  const { id } = useParams<{ id: string }>()
  const isNew = !id || id === 'new'
  const navigate = useNavigate()
  const [skuError, setSkuError] = useState<string | null>(null)
  const [adjustOpen, setAdjustOpen] = useState(false)

  const settings = useSettings()
  const currencySymbol =
    settings?.currencySymbol || getCurrencySymbol(settings?.currency, settings?.locale)
  const product = useLiveQuery(() => (isNew ? undefined : db.products.get(id!)), [id, isNew])
  const categories = useLiveQuery(() => db.categories.orderBy('name').toArray()) ?? []
  const movements = useStockMovementsForProduct(isNew ? undefined : id) ?? []

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<NewFormValues>({
    resolver: zodResolver(isNew ? newSchema : baseSchema) as never,
    defaultValues: {
      name: '',
      sku: '',
      barcode: '',
      unit: 'pcs',
      price: '0',
      cost: '0',
      initialStock: '0',
      lowStockThreshold: '',
      categoryId: '',
      archived: false,
    },
  })

  useEffect(() => {
    if (isNew || !product) return
    reset({
      name: product.name,
      sku: product.sku,
      barcode: product.barcode ?? '',
      unit: product.unit,
      price: fromCents(product.price).toString(),
      cost: fromCents(product.cost).toString(),
      initialStock: '0',
      lowStockThreshold:
        typeof product.lowStockThreshold === 'number' ? product.lowStockThreshold.toString() : '',
      categoryId: product.categoryId ?? '',
      archived: product.archived,
    })
  }, [product, isNew, reset])

  const onSubmit = handleSubmit(async (v) => {
    setSkuError(null)
    const skuTrimmed = v.sku.trim()
    const dupe = await db.products
      .where('sku')
      .equals(skuTrimmed)
      .filter((p) => (isNew ? true : p.id !== id))
      .first()
    if (dupe) {
      setSkuError(`SKU already in use by "${dupe.name}"`)
      return
    }

    const now = Date.now()
    const base = {
      sku: skuTrimmed,
      barcode: v.barcode?.trim() || undefined,
      name: v.name.trim(),
      unit: v.unit.trim(),
      price: toCents(Number(v.price)),
      cost: toCents(Number(v.cost)),
      lowStockThreshold: v.lowStockThreshold ? Number(v.lowStockThreshold) : undefined,
      categoryId: v.categoryId || undefined,
      archived: v.archived,
      updatedAt: now,
    }

    if (isNew) {
      const initialQty = Number((v as NewFormValues).initialStock) || 0
      const newProductId = newId()
      await db.transaction('rw', db.products, db.stockMovements, async () => {
        await db.products.add({
          ...base,
          id: newProductId,
          createdAt: now,
          stockQty: 0,
        })
        if (initialQty > 0) {
          await applyStockDelta({
            productId: newProductId,
            qty: initialQty,
            type: 'adjust',
            note: 'Initial stock',
          })
        }
      })
    } else {
      await db.products.update(id!, base)
    }
    navigate('/stock')
  })

  if (!isNew && product === undefined) {
    return (
      <>
        <PageHeader title="Product" />
        <div className="mx-auto max-w-2xl px-4 py-4 text-sm text-[var(--color-text-muted)]">
          Loading…
        </div>
      </>
    )
  }
  if (!isNew && product === null) {
    return (
      <>
        <PageHeader title="Product" />
        <div className="mx-auto max-w-2xl px-4 py-4 text-sm text-[var(--color-text-muted)]">
          Not found.
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title={isNew ? 'New product' : (product?.name ?? 'Product')}
        right={
          <Link to="/stock" className="text-sm text-[var(--color-text-muted)] hover:underline">
            Back
          </Link>
        }
      />
      <form onSubmit={onSubmit} className="mx-auto max-w-2xl space-y-5 px-4 py-4">
        <section className="space-y-3">
          <Field label="Name" htmlFor="name" error={errors.name?.message}>
            <Input id="name" autoComplete="off" invalid={!!errors.name} {...register('name')} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="SKU"
              htmlFor="sku"
              error={errors.sku?.message ?? skuError ?? undefined}
            >
              <Input
                id="sku"
                autoCapitalize="characters"
                autoComplete="off"
                invalid={!!errors.sku || !!skuError}
                {...register('sku')}
              />
            </Field>
            <Field label="Unit" htmlFor="unit" error={errors.unit?.message} hint='e.g. pcs, kg, L'>
              <Input id="unit" invalid={!!errors.unit} {...register('unit')} />
            </Field>
          </div>
          <Field label="Barcode" htmlFor="barcode" hint="Optional. Used for camera scanning.">
            <Input id="barcode" inputMode="numeric" autoComplete="off" {...register('barcode')} />
          </Field>
          <Field label="Category" htmlFor="categoryId">
            <Select id="categoryId" {...register('categoryId')}>
              <option value="">— Uncategorized —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-medium text-[var(--color-text-muted)]">Pricing</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Sell price" htmlFor="price" error={errors.price?.message}>
              <MoneyInput
                id="price"
                symbol={currencySymbol}
                invalid={!!errors.price}
                {...register('price')}
              />
            </Field>
            <Field label="Cost" htmlFor="cost" error={errors.cost?.message}>
              <MoneyInput
                id="cost"
                symbol={currencySymbol}
                invalid={!!errors.cost}
                {...register('cost')}
              />
            </Field>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-medium text-[var(--color-text-muted)]">Stock</h2>
          {isNew ? (
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Initial stock"
                htmlFor="initialStock"
                error={(errors as Record<string, { message?: string }>).initialStock?.message}
              >
                <Input
                  id="initialStock"
                  inputMode="numeric"
                  invalid={!!(errors as Record<string, unknown>).initialStock}
                  {...register('initialStock')}
                />
              </Field>
              <Field
                label="Low-stock threshold"
                htmlFor="lowStockThreshold"
                hint="Optional"
                error={errors.lowStockThreshold?.message}
              >
                <Input
                  id="lowStockThreshold"
                  inputMode="numeric"
                  invalid={!!errors.lowStockThreshold}
                  {...register('lowStockThreshold')}
                />
              </Field>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
                <div>
                  <p className="text-xs text-[var(--color-text-muted)]">On hand</p>
                  <p className="text-lg font-semibold">
                    {product?.stockQty} {product?.unit}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setAdjustOpen(true)}
                >
                  Adjust
                </Button>
              </div>
              <Field
                label="Low-stock threshold"
                htmlFor="lowStockThreshold"
                hint="Optional"
                error={errors.lowStockThreshold?.message}
              >
                <Input
                  id="lowStockThreshold"
                  inputMode="numeric"
                  invalid={!!errors.lowStockThreshold}
                  {...register('lowStockThreshold')}
                />
              </Field>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" {...register('archived')} />
                Archive (hide from active lists)
              </label>
            </div>
          )}
        </section>

        {!isNew && movements.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-medium text-[var(--color-text-muted)]">
              Stock history
            </h2>
            <ul className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              {movements.slice(0, 20).map((m, i) => (
                <li
                  key={m.id}
                  className={`flex items-center justify-between gap-3 p-3 text-sm ${
                    i === 0 ? '' : 'border-t border-[var(--color-border)]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-medium capitalize">
                      <span
                        className={
                          m.qty > 0 ? 'text-[var(--color-success)]' : 'text-[var(--color-warning)]'
                        }
                      >
                        {m.qty > 0 ? `+${m.qty}` : m.qty}
                      </span>{' '}
                      <span className="text-[var(--color-text-muted)]">
                        ({m.type}
                        {m.note ? ` — ${m.note}` : ''})
                      </span>
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {new Date(m.createdAt).toLocaleString()}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          {!isNew && (
            <Button
              type="button"
              variant="ghost"
              onClick={async () => {
                if (!product) return
                if (!confirm(`Delete "${product.name}"? This cannot be undone.`)) return
                await db.products.delete(product.id)
                navigate('/stock')
              }}
            >
              Delete
            </Button>
          )}
          <Button type="submit" disabled={isSubmitting || (!isNew && !isDirty)}>
            {isNew ? 'Create' : 'Save'}
          </Button>
        </div>
      </form>

      {!isNew && product && (
        <AdjustStockDialog
          open={adjustOpen}
          product={product}
          onClose={() => setAdjustOpen(false)}
        />
      )}
    </>
  )
}
