import type { PrinterProfile } from '@/db/schema'

/**
 * Common GATT service+characteristic combos seen on no-name 58/80mm
 * Bluetooth thermal printers. Web Bluetooth requires the service UUID to be
 * declared up front in `requestDevice({ optionalServices })`, so we list every
 * known one even though only one will match per device.
 */
export const KNOWN_BT_SERVICES = [
  // Most common (Xprinter, MUNBYN, generic POS-58)
  '000018f0-0000-1000-8000-00805f9b34fb',
  // ISSC / Microchip transparent UART (Goojprt PT-210, etc.)
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  // Nordic UART
  '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
] as const

/** Map of known services → corresponding write characteristic UUIDs. */
export const KNOWN_BT_WRITE_CHARS: Record<string, string> = {
  '000018f0-0000-1000-8000-00805f9b34fb': '00002af1-0000-1000-8000-00805f9b34fb',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455': '49535343-8841-43f4-a8d4-ecbe34729bb3',
  '6e400001-b5a3-f393-e0a9-e50e24dcca9e': '6e400002-b5a3-f393-e0a9-e50e24dcca9e',
}

/**
 * Default chunk size for writeValueWithoutResponse. The BLE default MTU is
 * 23 bytes (so 20 byte payload). We use 100 by default — most modern phones
 * negotiate higher MTUs and 100 works for them; if a printer hangs, drop to
 * 20 in the printer profile.
 */
export const DEFAULT_CHUNK_SIZE = 100

export function profileColumns(profile: PrinterProfile): number {
  return profile.kind === 'bt-80' ? 48 : 32
}

export function profileWidthMm(profile: PrinterProfile): 58 | 80 {
  return profile.kind === 'bt-80' ? 80 : 58
}
