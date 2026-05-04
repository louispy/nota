import { useEffect, useState } from 'react'
import Button from './ui/Button'

interface SwUpdateEvent extends CustomEvent {
  detail: { updateSW: (reload?: boolean) => Promise<void> }
}

export default function UpdatePrompt() {
  const [updater, setUpdater] = useState<((reload?: boolean) => Promise<void>) | null>(null)

  useEffect(() => {
    function onAvailable(e: Event) {
      const ev = e as SwUpdateEvent
      setUpdater(() => ev.detail.updateSW)
    }
    window.addEventListener('nota:sw-update-available', onAvailable)
    return () => window.removeEventListener('nota:sw-update-available', onAvailable)
  }, [])

  if (!updater) return null

  return (
    <div
      className="fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[var(--color-brand)] px-4 py-2 text-sm text-[var(--color-brand-fg)] shadow"
      role="status"
      style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.5rem)' }}
    >
      <p className="min-w-0 truncate">A new version is available.</p>
      <div className="flex shrink-0 gap-2">
        <button
          onClick={() => setUpdater(null)}
          className="text-xs underline opacity-80"
        >
          Later
        </button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => void updater(true)}
        >
          Update now
        </Button>
      </div>
    </div>
  )
}
