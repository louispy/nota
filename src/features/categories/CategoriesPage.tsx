import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { db } from '@/db'
import { newId } from '@/lib/id'
import type { Category } from '@/db/schema'

export default function CategoriesPage() {
  const categories = useLiveQuery(() => db.categories.orderBy('name').toArray()) ?? []
  const [newName, setNewName] = useState('')
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)

  async function add() {
    const name = newName.trim()
    if (!name) return
    await db.categories.add({ id: newId(), name })
    setNewName('')
  }

  async function saveEdit() {
    if (!editing) return
    const name = editing.name.trim()
    if (!name) return
    await db.categories.update(editing.id, { name })
    setEditing(null)
  }

  async function remove(c: Category) {
    if (!confirm(`Delete category "${c.name}"? Products in this category will be uncategorized.`))
      return
    await db.transaction('rw', db.categories, db.products, async () => {
      await db.products.where('categoryId').equals(c.id).modify({ categoryId: undefined })
      await db.categories.delete(c.id)
    })
  }

  return (
    <>
      <PageHeader
        title="Categories"
        right={
          <Link to="/stock" className="text-sm text-[var(--color-text-muted)] hover:underline">
            Back
          </Link>
        }
      />
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void add()
          }}
        >
          <Input
            placeholder="New category name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <Button type="submit" disabled={!newName.trim()}>
            Add
          </Button>
        </form>

        {categories.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-sm text-[var(--color-text-muted)]">
            No categories yet.
          </p>
        ) : (
          <ul className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            {categories.map((c, i) => (
              <li
                key={c.id}
                className={i === 0 ? '' : 'border-t border-[var(--color-border)]'}
              >
                {editing?.id === c.id ? (
                  <div className="flex items-center gap-2 p-3">
                    <Input
                      autoFocus
                      value={editing.name}
                      onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void saveEdit()
                        if (e.key === 'Escape') setEditing(null)
                      }}
                    />
                    <Button size="sm" onClick={() => void saveEdit()}>
                      Save
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 p-3">
                    <span className="text-sm">{c.name}</span>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditing({ id: c.id, name: c.name })}
                      >
                        Edit
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => void remove(c)}>
                        Delete
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
