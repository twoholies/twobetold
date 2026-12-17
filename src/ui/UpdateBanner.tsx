import { useEffect, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'

/**
 * Tells the user when a new version of the app has been downloaded, with a Refresh button.
 * A Home Screen app on iPhone often resumes without reloading, so we also look for updates
 * whenever the app comes back to the screen and every few minutes while it is open.
 */
let apply: ((reload?: boolean) => Promise<void>) | undefined
let ready = false
const listeners = new Set<() => void>()

function start() {
  if (apply || !('serviceWorker' in navigator)) return
  apply = registerSW({
    onNeedRefresh() {
      ready = true
      listeners.forEach((l) => l())
    },
    onRegisteredSW(_url, reg) {
      if (!reg) return
      const check = () => {
        if (document.visibilityState === 'visible' && navigator.onLine) reg.update().catch(() => undefined)
      }
      document.addEventListener('visibilitychange', check)
      addEventListener('focus', check)
      setInterval(check, 5 * 60_000)
    },
  })
}

export default function UpdateBanner() {
  const [show, setShow] = useState(ready)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    start()
    const l = () => setShow(true)
    listeners.add(l)
    return () => { listeners.delete(l) }
  }, [])
  if (!show) return null
  const refresh = () => {
    setBusy(true)
    apply?.(true)
    // fall back to a plain reload if the new version does not take over quickly
    setTimeout(() => location.reload(), 3000)
  }
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+8px)] z-[90] mx-auto flex max-w-[440px] justify-center px-3">
      <div role="status" className="fade-up pointer-events-auto flex w-full items-center gap-3 rounded-[22px] bg-[rgb(28_24_24/0.94)] py-2.5 pl-4 pr-2 text-cream shadow-[0_12px_40px_rgb(0_0_0/0.45)] backdrop-blur-xl">
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold">Update available</div>
          <div className="text-[12px] text-cream/65">A newer version is ready.</div>
        </div>
        <button type="button" onClick={() => setShow(false)} className="px-2 py-1.5 text-[14px] text-cream/70">Later</button>
        <button type="button" onClick={refresh} disabled={busy} className="rounded-full bg-cream px-4 py-1.5 text-[14px] font-semibold text-maroon active:scale-95 disabled:opacity-60">
          {busy ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
    </div>
  )
}
