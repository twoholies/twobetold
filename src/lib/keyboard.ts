/**
 * iOS Safari only opens the keyboard when focus() runs synchronously inside a tap.
 * When the element to type into is created asynchronously (after a database write),
 * call holdKeyboard() in the tap handler: it focuses an invisible input right away so the
 * keyboard opens, and the real field takes focus over once it mounts.
 */
let proxy: HTMLInputElement | null = null

export function holdKeyboard() {
  if (!proxy) {
    proxy = document.createElement('input')
    proxy.setAttribute('aria-hidden', 'true')
    proxy.tabIndex = -1
    Object.assign(proxy.style, {
      position: 'fixed', top: '30%', left: '0', width: '1px', height: '1px',
      opacity: '0', fontSize: '16px', border: '0', padding: '0', pointerEvents: 'none',
    })
    document.body.appendChild(proxy)
  }
  proxy.value = ''
  proxy.focus({ preventScroll: true })
  const p = proxy
  setTimeout(() => {
    if (document.activeElement === p) p.blur()
  }, 2000)
}

/** Text typed into the proxy before the real field appeared (so no keystrokes are lost). */
export function takeHeldText() {
  if (!proxy || document.activeElement !== proxy) return ''
  const v = proxy.value
  proxy.value = ''
  return v
}
