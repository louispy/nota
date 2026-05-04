import { useState } from 'react'
import Dialog from '@/components/ui/Dialog'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Select from '@/components/ui/Select'
import MoneyInput from '@/components/ui/MoneyInput'
import Textarea from '@/components/ui/Textarea'
import { db } from '@/db'
import { useSettings } from '@/db/hooks'
import { newId } from '@/lib/id'
import { fromCents, getCurrencySymbol, toCents } from '@/lib/money'
import { computeInvoiceStatus } from './status'
import type { Invoice, PaymentMethod } from '@/db/schema'

interface PaymentDialogProps {
  open: boolean
  invoice: Invoice
  onClose: () => void
}

export default function PaymentDialog({ open, invoice, onClose }: PaymentDialogProps) {
  const settings = useSettings()
  const currencySymbol =
    settings?.currencySymbol || getCurrencySymbol(settings?.currency, settings?.locale)
  const outstanding = Math.max(0, invoice.total - invoice.paidAmount)
  const [amount, setAmount] = useState(fromCents(outstanding).toString())
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  function close() {
    setErr(null)
    onClose()
  }

  async function submit() {
    setErr(null)
    const n = Number(amount)
    if (!Number.isFinite(n) || n <= 0) {
      setErr('Enter a positive amount.')
      return
    }
    const cents = toCents(n)
    if (cents > outstanding) {
      setErr(`Cannot exceed outstanding (${fromCents(outstanding).toFixed(2)}).`)
      return
    }
    setSubmitting(true)
    try {
      const now = Date.now()
      await db.transaction('rw', db.payments, db.invoices, async () => {
        await db.payments.add({
          id: newId(),
          invoiceId: invoice.id,
          amount: cents,
          method,
          paidAt: now,
          note: note.trim() || undefined,
        })
        await db.invoices
          .where('id')
          .equals(invoice.id)
          .modify((inv) => {
            inv.paidAmount += cents
            inv.status = computeInvoiceStatus(inv.paidAmount, inv.total)
          })
      })
      close()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onClose={close} title="Record payment">
      <p className="mb-3 text-sm text-[var(--color-text-muted)]">
        Outstanding:{' '}
        <span className="font-medium text-[var(--color-text)]">
          {fromCents(outstanding).toFixed(2)}
        </span>
      </p>
      <div className="space-y-3">
        <Field label="Amount" htmlFor="amount">
          <MoneyInput
            id="amount"
            symbol={currencySymbol}
            autoFocus
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <Field label="Method" htmlFor="method">
          <Select
            id="method"
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod)}
          >
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="transfer">Transfer</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <Field label="Note" htmlFor="note">
          <Textarea
            id="note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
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
          <Button onClick={() => void submit()} disabled={submitting || outstanding === 0}>
            {submitting ? 'Saving…' : 'Record'}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
