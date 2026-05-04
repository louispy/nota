import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import PageHeader from '@/components/PageHeader'
import { db } from '@/db'
import { useSettings, updateSettings } from '@/db/hooks'
import { buildSamplePrintData } from '@/features/templates/sample-data'
import { getActiveTemplate } from '@/printing/templates'
import { profileWidthMm } from '@/printing/profiles'
import { log } from '@/lib/log'
import type { PrinterProfile } from '@/db/schema'
import PrinterProfileCard from './PrinterProfileCard'

export default function PrintersPage() {
  const settings = useSettings()
  const profiles = useLiveQuery(() => db.printerProfiles.toArray()) ?? []
  const [busyId, setBusyId] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  async function testPrint(profile: PrinterProfile) {
    setBusyId(profile.id)
    setMsg(null)
    try {
      const template = await getActiveTemplate('receipt', settings)
      if (!template) throw new Error('No receipt template configured.')
      const data = buildSamplePrintData(template, settings)
      const [{ renderReceiptToEscPos }, { printViaBluetooth }] = await Promise.all([
        import('@/printing/encoder'),
        import('@/printing/transport-bluetooth'),
      ])
      const bytes = renderReceiptToEscPos(data, profile)
      const result = await printViaBluetooth(bytes, profile)
      log.info('print', `test print sent to ${result.deviceName}`, {
        bytes: result.bytesSent,
        service: result.serviceUuid,
      })
      setMsg({
        kind: 'ok',
        text: `Sent ${result.bytesSent} bytes to ${result.deviceName}.`,
      })
    } catch (e) {
      log.error('print', 'test print failed', e)
      const m = e instanceof Error ? e.message : 'Test print failed.'
      setMsg({ kind: 'err', text: m })
    } finally {
      setBusyId(null)
    }
  }

  async function setDefault(profile: PrinterProfile) {
    await updateSettings({ defaultPrinterProfileId: profile.id })
  }

  async function patchProfile(profile: PrinterProfile, patch: Partial<PrinterProfile>) {
    await db.printerProfiles.update(profile.id, patch)
  }

  const sorted = [...profiles].sort((a, b) => a.kind.localeCompare(b.kind))

  return (
    <>
      <PageHeader
        title="Printers"
        right={
          <Link to="/more" className="text-sm text-[var(--color-text-muted)] hover:underline">
            Back
          </Link>
        }
      />
      <div className="mx-auto max-w-2xl space-y-3 px-4 py-4">
        <p className="text-sm text-[var(--color-text-muted)]">
          Pair a Bluetooth thermal printer to print receipts. Paper width is set per profile (58mm
          or 80mm). Web Bluetooth is supported on Android Chrome; iOS uses the Share fallback.
        </p>

        {!('bluetooth' in navigator) && (
          <p className="rounded-lg bg-[var(--color-warning)]/15 p-3 text-sm text-[var(--color-warning)]">
            This browser doesn't expose Web Bluetooth. Test print will fall back to the Share
            sheet (phase 10).
          </p>
        )}

        {msg && (
          <p
            className={`rounded-lg p-3 text-sm ${
              msg.kind === 'ok'
                ? 'bg-[var(--color-success)]/15 text-[var(--color-success)]'
                : 'bg-[var(--color-danger)]/15 text-[var(--color-danger)]'
            }`}
          >
            {msg.text}
          </p>
        )}

        <ul className="space-y-3">
          {sorted.map((p) => (
            <li key={p.id}>
              <PrinterProfileCard
                profile={p}
                isDefault={settings?.defaultPrinterProfileId === p.id}
                widthMm={p.kind === 'browser-a4' ? null : profileWidthMm(p)}
                busy={busyId === p.id}
                onTest={() => void testPrint(p)}
                onSetDefault={() => void setDefault(p)}
                onPatch={(patch) => void patchProfile(p, patch)}
              />
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
