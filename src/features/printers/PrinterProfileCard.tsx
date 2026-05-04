import { useEffect, useState } from 'react'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import type { PrinterProfile } from '@/db/schema'

interface PrinterProfileCardProps {
  profile: PrinterProfile
  isDefault: boolean
  widthMm: 58 | 80 | null
  busy: boolean
  onTest: () => void
  onSetDefault: () => void
  onPatch: (patch: Partial<PrinterProfile>) => void
}

export default function PrinterProfileCard({
  profile,
  isDefault,
  widthMm,
  busy,
  onTest,
  onSetDefault,
  onPatch,
}: PrinterProfileCardProps) {
  const isBt = profile.kind !== 'browser-a4'
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(profile.name)
  const [chunkSize, setChunkSize] = useState(profile.mtuChunkSize?.toString() ?? '')
  const [feedLines, setFeedLines] = useState(profile.feedLines?.toString() ?? '')
  const [serviceUuid, setServiceUuid] = useState(profile.btServiceUuid ?? '')
  const [charUuid, setCharUuid] = useState(profile.btCharUuid ?? '')

  useEffect(() => {
    setName(profile.name)
    setChunkSize(profile.mtuChunkSize?.toString() ?? '')
    setFeedLines(profile.feedLines?.toString() ?? '')
    setServiceUuid(profile.btServiceUuid ?? '')
    setCharUuid(profile.btCharUuid ?? '')
  }, [profile])

  function save() {
    onPatch({
      name: name.trim(),
      mtuChunkSize: chunkSize ? Number(chunkSize) : undefined,
      feedLines: feedLines ? Number(feedLines) : undefined,
      btServiceUuid: serviceUuid.trim() || undefined,
      btCharUuid: charUuid.trim() || undefined,
    })
    setOpen(false)
  }

  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-medium">{profile.name}</p>
            {isDefault && (
              <span className="rounded bg-[var(--color-brand)]/15 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-[var(--color-brand)]">
                Default
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            {isBt ? `Bluetooth · ${widthMm}mm` : 'Browser print'}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          {isBt && (
            <Button size="sm" onClick={onTest} disabled={busy}>
              {busy ? 'Sending…' : 'Test print'}
            </Button>
          )}
          {!isDefault && (
            <Button size="sm" variant="secondary" onClick={onSetDefault}>
              Set default
            </Button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="block w-full border-t border-[var(--color-border)] px-4 py-2 text-left text-xs text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)]"
      >
        {open ? '▾ Hide settings' : '▸ Edit settings'}
      </button>

      {open && (
        <div className="space-y-3 border-t border-[var(--color-border)] p-4">
          <Field label="Name" htmlFor={`name-${profile.id}`}>
            <Input
              id={`name-${profile.id}`}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          {isBt && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="Chunk size"
                  htmlFor={`chunk-${profile.id}`}
                  hint="20-180 bytes. Lower if printer hangs."
                >
                  <Input
                    id={`chunk-${profile.id}`}
                    inputMode="numeric"
                    value={chunkSize}
                    onChange={(e) => setChunkSize(e.target.value)}
                  />
                </Field>
                <Field
                  label="Feed lines"
                  htmlFor={`feed-${profile.id}`}
                  hint="Blank lines after receipt"
                >
                  <Input
                    id={`feed-${profile.id}`}
                    inputMode="numeric"
                    value={feedLines}
                    onChange={(e) => setFeedLines(e.target.value)}
                  />
                </Field>
              </div>
              <Field
                label="BT service UUID"
                htmlFor={`svc-${profile.id}`}
                hint="Leave blank to auto-detect from known printers"
              >
                <Input
                  id={`svc-${profile.id}`}
                  value={serviceUuid}
                  onChange={(e) => setServiceUuid(e.target.value)}
                  placeholder="000018f0-0000-1000-8000-00805f9b34fb"
                />
              </Field>
              <Field label="BT write char UUID" htmlFor={`chr-${profile.id}`} hint="Optional">
                <Input
                  id={`chr-${profile.id}`}
                  value={charUuid}
                  onChange={(e) => setCharUuid(e.target.value)}
                  placeholder="00002af1-0000-1000-8000-00805f9b34fb"
                />
              </Field>
            </>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={save}>
              Save
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
