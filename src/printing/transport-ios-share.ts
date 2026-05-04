/**
 * Share a rendered receipt PNG via the OS share sheet.
 *
 * Used as the iOS fallback when Web Bluetooth is unavailable. The user picks
 * their installed thermal-printer app (NokoPrint, Express Thermal Print,
 * RawBT, etc.) from the share sheet and prints from there.
 *
 * Also useful on desktop as "Save image" or "Email image" of a receipt.
 */
export async function shareReceiptPng(blob: Blob, filename: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], filename, { type: 'image/png' })

  if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      files: [file],
      title: filename,
    })
    return 'shared'
  }

  // Fallback: trigger a download. On desktop or browsers without Web Share,
  // the user can still attach this PNG to an email or open it in an app.
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'downloaded'
}
