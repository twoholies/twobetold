import { useContext, useLayoutEffect, useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Chat, type ScreenSettings } from '../../db/schema'
import { chatMessages, DEFAULT_SCREEN } from '../../db/messages'
import { ShapeCtx, useShaped, useSnapping } from '../../ui/shape'
import { useChatColumn } from '../messages/chatScroll'
import StatusBar from '../messages/StatusBar'
import { DEVICES } from '../messages/PhoneScreen'
import { BubbleBlur, chatName, glass, headBar, othersOf, tintedGlass, useLive, WaAvatar } from './common'
import { chatTheme, E2ENote, MessageList, useWallpaper } from './Bubbles'
import { statusLine } from './ChatRoom'
import { W } from './icons'
import type { WaTheme } from './theme'

/**
 * Glass buttons. On screen they blur what is behind them; in the saved picture (which can't use backdrop blur)
 * they are a denser tint with the same rim, over bubbles that are already blurred there.
 */
const pane = (t: WaTheme, snap: boolean) => snap
  ? { background: t.dark ? 'rgb(34 34 36 / 0.78)' : 'rgb(255 255 255 / 0.78)', boxShadow: t.dark ? 'inset 0 1px 0.5px rgb(255 255 255 / 0.25), inset 0 0 0 0.5px rgb(255 255 255 / 0.12)' : 'inset 0 1px 0.5px rgb(255 255 255 / 0.95), inset 0 0 0 0.5px rgb(0 0 0 / 0.06)' }
  : glass(t)
/** Blur for bubbles under the composer in the saved picture: [from, to, blur] from the bottom, easing off upwards. */
const BOTTOM_BANDS: [number, number, number][] = (() => {
  const solid = 70, end = 114, blur = 10, steps = 12
  const out: [number, number, number][] = [[0, solid, blur]]
  const step = (end - solid) / steps
  for (let i = 0; i < steps; i++) out.push([solid + i * step, solid + (i + 1) * step, blur * (1 - (i + 0.5) / steps) ** 1.4])
  return out
})()
const HEAD = 47 + 62
const FOOT = 96

/** Save image: the chat as a phone screenshot. */
export function ChatShot({ id, last, onMeasure }: { id: string; last?: number; onMeasure: (h: number) => void }) {
  const chat = useLiveQuery(() => db.chats.get(id), [id])
  const { w, h } = useShaped(DEVICES.pro)
  return chat ? <Shot chat={chat} last={last} onMeasure={onMeasure} /> : <div style={{ width: w, height: h }} />
}

function Shot({ chat, last, onMeasure }: { chat: Chat; last?: number; onMeasure: (h: number) => void }) {
  const L = useLive()
  const all = useLiveQuery(() => chatMessages(chat.id), [chat.id]) ?? []
  const t = chatTheme(chat, L.t)
  const wall = useWallpaper(chat, t, L.people.chars.find((c) => c.id === L.me)?.chatWallpaperAssetId)
  const fit = useContext(ShapeCtx) === 'fit'
  const { w, h } = useShaped(DEVICES.pro)
  const snap = useSnapping()
  // "Fit" shows the chat whole (or its last few messages); the other shapes show one screen of it, scrolled to the part picked.
  const col = useChatColumn(chat, HEAD + 10, h - FOOT)
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = fit ? body.current : col.inner.current
    if (!el) return
    const f = () => onMeasure(el.offsetHeight + (fit ? 0 : HEAD + 10 + FOOT))
    f()
    const ro = new ResizeObserver(f)
    ro.observe(el)
    return () => ro.disconnect()
  })
  const msgs = fit && last ? all.slice(-last) : all
  const others = othersOf(chat, L.me)
  const other = L.people.user(others[0] ?? L.me)
  const s = { ...DEFAULT_SCREEN, darkMode: t.dark } as ScreenSettings
  const status = statusLine(chat, others.map((o) => L.people.user(o).name).concat('You'))
  // Bubbles going under the composer blur; inside the column so the wallpaper stays sharp. The saved picture blurs them on the canvas instead.
  const blur = (top: number) => !snap && <BubbleBlur top={h - FOOT - 24 - top} height={FOOT + 24} />
  const content = <>{msgs.length === all.length && <E2ENote t={t} />}<MessageList chat={chat} msgs={msgs} me={L.me} people={L.people} t={t} width={w} /></>
  return (
    <div className="relative overflow-hidden" data-blur-bands={JSON.stringify(BOTTOM_BANDS.map(([a, b, bl]) => [h - b, h - a, bl]))} {...(fit ? {} : col.handlers)}
      style={{ width: w, height: h, color: t.text, fontFamily: 'var(--font-sans)', ...(fit ? {} : col.dragStyle) }}>
      <div data-snap-wall aria-hidden className="absolute inset-0" style={wall} />
      {fit
        ? <div ref={body} data-snap-under className="relative" style={{ paddingTop: HEAD + 10, paddingBottom: FOOT, filter: 'opacity(1)' }}>{content}{blur(0)}</div>
        : <div ref={col.inner} data-snap-under className="absolute inset-x-0" style={{ top: col.top, filter: 'opacity(1)' }}>{content}{blur(col.top)}</div>}
      {/* header */}
      <div data-snap-over className="absolute inset-x-0 top-0 z-10" style={{ paddingTop: 47, background: headBar(t) }}>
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
      <div data-snap-over className="absolute inset-x-0 bottom-0 z-10 flex items-end gap-[10px] px-[16px] pb-[30px] pt-[8px]">
        <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={pane(t, snap)}><W.plus c={t.text} s={24} w={1.8} /></span>
        <span className="flex h-[40px] flex-1 items-center justify-end rounded-full pr-[9px]" style={pane(t, snap)}><W.sticker c={t.text} s={23} /></span>
        <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={pane(t, snap)}><W.camera c={t.text} s={23} /></span>
        <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={tintedGlass(t)}><W.mic c={t.dark ? '#0a0a0a' : '#fff'} s={21} w={2} /></span>
      </div>
      <div data-snap-over className="absolute inset-x-0 top-0 z-20"><StatusBar s={s} color={t.dark ? '#fff' : '#000'} /></div>
      <div data-snap-over className="absolute bottom-[8px] left-1/2 z-20 h-[5px] w-[139px] -translate-x-1/2 rounded-full" style={{ background: t.text }} />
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
