import { useState } from 'react'
import Dialog from '@/components/ui/Dialog'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import { applyStockDelta } from '@/db/movements'
import type { Product } from '@/db/schema'

interface AdjustStockDialogProps {
  open: boolean
  product: Product
  onClose: () => void
}

export default function AdjustStockDialog({ open, product, onClose }: AdjustStockDialogProps) {
  const [delta, setDelta] = useState('')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  function close() {
    setDelta('')
    setReason('')
    setErr(null)
    onClose()
  }

  async function submit() {
    setErr(null)
    const n = Number(delta)
    if (!Number.isFinite(n) || !Number.isInteger(n) || n === 0) {
      setErr('Enter a non-zero whole number (e.g. 5 or -2).')
      return
    }
    if (product.stockQty + n < 0) {
      setErr(`Would result in negative stock (${product.stockQty + n}).`)
      return
    }
    setSubmitting(true)
    try {
      await applyStockDelta({
        productId: product.id,
        qty: n,
        type: 'adjust',
        note: reason.trim() || undefined,
      })
      close()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onClose={close} title="Adjust stock">
      <p className="mb-3 text-sm text-[var(--color-text-muted)]">
        Currently <span className="font-medium text-[var(--color-text)]">{product.stockQty}</span>{' '}
        {product.unit} on hand.
      </p>
      <div className="space-y-3">
        <Field
          label="Change by"
          htmlFor="delta"
          hint="Use a negative number to decrease (e.g. -2)"
        >
          <Input
            id="delta"
            inputMode="numeric"
            placeholder="+5"
            autoFocus
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
          />
        </Field>
        <Field label="Reason" htmlFor="reason" hint="Optional but recommended">
          <Textarea
            id="reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Damaged, returned, miscount"
          />
        </Field>
        {err && (
          <p className="rounded-lg bg-[var(--color-surface-2)] p-3 text-sm text-[var(--color-danger)]">
            {err}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} disabled={submitting || !delta}>
            {submitting ? 'Saving…' : 'Apply'}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
