import { useShaped } from '../../ui/shape'
import { useDateTime } from '../../lib/datetime'
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Character, LockNotif, LockScreen } from '../../db/schema'
import { useAsset, useAssetUrl } from '../../lib/useAssetUrl'
import Avatar from '../../ui/Avatar'
import StatusBar from '../messages/StatusBar'
import { DEVICES } from '../messages/PhoneScreen'
import { ChatShot, useChatSize } from '../messages/ChatShot'
import { db } from '../../db/schema'
import { useLiveQuery } from 'dexie-react-hooks'
import { displayName } from '../drafting/common'
import {
  AppTile, CameraIcon, DeleteKeyIcon, EmojiIcon, FlashlightIcon, MicIcon, PhoneOutline, ReturnIcon, ShiftIcon, SunsetIcon, lockAppName,
} from './icons'

export const lockSize = (l: LockScreen) => DEVICES[l.screen.device ?? 'pro']

/** Export size: a phone screen, or for a pop-up banner the screenshot's own shape at phone width. */
export function useLockSize(l: LockScreen) {
  const banner = l.mode === 'banner'
  const asset = useAsset(banner && !l.bannerChatId ? l.bgAssetId : undefined)
  const chatSize = useChatSize(banner ? l.bannerChatId : undefined)
  const d = lockSize(l)
  if (chatSize) return chatSize
  if (!banner || !asset) return d
  return { w: d.w, h: Math.round((d.w * asset.height) / asset.width) }
}

const FALLBACK = 'linear-gradient(165deg, #9aa7b4 0%, #56606c 55%, #2c333b 100%)'

/* ---------- frosted glass ----------
 * backdrop-filter does not survive the PNG export, so each glass shape draws its own
 * pre-blurred copy of the wallpaper, shifted to where the shape sits on the screen. */

type Wall = { w: number; h: number; blur?: string; plain?: string; bright: boolean }
const WallCtx = createContext<Wall>({ w: 393, h: 852, bright: false })

function boxBlur(d: Uint8ClampedArray, w: number, h: number) {
  const src = new Uint8ClampedArray(d)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (let c = 0; c < 3; c++) {
        let sum = 0
        let n = 0
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx
            const yy = y + dy
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue
            sum += src[(yy * w + xx) * 4 + c]
            n++
          }
        d[(y * w + x) * 4 + c] = sum / n
      }
}

/** A blurred copy of the wallpaper (as a data URL) and whether it is a bright picture. */
function useBlurred(url: string | undefined, w: number, h: number) {
  const [out, setOut] = useState<{ src: string; bright: boolean }>()
  useEffect(() => {
    if (!url) return setOut(undefined)
    let live = true
    const img = new Image()
    img.onload = () => {
      // shrink in steps (cover-fit), soften with a few box blurs, then scale back up smoothly
      const step = (cw: number, ch: number, from: CanvasImageSource, fw: number, fh: number) => {
        const c = document.createElement('canvas')
        c.width = cw
        c.height = ch
        const x = c.getContext('2d')!
        x.imageSmoothingQuality = 'high'
        const s = Math.max(cw / fw, ch / fh)
        x.drawImage(from, (cw - fw * s) / 2, (ch - fh * s) / 2, fw * s, fh * s)
        return c
      }
      const mid = step(Math.round(w / 3), Math.round(h / 3), img, img.width, img.height)
      const sw = Math.round(w / 12)
      const sh = Math.round(h / 12)
      const small = step(sw, sh, mid, mid.width, mid.height)
      const sx = small.getContext('2d')!
      const data = sx.getImageData(0, 0, sw, sh)
      for (let i = 0; i < 3; i++) boxBlur(data.data, sw, sh)
      sx.putImageData(data, 0, 0)
      let lum = 0
      for (let i = 0; i < data.data.length; i += 4) lum += 0.2126 * data.data[i] + 0.7152 * data.data[i + 1] + 0.0722 * data.data[i + 2]
      const big = step(Math.round(w / 2), Math.round(h / 2), small, sw, sh)
      if (live) setOut({ src: big.toDataURL('image/jpeg', 0.85), bright: lum / (sw * sh) > 140 })
    }
    img.src = url
    return () => { live = false }
  }, [url, w, h])
  return out
}

function Glass({ tint, className = '', style, inFlow, children }: { tint: string; className?: string; style?: CSSProperties; inFlow?: boolean; children?: ReactNode }) {
  const wall = useContext(WallCtx)
  const ref = useRef<HTMLDivElement>(null)
  const [o, setO] = useState({ x: 0, y: 0 })
  useLayoutEffect(() => {
    let el = ref.current as HTMLElement | null
    let x = 0
    let y = 0
    while (el && el.dataset.lockRoot === undefined) {
      x += el.offsetLeft
      y += el.offsetTop
      el = el.offsetParent as HTMLElement | null
    }
    if (x !== o.x || y !== o.y) setO({ x, y })
  })
  return (
    <div ref={ref} className={`overflow-hidden ${className}`} style={{ position: inFlow ? 'relative' : 'absolute', ...style }}>
      {wall.blur ? (
        <img src={wall.blur} alt="" draggable={false} className="absolute max-w-none" style={{ left: -o.x, top: -o.y, width: wall.w, height: wall.h }} />
      ) : (
        <div className="absolute" style={{ left: -o.x, top: -o.y, width: wall.w, height: wall.h, background: wall.plain ?? FALLBACK, filter: wall.plain ? undefined : 'brightness(1.05)' }} />
      )}
      <div className="absolute inset-0" style={{ background: tint, borderRadius: 'inherit' }} />
      <div className="relative h-full">{children}</div>
    </div>
  )
}

/* ---------- the tall clock (original stroke digits) ---------- */

const GLYPHS: Record<string, { w: number; d?: string }> = {
  '0': { w: 78, d: 'M12,39 A27,27 0 0 1 66,39 V261 A27,27 0 0 1 12,261 Z' },
  '1': { w: 44, d: 'M11,44 L32,13 V300' },
  '2': { w: 72, d: 'M12,84 V36 A24,24 0 0 1 60,36 V214 L12,280 V288 H72' },
  '3': { w: 72, d: 'M12,84 V36 A24,24 0 0 1 60,36 V146 Q60,174 34,174 H26 M34,174 Q60,174 60,202 V264 A24,24 0 0 1 12,264 V226' },
  '4': { w: 72, d: 'M50,300 V14 L12,196 H72' },
  '5': { w: 72, d: 'M68,12 H12 V150 H36 A24,24 0 0 1 60,174 V264 A24,24 0 0 1 12,264 V226' },
  '6': { w: 72, d: 'M60,84 V36 A24,24 0 0 0 12,36 V264 A24,24 0 0 0 60,264 V180 A24,24 0 0 0 12,180' },
  '7': { w: 72, d: 'M6,12 H64 L28,300' },
  '8': { w: 72, d: 'M12,36 A24,24 0 0 1 60,36 V118 A24,24 0 0 1 12,118 Z M12,182 A24,24 0 0 1 60,182 V264 A24,24 0 0 1 12,264 Z' },
  '9': { w: 72, d: 'M12,216 V264 A24,24 0 0 0 60,264 V36 A24,24 0 0 0 12,36 V120 A24,24 0 0 0 60,120' },
  ':': { w: 22 },
}
const GAP = 8

function Clock({ text, glass, width, top }: { text: string; glass: boolean; width: number; top: number }) {
  const chars = [...text].filter((c) => GLYPHS[c])
  const total = chars.reduce((a, c, i) => a + GLYPHS[c].w + (i ? GAP : 0), 0)
  const k = (342 / 300) * (width / 393)
  const paint = glass ? 'url(#lk-clock)' : 'rgb(255 255 255 / 0.95)'
  let x = 0
  return (
    <svg className="absolute left-1/2 -translate-x-1/2" style={{ top }} width={total * k} height={300 * k} viewBox={`0 0 ${total} 300`}>
      <defs>
        <linearGradient id="lk-clock" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={total} y2="300">
          <stop offset="0" stopColor="#fbfbfb" stopOpacity="0.86" />
          <stop offset="0.38" stopColor="#c4c4c4" stopOpacity="0.78" />
          <stop offset="0.58" stopColor="#8e8e8e" stopOpacity="0.72" />
          <stop offset="0.82" stopColor="#dcdcdc" stopOpacity="0.8" />
          <stop offset="1" stopColor="#f4f4f4" stopOpacity="0.86" />
        </linearGradient>
      </defs>
      {chars.map((c, i) => {
        const g = GLYPHS[c]
        const at = x + (i ? GAP : 0)
        x = at + g.w
        return (
          <g key={i} transform={`translate(${at} 0)`}>
            {g.d ? (
              <path d={g.d} fill="none" stroke={paint} strokeWidth="23.5" strokeLinejoin="round" />
            ) : (
              <>
                <circle cx="11" cy="84" r="11" fill={paint} />
                <circle cx="11" cy="205" r="11" fill={paint} />
              </>
            )}
          </g>
        )
      })}
    </svg>
  )
}

/* ---------- notifications ---------- */

export const notifTitle = (n: LockNotif, chars: Character[]) => n.title.trim() || (n.senderId ? displayName(chars.find((c) => c.id === n.senderId)) : lockAppName(n.app))

function NotifIcon({ n, chars }: { n: LockNotif; chars: Character[] }) {
  const sender = chars.find((c) => c.id === n.senderId)
  const custom = useAssetUrl(n.avatarAssetId)
  if (!sender && !n.avatarAssetId) return <AppTile app={n.app} size={37} radius={9} />
  return (
    <span className="relative block h-[37px] w-[37px] shrink-0">
      {custom ? <img src={custom} alt="" className="h-full w-full rounded-full object-cover" draggable={false} /> : <Avatar assetId={sender?.avatarAssetId} name={displayName(sender)} size={37} />}
      <span className="absolute left-[25px] top-[25px]"><AppTile app={n.app} size={17} radius={4.5} /></span>
    </span>
  )
}

function NotifBody({ n, chars, solid, dim }: { n: LockNotif; chars: Character[]; solid?: boolean; dim: string }) {
  return (
    <div className="flex items-center px-[13px] pb-[14px] pt-[13px]">
      <NotifIcon n={n} chars={chars} />
      <div className="ml-[19px] min-w-0 flex-1 text-[15.5px] leading-[18.5px]" style={{ color: solid ? '#000' : '#fff' }}>
        <div className="flex items-baseline gap-2">
          <span className="min-w-0 flex-1 truncate font-semibold">{notifTitle(n, chars)}</span>
          <span className="shrink-0 pr-[4px] text-[14px]" style={{ color: dim }}>{n.time}</span>
        </div>
        {n.text && <div className="line-clamp-4 whitespace-pre-wrap break-words">{n.text}</div>}
      </div>
    </div>
  )
}

/* ---------- widgets ---------- */

function Gauge({ l, style, labelTop = 42 }: { l: LockScreen; style: CSSProperties; labelTop?: number }) {
  const lo = parseFloat(l.low)
  const hi = parseFloat(l.high)
  const v = parseFloat(l.temp)
  const f = Number.isFinite(lo) && Number.isFinite(hi) && Number.isFinite(v) && hi > lo ? Math.max(0, Math.min(1, (v - lo) / (hi - lo))) : 0.5
  const r = 25.5
  const pt = (deg: number) => [29 + r * Math.cos((deg * Math.PI) / 180), 29 + r * Math.sin((deg * Math.PI) / 180)]
  const [sx, sy] = pt(135)
  const [ex, ey] = pt(45)
  const [dx, dy] = pt(135 + 270 * f)
  return (
    <div className="absolute h-[58px] w-[58px] text-white" style={style}>
      <svg width="58" height="58" className="absolute inset-0">
        <path d={`M${sx},${sy} A${r},${r} 0 1 1 ${ex},${ey}`} fill="none" stroke="rgb(255 255 255 / 0.5)" strokeWidth="5" strokeLinecap="round" />
        <circle cx={dx} cy={dy} r="4.2" fill="#fff" stroke="rgb(0 0 0 / 0.35)" strokeWidth="1.6" />
      </svg>
      <span className="absolute inset-x-0 top-[13px] text-center text-[23px] font-medium leading-[28px]">{l.temp}</span>
      <span className="absolute left-[11px] w-[14px]" style={{ top: labelTop }}><span className="block text-center text-[11.5px] font-medium leading-[13px]">{l.low}</span></span>
      <span className="absolute right-[10px] w-[14px]" style={{ top: labelTop }}><span className="block text-center text-[11.5px] font-medium leading-[13px]">{l.high}</span></span>
    </div>
  )
}

function Widgets({ l, w }: { l: LockScreen; w: number }) {
  const level = Math.max(0, Math.min(100, l.screen.battery))
  return (
    <>
      <div className="absolute left-[38px] text-white" style={{ bottom: 129, width: Math.min(148, w - 245) }}>
        <div className="flex h-[18px] items-center gap-[10px] pl-[6px] text-[18px] font-medium opacity-95">{PhoneOutline}<span>{level}%</span></div>
        <div className="mt-[1px] truncate text-[17.5px] leading-[19px] opacity-95">{l.deviceName}</div>
        <div className="mt-[3px] h-[7.5px] overflow-hidden rounded-full" style={{ background: 'rgb(255 255 255 / 0.4)' }}>
          <div className="h-full rounded-full bg-white" style={{ width: `${level}%` }} />
        </div>
      </div>
      <Gauge l={l} style={{ right: 121, bottom: 119 }} />
      <Sunset l={l} style={{ right: 36, bottom: 119 }} />
    </>
  )
}

function Sunset({ l, style }: { l: LockScreen; style: CSSProperties }) {
  return (
    <Glass tint="rgb(255 255 255 / 0.24)" className="rounded-full border border-white/25" style={{ width: 57, height: 57, ...style }}>
      <div className="flex h-full flex-col items-center justify-center text-white">
        <span className="-mt-[2px] scale-90">{SunsetIcon}</span>
        <span className="text-[19px] font-semibold leading-[20px]">{l.sunset}</span>
        <span className="text-[10.5px] font-semibold leading-[12px]">PM</span>
      </div>
    </Glass>
  )
}

/* ---------- classic layout: iOS clock with the widgets row under it ---------- */

const GlobeIcon = (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
    <circle cx="10" cy="10" r="8.8" /><ellipse cx="10" cy="10" rx="4" ry="8.8" /><path d="M1.2 10h17.6M2.6 5.3h14.8M2.6 14.7h14.8M10 1.2v17.6" />
  </svg>
)
const PartlyCloudyIcon = (
  <svg width="25" height="19" viewBox="0 0 25 19" fill="currentColor">
    <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M15.5 1v2.3M21.6 3.5 20 5.1M24 9.6h-2.3M9.4 3.5 11 5.1" />
    </g>
    <path d="M15.5 5.6a4 4 0 0 1 3.9 4.9 4.6 4.6 0 0 0-2.6-1.5A6.4 6.4 0 0 0 11.7 6.6a4 4 0 0 1 3.8-1z" />
    <path d="M5.3 19A5.3 5.3 0 0 1 4.7 8.4a6 6 0 0 1 11.3 2.1A4.3 4.3 0 0 1 15.6 19z" />
  </svg>
)

function ClassicClock({ text, w }: { text: string; w: number }) {
  return (
    <svg className="absolute left-0" style={{ top: 100 }} width={w} height={112} viewBox={`0 0 ${w} 112`}>
      <defs>
        <linearGradient id="lk-classic" x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor="#f4ffff" stopOpacity="0.96" />
          <stop offset="0.45" stopColor="#e6efff" stopOpacity="0.74" />
          <stop offset="1" stopColor="#dcd8ff" stopOpacity="0.6" />
        </linearGradient>
      </defs>
      <text
        x={w / 2} y="100" textAnchor="middle" fontSize="116" fontWeight="600" letterSpacing="-2.5"
        fill="url(#lk-classic)" stroke="rgb(255 255 255 / 0.55)" strokeWidth="1.1"
        style={{ fontFamily: 'var(--font-display)', fontVariantNumeric: 'tabular-nums' }}
      >
        {text}
      </text>
    </svg>
  )
}

function ClassicTop({ l, w, noWidgets }: { l: LockScreen; w: number; noWidgets?: boolean }) {
  const k = w / 402
  const dt = useDateTime()
  const wx = l.weather ?? { temp: '72', condition: 'Partly Cloudy', high: '88', low: '64' }
  return (
    <>
      <div className="absolute inset-x-0 top-[82px] flex items-center justify-center gap-[6px] text-[20.5px] font-semibold leading-[28px] text-white/95">
        <span>{dt.date(l.date)}</span>
        {l.worldClock?.trim() && <><span className="opacity-90">{GlobeIcon}</span><span>{l.worldClock}</span></>}
      </div>
      <ClassicClock text={dt.time(l.clock)} w={w} />
      {l.widgets && !noWidgets && (
        <>
          <div className="absolute text-[15.5px] font-medium leading-[18px] text-white/90" style={{ left: 38 * k, top: 220 }}>
            <div className="flex items-end gap-[4px]">{PartlyCloudyIcon}<span>{wx.temp}°</span></div>
            <div className="mt-[3px]">{wx.condition}</div>
            <div>H:{wx.high}° L:{wx.low}°</div>
          </div>
          <Gauge l={l} labelTop={44} style={{ left: 246 * k - 29, top: 219 }} />
          <Sunset l={l} style={{ left: 333 * k - 28.5, top: 219.5 }} />
        </>
      )}
    </>
  )
}

/* ---------- keyboard ---------- */

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']

function Keyboard({ w }: { w: number }) {
  const k = w / 393
  const key = (x: number, y: number, kw: number, content: ReactNode, bg = '#fff', key?: string) => (
    <div
      key={key ?? `${x}-${y}`}
      className="absolute flex items-center justify-center rounded-[8.5px] text-[25px] leading-none text-black"
      style={{ left: x * k - 1.5, top: y, width: kw * k, height: 43.5, background: bg, boxShadow: '0 1px 0 rgb(0 0 0 / 0.22)' }}
    >
      {content}
    </div>
  )
  return (
    <Glass tint="rgb(226 227 231 / 0.8)" className="rounded-b-[54px] rounded-t-[36px]" style={{ left: 1.5, right: 1.5, bottom: 0, height: 332 }}>
      <div className="absolute inset-x-0 top-[12px] flex h-[26px] items-center text-[17px] text-[#1c1c1e]">
        {['“This”', 'thus', 'these'].map((s, i) => (
          <span key={s} className="flex-1 text-center" style={{ borderLeft: i ? '1px solid rgb(0 0 0 / 0.13)' : undefined }}>{s}</span>
        ))}
      </div>
      {[...ROWS[0]].map((c, i) => key(9.4 + i * 38.2, 48, 32, <span className="-mt-[3px]">{c}</span>))}
      {[...ROWS[1]].map((c, i) => key(29 + i * 38.2, 103, 32, <span className="-mt-[3px]">{c}</span>))}
      {key(9.4, 157, 43.6, ShiftIcon, '#fff', 'shift')}
      {[...ROWS[2]].map((c, i) => key(67 + i * 38.2, 157, 32, <span className="-mt-[3px]">{c}</span>))}
      {key(342, 157, 43.4, DeleteKeyIcon, '#fff', 'del')}
      {key(9.4, 212, 89.3, <span className="text-[18px]">123</span>, '#f1f1f3', '123')}
      {key(105, 212, 184, null, '#fff', 'space')}
      {key(296, 212, 89.4, ReturnIcon, '#0a7cff', 'ret')}
      <span className="absolute left-[34px] top-[281px]">{EmojiIcon}</span>
      <span className="absolute top-[281px]" style={{ right: 34 }}>{MicIcon}</span>
    </Glass>
  )
}

/* ---------- the screen ---------- */

export function LockView({ l, chars }: { l: LockScreen; chars: Character[] }) {
  return l.mode === 'banner' ? <BannerView l={l} chars={chars} /> : <LockScreenView l={l} chars={chars} />
}

/** A pop-up notification banner at the top of any screenshot (a chat, a feed, …). */
function BannerView({ l, chars }: { l: LockScreen; chars: Character[] }) {
  const { w, h } = useShaped(useLockSize(l))
  const chat = useLiveQuery(() => (l.bannerChatId ? db.chats.get(l.bannerChatId) : undefined), [l.bannerChatId])
  const url = useAssetUrl(chat ? undefined : l.bgAssetId)
  const blurred = useBlurred(url, w, h)
  const dark = l.bannerStyle === 'dark'
  return (
    <WallCtx.Provider value={{ w, h, blur: url ? blurred?.src : undefined, plain: chat ? (chat.screen.darkMode ? '#000' : '#fff') : undefined, bright: true }}>
      <div data-lock-root="" className="relative overflow-hidden bg-white" style={{ width: w, height: h, fontFamily: 'var(--font-sans)' }}>
        {chat ? (
          <div className="absolute inset-0"><ChatShot chatId={chat.id} /></div>
        ) : url ? (
          <img src={url} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#f2f2f7] px-10 text-center text-[17px] text-black/35">Choose a screen image (a chat, a feed, any screenshot)</div>
        )}
        <div className="absolute left-[9px] right-[9px] z-50 flex flex-col gap-[8px]" style={{ top: l.bannerTop ?? 9 }}>
          {l.notifs.map((n) => (
            <Glass
              key={n.id}
              inFlow
              tint={dark ? `rgb(28 28 30 / ${chat ? 0.84 : 0.66})` : `rgb(252 252 252 / ${chat ? 0.9 : 0.74})`}
              className={`rounded-[30px] border ${dark ? 'border-white/15' : 'border-white/70'}`}
              style={{ boxShadow: '0 10px 32px rgb(0 0 0 / 0.16)' }}
            >
              <NotifBody n={n} chars={chars} solid={!dark} dim={dark ? 'rgb(255 255 255 / 0.55)' : 'rgb(60 60 67 / 0.6)'} />
            </Glass>
          ))}
        </div>
      </div>
    </WallCtx.Provider>
  )
}

/** Height the reply card + text field + keyboard need, measured from the bottom. */
const REPLY_H = 490

function LockScreenView({ l, chars }: { l: LockScreen; chars: Character[] }) {
  const { w, h } = useShaped(lockSize(l))
  const url = useAssetUrl(l.bgAssetId)
  const blurred = useBlurred(url, w, h)
  const wall: Wall = { w, h, blur: url ? blurred?.src : undefined, bright: blurred?.bright ?? false }
  const reply = l.mode === 'reply'
  const replyTo = l.notifs.find((n) => n.id === l.replyId) ?? l.notifs[0]
  const dim = wall.bright ? 'rgb(70 70 70 / 0.72)' : 'rgb(255 255 255 / 0.6)'
  const k = w / 393
  const classic = l.clockStyle === 'classic'
  const dt = useDateTime()
  const compact = h < 700
  const tallK = h < 480 ? 0.5 : 0.62
  const contentBottom = classic ? (l.widgets && h >= 480 ? 292 : 222) : 92 + 300 * ((w * tallK) / 393) + 10
  const kbS = Math.min(1, (h - 56) / REPLY_H)
  const kbW = w / kbS

  return (
    <WallCtx.Provider value={wall}>
      <div data-lock-root="" className="relative overflow-hidden bg-black" style={{ width: w, height: h, fontFamily: 'var(--font-sans)' }}>
        {url ? <img src={url} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0" style={{ background: FALLBACK }} />}
        <div className="absolute inset-x-0 top-0 z-10"><StatusBar s={{ ...l.screen, time: l.carrier, statusIcon: 'none' }} color="#ffffff" fixedText /></div>
        <div className="absolute z-10 h-[1.6px] w-[45px] rounded-full bg-white/45" style={{ right: 47 * k, top: 47 }} />
        {/* Short shapes (4:5, 1:1): the clock moves up and shrinks, the widgets and the flashlight / camera
            buttons step aside, and the notifications list from under the clock. */}
        {!(reply && compact) && (classic ? (
          <ClassicTop l={l} w={w} noWidgets={compact && h < 480} />
        ) : (
          <>
            <div className="absolute inset-x-0 text-center text-[22px] font-semibold leading-[28px]" style={{ top: compact ? 58 : 80, color: 'rgb(238 238 238 / 0.8)' }}>{dt.date(l.date)}</div>
            <Clock text={dt.time(l.clock)} glass={l.clockStyle === 'glass'} width={compact ? w * tallK : w} top={compact ? 92 : 117 * k} />
          </>
        ))}

        {!reply && (
          <>
            <div className="absolute left-[14px] right-[15px] flex flex-col gap-[8px]" style={compact ? { top: contentBottom } : { bottom: l.widgets && !classic ? 210 : 117 }}>
              {l.notifs.map((n) => (
                <Glass key={n.id} tint="rgb(255 255 255 / 0.2)" inFlow className="rounded-[30px] border border-white/35">
                  <NotifBody n={n} chars={chars} dim={dim} />
                </Glass>
              ))}
            </div>
            {l.widgets && !classic && !compact && <Widgets l={l} w={w} />}
            {!compact && (
              <>
                <Glass tint="rgb(255 255 255 / 0.16)" className="rounded-full border border-white/30" style={{ left: 45, bottom: 45, width: 57, height: 57 }}>
                  <div className="flex h-full items-center justify-center"><span className="block scale-[0.85]">{FlashlightIcon}</span></div>
                </Glass>
                <Glass tint="rgb(255 255 255 / 0.16)" className="rounded-full border border-white/30" style={{ right: 46, bottom: 45, width: 57, height: 57 }}>
                  <div className="flex h-full items-center justify-center">{CameraIcon}</div>
                </Glass>
              </>
            )}
          </>
        )}

        {reply && (
          // On a short shape the reply card, field and keyboard are drawn a little smaller so they fit under the status bar.
          <div className="absolute bottom-0" style={{ left: (w - kbW) / 2, width: kbW, height: REPLY_H, transform: kbS < 1 ? `scale(${kbS})` : undefined, transformOrigin: 'bottom center' }}>
            {replyTo && (
              <div className="absolute left-[16px] right-[15px] rounded-[30px]" style={{ bottom: 403, background: 'rgb(255 255 255 / 0.97)' }}>
                <NotifBody n={replyTo} chars={chars} solid dim="#6e6e73" />
              </div>
            )}
            <Glass tint="rgb(255 255 255 / 0.32)" className="rounded-full border border-white/60" style={{ left: 17, right: 15, bottom: 342, height: 37 }}>
              <div className="flex h-full items-center pl-[15px] pr-[17px] text-[17px]">
                {!l.draft && <span className="h-[22px] w-[2.5px] rounded-full bg-[#3478f6]" />}
                <span className="min-w-0 flex-1 truncate" style={{ color: l.draft ? '#000' : 'rgb(70 70 74 / 0.75)' }}>
                  {l.draft || 'Message'}
                  {l.draft && <span className="ml-[1px] inline-block h-[21px] w-[2.5px] translate-y-[4px] rounded-full bg-[#3478f6]" />}
                </span>
                <span className="ml-3 font-semibold" style={{ color: l.draft ? '#007aff' : 'rgb(60 60 64 / 0.85)' }}>Send</span>
              </div>
            </Glass>
            <Keyboard w={kbW} />
          </div>
        )}
        <div className="absolute bottom-[5px] left-1/2 z-10 h-[5px] w-[139px] -translate-x-1/2 rounded-full" style={{ background: reply ? '#000' : '#fff' }} />
      </div>
    </WallCtx.Provider>
  )
}
