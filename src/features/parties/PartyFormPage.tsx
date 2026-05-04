import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Table } from 'dexie'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import { newId } from '@/lib/id'
import type { Customer, Supplier } from '@/db/schema'
import PartyFields, { partySchema, type PartyFormValues } from './PartyFields'

type Party = Customer | Supplier

interface PartyFormPageProps {
  kind: 'Customer' | 'Supplier'
  basePath: string
  table: Table<Party, string>
}

export default function PartyFormPage({ kind, basePath, table }: PartyFormPageProps) {
  const { id } = useParams<{ id: string }>()
  const isNew = !id || id === 'new'
  const navigate = useNavigate()

  const party = useLiveQuery(() => (isNew ? undefined : table.get(id!)), [id, isNew, table])

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<PartyFormValues>({
    resolver: zodResolver(partySchema),
    defaultValues: { name: '', phone: '', email: '', address: '', taxId: '', note: '' },
  })

  useEffect(() => {
    if (isNew || !party) return
    reset({
      name: party.name,
      phone: party.phone ?? '',
      email: party.email ?? '',
      address: party.address ?? '',
      taxId: party.taxId ?? '',
      note: party.note ?? '',
    })
  }, [party, isNew, reset])

  const onSubmit = handleSubmit(async (v) => {
    const base = {
      name: v.name.trim(),
      phone: v.phone?.trim() || undefined,
      email: v.email?.trim() || undefined,
      address: v.address?.trim() || undefined,
      taxId: v.taxId?.trim() || undefined,
      note: v.note?.trim() || undefined,
    }
    if (isNew) {
      await table.add({ ...base, id: newId(), createdAt: Date.now() })
    } else {
      await table.update(id!, base)
    }
    navigate(basePath)
  })

  if (!isNew && party === undefined) {
    return (
      <>
        <PageHeader title={kind} />
        <div className="mx-auto max-w-2xl px-4 py-4 text-sm text-[var(--color-text-muted)]">
          Loading…
        </div>
      </>
    )
  }
  if (!isNew && party === null) {
    return (
      <>
        <PageHeader title={kind} />
        <div className="mx-auto max-w-2xl px-4 py-4 text-sm text-[var(--color-text-muted)]">
          Not found.
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title={isNew ? `New ${kind.toLowerCase()}` : (party?.name ?? kind)}
        right={
          <Link to={basePath} className="text-sm text-[var(--color-text-muted)] hover:underline">
            Back
          </Link>
        }
      />
      <form onSubmit={onSubmit} className="mx-auto max-w-2xl space-y-3 px-4 py-4">
        <PartyFields register={register} errors={errors} />
        <div className="flex items-center justify-end gap-2 pt-2">
          {!isNew && (
            <Button
              type="button"
              variant="ghost"
              onClick={async () => {
                if (!party) return
                if (!confirm(`Delete "${party.name}"?`)) return
                await table.delete(party.id)
                navigate(basePath)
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
