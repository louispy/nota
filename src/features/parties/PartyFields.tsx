import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { z } from 'zod'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'

export const partySchema = z.object({
  name: z.string().min(1, 'Required'),
  phone: z.string().optional(),
  email: z
    .string()
    .optional()
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Invalid email'),
  address: z.string().optional(),
  taxId: z.string().optional(),
  note: z.string().optional(),
})

export type PartyFormValues = z.infer<typeof partySchema>

interface PartyFieldsProps {
  register: UseFormRegister<PartyFormValues>
  errors: FieldErrors<PartyFormValues>
}

export default function PartyFields({ register, errors }: PartyFieldsProps) {
  return (
    <>
      <Field label="Name" htmlFor="name" error={errors.name?.message}>
        <Input id="name" autoComplete="name" invalid={!!errors.name} {...register('name')} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Phone" htmlFor="phone" error={errors.phone?.message}>
          <Input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            {...register('phone')}
          />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            invalid={!!errors.email}
            {...register('email')}
          />
        </Field>
      </div>
      <Field label="Address" htmlFor="address">
        <Textarea id="address" autoComplete="street-address" rows={2} {...register('address')} />
      </Field>
      <Field label="Tax ID" htmlFor="taxId" hint="Optional. Shown on invoices.">
        <Input id="taxId" {...register('taxId')} />
      </Field>
      <Field label="Notes" htmlFor="note">
        <Textarea id="note" rows={2} {...register('note')} />
      </Field>
    </>
  )
}
