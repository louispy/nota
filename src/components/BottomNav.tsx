import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/cn'

interface NavItem {
  to: string
  label: string
  icon: string
  end?: boolean
}

const items: NavItem[] = [
  { to: '/', label: 'Home', icon: '⌂', end: true },
  { to: '/sell', label: 'Sell', icon: '🛒' },
  { to: '/stock', label: 'Stock', icon: '📦' },
  { to: '/invoices', label: 'Invoices', icon: '🧾' },
  { to: '/more', label: 'More', icon: '⋯' },
]

export default function BottomNav() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <ul className="mx-auto flex max-w-2xl items-stretch justify-around">
        {items.map((item) => (
          <li key={item.to} className="flex-1">
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex h-16 flex-col items-center justify-center gap-0.5 text-xs',
                  isActive ? 'text-[var(--color-brand)]' : 'text-[var(--color-text-muted)]',
                )
              }
            >
              <span className="text-xl leading-none" aria-hidden>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
