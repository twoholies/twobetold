import { createContext, useContext, useSyncExternalStore } from 'react'

/** Export shape. "screen" keeps each screen's own size; 4:5 and 1:1 lay the screen out again at that shape. */
export type Shape = 'screen' | '4:5' | '1:1' | 'fit'
export const SHAPES: { value: Shape; label: string }[] = [
  { value: '4:5', label: '4:5' },
  { value: 'screen', label: 'Screen' },
  { value: '1:1', label: '1:1' },
]
export const ShapeCtx = createContext<Shape>('screen')
/** "Fit": the height of the content being exported (only some screens offer it). */
export const FitHCtx = createContext<number | undefined>(undefined)

export const shapeH = (w: number, h: number, s: Shape) => (s === '4:5' ? Math.round((w * 5) / 4) : s === '1:1' ? w : h)

/** A screen's size in the shape being previewed / exported. */
export function useShaped(size: { w: number; h: number }) {
  const s = useContext(ShapeCtx)
  const fit = useContext(FitHCtx)
  return { w: size.w, h: s === 'fit' ? fit ?? size.h : shapeH(size.w, size.h, s) }
}

const KEY = 'export.shape'
export const savedShape = (): Shape => {
  const v = localStorage.getItem(KEY)
  return v === '4:5' || v === '1:1' || v === 'fit' ? v : 'screen'
}
export const saveShape = (s: Shape) => localStorage.setItem(KEY, s)

/**
 * True only while a screenshot is being taken. Screens can then draw extras that a live browser does
 * with cheap effects but a snapshot can't (e.g. blurred copies of a chat instead of backdrop-filter).
 */
let snapping = false
const listeners = new Set<() => void>()
export function setSnapping(on: boolean) {
  snapping = on
  listeners.forEach((f) => f())
}
export const useSnapping = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, () => snapping)
