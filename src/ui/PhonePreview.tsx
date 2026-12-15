import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { toBlob } from 'html-to-image'
import { saveFile } from '../lib/files'

/** Render a phone screen to a PNG at the real iPhone resolution (3×). */
export async function exportScreen(el: HTMLElement, w: number, h: number, filename: string) {
  const opts = { pixelRatio: 3, width: w, height: h, style: { transform: 'none' }, cacheBust: false }
  await toBlob(el, opts) // first pass warms up fonts and images (Safari)
  const blob = await toBlob(el, opts)
  if (blob) await saveFile(blob, filename.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'screenshot.png')
}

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

/** Full-screen preview of a phone screen with a Save Image button. */
export function PhonePreview({ w, h, filename, onClose, children, footer }: { w: number; h: number; filename: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const phone = useRef<HTMLDivElement>(null)
  const [box, scale] = useFitScale(w, h)
  const [saving, setSaving] = useState(false)
  const save = async () => {
    const el = phone.current?.firstElementChild as HTMLElement | null
    if (!el || saving) return
    setSaving(true)
    try {
      await exportScreen(el, w, h, filename)
    } catch (e) {
      alert(`Could not save the image: ${(e as Error).message}`)
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] flex-col bg-[#1c1c1e]" onClick={onClose}>
      <div className="flex items-center justify-between px-4 pb-2 pt-[calc(env(safe-area-inset-top)+10px)] text-white">
        <button className="rounded-full bg-[rgb(255_255_255/0.15)] px-4 py-1.5 text-[15px] font-semibold">Done</button>
        <button
          onClick={(e) => { e.stopPropagation(); save() }}
          disabled={saving}
          className="rounded-full bg-[#0a84ff] px-4 py-1.5 text-[15px] font-semibold disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save Image'}
        </button>
      </div>
      <div ref={box} className={`relative flex-1 ${footer ? '' : 'pb-[env(safe-area-inset-bottom)]'}`}>
        <div
          className="absolute left-1/2 top-1/2 overflow-hidden rounded-[52px] shadow-[0_20px_60px_rgb(0_0_0/0.6)] ring-[6px] ring-black"
          style={{ width: w, height: h, transform: `translate(-50%, -50%) scale(${scale})` }}
        >
          <div ref={phone} className="ui-light" onClick={(e) => e.stopPropagation()}>{children}</div>
        </div>
      </div>
      {footer && <div className="px-5 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-2" onClick={(e) => e.stopPropagation()}>{footer}</div>}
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
      <span className="mt-2 block text-center text-[13px] text-[#007aff]">Tap to preview & save image</span>
    </button>
  )
}
