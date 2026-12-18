import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { toSvg } from 'html-to-image'
import { saveFile } from '../lib/files'
import { db, newId } from '../db/schema'
import { appOfPath } from '../lib/appearance'
import { FitHCtx, SHAPES, ShapeCtx, savedShape, saveShape, setSnapping, shapeH, type Shape } from './shape'

/** Biggest pixel ratio that stays under Safari's canvas limit (16.7 MP), at most 4×. */
export const bestRatio = (w: number, h: number) => Math.max(1, Math.min(4, Math.floor(Math.sqrt(16_000_000 / (w * h)) * 10) / 10))

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image()
    img.decoding = 'sync'
    img.onload = () => res(img)
    img.onerror = () => rej(new Error('decode'))
    img.src = url
  })
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** A spot of a photo in the picture (screen points) and the colour it should come out. */
type Check = { x: number; y: number; rgb: [number, number, number] }
const drawn = (ctx: CanvasRenderingContext2D, ratio: number, c: Check) => {
  const px = ctx.getImageData(Math.round(c.x * ratio) - 1, Math.round(c.y * ratio) - 1, 3, 3).data
  let r = 0, g = 0, b = 0, a = 0
  for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; a += px[i + 3] }
  const n = px.length / 4
  return a / n > 200 && Math.abs(r / n - c.rgb[0]) < 60 && Math.abs(g / n - c.rgb[1]) < 60 && Math.abs(b / n - c.rgb[2]) < 60
}

/**
 * Draw an SVG snapshot onto a new canvas. Safari loads the photos inside an SVG late, and draws them blank until
 * then; so it is loaded and drawn at least twice, and again (waiting longer each time) until the photos show.
 */
async function svgToCanvas(svgUrl: string, w: number, h: number, ratio: number, checks: Check[] = []) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * ratio)
  canvas.height = Math.round(h * ratio)
  const ctx = canvas.getContext('2d', { willReadFrequently: checks.length > 0 })
  if (!ctx) throw new Error('The browser has no memory left for the image. Close other tabs and try again.')
  const waits = [250, 120, 400, 700, 1000, 1500, 2000, 2500]
  for (let pass = 0; pass < waits.length; pass++) {
    const img = await loadImage(svgUrl)
    await img.decode?.().catch(() => undefined)
    await wait(waits[pass])
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    if (pass >= 1 && checks.filter((c) => drawn(ctx, ratio, c)).length * 2 >= checks.length) break
  }
  return canvas
}

/** Read a canvas back as PNG and release it right away (iOS memory limit). */
async function canvasToPng(canvas: HTMLCanvasElement) {
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'))
  canvas.width = canvas.height = 0
  return blob
}

async function svgToPng(svgUrl: string, w: number, h: number, ratio: number, checks: Check[]) {
  return canvasToPng(await svgToCanvas(svgUrl, w, h, ratio, checks))
}

/**
 * Blur one horizontal band of a canvas (device pixels), by shrinking it in halves and growing it back:
 * works in every browser (Safari ignores CSS blur inside a snapshot and has no canvas filter on older iOS).
 */
function blurBand(canvas: HTMLCanvasElement, y0: number, y1: number, radius: number) {
  const ctx = canvas.getContext('2d')!
  const m = Math.ceil(radius * 2)
  const sy = Math.max(0, Math.floor(y0 - m))
  const sh = Math.min(canvas.height, Math.ceil(y1 + m)) - sy
  if (sh <= 0 || radius < 0.5) return
  const steps = Math.max(1, Math.round(Math.log2(Math.max(2, radius))))
  const layers: HTMLCanvasElement[] = []
  let cur: CanvasImageSource = canvas, cw = canvas.width, ch = sh, cy = sy
  for (let i = 0; i < steps; i++) {
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(cw / 2))
    c.height = Math.max(1, Math.round(ch / 2))
    const x = c.getContext('2d')!
    x.imageSmoothingQuality = 'high'
    x.drawImage(cur, 0, cy, cw, ch, 0, 0, c.width, c.height)
    layers.push(c)
    cur = c; cw = c.width; ch = c.height; cy = 0
  }
  for (let i = layers.length - 2; i >= 0; i--) {
    const x = layers[i].getContext('2d')!
    x.imageSmoothingQuality = 'high'
    x.clearRect(0, 0, layers[i].width, layers[i].height)
    x.drawImage(layers[i + 1], 0, 0, layers[i].width, layers[i].height)
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, y0, canvas.width, y1 - y0)
  ctx.clip()
  ctx.clearRect(0, y0, canvas.width, y1 - y0) // the layer may be see-through: the sharp pixels must not show under the blur
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(layers[0], 0, sy, canvas.width, sh)
  ctx.restore()
  for (const c of layers) c.width = c.height = 0
}

/** Characters XML does not allow (e.g. the vertical tab Google Docs puts in pasted text) make Safari refuse the whole snapshot. */
const stripBadChars = (svgUrl: string) => svgUrl.replace(/%(0[0-8BCEF]|1[0-9A-F])/gi, '')

const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7' // a see-through pixel (a broken one showed as "?" in Safari)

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
  const lists = new Map<HTMLElement, HTMLElement[]>()
  for (const r of root.querySelectorAll<HTMLElement>('[data-row]')) {
    const list = r.parentElement!
    lists.set(list, [...(lists.get(list) ?? []), r])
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
  for (const img of root.querySelectorAll('img')) {
    if (img.closest('[data-snap-skip]') || visibleIn(img, root, rootBox)) continue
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
export async function renderScreen(el: HTMLElement, w: number, h: number) {
  setSnapping(true)
  try {
    await wait(60) // let screens draw their snapshot-only parts
    await Promise.all([...el.querySelectorAll('img')].map((i) => i.decode().catch(() => undefined)))
    const { restore, checks } = await inlineImages(el)
    try { return await drawScreen(el, w, h, checks) } finally { restore() }
  } finally {
    setSnapping(false)
  }
}

const copies = new Map<string, { url: string; px: ImageData }>()
/**
 * Each photo goes into the picture straight from the copy already shown on screen, at its full size, so nothing
 * has to be loaded again while drawing (Safari can fail to re-read a stored photo). Also returns a few spots of
 * each visible photo with their colours, to check that the photos really came out in the picture.
 */
async function inlineImages(root: HTMLElement) {
  const undo: (() => void)[] = []
  const checks: Check[] = []
  const rootBox = root.getBoundingClientRect()
  const scale = rootBox.width / root.offsetWidth || 1 // the preview is scaled down on screen
  await Promise.all([...root.querySelectorAll('img')].map(async (img) => {
    const src = img.currentSrc || img.src
    if (!src || !img.naturalWidth) return
    let copy = copies.get(src)
    if (!copy) {
      const c = document.createElement('canvas')
      c.width = img.naturalWidth
      c.height = img.naturalHeight
      const x = c.getContext('2d', { willReadFrequently: true })
      if (!x) return
      x.drawImage(img, 0, 0)
      const cover = getComputedStyle(img).objectFit === 'cover'
      try {
        const url = src.startsWith('data:') ? src : cover ? c.toDataURL('image/jpeg', 0.95) : c.toDataURL('image/png') // "contain" ones may be stickers with see-through parts
        copy = { url, px: x.getImageData(0, 0, c.width, c.height) }
      } catch { return }
      c.width = c.height = 0
      if (copies.size > 60) copies.clear()
      copies.set(src, copy)
    }
    // spots to check: inside the photo, inside the picture, not covered by anything
    const box = img.getBoundingClientRect()
    const fit = getComputedStyle(img).objectFit
    const nw = img.naturalWidth, nh = img.naturalHeight
    const k = fit === 'cover' ? Math.max(box.width / nw, box.height / nh) : fit === 'contain' ? Math.min(box.width / nw, box.height / nh) : 0
    for (const [fx, fy] of [[0.5, 0.5], [0.3, 0.3], [0.7, 0.7], [0.3, 0.7], [0.7, 0.3]]) {
      const sx = box.left + fx * box.width, sy = box.top + fy * box.height
      if (sx < rootBox.left || sx > rootBox.right || sy < rootBox.top || sy > rootBox.bottom) continue
      const hit = document.elementFromPoint(sx, sy)
      if (hit !== img) continue
      const ix = Math.floor(k ? (fx * box.width - (box.width - nw * k) / 2) / k : fx * nw)
      const iy = Math.floor(k ? (fy * box.height - (box.height - nh * k) / 2) / k : fy * nh)
      if (ix < 2 || iy < 2 || ix > nw - 3 || iy > nh - 3) continue
      let r = 0, g = 0, b = 0, a = 0
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const i = ((iy + dy) * nw + ix + dx) * 4
        r += copy.px.data[i]; g += copy.px.data[i + 1]; b += copy.px.data[i + 2]; a += copy.px.data[i + 3]
      }
      if (a / 9 < 250) continue // see-through part of a sticker
      checks.push({ x: (sx - rootBox.left) / scale, y: (sy - rootBox.top) / scale, rgb: [r / 9, g / 9, b / 9] })
    }
    if (src.startsWith('data:')) return
    const { srcset } = img
    img.srcset = ''
    img.src = copy.url
    await img.decode().catch(() => undefined)
    undo.push(() => { img.src = src; img.srcset = srcset })
  }))
  return { restore: () => undo.forEach((f) => f()), checks }
}

async function drawScreen(el: HTMLElement, w: number, h: number, checks: Check[]) {
  const base = { width: w, height: h, style: { transform: 'none' }, cacheBust: false, imagePlaceholder: BLANK }
  const ratio = bestRatio(w, h)
  let lastSize = 0
  let lastErr: unknown
  // 1) as is  2) without embedded custom fonts (they can make the snapshot too big for Safari)  3) also at a smaller scale
  for (const [skipFonts, scale] of [[false, 1], [true, 1], [true, 0.6]] as const) {
    try {
      const r = Math.max(1, ratio * scale)
      const snap = async (filter: (n: HTMLElement) => boolean, extra: object = {}) => {
        const restore = prepareSnapshot(el)
        try { return stripBadChars(await toSvg(el, { ...base, skipFonts, filter, ...extra })) } finally { restore() }
      }
      const bands = el.dataset.blurBands ? (JSON.parse(el.dataset.blurBands) as [number, number, number][]) : null
      if (!bands) {
        const svg = await snap(notSkipped)
        lastSize = svg.length
        const blob = await svgToPng(svg, w, h, r, checks)
        if (blob) return blob
        continue
      }
      // Layers: 1) the wallpaper  2) the chat, blurred in bands where it runs under the bars  3) the bars on top
      const has = (n: HTMLElement, a: string) => n instanceof Element && n.hasAttribute(a)
      const clear = { backgroundColor: 'transparent', style: { ...base.style, background: 'none', backgroundImage: 'none', backgroundColor: 'transparent' } }
      const wall = await snap((n) => notSkipped(n) && !has(n, 'data-snap-over') && !has(n, 'data-snap-under'))
      lastSize = wall.length
      const canvas = await svgToCanvas(wall, w, h, r)
      const ctx = canvas.getContext('2d')!
      for (const [attr, blur] of [['data-snap-wall', true], ['data-snap-under', false]] as const) {
        // pass 2 skips the wallpaper and the bars; pass 3 the wallpaper and the chat
        const svg = await snap((n) => notSkipped(n) && !has(n, 'data-snap-wall') && !has(n, blur ? 'data-snap-over' : attr), clear)
        const layer = await svgToCanvas(svg, w, h, r, blur ? checks.filter((c) => !bands.some(([y0, y1]) => c.y > y0 - 30 && c.y < y1)) : [])
        if (blur) for (const [y0, y1, px] of bands) blurBand(layer, y0 * r, y1 * r, px * r)
        ctx.drawImage(layer, 0, 0)
        layer.width = layer.height = 0
      }
      const blob = await canvasToPng(canvas)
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
export function PhonePreview({ w, h: screenH, filename, onClose, children, footer, fitH }: { w: number; h: number; filename: string; onClose: () => void; children: ReactNode; footer?: ReactNode | ((shape: Shape) => ReactNode); fitH?: number }) {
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
      alert(`Could not make the image: ${errText(e)}`)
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
        {typeof footer === 'function' ? footer(shape) : footer}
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
