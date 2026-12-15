import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react'
import type { Chat } from '../../db/schema'
import { updateScreen } from '../../db/messages'

/**
 * Which part of a long chat a phone screen shows. `scroll` is how far (in points) the
 * conversation is pushed down from its newest message; it is saved on the chat, so the
 * exported image (and a pop-up banner over this chat) shows the part that was picked.
 */
type ScrollCtx = { scroll: number; setScroll: (v: number) => void; setMax: (m: number) => void }
const Ctx = createContext<ScrollCtx | null>(null)
export const ChatScrollProvider = Ctx.Provider

/** Message column position for a chat frame (+ drag / wheel handlers while previewing). */
export function useChatColumn(chat: Chat, header: number, bottom: number) {
  const ctx = useContext(Ctx)
  const inner = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    const fit = () => setHeight(el.offsetHeight)
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const base = Math.min(header, bottom - height)
  const max = Math.max(0, header - base)
  const want = ctx ? ctx.scroll : chat.screen.scroll ?? 0
  const scroll = Math.max(0, Math.min(max, want))
  useEffect(() => { ctx?.setMax(max) }, [ctx, max])

  const drag = useRef<{ y: number; s: number; k: number } | null>(null)
  const handlers = ctx && max > 0
    ? {
        onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
          const el = e.currentTarget
          drag.current = { y: e.clientY, s: scroll, k: el.getBoundingClientRect().height / el.offsetHeight }
          el.setPointerCapture(e.pointerId)
        },
        onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
          const d = drag.current
          if (d) ctx.setScroll(d.s + (e.clientY - d.y) / d.k)
        },
        onPointerUp: () => { drag.current = null },
        onPointerCancel: () => { drag.current = null },
        onWheel: (e: WheelEvent<HTMLDivElement>) => ctx.setScroll(scroll - e.deltaY),
      }
    : {}
  return { inner, top: base + scroll, handlers, dragStyle: ctx && max > 0 ? { touchAction: 'none' as const, cursor: 'grab' } : {} }
}

/** State for a chat preview: the scroll position (saved on the chat) and how far it can go. */
export function useChatScroll(chat: Chat) {
  const [scroll, setScrollState] = useState(chat.screen.scroll ?? 0)
  const [max, setMax] = useState(0)
  const maxRef = useRef(0)
  maxRef.current = max
  const timer = useRef<number | undefined>(undefined)
  const setScroll = (v: number) => {
    const s = Math.round(Math.max(0, Math.min(maxRef.current, v)))
    setScrollState(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => updateScreen(chat.id, { scroll: s }), 250)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  return { ctx: { scroll: Math.min(scroll, max || scroll), setScroll, setMax }, scroll, max, setScroll }
}

/** Slider under the preview: Oldest ← → Newest. */
export function ScrollBar({ scroll, max, setScroll }: { scroll: number; max: number; setScroll: (v: number) => void }) {
  if (max <= 0) return <p className="pb-1 text-center text-[13px] text-white/50">The whole chat fits on the screen.</p>
  return (
    <div className="flex items-center gap-3 text-[13px] font-medium text-white/80">
      <button type="button" onClick={() => setScroll(max)} className="rounded-full bg-[rgb(255_255_255/0.15)] px-3 py-1">Oldest</button>
      <input type="range" min={0} max={max} value={max - Math.min(scroll, max)} onChange={(e) => setScroll(max - Number(e.target.value))} className="min-w-0 flex-1 accent-[#0a84ff]" aria-label="Scroll the chat" />
      <button type="button" onClick={() => setScroll(0)} className="rounded-full bg-[rgb(255_255_255/0.15)] px-3 py-1">Newest</button>
    </div>
  )
}
