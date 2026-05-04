/**
 * Print a self-contained HTML document via the browser's native print dialog.
 *
 * Strategy: write the HTML into a hidden iframe, then call print() on its
 * contentWindow. This keeps print styling fully isolated from the host app.
 *
 * Works on desktop browsers and Android Chrome. On iOS Safari, iframe.print()
 * has historical quirks — phase 10 adds the Web Share fallback for iOS users.
 */
export async function printHtmlViaIframe(html: string): Promise<void> {
  const iframe = document.createElement('iframe')
  iframe.setAttribute('aria-hidden', 'true')
  Object.assign(iframe.style, {
    position: 'fixed',
    right: '0',
    bottom: '0',
    width: '0',
    height: '0',
    border: '0',
    visibility: 'hidden',
  } as CSSStyleDeclaration)
  document.body.appendChild(iframe)

  await new Promise<void>((resolve) => {
    const onLoad = () => resolve()
    iframe.addEventListener('load', onLoad, { once: true })
    const doc = iframe.contentDocument
    if (!doc) {
      resolve()
      return
    }
    doc.open()
    doc.write(html)
    doc.close()
    // Fallback timer in case 'load' never fires (some browsers won't fire it
    // for document.write content).
    setTimeout(resolve, 800)
  })

  const win = iframe.contentWindow
  if (!win) {
    iframe.remove()
    throw new Error('Could not access print iframe.')
  }

  try {
    win.focus()
    win.print()
  } finally {
    // Give the browser time to spin up the print dialog before removing the
    // iframe; otherwise the dialog has nothing to render.
    setTimeout(() => iframe.remove(), 2000)
  }
}
