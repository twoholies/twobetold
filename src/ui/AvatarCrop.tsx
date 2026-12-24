import { createRoot } from 'react-dom/client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { db } from '../db/schema'
import { pickFile } from '../lib/files'

type Point = { x: number; y: number }
const center = { x: 0, y: 0 }
const initial = { ...center, zoom: 1 }
const clamp = (n: number, limit: number) => Math.max(-limit, Math.min(limit, n))

// Coordinates are fractions of the square viewport, independent of device size.
function Crop({ image, finish }: { image: HTMLImageElement; finish: (blob: Blob | null) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pointers = useRef(new Map<number, Point>())
  const [view, setView] = useState(initial)
  const [busy, setBusy] = useState(false)
  const side = Math.min(image.naturalWidth, image.naturalHeight)
  const w = image.naturalWidth / side
  const h = image.naturalHeight / side
  const size = Math.min(side, 800)

  useLayoutEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    const span = side / view.zoom
    ctx.clearRect(0, 0, size, size)
    ctx.drawImage(image, image.naturalWidth / 2 - (0.5 + view.x) * span,
      image.naturalHeight / 2 - (0.5 + view.y) * span, span, span, 0, 0, size, size)
  }, [image, side, size, view])

  function adjust(factor: number, from = center, to = center) {
    setView(old => {
      const zoom = Math.min(6, Math.max(1, old.zoom * factor))
      return {
        zoom,
        x: clamp(to.x + (old.x - from.x) * zoom / old.zoom, (w * zoom - 1) / 2),
        y: clamp(to.y + (old.y - from.y) * zoom / old.zoom, (h * zoom - 1) / 2),
      }
    })
  }
  function gesture() {
    const [a, b = a] = pointers.current.values()
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) }
  }
  function save() {
    setBusy(true)
    canvas.current!.toBlob(blob => {
      if (blob) finish(blob)
      else { setBusy(false); alert('Could not save this photo.') }
    }, 'image/png')
  }
  return <>
    <div className="flex items-center justify-between px-5 py-4">
      <button disabled={busy} onClick={() => finish(null)}>Cancel</button>
      <h2 className="font-semibold">Move & Scale</h2>
      <button disabled={busy} className="font-semibold text-blue-400" onClick={save}>Done</button>
    </div>
    <div className="flex min-h-0 flex-1 items-center justify-center">
      <canvas ref={canvas} width={size} height={size} aria-label="Position profile photo"
        className="cursor-grab touch-none rounded-full ring-1 ring-white/60 active:cursor-grabbing"
        style={{ width: 'min(84vw, 50dvh, 440px)', aspectRatio: '1', background: '#333' }}
        onPointerDown={e => {
          if (pointers.current.size >= 2) return
          e.currentTarget.setPointerCapture(e.pointerId)
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        }}
        onLostPointerCapture={e => pointers.current.delete(e.pointerId)}
        onPointerMove={e => {
          if (!pointers.current.has(e.pointerId)) return
          const before = gesture()
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          const after = gesture()
          const box = e.currentTarget.getBoundingClientRect()
          const local = (p: Point) => ({ x: (p.x - box.left) / box.width - .5, y: (p.y - box.top) / box.height - .5 })
          adjust(before.distance ? after.distance / before.distance : 1, local(before), local(after))
        }} />
    </div>
    <p className="text-center text-sm text-white/70">Drag to move · Pinch to zoom</p>
    <div className="mx-auto flex w-full max-w-md items-center px-4">
      <button aria-label="Zoom out" className="size-12 text-2xl" onClick={() => adjust(1 / 1.2)}>−</button>
      <input type="range" aria-label="Zoom" min="1" max="6" step="0.01" value={view.zoom}
        className="min-w-0 flex-1 accent-white" onChange={e => adjust(Number(e.target.value) / view.zoom)} />
      <button aria-label="Zoom in" className="size-12 text-2xl" onClick={() => adjust(1.2)}>+</button>
    </div>
    <button className="pb-4 text-blue-400" onClick={() => setView(initial)}>Reset</button>
  </>
}

function Editor({ source, finish }: { source: Blob; finish: (b: Blob | null) => void }) {
  const [file, setFile] = useState(source)
  const [image, setImage] = useState<HTMLImageElement>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => setImage(img)
    img.onerror = () => setFailed(true)
    img.src = url
    return () => { img.onload = img.onerror = null; URL.revokeObjectURL(url) }
  }, [file])
  return <div className="flex h-full flex-col bg-black text-white" style={{ paddingBlock: 'env(safe-area-inset-top) env(safe-area-inset-bottom)' }}>
    {image ? <Crop image={image} finish={finish} /> : <>
      <button className="p-4" onClick={() => finish(null)}>Cancel</button>
      <p className="m-auto">{failed ? 'Cannot open this photo. Try JPEG or PNG.' : 'Loading photo…'}</p>
    </>}
    <button className="pb-5" onClick={async () => {
      const next = await pickFile('image/*')
      if (next) { setImage(undefined); setFailed(false); setFile(next) }
    }}>Choose New Photo</button>
  </div>
}

export async function pickAvatar(current?: string): Promise<Blob | null> {
  const existing = current && await db.assets.get(current)
  const source = existing ? existing.blob : await pickFile('image/*')
  if (!source) return null
  return new Promise(resolve => {
    const dialog = document.createElement('dialog')
    dialog.setAttribute('aria-label', 'Edit profile photo')
    dialog.style.cssText = 'margin:0;padding:0;border:0;width:100%;height:100%;max-width:none;max-height:none;background:black'
    document.body.append(dialog)
    const root = createRoot(dialog)
    const finish = (result: Blob | null) => {
      dialog.close()
      root.unmount()
      dialog.remove()
      resolve(result)
    }
    dialog.oncancel = e => { e.preventDefault(); finish(null) }
    root.render(<Editor source={source} finish={finish} />)
    dialog.showModal()
  })
}
