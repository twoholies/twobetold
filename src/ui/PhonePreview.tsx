import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { toSvg } from 'html-to-image'
import { saveFile } from '../lib/files'
import { db, newId } from '../db/schema'
import { appOfPath } from '../lib/appearance'
import { FitHCtx, SHAPES, ShapeCtx, savedShape, saveShape, setSnapping, shapeH, type Shape } from './shape'

/** Biggest pixel ratio that stays under Safari's canvas limit (16.7 MP), at most 4×. */
export const bestRatio = (w: number, h: number) => Math.min(4, 16384 / Math.max(w, h), Math.sqrt(16_000_000 / (w * h)))

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image()
    img.decoding = 'sync'
    img.onload = () => res(img)
    img.onerror = () => rej(new Error('decode'))
    img.src = url
  })
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Draw an SVG snapshot onto a canvas and read it back as PNG; the canvas is released right away (iOS memory limit). */
async function svgToPng(svgUrl: string, w: number, h: number, ratio: number) {
  const canvas = document.createElement('canvas')
  try {
    canvas.width = Math.floor(w * ratio)
    canvas.height = Math.floor(h * ratio)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('The browser has no memory left for the image. Close other tabs and try again.')
    // Safari leaves the photos inside an SVG blank until the SVG has been loaded once before, so it is loaded and drawn twice
    for (let pass = 0; pass < 2; pass++) {
      const img = await loadImage(svgUrl)
      await img.decode?.().catch(() => undefined)
      await wait(pass ? 120 : 250)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    }
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'))
    if (blob?.size) return { blob, width: canvas.width, height: canvas.height }
  } finally {
    canvas.width = canvas.height = 0
  }
}

/** Characters XML does not allow (e.g. the vertical tab Google Docs puts in pasted text) make Safari refuse the whole snapshot. */
const stripBadChars = (svgUrl: string) => svgUrl.replace(/%(0[0-8BCEF]|1[0-9A-F])/gi, '')

const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

const visibleIn = (el: Element, root: HTMLElement, rootBox: DOMRect) => {
  const clip = el.parentElement?.closest('[data-clip]')
  const box = clip && root.contains(clip) ? clip.getBoundingClientRect() : rootBox
  const r = el.getBoundingClientRect()
  return r.bottom > box.top && r.top < box.bottom && r.right > box.left && r.left < box.right
}

/**
 * Leaves out of the snapshot what can't be seen in the picture (scrolled out of the screen, or outside one of
 * the blur bands that redraw a chat), without moving anything:
 * - list rows (data-row) out of sight are dropped; the list gets top padding for the ones dropped above
 * - other photos out of sight are swapped for a blank pixel, at their size
 * Otherwise every copy of a long chat, photos and all, is packed into the snapshot, which gets too big for Safari.
 */
function prepareSnapshot(root: HTMLElement) {
  const undo: (() => void)[] = []
  const rootBox = root.getBoundingClientRect()
  // Padding shifts live rows until cloning drops the skipped ones. Measure photos first.
  const hidden = [...root.querySelectorAll('img')].filter(img => !visibleIn(img, root, rootBox))
  const lists = new Map<HTMLElement, HTMLElement[]>()
  for (const r of root.querySelectorAll<HTMLElement>('[data-row]')) {
    const list = r.parentElement!
    const rows = lists.get(list)
    if (rows) rows.push(r)
    else lists.set(list, [r])
  }
  for (const [list, rows] of lists) {
    const shown = rows.map((r) => visibleIn(r, root, rootBox))
    const first = shown.indexOf(true)
    const pad = first > 0 ? rows[first].offsetTop - rows[0].offsetTop : 0
    rows.forEach((r, i) => { if (!shown[i]) r.setAttribute('data-snap-skip', '') })
    const { paddingTop } = list.style
    if (pad) list.style.paddingTop = `${(parseFloat(getComputedStyle(list).paddingTop) || 0) + pad}px`
    undo.push(() => { list.style.paddingTop = paddingTop; rows.forEach((r) => r.removeAttribute('data-snap-skip')) })
  }
  for (const img of hidden) {
    if (img.closest('[data-snap-skip]')) continue
    const { src } = img
    const { width, height } = img.style
    img.style.width = `${img.offsetWidth}px`
    img.style.height = `${img.offsetHeight}px`
    img.src = BLANK
    undo.push(() => { img.src = src; img.style.width = width; img.style.height = height })
  }
  return () => undo.forEach((f) => f())
}
const notSkipped = (node: HTMLElement) => !(node instanceof Element && node.hasAttribute('data-snap-skip'))

/** Render a phone screen to a PNG at the best quality the browser can draw. */
async function captureScreen(el: HTMLElement, w: number, h: number) {
  if (el.hasAttribute('data-imessage-frame')) {
    const { renderMessages } = await import('../apps/messages/renderMessages')
    return renderMessages(el, w, h, bestRatio(w, h))
  }
  setSnapping(true)
  try {
    await wait(60) // let screens draw their snapshot-only parts
    const box = el.getBoundingClientRect()
    const visible = [...el.querySelectorAll('img')].filter(img => visibleIn(img, el, box))
    await Promise.all(visible.map(async img => {
      try { await img.decode() } catch {
        if (!img.naturalWidth) throw new Error('A visible photo could not load. Check the preview or replace the photo and try again.')
      }
    }))
    await document.fonts.ready
    return await drawScreen(el, w, h)
  } finally {
    setSnapping(false)
  }
}

export async function renderScreen(el: HTMLElement, w: number, h: number) {
  return (await captureScreen(el, w, h)).blob
}

async function drawScreen(el: HTMLElement, w: number, h: number) {
  const base = { width: w, height: h, style: { transform: 'none' }, cacheBust: false, imagePlaceholder: BLANK }
  const ratio = bestRatio(w, h)
  let lastSize = 0
  let lastErr: unknown
  // 1) as is  2) without embedded custom fonts (they can make the snapshot too big for Safari)  3) also at a smaller scale
  for (const [skipFonts, scale] of [[false, 1], [true, 1], [true, 0.6]] as const) {
    try {
      const restore = prepareSnapshot(el)
      let raw: string
      try { raw = await toSvg(el, { ...base, skipFonts, filter: notSkipped }) } finally { restore() }
      const svg = stripBadChars(raw)
      lastSize = svg.length
      const blob = await svgToPng(svg, w, h, ratio * scale)
      if (blob) return blob
    } catch (e) {
      lastErr = e
    }
  }
  if (lastErr instanceof Error && lastErr.message !== 'decode') throw lastErr
  throw new Error(`the browser could not draw this screen (${(lastSize / 1e6).toFixed(1)} MB). Try fewer or smaller photos, or remove custom fonts in Settings.`)
}

/** Readable text for anything thrown (an image load failure throws an Event, whose message is undefined). */
export const errText = (e: unknown) => (e instanceof Error ? e.message : e instanceof Event ? `an image could not be loaded (${e.type})` : String(e))

export const cleanName = (filename: string) => (filename.replace(/\.png$/i, '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'screenshot') + '.png'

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
  const [preparing, setPreparing] = useState(false)
  const [toast, setToast] = useState('')
  const count = useLiveQuery(() => db.batch.count(), [])
  const name = shapedName(filename, shape)
  const draw = async () => {
    const el = phone.current?.firstElementChild as HTMLElement | null
    if (!el) throw new Error('Nothing to draw.')
    return captureScreen(el, w, h)
  }
  const run = async (kind: 'save' | 'batch') => {
    if (busy) return
    setBusy(kind)
    try {
      setPreparing(!!phone.current?.firstElementChild?.hasAttribute('data-imessage-frame'))
      const { blob, width, height } = await draw().finally(() => setPreparing(false))
      if (kind === 'save') await saveFile(blob, cleanName(name))
      else {
        await db.batch.add({ id: newId(), filename: cleanName(name), blob, w: width, h: height, app: appOfPath(location.hash.slice(1)), createdAt: Date.now() })
        setToast('Added to Batch Export')
        setTimeout(() => setToast(''), 1600)
      }
    } catch (e) {
      alert(`Could not make the image: ${errText(e)}`)
    } finally {
      setBusy(null)
    }
  }
  const pill = 'rounded-full px-4 py-1.5 text-[15px] font-semibold disabled:opacity-60'
  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] flex-col bg-[#1c1c1e]" onClick={busy ? undefined : onClose}>
      <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-[calc(env(safe-area-inset-top)+10px)] text-white">
        <button className={`${pill} bg-[rgb(255_255_255/0.15)]`}>Done</button>
        <Link to="/batch" onClick={(e) => { e.stopPropagation(); if (busy) e.preventDefault() }} className="rounded-full px-3 py-1.5 text-[15px] text-[#0a84ff]">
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
        {preparing && <div role="status" className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/75 px-4 py-2 text-sm text-white">Preparing image…</div>}
        {toast && <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-[rgb(0_0_0/0.75)] px-4 py-2 text-[14px] font-medium text-white">{toast}</div>}
      </div>
      <div className="space-y-2.5 px-5 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-2" onClick={(e) => e.stopPropagation()}>
        {footer}
        <div className="flex items-center gap-2">
          <div className="flex flex-1 rounded-full bg-[rgb(255_255_255/0.1)] p-1" role="radiogroup" aria-label="Image size">
            {shapes.map((o) => (
              <button key={o.value} type="button" disabled={!!busy} role="radio" aria-checked={shape === o.value} onClick={() => setShape(o.value)}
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
