import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface DialogProps {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  /** Allow click outside / ESC to close. Default true. */
  dismissible?: boolean
}

export default function Dialog({
  open,
  onClose,
  title,
  children,
  dismissible = true,
}: DialogProps) {
  useEffect(() => {
    if (!open || !dismissible) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, dismissible, onClose])

  useEffect(() => {
    if (!open) return
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = original
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
      onClick={dismissible ? onClose : undefined}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div
        className="w-full max-w-lg rounded-t-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        {title && (
          <header className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
            <h2 className="text-base font-semibold">{title}</h2>
            {dismissible && (
              <button
                onClick={onClose}
                aria-label="Close"
                className="text-xl text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
              >
                ×
              </button>
            )}
          </header>
        )}
        <div className="max-h-[80vh] overflow-y-auto p-4">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
