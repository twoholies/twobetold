import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import splash from '../assets/splash.webp'
import { initStorage } from '../lib/storage'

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
      else assets.then(() => !cancelled && setProgress(100))
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div className="relative h-full bg-cream">
      {/* Square splash art anchored to the bottom, scaled up so it fills tall phone screens.
          Sides (corner stars) crop away on narrow screens; the wordmark always stays visible. */}
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2"
        style={{ width: 'min(100cqh, 160cqw)', height: 'min(100cqh, 160cqw)' }}
      >
        <img
          src={splash}
          alt="two be told' — where every story is about"
          className="block h-full w-full"
          draggable={false}
        />
        {/* Controls sit in the maroon gap between the wordmark and the tigers (≈58–66% of the art). */}
        <div className="absolute inset-x-0 top-[58%] flex h-[8%] items-center justify-center">
          {ready ? (
            <button
              onClick={() => navigate('/home')}
              className="fade-up rounded-full bg-cream px-9 py-2 font-serif text-[15px] tracking-[0.3em] text-maroon shadow-[0_4px_14px_rgb(0_0_0/0.35)] transition active:scale-95"
            >
              START
            </button>
          ) : (
            <div className="flex w-[34cqw] max-w-44 flex-col items-center">
              <div
                className="h-1 w-full overflow-hidden rounded-full bg-cream/20"
                role="progressbar"
                aria-valuenow={Math.round(progress)}
              >
                <div className="h-full rounded-full bg-cream" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-2 font-serif text-[11px] tracking-[0.25em] text-cream/75">
                loading {Math.round(progress)}%
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
