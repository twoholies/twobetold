import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import doodleMask from '../../assets/wa-doodle.webp'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Character, type Chat, type Message } from '../../db/schema'
import { appAvatar, appNameOverride } from '../../lib/appIdentity'
import { useAssetUrl } from '../../lib/useAssetUrl'
import type { SheetAction } from '../../ui/sheets'
import type { WaTheme } from './theme'

export type Route =
  | { k: 'chat'; id: string }
  | { k: 'info'; id: string }
  | { k: 'theme'; id: string }
  | { k: 'media'; id: string }
  | { k: 'starred'; id: string }
  | { k: 'edit'; id: string } // edit a message (simulator)
  | { k: 'newchat' }
  | { k: 'newgroup' }
  | { k: 'groupname'; ids: string[] }
  | { k: 'profile' } // edit my profile
  | { k: 'archived' }

export type Tab = 'updates' | 'calls' | 'communities' | 'chats' | 'you'

export type WaUser = { id: string; name: string; avatarAssetId?: string; about: string; phone: string }
export type WaPeople = { chars: Character[]; user: (id: string) => WaUser }

export type Live = {
  projectId: string
  me: string
  people: WaPeople
  t: WaTheme
  push: (r: Route) => void
  pop: () => void
  setTab: (t: Tab) => void
  sheet: (title: string | undefined, actions: SheetAction[]) => void
  shot: (chatId: string) => void
  switchTo: (id: string) => void
  addAccount: () => void
}
export const LiveCtx = createContext<Live | null>(null)
export const useLive = () => useContext(LiveCtx)!

export const SAFE_TOP = 'max(env(safe-area-inset-top), 12px)'
export const SAFE_BOTTOM = 'max(env(safe-area-inset-bottom), 8px)'

/** A made-up but stable phone number for a character. */
export function fakePhone(id: string) {
  const h = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  const d = String(h).padStart(10, '0')
  return `+1 (555) ${d.slice(0, 3)}-${d.slice(3, 7)}`
}

export function useWaPeople(projectId?: string): WaPeople | undefined {
  const chars = useLiveQuery(() => (projectId ? db.characters.where({ projectId }).sortBy('createdAt') : []), [projectId])
  if (!chars) return undefined
  const byId = new Map(chars.map((c) => [c.id, c]))
  return {
    chars,
    user: (id) => {
      const c = byId.get(id)
      return {
        id,
        name: appNameOverride(c, 'whatsapp') || c?.contactName?.trim() || c?.name?.trim() || 'Unknown',
        avatarAssetId: appAvatar(c, 'whatsapp'),
        about: c?.wa?.about ?? 'Hey there! I am using WhatsApp.',
        phone: c?.wa?.phone || fakePhone(id),
      }
    },
  }
}

/** Pastel circle + colored silhouette for people without a photo (WhatsApp 2025). */
const AV_COLORS: [string, string][] = [['#fde3d9', '#c8553d'], ['#d5e8fb', '#1f73c9'], ['#fff1d6', '#a86b2b'], ['#fcdbe7', '#d6336c'], ['#d9f2e6', '#1e8a57'], ['#ccebf5', '#127fa6'], ['#efdfd6', '#8a5a44']]
export const avatarColors = (id = '') => AV_COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % AV_COLORS.length]

export function WaAvatar({ id, assetId, size = 40, group, style, self }: { id?: string; assetId?: string; size?: number; group?: boolean; style?: CSSProperties; self?: boolean }) {
  const url = useAssetUrl(assetId)
  const [bg, fg] = self ? ['#d9fdd3', '#1daa61'] : avatarColors(id)
  const g = size * 0.46
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full" data-id={id} style={{ width: size, height: size, background: url ? undefined : bg, ...style }}>
      {url ? <img src={url} alt="" className="h-full w-full object-cover" draggable={false} style={{ maxWidth: 'none' }} />
        : group
          ? <svg width={g * 1.25} height={g * 1.25} viewBox="0 0 24 24" fill={fg}><circle cx="8.3" cy="8" r="3.6" /><path d="M1.5 19.5c.4-3.9 3.2-6.2 6.8-6.2s6.4 2.3 6.8 6.2z" /><circle cx="16.8" cy="8.6" r="3" /><path d="M16.8 13.6c3.2 0 5.3 2 5.7 5.9h-5.9c-.2-2.3-1.1-4.2-2.6-5.5.9-.3 1.8-.4 2.8-.4z" /></svg>
          : <svg width={g} height={g} viewBox="0 0 24 24" fill={fg}><circle cx="12" cy="6.8" r="5.3" /><path d="M1.5 23.5c.6-6 4.9-9.8 10.5-9.8s9.9 3.8 10.5 9.8z" /></svg>}
    </span>
  )
}

/** Liquid-glass surface (blurred, translucent). */
/**
 * Liquid Glass (iOS 26): see-through, blurred and brightened, with a light rim along the top edge
 * and a soft drop shadow so it floats over the chat.
 */
export const glass = (t: WaTheme, tint?: string): CSSProperties => ({
  background: tint ?? t.glass,
  backgroundImage: t.dark
    ? 'linear-gradient(180deg, rgb(255 255 255 / 0.10), rgb(255 255 255 / 0.02) 55%, rgb(255 255 255 / 0.05))'
    : 'linear-gradient(180deg, rgb(255 255 255 / 0.55), rgb(255 255 255 / 0.12) 55%, rgb(255 255 255 / 0.3))',
  backdropFilter: 'blur(14px) saturate(190%) brightness(1.04)',
  WebkitBackdropFilter: 'blur(14px) saturate(190%) brightness(1.04)',
  boxShadow: t.dark
    ? 'inset 0 1px 0.5px rgb(255 255 255 / 0.28), inset 0 -0.5px 0.5px rgb(255 255 255 / 0.10), inset 0 0 0 0.5px rgb(255 255 255 / 0.12), 0 8px 24px rgb(0 0 0 / 0.40)'
    : 'inset 0 1px 0.5px rgb(255 255 255 / 0.95), inset 0 -1px 1px rgb(0 0 0 / 0.05), inset 0 0 0 0.5px rgb(255 255 255 / 0.7), 0 0 0 0.5px rgb(0 0 0 / 0.05), 0 8px 24px rgb(0 0 0 / 0.10)',
})

/** Coloured glass (the green mic / send button). */
export const tintedGlass = (t: WaTheme): CSSProperties => ({
  ...glass(t, t.dark ? 'rgb(33 192 99 / 0.92)' : 'rgb(37 211 102 / 0.85)'),
  backgroundImage: 'linear-gradient(180deg, rgb(255 255 255 / 0.28), rgb(255 255 255 / 0) 60%)',
})

/** The soft blurred edge behind a floating header or composer: content fades under it (iOS 26 scroll edge). */
export const edgeFade = (t: WaTheme, side: 'top' | 'bottom'): CSSProperties => {
  const dir = side === 'top' ? '180deg' : '0deg'
  const c = t.dark ? '0 0 0' : '255 255 255'
  return {
    background: `linear-gradient(${dir}, rgb(${c} / ${t.dark ? 0.68 : 0.72}), rgb(${c} / 0.32) 55%, rgb(${c} / 0))`,
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    maskImage: `linear-gradient(${dir}, #000 45%, transparent)`,
    WebkitMaskImage: `linear-gradient(${dir}, #000 45%, transparent)`,
  }
}

/** The chat header: a solid bar (the chat is cut off under it, as in WhatsApp). */
export const headBar = (t: WaTheme) => (t.dark ? '#121212' : '#f7f7f7')

/**
 * Bubbles going under the composer get blurry, more the lower they are; the wallpaper stays sharp.
 * It sits inside the message column, which is its own backdrop root, so the backdrop is only the bubbles.
 */
export function BubbleBlur({ height, bottom = 0, top }: { height: number; bottom?: number; top?: number }) {
  const layer = (blur: number, from: number, to: number) => {
    const m = `linear-gradient(180deg, transparent ${from}%, #000 ${to}%)`
    return <div className="absolute inset-0" style={{ backdropFilter: `blur(${blur}px)`, WebkitBackdropFilter: `blur(${blur}px)`, maskImage: m, WebkitMaskImage: m }} />
  }
  return (
    <div aria-hidden className={`pointer-events-none inset-x-0 z-[1] ${top === undefined ? 'sticky' : 'absolute'}`} style={top === undefined ? { bottom, height, marginTop: -height } : { top, height }}>
      {layer(2, 0, 30)}{layer(5, 25, 60)}{layer(10, 50, 85)}
    </div>
  )
}

/** Round glass button (header actions). */
export function GlassBtn({ children, onClick, label, size = 38, style }: { children: ReactNode; onClick?: () => void; label: string; size?: number; style?: CSSProperties }) {
  const L = useLive()
  return (
    <button type="button" aria-label={label} onClick={onClick} className="flex shrink-0 items-center justify-center rounded-full active:opacity-60" style={{ width: size, height: size, ...glass(L.t), ...style }}>
      {children}
    </button>
  )
}

/* ---------- chats ---------- */

export const othersOf = (c: Chat, me: string) => [c.povCharacterId, ...c.participantIds].filter((id) => id !== me)
export const has = (list: string[] | undefined, me: string) => !!list?.includes(me)
export const toggleIn = (list: string[] | undefined, me: string) => (list?.includes(me) ? list.filter((x) => x !== me) : [...(list ?? []), me])

export function chatName(c: Chat, me: string, people: WaPeople) {
  if (c.isGroup) return c.groupName || othersOf(c, me).map((id) => people.user(id).name).join(', ')
  return people.user(othersOf(c, me)[0] ?? me).name
}

const pad = (n: number) => String(n).padStart(2, '0')
/** Time separator of the phone's language (Indonesian phones write 07.03). */
const SEP = (() => { try { return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(2020, 0, 1, 7, 3)).includes('.') ? '.' : ':' } catch { return ':' } })()
export const clock = (t: number) => { const d = new Date(t); return `${pad(d.getHours())}${SEP}${pad(d.getMinutes())}` }
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dayStart = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }
/** Date chip in the chat: Today / Yesterday / Monday / 12 Mar 2025. */
export function dayLabel(t: number) {
  const days = Math.round((dayStart(Date.now()) - dayStart(t)) / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return DAYS[new Date(t).getDay()]
  const d = new Date(t)
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}
/** Time in the chat list: 09:41 / Yesterday / Monday / 12/03/2025. */
export function listTime(t?: number) {
  if (!t) return ''
  const days = Math.round((dayStart(Date.now()) - dayStart(t)) / 86400000)
  if (days === 0) return clock(t)
  if (days === 1) return 'Yesterday'
  if (days < 7) return DAYS[new Date(t).getDay()]
  const d = new Date(t)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}
export const sameDay = (a: number, b: number) => dayStart(a) === dayStart(b)

export const msgAt = (m: Message, fallback: number) => m.at ?? fallback

/** One line for the chat list. */
export function previewOf(m: Message | undefined, who = 'You') {
  if (!m) return ''
  if (m.kind === 'system') return (m.text ?? '').replace('{who}', who)
  if (m.kind === 'photo') return m.text ? `📷 ${m.text}` : '📷 Photo'
  if (m.kind === 'voice') return `🎤 ${Math.floor((m.voiceDuration ?? 5) / 60)}:${String(Math.round((m.voiceDuration ?? 5) % 60)).padStart(2, '0')}`
  if (m.kind === 'location') return `📍 ${m.text || 'Location'}`
  if (m.kind === 'poll') return `📊 ${m.poll?.question ?? 'Poll'}`
  if (m.kind === 'contact') return '👤 Contact'
  if (m.kind === 'sticker') return '💟 Sticker'
  if (m.kind === 'call') return `${m.call?.missed ? 'Missed ' : ''}${m.call?.video ? 'Video' : 'Voice'} call`
  if (m.kind === 'unread') return ''
  if (m.kind === 'typing') return 'typing…'
  if (m.kind === 'unsent') return '🚫 This message was deleted'
  return m.text ?? ''
}

/**
 * The WhatsApp doodle wallpaper. One line-art mask is tinted on the fly (canvas), so the doodles
 * fit any wallpaper colour; each colour is made once and kept as a blob URL.
 */
const tints = new Map<string, string>()
const pending = new Map<string, Promise<string>>()
let mask: Promise<HTMLImageElement> | undefined
const loadMask = () => (mask ??= new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = doodleMask }))

function tint(color: string) {
  let p = pending.get(color)
  if (!p) {
    p = loadMask().then((img) => new Promise<string>((res, rej) => {
      const c = document.createElement('canvas')
      c.width = img.naturalWidth
      c.height = img.naturalHeight
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      ctx.globalCompositeOperation = 'source-in'
      ctx.fillStyle = color
      ctx.fillRect(0, 0, c.width, c.height)
      c.toBlob((b) => { c.width = c.height = 0; if (!b) return rej(new Error('doodle')); const u = URL.createObjectURL(b); tints.set(color, u); res(u) }, 'image/png')
    }))
    pending.set(color, p)
  }
  return p
}

/** Line colour for doodles over a wallpaper colour (light lines on dark colours, warm dark lines on light ones). */
export function doodleInk(bg: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(bg)
  if (!m) return 'rgb(255 255 255 / 0.095)'
  const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return lum < 0.5 ? `rgb(255 255 255 / ${lum < 0.1 ? 0.095 : 0.13})` : 'rgb(90 70 40 / 0.125)'
}

/** CSS background-image of the doodles in this colour (undefined for the first moment while it is made). */
export function useDoodle(color: string | undefined) {
  const [, bump] = useState(0)
  const url = color ? tints.get(color) : undefined
  useEffect(() => {
    if (!color || tints.has(color)) return
    let live = true
    tint(color).then(() => live && bump((n) => n + 1)).catch(() => undefined)
    return () => { live = false }
  }, [color])
  return url ? `url(${url})` : undefined
}
