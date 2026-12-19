import { useLayoutEffect, useRef, useState } from 'react'

/** How far the iOS 26 tail hangs below the bubble. */
export const TAIL_DROP = 7

/**
 * Outline of an iOS 26 bubble of w × h. With a tail, the bottom corner on the sender's side
 * becomes a small drop that hangs below the bubble (it doesn't stick out sideways).
 */
export function bubblePath(w: number, h: number, { tail, mine, r = 18 }: { tail: boolean; mine: boolean; r?: number }) {
  r = Math.max(0, Math.min(r, h / 2, w / 2))
  const f = (n: number) => +n.toFixed(2)
  // drawn for the right side; mirrored for the left
  const X = (x: number) => f(mine ? x : w - x)
  const sweep = mine ? 1 : 0
  const arc = (x: number, y: number) => `A${f(r)} ${f(r)} 0 0 ${sweep} ${X(x)} ${f(y)}`
  let d = `M${X(r)} 0H${X(w - r)}${arc(w, r)}`
  if (tail) {
    const top = Math.max(r * 0.6, h - 15)
    d +=
      `V${f(top)}` +
      `C${X(w)} ${f(h - 8)} ${X(w - 9.5)} ${f(h - 6)} ${X(w - 9.5)} ${f(h + 0.5)}` +
      `C${X(w - 9.5)} ${f(h + 3.5)} ${X(w - 8.2)} ${f(h + 5.5)} ${X(w - 7.6)} ${f(h + TAIL_DROP)}` +
      `C${X(w - 11)} ${f(h + 5.4)} ${X(w - 16)} ${f(h + 0.6)} ${X(w - 23)} ${f(h)}`
  } else {
    d += `V${f(h - r)}${arc(w - r, h)}`
  }
  d += `H${X(r)}${arc(0, h - r)}V${f(r)}${arc(r, 0)}Z`
  return d
}

/** Size of an element, kept up to date. */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setSize((s) => (s.w === el.offsetWidth && s.h === el.offsetHeight ? s : { w: el.offsetWidth, h: el.offsetHeight }))
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size] as const
}

/** Text bubbles have capsule ends on one line and smoother, squarer corners as they grow. */
export function textBubblePath(w: number, h: number, mine: boolean, tail: boolean) {
  const r = Math.min(w / 2, h / 2, 26)
  const k = r * (h <= 44 ? 0.55 : 0.68)
  const x = (n: number) => mine ? n : w - n
  const point = (u: number, v: number) => `${x(u)} ${v}`
  const body = `M${point(r, 0)} H${x(w - r)} C${point(w - r + k, 0)} ${point(w, r - k)} ${point(w, r)}`
  // Inset the tip from the side and round it off just below the baseline.
  const tip = (u: number, v: number) => point(w - u * Math.min(1, (w - r) / 26), h + v)
  const corner = tail
    ? `V${h - 20} C${tip(0, -7)} ${tip(11, -6)} ${tip(11, 0)}
       C${tip(11, 3)} ${tip(7, TAIL_DROP)} ${tip(9, TAIL_DROP)}
       C${tip(13, TAIL_DROP)} ${tip(17, 0)} ${tip(24, 0)}`
    : `V${h - r} C${point(w, h - r + k)} ${point(w - r + k, h)} ${point(w - r, h)}`
  return `${body} ${corner} H${x(r)} C${point(r - k, h)} ${point(0, h - r + k)} ${point(0, h - r)}
    V${r} C${point(0, r - k)} ${point(r - k, 0)} ${point(r, 0)} Z`
}
