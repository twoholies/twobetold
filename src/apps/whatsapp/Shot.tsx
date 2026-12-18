import { useContext, useLayoutEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type ScreenSettings } from '../../db/schema'
import { chatMessages, DEFAULT_SCREEN } from '../../db/messages'
import { ShapeCtx, useShaped, useSnapping } from '../../ui/shape'
import StatusBar from '../messages/StatusBar'
import { DEVICES } from '../messages/PhoneScreen'
import { chatName, edgeFade, glass, othersOf, tintedGlass, useLive, WaAvatar } from './common'
import { chatTheme, E2ENote, MessageList, useWallpaper } from './Bubbles'
import { statusLine } from './ChatRoom'
import { W } from './icons'
import type { WaTheme } from './theme'

/**
 * Glass buttons. On screen they blur what is behind them; in the saved picture (which can't use backdrop blur)
 * the area behind them is already a blurred copy of the chat, so they only add a light tint and rim.
 */
const pane = (t: WaTheme, snap: boolean) => snap
  ? { background: t.dark ? 'rgb(60 60 62 / 0.55)' : 'rgb(255 255 255 / 0.6)', boxShadow: t.dark ? 'inset 0 1px 0.5px rgb(255 255 255 / 0.25), inset 0 0 0 0.5px rgb(255 255 255 / 0.12)' : 'inset 0 1px 0.5px rgb(255 255 255 / 0.95), inset 0 0 0 0.5px rgb(0 0 0 / 0.06)' }
  : glass(t)
/** The tint over the blurred edge, fading into the chat. */
const tint = (t: WaTheme, dir: string) => { const c = t.dark ? '0 0 0' : '255 255 255'; return { background: `linear-gradient(${dir}, rgb(${c} / 0.5), rgb(${c} / 0.32) 70%, rgb(${c} / 0))` } }
/** Blur bands for the saved picture: [from, to, blur], strongest under the bars, softer where they end. */
const TOP_BANDS: [number, number, number][] = [[0, 110, 14], [110, 122, 8], [122, 132, 3]]
const BOTTOM_BANDS: [number, number, number][] = [[0, 72, 14], [72, 82, 8], [82, 90, 3]] // measured from the bottom

/** Save image: the chat as a phone screenshot. */
export function ChatShot({ id, last, onMeasure }: { id: string; last?: number; onMeasure: (h: number) => void }) {
  const L = useLive()
  const chat = useLiveQuery(() => db.chats.get(id), [id])
  const all = useLiveQuery(() => chatMessages(id), [id]) ?? []
  const t = chatTheme(chat, L.t)
  const wall = useWallpaper(chat, t, L.people.chars.find((c) => c.id === L.me)?.chatWallpaperAssetId)
  const shape = useContext(ShapeCtx)
  const { w, h } = useShaped(DEVICES.pro)
  const body = useRef<HTMLDivElement>(null)
  const snap = useSnapping()
  const [bodyTop, setBodyTop] = useState(0)
  useLayoutEffect(() => {
    const el = body.current
    if (!el) return
    const f = () => { onMeasure(el.offsetHeight); setBodyTop(el.offsetTop) }
    f()
    const ro = new ResizeObserver(f)
    ro.observe(el)
    return () => ro.disconnect()
  })
  if (!chat) return <div style={{ width: w, height: h }} />
  const msgs = last ? all.slice(-last) : all
  const others = othersOf(chat, L.me)
  const other = L.people.user(others[0] ?? L.me)
  const s = { ...DEFAULT_SCREEN, darkMode: t.dark } as ScreenSettings
  const fit = shape === 'fit'
  const status = statusLine(chat, others.map((o) => L.people.user(o).name).concat('You'))
  const content = <>{(!last || last >= all.length) && <E2ENote t={t} />}<MessageList chat={chat} msgs={msgs} me={L.me} people={L.people} t={t} width={w} /></>
  // a blurred copy of the screen, cut to one band (rows outside the band are left out of the picture)
  const band = (y0: number, y1: number, blur: number) => (
    <div key={`${y0}-${blur}`} aria-hidden data-clip className="pointer-events-none absolute inset-x-0 z-[5] overflow-hidden" style={{ top: y0, height: y1 - y0 }}>
      <div className="absolute left-0" style={{ top: -y0, width: w, height: h, filter: `blur(${blur}px)`, ...wall }}>
        <div className="absolute inset-x-0" style={{ top: bodyTop, paddingTop: 47 + 72, paddingBottom: 96 }}>{content}</div>
      </div>
    </div>
  )
  return (
    <div className="relative overflow-hidden" style={{ width: w, height: h, ...wall, color: t.text, fontFamily: 'var(--font-sans)' }}>
      <div ref={body} className={`${fit ? 'relative' : 'absolute inset-x-0 bottom-0'}`} style={{ paddingTop: 47 + 72, paddingBottom: 96 }}>
        {content}
      </div>
      {snap && TOP_BANDS.map(([a, b, bl]) => band(a, b, bl))}
      {snap && BOTTOM_BANDS.map(([a, b, bl]) => band(h - b, h - a, bl))}
      {/* header */}
      <div className="absolute inset-x-0 top-0 z-10" style={{ paddingTop: 47 }}>
        <div aria-hidden className="absolute inset-x-0 top-0 h-[calc(100%+26px)]" style={snap ? tint(t, '180deg') : edgeFade(t, 'top')} />
        <div className="relative flex h-[62px] items-center gap-[10px] px-[20px] pb-[6px]">
          <span className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full" style={pane(t, snap)}><W.back c={t.text} s={22} /></span>
          <WaAvatar id={others[0]} assetId={chat.isGroup ? chat.groupAvatarAssetId : other.avatarAssetId} size={40} group={chat.isGroup} />
          <span className="min-w-0 flex-1 leading-[19px]">
            <span className="block truncate text-[17.5px] font-medium">{chatName(chat, L.me, L.people)}</span>
            {status && <span className="block truncate text-[13px]" style={{ color: t.sub }}>{status}</span>}
          </span>
          {chat.isGroup
            ? <span className="flex h-[44px] shrink-0 items-center gap-[2px] rounded-full px-[13px]" style={pane(t, snap)}><W.video c={t.text} s={25} /><W.back c={t.text} s={12} w={2.4} /></span>
            : <span className="flex h-[44px] shrink-0 items-center gap-[26px] rounded-full px-[15px]" style={pane(t, snap)}><W.video c={t.text} s={26} w={1.7} /><W.phone c={t.text} s={23} w={1.7} /></span>}
        </div>
      </div>
      {/* composer */}
      <div className="absolute inset-x-0 bottom-0 z-10 h-[92px]" style={snap ? tint(t, '0deg') : edgeFade(t, 'bottom')} />
      <div className="absolute inset-x-0 bottom-0 z-10 flex items-end gap-[10px] px-[16px] pb-[30px] pt-[8px]">
        <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={pane(t, snap)}><W.plus c={t.text} s={24} w={1.8} /></span>
        <span className="flex h-[40px] flex-1 items-center justify-end rounded-full pr-[9px]" style={pane(t, snap)}><W.sticker c={t.text} s={23} /></span>
        <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={pane(t, snap)}><W.camera c={t.text} s={23} /></span>
        <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={tintedGlass(t)}><W.mic c={t.dark ? '#0a0a0a' : '#fff'} s={21} w={2} /></span>
      </div>
      <div className="absolute inset-x-0 top-0 z-20"><StatusBar s={s} color={t.dark ? '#fff' : '#000'} /></div>
      <div className="absolute bottom-[8px] left-1/2 z-20 h-[5px] w-[139px] -translate-x-1/2 rounded-full" style={{ background: t.text }} />
    </div>
  )
}

/** Under the preview: how many messages go into the picture. */
export function ShotCount({ value, onChange, total }: { value: number | undefined; onChange: (v: number | undefined) => void; total: number }) {
  const opts: [string, number | undefined][] = [['Last 5', 5], ['Last 10', 10], ['Last 20', 20], ['All', undefined]]
  return (
    <div className="flex rounded-full bg-[rgb(255_255_255/0.1)] p-1" role="radiogroup" aria-label="Messages in the image">
      {opts.filter(([, n]) => n === undefined || n < total).map(([label, n]) => (
        <button key={label} type="button" role="radio" aria-checked={value === n} onClick={() => onChange(n)}
          className={`flex-1 rounded-full py-1.5 text-[13.5px] ${value === n ? 'bg-white font-semibold text-black' : 'text-white/70'}`}>{label}</button>
      ))}
    </div>
  )
}
