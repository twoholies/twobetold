import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import splash from '../assets/splash.webp'
import { initStorage } from '../lib/storage'
import { preloadApps } from '../App'

const MIN_DURATION = 1600

export default function Loading() {
  const navigate = useNavigate()
  const [progress, setProgress] = useState(0)
  const ready = progress >= 100

  useEffect(() => {
    let raf = 0
    let start = 0
    let cancelled = false
    // Wait for the splash art and the local database, then fill the bar.
    const img = new Image()
    img.src = splash
    const assets = Promise.all([img.decode().catch(() => undefined), initStorage().catch(console.error)])

    const tick = (t: number) => {
      if (!start) start = t
      const p = Math.min(100, ((t - start) / MIN_DURATION) * 100)
      setProgress((prev) => Math.max(prev, p >= 100 ? 99 : p))
      if (p < 100) raf = requestAnimationFrame(tick)
      else assets.then(() => { if (cancelled) return; setProgress(100); preloadApps() })
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div className="relative h-full bg-black">
      {/* Portrait splash art (tigers + wordmark), fitted whole on the black screen. */}
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ width: 'min(100cqw, calc(100cqh * 941 / 1672))', aspectRatio: '941 / 1672' }}
      >
        <img src={splash} alt="two be told'" className="block h-full w-full" draggable={false} />
        {/* Controls sit in the empty band under the lower tiger's nose (≈87–100% of the art). */}
        <div className="absolute inset-x-0 top-[88.5%] flex h-[8%] items-center justify-center">
          {ready ? (
            <button
              onClick={() => navigate('/home')}
              className="fade-up rounded-full bg-white px-10 py-2.5 text-[15px] font-semibold tracking-[0.35em] text-black shadow-[0_0_24px_rgb(255_255_255/0.25)] transition active:scale-95"
            >
              START
            </button>
          ) : (
            <div className="flex w-[34cqw] max-w-44 flex-col items-center">
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuenow={Math.round(progress)}>
                <div className="h-full rounded-full bg-white" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-2 text-[11px] tracking-[0.25em] text-white/70">loading {Math.round(progress)}%</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
