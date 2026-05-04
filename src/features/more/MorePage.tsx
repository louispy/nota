import { Link } from 'react-router-dom'
import PageHeader from '@/components/PageHeader'
import { useSettings } from '@/db/hooks'

interface MoreItem {
  to?: string
  title: string
  description: string
  available: boolean
}

const items: MoreItem[] = [
  {
    to: '/settings',
    title: 'Settings',
    description: 'Business name, contact, currency, locale.',
    available: true,
  },
  {
    to: '/customers',
    title: 'Customers',
    description: 'Address book of buyers.',
    available: true,
  },
  {
    to: '/suppliers',
    title: 'Suppliers',
    description: 'Vendors you receive stock from.',
    available: true,
  },
  {
    title: 'Templates',
    description: 'Phase 7: pick + customize built-in receipt and A4 templates.',
    available: false,
  },
  {
    title: 'Printers',
    description: 'Phase 9-10: pair Bluetooth thermal printer, manage profiles, test print.',
    available: false,
  },
  {
    title: 'Backup',
    description: 'Phase 11: export/import full database to/from JSON.',
    available: false,
  },
  {
    title: 'Diagnostics',
    description: 'Phase 11: SW status, IndexedDB size, log buffer.',
    available: false,
  },
]

export default function MorePage() {
  const settings = useSettings()
  return (
    <>
      <PageHeader title="More" subtitle={settings?.businessName} />
      <div className="mx-auto max-w-2xl space-y-3 px-4 py-4">
        {items.map((item) =>
          item.available && item.to ? (
            <Link
              key={item.title}
              to={item.to}
              className="block rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 transition hover:bg-[var(--color-surface-2)] active:scale-[0.99]"
            >
              <p className="text-sm font-medium">{item.title}</p>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">{item.description}</p>
            </Link>
          ) : (
            <div
              key={item.title}
              className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-4 opacity-70"
            >
              <p className="text-sm font-medium">{item.title}</p>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">{item.description}</p>
            </div>
          ),
        )}
      </div>
    </>
  )
}
