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
