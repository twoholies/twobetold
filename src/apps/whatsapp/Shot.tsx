import { useContext, useLayoutEffect, useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type ScreenSettings } from '../../db/schema'
import { chatMessages, DEFAULT_SCREEN } from '../../db/messages'
import { ShapeCtx, useShaped } from '../../ui/shape'
import StatusBar from '../messages/StatusBar'
import { DEVICES } from '../messages/PhoneScreen'
import { chatName, glass, othersOf, tintedGlass, useLive, WaAvatar } from './common'
import { chatTheme, E2ENote, MessageList, useWallpaper } from './Bubbles'
import { statusLine } from './ChatRoom'
import { W } from './icons'
import type { WaTheme } from './theme'

/** Solid stand-in for the glass (the saved image can't blur). */
const pane = (t: WaTheme) => ({ ...glass(t, t.dark ? 'rgb(46 46 48 / 0.88)' : 'rgb(255 255 255 / 0.84)'), backdropFilter: undefined, WebkitBackdropFilter: undefined })
/** The scroll-edge fade, drawn without blur (a saved image can't blur what is behind it). */
const fade = (t: WaTheme, dir: string) => { const c = t.dark ? '0 0 0' : '255 255 255'; return { background: `linear-gradient(${dir}, rgb(${c}), rgb(${c}) 74%, rgb(${c} / 0))` } }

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
  useLayoutEffect(() => {
    const el = body.current
    if (!el) return
    const f = () => onMeasure(el.offsetHeight)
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
  return (
    <div className="relative overflow-hidden" style={{ width: w, height: h, ...wall, color: t.text, fontFamily: 'var(--font-sans)' }}>
      <div ref={body} className={`${fit ? 'relative' : 'absolute inset-x-0 bottom-0'}`} style={{ paddingTop: 47 + 72, paddingBottom: 84 }}>
        {(!last || last >= all.length) && <E2ENote t={t} />}
        <MessageList chat={chat} msgs={msgs} me={L.me} people={L.people} t={t} width={w} />
      </div>
      {/* header */}
      <div className="absolute inset-x-0 top-0 z-10" style={{ paddingTop: 47 }}>
        <div aria-hidden className="absolute inset-x-0 top-0 h-[calc(100%+26px)]" style={fade(t, '180deg')} />
        <div className="relative flex h-[62px] items-center gap-[10px] px-[20px] pb-[6px]">
          <span className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full" style={pane(t)}><W.back c={t.text} s={22} /></span>
          <WaAvatar id={others[0]} assetId={chat.isGroup ? chat.groupAvatarAssetId : other.avatarAssetId} size={40} group={chat.isGroup} />
          <span className="min-w-0 flex-1 leading-[19px]">
            <span className="block truncate text-[17.5px] font-medium">{chatName(chat, L.me, L.people)}</span>
            {status && <span className="block truncate text-[13px]" style={{ color: t.sub }}>{status}</span>}
          </span>
          {chat.isGroup
            ? <span className="flex h-[44px] shrink-0 items-center gap-[2px] rounded-full px-[13px]" style={pane(t)}><W.video c={t.text} s={25} /><W.back c={t.text} s={12} w={2.4} /></span>
            : <span className="flex h-[44px] shrink-0 items-center gap-[26px] rounded-full px-[15px]" style={pane(t)}><W.video c={t.text} s={26} w={1.7} /><W.phone c={t.text} s={23} w={1.7} /></span>}
        </div>
      </div>
      {/* composer */}
      <div className="absolute inset-x-0 bottom-0 z-10 h-[120px]" style={fade(t, '0deg')} />
      <div className="absolute inset-x-0 bottom-0 z-10 flex items-end gap-[10px] px-[16px] pb-[30px] pt-[8px]">
        <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={pane(t)}><W.plus c={t.text} s={24} w={1.8} /></span>
        <span className="flex h-[40px] flex-1 items-center justify-end rounded-full pr-[9px]" style={pane(t)}><W.sticker c={t.text} s={23} /></span>
        <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={pane(t)}><W.camera c={t.text} s={23} /></span>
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
