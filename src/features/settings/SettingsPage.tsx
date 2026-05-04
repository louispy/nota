import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import { updateSettings, useSettings } from '@/db/hooks'

const schema = z.object({
  businessName: z.string().min(1, 'Required'),
  businessAddress: z.string().optional(),
  businessPhone: z.string().optional(),
  businessEmail: z
    .string()
    .optional()
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Invalid email'),
  taxId: z.string().optional(),
  currency: z
    .string()
    .min(3, '3 letters')
    .max(3, '3 letters')
    .transform((s) => s.toUpperCase()),
  locale: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

export default function SettingsPage() {
  const settings = useSettings()
  const [savedAt, setSavedAt] = useState<number | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      businessName: '',
      businessAddress: '',
      businessPhone: '',
      businessEmail: '',
      taxId: '',
      currency: 'USD',
      locale: '',
    },
  })

  useEffect(() => {
    if (!settings) return
    reset({
      businessName: settings.businessName ?? '',
      businessAddress: settings.businessAddress ?? '',
      businessPhone: settings.businessPhone ?? '',
      businessEmail: settings.businessEmail ?? '',
      taxId: settings.taxId ?? '',
      currency: settings.currency ?? 'USD',
      locale: settings.locale ?? '',
    })
  }, [settings, reset])

  const onSubmit = handleSubmit(async (values) => {
    await updateSettings({
      businessName: values.businessName,
      businessAddress: values.businessAddress || undefined,
      businessPhone: values.businessPhone || undefined,
      businessEmail: values.businessEmail || undefined,
      taxId: values.taxId || undefined,
      currency: values.currency,
      locale: values.locale || undefined,
    })
    setSavedAt(Date.now())
    reset(values)
  })

  if (!settings) {
    return (
      <>
        <PageHeader title="Settings" />
        <div className="mx-auto max-w-2xl px-4 py-4 text-sm text-[var(--color-text-muted)]">
          Loading…
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Settings"
        right={
          <Link to="/more" className="text-sm text-[var(--color-text-muted)] hover:underline">
            Back
          </Link>
        }
      />
      <form onSubmit={onSubmit} className="mx-auto max-w-2xl space-y-5 px-4 py-4">
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-[var(--color-text-muted)]">Business</h2>
          <Field label="Business name" htmlFor="businessName" error={errors.businessName?.message}>
            <Input
              id="businessName"
              autoComplete="organization"
              invalid={!!errors.businessName}
              {...register('businessName')}
            />
          </Field>
          <Field label="Address" htmlFor="businessAddress" error={errors.businessAddress?.message}>
            <Input id="businessAddress" autoComplete="street-address" {...register('businessAddress')} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone" htmlFor="businessPhone" error={errors.businessPhone?.message}>
              <Input
                id="businessPhone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                {...register('businessPhone')}
              />
            </Field>
            <Field label="Email" htmlFor="businessEmail" error={errors.businessEmail?.message}>
              <Input
                id="businessEmail"
                type="email"
                inputMode="email"
                autoComplete="email"
                invalid={!!errors.businessEmail}
                {...register('businessEmail')}
              />
            </Field>
          </div>
          <Field label="Tax ID" htmlFor="taxId" hint="Shown on receipts/invoices when present">
            <Input id="taxId" {...register('taxId')} />
          </Field>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-medium text-[var(--color-text-muted)]">Locale</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Currency"
              htmlFor="currency"
              hint="ISO 4217 code (e.g. USD, EUR)"
              error={errors.currency?.message}
            >
              <Input
                id="currency"
                maxLength={3}
                autoCapitalize="characters"
                invalid={!!errors.currency}
                {...register('currency')}
              />
            </Field>
            <Field
              label="Locale"
              htmlFor="locale"
              hint="Optional (e.g. en-US, id-ID)"
              error={errors.locale?.message}
            >
              <Input id="locale" {...register('locale')} />
            </Field>
          </div>
        </section>

        <div className="flex items-center justify-between gap-3 pt-2">
          <p className="text-xs text-[var(--color-text-muted)]">
            {savedAt && !isDirty
              ? `Saved ${new Date(savedAt).toLocaleTimeString()}`
              : isDirty
                ? 'Unsaved changes'
                : 'All changes saved'}
          </p>
          <Button type="submit" disabled={isSubmitting || !isDirty}>
            Save
          </Button>
        </div>
      </form>
    </>
  )
}
