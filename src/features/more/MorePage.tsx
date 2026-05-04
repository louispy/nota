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
    to: '/templates',
    title: 'Templates',
    description: 'Customize built-in receipt and A4 invoice templates.',
    available: true,
  },
  {
    to: '/printers',
    title: 'Printers',
    description: 'Pair a Bluetooth thermal printer, manage profiles, test print.',
    available: true,
  },
  {
    to: '/backup',
    title: 'Backup',
    description: 'Export/import full database to/from a JSON file.',
    available: true,
  },
  {
    to: '/diagnostics',
    title: 'Diagnostics',
    description: 'Service worker, storage, capabilities, and recent log entries.',
    available: true,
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
