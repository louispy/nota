import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Table } from 'dexie'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import type { Customer, Supplier } from '@/db/schema'

type Party = Customer | Supplier

interface PartyListPageProps {
  title: string
  basePath: string
  table: Table<Party, string>
}

export default function PartyListPage({ title, basePath, table }: PartyListPageProps) {
  const [query, setQuery] = useState('')
  const parties = useLiveQuery(() => table.orderBy('name').toArray()) ?? []

  const q = query.trim().toLowerCase()
  const filtered = q
    ? parties.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.phone?.toLowerCase().includes(q) ||
          p.email?.toLowerCase().includes(q),
      )
    : parties

  return (
    <>
      <PageHeader
        title={title}
        subtitle={`${filtered.length} entr${filtered.length === 1 ? 'y' : 'ies'}`}
        right={
          <>
            <Link to="/more" className="text-sm text-[var(--color-text-muted)] hover:underline">
              Back
            </Link>
            <Link to={`${basePath}/new`}>
              <Button size="sm">+ Add</Button>
            </Link>
          </>
        }
      />
      <div className="mx-auto max-w-2xl space-y-3 px-4 py-4">
        <Input
          placeholder="Search by name, phone, or email"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {filtered.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center text-sm text-[var(--color-text-muted)]">
            {q ? 'No matches.' : 'No entries yet. Tap + Add to create one.'}
          </p>
        ) : (
          <ul className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            {filtered.map((p, i) => (
              <li key={p.id} className={i === 0 ? '' : 'border-t border-[var(--color-border)]'}>
                <Link
                  to={`${basePath}/${p.id}`}
                  className="flex items-center justify-between gap-3 p-3 hover:bg-[var(--color-surface-2)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="truncate text-xs text-[var(--color-text-muted)]">
                      {[p.phone, p.email].filter(Boolean).join(' · ') || '—'}
                    </p>
                  </div>
                  <span className="text-xs text-[var(--color-text-muted)]">›</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
