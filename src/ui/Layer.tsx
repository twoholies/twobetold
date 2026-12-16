import { useEffect, useRef, useState, type ReactNode } from 'react'

export const DUR = 280

/** A pushed page: slides in from the right (or up, for compose / edit), with swipe-from-the-edge to go back. */
export function Layer({ modal, leaving, onBack, children, bg }: { modal: boolean; leaving: boolean; onBack: () => void; children: ReactNode; bg: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; dx: number } | null>(null)
  const start = useRef<number | null>(null)
  const [dx, setDx] = useState(0)
  const enter = modal ? 'translateY(100%)' : 'translateX(100%)'
  const [shown, setShown] = useState(false)
  useEffect(() => { const id = requestAnimationFrame(() => setShown(true)); return () => cancelAnimationFrame(id) }, [])
  const transform = leaving || !shown ? enter : dx ? `translateX(${dx}px)` : 'none'
  return (
    <div
      ref={ref}
      className="absolute inset-0 z-[25]"
      style={{ background: bg, transform, transition: drag.current ? 'none' : `transform ${DUR}ms cubic-bezier(.2,.8,.2,1)`, boxShadow: '-8px 0 24px rgb(0 0 0 / 0.25)' }}
      onPointerDown={(e) => { if (!modal && e.clientX < 24) start.current = e.clientX }}
      onPointerMove={(e) => {
        if (start.current === null) return
        const d = e.clientX - start.current
        if (!drag.current && d > 10) { drag.current = { x: start.current, dx: 0 }; ref.current?.setPointerCapture?.(e.pointerId) }
        if (drag.current) { drag.current.dx = Math.max(0, d); setDx(drag.current.dx) }
      }}
      onPointerUp={() => { start.current = null; const d = drag.current; drag.current = null; if (!d) return; if (d.dx > (ref.current?.offsetWidth ?? 390) / 3) onBack(); else setDx(0) }}
      onPointerCancel={() => { start.current = null; drag.current = null; setDx(0) }}
    >
      {children}
    </div>
  )
}

