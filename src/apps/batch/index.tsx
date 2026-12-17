import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import JSZip from 'jszip'
import { db, type BatchItem } from '../../db/schema'
import { APPS } from '../registry'
import { formatBytes, saveFile } from '../../lib/files'
import { Page, Section, Toast } from '../../ui/ios'
import { errText } from '../../ui/PhonePreview'
import { SortableList, type HandleProps } from '../../ui/Sortable'

/** Numbered, unique names inside one download ("01 Rain.png", "02 Rain 2.png", …), so the order survives. */
function uniqueNames(items: BatchItem[]) {
  const seen = new Map<string, number>()
  const pad = String(items.length).length
  return items.map((it, i) => {
    const base = it.filename.replace(/\.png$/i, '')
    const n = (seen.get(base) ?? 0) + 1
    seen.set(base, n)
    return `${String(i + 1).padStart(Math.max(2, pad), '0')} ${n > 1 ? `${base} ${n}` : base}.png`
  })
}

function Thumb({ item, index, onRemove, handle, dragging }: { item: BatchItem; index: number; onRemove: () => void; handle: HandleProps; dragging: boolean }) {
  const url = useMemo(() => URL.createObjectURL(item.blob), [item.blob])
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  const app = APPS.find((a) => a.key === item.app)
  return (
    <div className={`relative ${dragging ? 'scale-105 opacity-90' : ''}`}>
      <button type="button" aria-label={`Move ${item.filename}`} {...handle} className="flex aspect-[3/4] w-full touch-manipulation items-center justify-center overflow-hidden rounded-[12px] bg-black/[0.06]">
        <img src={url} alt={item.filename} draggable={false} className="pointer-events-none max-h-full max-w-full object-contain" />
      </button>
      <span className="absolute left-1.5 top-1.5 flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-[rgb(0_0_0/0.6)] px-1 text-[12px] font-semibold text-white">{index + 1}</span>
      <button type="button" aria-label={`Remove ${item.filename}`} onClick={onRemove} className="absolute right-1.5 top-1.5 flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[rgb(0_0_0/0.6)] text-white">
        <svg width="9" height="9" viewBox="0 0 10 10"><path d="M1 1l8 8M9 1 1 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </button>
      <div className="mt-1 truncate text-[12px] leading-[15px] text-black/70">{item.filename.replace(/\.png$/i, '')}</div>
      <div className="truncate text-[11px] leading-[14px] text-black/40">{app?.name ?? 'Image'}</div>
    </div>
  )
}

export default function BatchApp() {
  const items = useLiveQuery(() => db.batch.orderBy('createdAt').toArray(), [])
  const [busy, setBusy] = useState('')
  const [toast, setToast] = useState('')
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(''), 1800) }
  const list = items ?? []
  const size = list.reduce((n, it) => n + it.blob.size, 0)

  const files = () => uniqueNames(list).map((name, i) => new File([list[i].blob], name, { type: 'image/png' }))
  const saveAll = async () => {
    if (!list.length || busy) return
    setBusy('save')
    try {
      const fs = files()
      if (navigator.canShare?.({ files: fs })) {
        try { await navigator.share({ files: fs }); flash('Saved') } catch (e) { if ((e as DOMException).name !== 'AbortError') throw e }
      } else await zip(fs)
    } catch (e) {
      alert(`Could not save: ${errText(e)}`)
    } finally { setBusy('') }
  }
  const zip = async (fs = files()) => {
    const z = new JSZip()
    fs.forEach((f) => z.file(f.name, f))
    const blob = await z.generateAsync({ type: 'blob', compression: 'STORE' })
    const d = new Date()
    await saveFile(blob, `two be told batch ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.zip`)
  }
  const saveZip = async () => {
    if (!list.length || busy) return
    setBusy('zip')
    try { await zip() } catch (e) { alert(`Could not save: ${errText(e)}`) } finally { setBusy('') }
  }
  // The order is the createdAt order: hand the same timestamps out again in the new order.
  const reorder = async (ids: string[]) => {
    const times = list.map((it) => it.createdAt).sort((a, b) => a - b)
    await db.transaction('rw', db.batch, async () => {
      await Promise.all(ids.map((id, i) => db.batch.update(id, { createdAt: times[i] })))
    })
  }
  const clear = async () => {
    if (!list.length || !confirm(`Remove all ${list.length} images from Batch Export?`)) return
    await db.batch.clear()
  }

  const btn = 'flex-1 rounded-[14px] py-3 text-[16px] font-semibold disabled:opacity-40'
  return (
    <Page app="batch" title="Batch Export" back="/home" backLabel="Home" right={list.length ? <button onClick={clear} className="px-2 text-[17px] text-[#ff3b30]">Clear</button> : undefined}>
      {list.length === 0 ? (
        <div className="px-8 pt-16 text-center text-[15px] leading-[21px] text-black/50">
          No images yet.<br />Open any screen's preview (Messages, Instagram, TikTok, BeReal, Lockscreen & Notification, FaceTime) and tap <b className="font-semibold text-black/70">+ Add to Batch</b>, then save them all here at once.
        </div>
      ) : (
        <>
          <div className="flex gap-2 px-4 pb-4 pt-1">
            <button onClick={saveAll} disabled={!!busy} className={`${btn} bg-[var(--ui-ink)] text-[var(--ui-on-ink)]`}>{busy === 'save' ? 'Preparing…' : `Save All (${list.length})`}</button>
            <button onClick={saveZip} disabled={!!busy} className={`${btn} bg-black/[0.07] text-[var(--ui-ink)]`}>{busy === 'zip' ? 'Zipping…' : 'Download ZIP'}</button>
          </div>
          <Section footer={`${list.length} image${list.length > 1 ? 's' : ''} · ${formatBytes(size)}. Hold and drag a picture to change the order. Save All opens the share sheet (Save Images puts them in Photos). Images stay here until you remove them; they are not part of backups.`}>
            <div className="grid grid-cols-3 gap-x-3 gap-y-4 p-3">
              <SortableList grid items={list} onReorder={reorder} render={(it, handle, dragging) => (
                <Thumb item={it} index={list.indexOf(it)} handle={handle} dragging={dragging} onRemove={() => db.batch.delete(it.id)} />
              )} />
            </div>
          </Section>
        </>
      )}
      <Toast message={toast} />
    </Page>
  )
}
