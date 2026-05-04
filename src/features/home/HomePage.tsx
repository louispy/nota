import { Link } from 'react-router-dom'
import PageHeader from '@/components/PageHeader'

const quickActions = [
  { to: '/sell', label: 'New Order', icon: '🛒' },
  { to: '/stock', label: 'Receive Stock', icon: '📥' },
  { to: '/invoices', label: 'Invoices', icon: '🧾' },
  { to: '/more', label: 'Settings', icon: '⚙️' },
]

export default function HomePage() {
  return (
    <>
      <PageHeader title="Nota" subtitle="Offline. Mobile. Yours." />
      <div className="mx-auto max-w-2xl px-4 py-4">
        <section>
          <h2 className="mb-3 text-sm font-medium text-[var(--color-text-muted)]">Quick actions</h2>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((a) => (
              <Link
                key={a.to}
                to={a.to}
                className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] text-center transition active:scale-[0.98]"
              >
                <span className="text-3xl" aria-hidden>
                  {a.icon}
                </span>
                <span className="text-sm font-medium">{a.label}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-6">
          <h2 className="mb-3 text-sm font-medium text-[var(--color-text-muted)]">Today</h2>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-sm text-[var(--color-text-muted)]">
            No activity yet. Create your first order to get started.
          </div>
        </section>
      </div>
    </>
  )
}
