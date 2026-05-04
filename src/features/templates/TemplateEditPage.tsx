import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import PageHeader from '@/components/PageHeader'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import { db } from '@/db'
import { useSettings } from '@/db/hooks'
import { renderReceiptHtml, type ReceiptWidth } from '@/printing/render-receipt-html'
import { renderA4Html } from '@/printing/render-a4-html'
import { buildSamplePrintData } from './sample-data'
import type { TemplateConfig } from '@/db/schema'

export default function TemplateEditPage() {
  const { id } = useParams<{ id: string }>()
  const settings = useSettings()
  const template = useLiveQuery(() => (id ? db.templates.get(id) : undefined), [id])

  const [config, setConfig] = useState<TemplateConfig>({})
  const [name, setName] = useState('')
  const [width, setWidth] = useState<ReceiptWidth>(58)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (!template) return
    setConfig(template.config ?? {})
    setName(template.name)
    setDirty(false)
  }, [template])

  const sampleData = useMemo(
    () => (template ? buildSamplePrintData({ ...template, name, config }, settings) : undefined),
    [template, name, config, settings],
  )

  const previewHtml = useMemo(() => {
    if (!template || !sampleData) return ''
    return template.kind === 'receipt'
      ? renderReceiptHtml(sampleData, width)
      : renderA4Html(sampleData)
  }, [template, sampleData, width])

  function patch(p: Partial<TemplateConfig>) {
    setConfig((c) => ({ ...c, ...p }))
    setDirty(true)
  }

  async function save() {
    if (!template) return
    await db.templates.update(template.id, { name: name.trim(), config })
    setSavedAt(Date.now())
    setDirty(false)
  }

  if (template === undefined) {
    return (
      <>
        <PageHeader title="Template" />
        <div className="mx-auto max-w-2xl px-4 py-4 text-sm text-[var(--color-text-muted)]">
          Loading…
        </div>
      </>
    )
  }
  if (template === null) {
    return (
      <>
        <PageHeader title="Template" />
        <div className="mx-auto max-w-2xl px-4 py-4 text-sm text-[var(--color-text-muted)]">
          Not found.
        </div>
      </>
    )
  }

  const cols = config.columns ?? {}
  const isReceipt = template.kind === 'receipt'

  return (
    <>
      <PageHeader
        title={template.name}
        subtitle={isReceipt ? 'Thermal receipt' : 'A4 invoice'}
        right={
          <Link
            to="/templates"
            className="text-sm text-[var(--color-text-muted)] hover:underline"
          >
            Back
          </Link>
        }
      />
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-4 lg:grid-cols-2">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void save()
          }}
          className="space-y-4"
        >
          <Field label="Name" htmlFor="name">
            <Input
              id="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setDirty(true)
              }}
            />
          </Field>

          {!isReceipt && (
            <Field
              label="Brand color"
              htmlFor="brand"
              hint="Used for header bar, accents, and totals border"
            >
              <Input
                id="brand"
                type="color"
                value={config.brandColor || '#0f172a'}
                onChange={(e) => patch({ brandColor: e.target.value })}
              />
            </Field>
          )}

          <Field
            label="Tax label"
            htmlFor="taxLabel"
            hint='Shown next to tax amount (e.g. "VAT 10%")'
          >
            <Input
              id="taxLabel"
              value={config.taxLabel ?? ''}
              onChange={(e) => patch({ taxLabel: e.target.value })}
            />
          </Field>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-[var(--color-text)]">
              Columns to show
            </legend>
            {!isReceipt && (
              <Toggle
                label="SKU"
                checked={cols.sku ?? true}
                onChange={(v) => patch({ columns: { ...cols, sku: v } })}
              />
            )}
            <Toggle
              label="Quantity"
              checked={cols.qty ?? true}
              onChange={(v) => patch({ columns: { ...cols, qty: v } })}
            />
            <Toggle
              label="Unit price"
              checked={cols.price ?? true}
              onChange={(v) => patch({ columns: { ...cols, price: v } })}
            />
            <Toggle
              label="Line total"
              checked={cols.lineTotal ?? true}
              onChange={(v) => patch({ columns: { ...cols, lineTotal: v } })}
            />
          </fieldset>

          <Field label="Footer text" htmlFor="footer" hint="Optional. Appears at the bottom.">
            <Textarea
              id="footer"
              rows={2}
              value={config.footerText ?? ''}
              onChange={(e) => patch({ footerText: e.target.value })}
            />
          </Field>

          {isReceipt && (
            <Field label="Preview width" hint="Thermal printers come in 58mm and 80mm">
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={width === 58 ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setWidth(58)}
                >
                  58mm
                </Button>
                <Button
                  type="button"
                  variant={width === 80 ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setWidth(80)}
                >
                  80mm
                </Button>
              </div>
            </Field>
          )}

          <div className="flex items-center justify-between gap-3 pt-2">
            <p className="text-xs text-[var(--color-text-muted)]">
              {savedAt && !dirty
                ? `Saved ${new Date(savedAt).toLocaleTimeString()}`
                : dirty
                  ? 'Unsaved changes'
                  : 'All changes saved'}
            </p>
            <Button type="submit" disabled={!dirty}>
              Save
            </Button>
          </div>
        </form>

        <div className="space-y-2">
          <h2 className="text-sm font-medium text-[var(--color-text-muted)]">Preview</h2>
          <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-white">
            <iframe
              title="Template preview"
              srcDoc={previewHtml}
              className={`w-full border-0 ${isReceipt ? 'h-[520px]' : 'h-[700px]'} bg-white`}
            />
          </div>
        </div>
      </div>
    </>
  )
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}
