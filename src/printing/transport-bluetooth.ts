import { log } from '@/lib/log'
import {
  DEFAULT_CHUNK_SIZE,
  KNOWN_BT_SERVICES,
  KNOWN_BT_WRITE_CHARS,
} from './profiles'
import type { PrinterProfile } from '@/db/schema'

export interface BluetoothPrintResult {
  deviceName: string
  serviceUuid: string
  charUuid: string
  bytesSent: number
}

/**
 * Pair with (or pick) a BLE thermal printer and send raw ESC/POS bytes.
 *
 * MUST be called from a user gesture (button click handler) — Web Bluetooth
 * blocks `requestDevice` from any other context.
 *
 * Web Bluetooth doesn't support background reconnection, so the device
 * picker prompt opens every time. The Permissions API (when granted) will
 * suppress repeated prompts on subsequent calls within the same origin.
 */
export async function printViaBluetooth(
  bytes: Uint8Array,
  profile: PrinterProfile,
): Promise<BluetoothPrintResult> {
  if (!('bluetooth' in navigator)) {
    throw new Error('Web Bluetooth is not available in this browser.')
  }

  // Prefer the profile's saved UUIDs if present; otherwise probe known ones.
  const optionalServices = profile.btServiceUuid
    ? [profile.btServiceUuid, ...KNOWN_BT_SERVICES]
    : [...KNOWN_BT_SERVICES]

  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices,
  })
  log.info('bt', `picked ${device.name ?? device.id}`)

  const server = await device.gatt!.connect()

  let service: BluetoothRemoteGATTService | undefined
  let characteristic: BluetoothRemoteGATTCharacteristic | undefined

  // 1. Try the profile's preferred service first.
  if (profile.btServiceUuid) {
    try {
      service = await server.getPrimaryService(profile.btServiceUuid)
      const writeUuid =
        profile.btCharUuid ?? KNOWN_BT_WRITE_CHARS[profile.btServiceUuid]
      if (writeUuid) characteristic = await service.getCharacteristic(writeUuid)
    } catch {
      service = undefined
      characteristic = undefined
    }
  }

  // 2. Probe known services until something works.
  if (!characteristic) {
    for (const svcUuid of KNOWN_BT_SERVICES) {
      try {
        const s = await server.getPrimaryService(svcUuid)
        const writeUuid = KNOWN_BT_WRITE_CHARS[svcUuid]
        if (!writeUuid) continue
        const c = await s.getCharacteristic(writeUuid)
        service = s
        characteristic = c
        break
      } catch {
        /* continue probing */
      }
    }
  }

  if (!service || !characteristic) {
    server.disconnect()
    throw new Error(
      'No supported BLE service found on this printer. Try a different model or set the service UUID manually in the printer profile.',
    )
  }

  const chunkSize = profile.mtuChunkSize ?? DEFAULT_CHUNK_SIZE
  let sent = 0
  try {
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      const end = Math.min(offset + chunkSize, bytes.length)
      const chunk = bytes.slice(offset, end)
      // writeValueWithoutResponse is faster than writeValue and works for
      // all known thermal printers. Some firmwares need a tiny delay.
      await characteristic.writeValueWithoutResponse(chunk)
      sent = end
      // Small inter-chunk delay helps slow firmwares not drop bytes,
      // particularly during image data.
      if (chunkSize < 200) await new Promise((r) => setTimeout(r, 8))
    }
  } finally {
    // Disconnect always — leaving the GATT connection open hangs other apps.
    try {
      server.disconnect()
    } catch {
      /* ignore */
    }
  }

  return {
    deviceName: device.name ?? device.id,
    serviceUuid: service.uuid,
    charUuid: characteristic.uuid,
    bytesSent: sent,
  }
}
