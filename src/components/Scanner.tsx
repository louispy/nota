import { useEffect, useRef, useState } from 'react'
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser'
import Dialog from '@/components/ui/Dialog'
import { log } from '@/lib/log'

interface ScannerProps {
  open: boolean
  onScan: (code: string) => void
  onClose: () => void
}

export default function Scanner({ open, onScan, onClose }: ScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)

    const reader = new BrowserMultiFormatReader()
    let controls: IScannerControls | null = null
    let cancelled = false

    reader
      .decodeFromVideoDevice(undefined, videoRef.current!, (result, _err, c) => {
        if (cancelled) return
        controls = c
        if (result) {
          cancelled = true
          c.stop()
          onScan(result.getText())
        }
      })
      .then((c) => {
        if (cancelled) c.stop()
        else controls = c
      })
      .catch((e: unknown) => {
        log.error('scanner', 'decodeFromVideoDevice failed', e)
        const msg =
          e instanceof Error
            ? e.name === 'NotAllowedError'
              ? 'Camera permission denied. Check your browser settings.'
              : e.message
            : 'Could not start camera.'
        setError(msg)
      })

    return () => {
      cancelled = true
      controls?.stop()
      const stream = videoRef.current?.srcObject as MediaStream | null
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [open, onScan])

  return (
    <Dialog open={open} onClose={onClose} title="Scan barcode">
      {error ? (
        <p className="rounded-lg bg-[var(--color-surface-2)] p-3 text-sm text-[var(--color-danger)]">
          {error}
        </p>
      ) : (
        <>
          <video
            ref={videoRef}
            className="aspect-square w-full rounded-lg bg-black"
            playsInline
            muted
          />
          <p className="mt-2 text-xs text-[var(--color-text-muted)]">
            Point camera at a barcode. Closes automatically on detection.
          </p>
        </>
      )}
    </Dialog>
  )
}
