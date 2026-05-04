import { useMemo, useState } from 'react'
import Dialog from '@/components/ui/Dialog'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { log } from '@/lib/log'
import type { Customer, Supplier } from '@/db/schema'

type Party = Customer | Supplier

interface PartyPickerProps {
  parties: Party[]
  selectedId?: string
  onSelect: (id: string | undefined) => void
  placeholder?: string
  allowNone?: boolean
  noneLabel?: string
  /**
   * If provided, when the search has no match a "Create '<query>' as new"
   * CTA is shown. The callback owns the actual insertion and returns the
   * new entity's id, which is then auto-selected.
   */
  onCreate?: (name: string) => Promise<{ id: string }>
}

export default function PartyPicker({
  parties,
  selectedId,
  onSelect,
  placeholder = 'Pick…',
  allowNone = true,
  noneLabel = '— None —',
  onCreate,
}: PartyPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)

  const selected = useMemo(
    () => parties.find((p) => p.id === selectedId),
    [parties, selectedId],
  )

  const q = query.trim().toLowerCase()
  const filtered = q
    ? parties.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.phone?.toLowerCase().includes(q) ||
          p.email?.toLowerCase().includes(q),
      )
    : parties

  function pick(id: string | undefined) {
    onSelect(id)
    setQuery('')
    setOpen(false)
  }

  async function handleCreate() {
    const trimmed = query.trim()
    if (!trimmed || !onCreate) return
    setCreating(true)
    try {
      const created = await onCreate(trimmed)
      pick(created.id)
    } catch (e) {
      log.error('partyPicker', 'create-on-the-fly failed', e)
    } finally {
      setCreating(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-11 w-full items-center justify-between rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 text-left text-base text-[var(--color-text)]"
      >
        <span className={selected ? '' : 'text-[var(--color-text-muted)]'}>
          {selected?.name ?? placeholder}
        </span>
        <span className="text-[var(--color-text-muted)]">›</span>
      </button>

      <Dialog open={open} onClose={() => setOpen(false)} title="Select">
        <Input
          autoFocus
          placeholder="Search name, phone, email"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        {onCreate && q && filtered.length === 0 && (
          <Button
            type="button"
            variant="secondary"
            className="mt-3 w-full justify-start"
            onClick={() => void handleCreate()}
            disabled={creating}
          >
            {creating ? 'Creating…' : `+ Create "${query.trim()}" as new`}
          </Button>
        )}

        <ul className="mt-3 divide-y divide-[var(--color-border)] overflow-hidden rounded-lg border border-[var(--color-border)]">
          {allowNone && (
            <li>
              <button
                type="button"
                onClick={() => pick(undefined)}
                className="flex w-full items-center px-3 py-2 text-left text-sm text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)]"
              >
                {noneLabel}
              </button>
            </li>
          )}
          {filtered.length === 0 && !allowNone && !(onCreate && q) && (
            <li className="p-3 text-center text-sm text-[var(--color-text-muted)]">
              {q ? 'No matches.' : 'No entries.'}
            </li>
          )}
          {filtered.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => pick(p.id)}
                className={`flex w-full items-center justify-between px-3 py-2 text-left hover:bg-[var(--color-surface-2)] ${
                  p.id === selectedId ? 'bg-[var(--color-surface-2)]' : ''
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{p.name}</p>
                  <p className="truncate text-xs text-[var(--color-text-muted)]">
                    {[p.phone, p.email].filter(Boolean).join(' · ') || '—'}
                  </p>
                </div>
                {p.id === selectedId && (
                  <span className="text-[var(--color-brand)]">✓</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
    </>
  )
}
