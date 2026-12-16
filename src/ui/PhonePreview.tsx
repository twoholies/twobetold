import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { toBlob } from 'html-to-image'
import { saveFile } from '../lib/files'
import { db, newId } from '../db/schema'
import { appOfPath } from '../lib/appearance'
import { FitHCtx, SHAPES, ShapeCtx, savedShape, saveShape, shapeH, type Shape } from './shape'

/** Biggest pixel ratio that stays under Safari's canvas limit (16.7 MP), at most 4×. */
export const bestRatio = (w: number, h: number) => Math.max(1, Math.min(4, Math.floor(Math.sqrt(16_000_000 / (w * h)) * 10) / 10))

/** Render a phone screen to a PNG at the best quality the browser can draw. */
export async function renderScreen(el: HTMLElement, w: number, h: number) {
  const opts = { pixelRatio: bestRatio(w, h), width: w, height: h, style: { transform: 'none' }, cacheBust: false }
  await toBlob(el, opts) // first pass warms up fonts and images (Safari)
  const blob = await toBlob(el, opts)
  if (!blob) throw new Error('The image could not be drawn.')
  return blob
}

export const cleanName = (filename: string) => filename.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'screenshot.png'

export async function exportScreen(el: HTMLElement, w: number, h: number, filename: string) {
  await saveFile(await renderScreen(el, w, h), cleanName(filename))
}

const shapedName = (filename: string, shape: Shape) => (shape === 'screen' ? filename : filename.replace(/(\.png)?$/, ` ${shape.replace(':', 'x')}.png`))

/** Scale a w×h screen to fit its container. */
export function useFitScale(w: number, h: number, pad = 24) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.5)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => setScale(Math.min((el.clientWidth - pad) / w, (el.clientHeight - pad) / h))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [w, h, pad])
  return [box, scale] as const
}

/** Full-screen preview of a phone screen: shape (4:5 / Screen / 1:1), Save Image and Add to Batch. */
export function PhonePreview({ w, h: screenH, filename, onClose, children, footer, fitH }: { w: number; h: number; filename: string; onClose: () => void; children: ReactNode; footer?: ReactNode; fitH?: number }) {
  const phone = useRef<HTMLDivElement>(null)
  const [picked, setShapeState] = useState<Shape>(savedShape)
  const setShape = (s: Shape) => { setShapeState(s); saveShape(s) }
  // "Fit" only where the screen can measure its content; elsewhere it falls back to Screen
  const shape: Shape = picked === 'fit' && !fitH ? 'screen' : picked
  const h = shape === 'fit' ? Math.max(200, Math.round(fitH!)) : shapeH(w, screenH, shape)
  const shapes = fitH ? [...SHAPES, { value: 'fit' as Shape, label: 'Fit' }] : SHAPES
  const [box, scale] = useFitScale(w, h)
  const [busy, setBusy] = useState<'save' | 'batch' | null>(null)
  const [toast, setToast] = useState('')
  const count = useLiveQuery(() => db.batch.count(), [])
  const name = shapedName(filename, shape)
  const draw = async () => {
    const el = phone.current?.firstElementChild as HTMLElement | null
    if (!el) throw new Error('Nothing to draw.')
    return renderScreen(el, w, h)
  }
  const run = async (kind: 'save' | 'batch') => {
    if (busy) return
    setBusy(kind)
    try {
      const blob = await draw()
      if (kind === 'save') await saveFile(blob, cleanName(name))
      else {
        const r = bestRatio(w, h)
        await db.batch.add({ id: newId(), filename: cleanName(name), blob, w: Math.round(w * r), h: Math.round(h * r), app: appOfPath(location.hash.slice(1)), createdAt: Date.now() })
        setToast('Added to Batch Export')
        setTimeout(() => setToast(''), 1600)
      }
    } catch (e) {
      alert(`Could not make the image: ${(e as Error).message}`)
    } finally {
      setBusy(null)
    }
  }
  const pill = 'rounded-full px-4 py-1.5 text-[15px] font-semibold disabled:opacity-60'
  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] flex-col bg-[#1c1c1e]" onClick={onClose}>
      <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-[calc(env(safe-area-inset-top)+10px)] text-white">
        <button className={`${pill} bg-[rgb(255_255_255/0.15)]`}>Done</button>
        <Link to="/batch" onClick={(e) => e.stopPropagation()} className="rounded-full px-3 py-1.5 text-[15px] text-[#0a84ff]">
          Batch{count ? ` (${count})` : ''}
        </Link>
        <button onClick={(e) => { e.stopPropagation(); run('save') }} disabled={!!busy} className={`${pill} bg-[#0a84ff]`}>
          {busy === 'save' ? 'Saving…' : 'Save Image'}
        </button>
      </div>
      <div ref={box} className="relative flex-1">
        <div
          className={`absolute left-1/2 top-1/2 overflow-hidden shadow-[0_20px_60px_rgb(0_0_0/0.6)] ring-[6px] ring-black ${shape === 'screen' ? 'rounded-[52px]' : 'rounded-[14px]'}`}
          style={{ width: w, height: h, transform: `translate(-50%, -50%) scale(${scale})` }}
        >
          <ShapeCtx.Provider value={shape}>
            <FitHCtx.Provider value={h}>
              <div ref={phone} className="ui-light" onClick={(e) => e.stopPropagation()}>{children}</div>
            </FitHCtx.Provider>
          </ShapeCtx.Provider>
        </div>
        {toast && <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-[rgb(0_0_0/0.75)] px-4 py-2 text-[14px] font-medium text-white">{toast}</div>}
      </div>
      <div className="space-y-2.5 px-5 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-2" onClick={(e) => e.stopPropagation()}>
        {footer}
        <div className="flex items-center gap-2">
          <div className="flex flex-1 rounded-full bg-[rgb(255_255_255/0.1)] p-1" role="radiogroup" aria-label="Image size">
            {shapes.map((o) => (
              <button key={o.value} type="button" role="radio" aria-checked={shape === o.value} onClick={() => setShape(o.value)}
                className={`flex-1 rounded-full py-1.5 text-[14px] ${shape === o.value ? 'bg-white font-semibold text-black' : 'text-white/70'}`}>
                {o.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => run('batch')} disabled={!!busy} className="shrink-0 rounded-full bg-[rgb(255_255_255/0.15)] px-3.5 py-[9px] text-[14px] font-semibold text-white disabled:opacity-60">
            {busy === 'batch' ? 'Adding…' : '+ Add to Batch'}
          </button>
        </div>
      </div>
    </div>
  )
}

/** A small live copy of a phone screen inside a page (tap to open the full preview). */
export function MiniPhone({ w, h, height = 440, onOpen, children }: { w: number; h: number; height?: number; onOpen: () => void; children: ReactNode }) {
  const scale = height / h
  return (
    <button type="button" onClick={onOpen} className="mx-auto block" aria-label="Open preview">
      <div className="relative overflow-hidden rounded-[26px] shadow-[0_8px_30px_rgb(0_0_0/0.18)] ring-[3px] ring-black" style={{ width: w * scale, height }}>
        <div className="ui-light pointer-events-none absolute left-0 top-0 origin-top-left" style={{ width: w, height: h, transform: `scale(${scale})` }}>
          {children}
        </div>
      </div>
      <span className="mt-2 block text-center text-[13px] text-[var(--ui-ink)]">Tap to preview & save image</span>
    </button>
  )
}
