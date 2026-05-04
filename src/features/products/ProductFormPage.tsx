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
import { db } from '@/db'
import { newId } from '@/lib/id'
import { toCents, fromCents } from '@/lib/money'

const moneyString = z
  .string()
  .min(1, 'Required')
  .refine((s) => !Number.isNaN(Number(s)) && Number(s) >= 0, 'Must be a number ≥ 0')

const schema = z.object({
  name: z.string().min(1, 'Required'),
  sku: z.string().min(1, 'Required'),
  barcode: z.string().optional(),
  unit: z.string().min(1, 'Required'),
  price: moneyString,
  cost: moneyString,
  stockQty: z
    .string()
    .min(1, 'Required')
    .refine((s) => Number.isInteger(Number(s)) && Number(s) >= 0, 'Whole number ≥ 0'),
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

type FormValues = z.infer<typeof schema>

export default function ProductFormPage() {
  const { id } = useParams<{ id: string }>()
  const isNew = !id || id === 'new'
  const navigate = useNavigate()
  const [skuError, setSkuError] = useState<string | null>(null)

  const product = useLiveQuery(() => (isNew ? undefined : db.products.get(id!)), [id, isNew])
  const categories = useLiveQuery(() => db.categories.orderBy('name').toArray()) ?? []

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      sku: '',
      barcode: '',
      unit: 'pcs',
      price: '0',
      cost: '0',
      stockQty: '0',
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
      stockQty: product.stockQty.toString(),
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
      stockQty: Number(v.stockQty),
      lowStockThreshold: v.lowStockThreshold ? Number(v.lowStockThreshold) : undefined,
      categoryId: v.categoryId || undefined,
      archived: v.archived,
      updatedAt: now,
    }

    if (isNew) {
      await db.products.add({ ...base, id: newId(), createdAt: now })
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
              <Input
                id="price"
                inputMode="decimal"
                placeholder="0.00"
                invalid={!!errors.price}
                {...register('price')}
              />
            </Field>
            <Field label="Cost" htmlFor="cost" error={errors.cost?.message}>
              <Input
                id="cost"
                inputMode="decimal"
                placeholder="0.00"
                invalid={!!errors.cost}
                {...register('cost')}
              />
            </Field>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-medium text-[var(--color-text-muted)]">Stock</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="On hand"
              htmlFor="stockQty"
              error={errors.stockQty?.message}
              hint={isNew ? 'Initial stock' : 'Phase 4 will replace direct edit with audited adjustments'}
            >
              <Input
                id="stockQty"
                inputMode="numeric"
                invalid={!!errors.stockQty}
                {...register('stockQty')}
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
          {!isNew && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...register('archived')} />
              Archive (hide from active lists)
            </label>
          )}
        </section>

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
    </>
  )
}
