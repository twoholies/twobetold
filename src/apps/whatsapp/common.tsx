import { createContext, useContext, type CSSProperties, type ReactNode } from 'react'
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
export const glass = (t: WaTheme): CSSProperties => ({
  background: t.glass,
  backdropFilter: 'blur(20px) saturate(180%)',
  WebkitBackdropFilter: 'blur(20px) saturate(180%)',
  boxShadow: `inset 0 0 0 0.5px ${t.glassLine}, 0 4px 18px rgb(0 0 0 / ${t.dark ? 0.35 : 0.08})`,
})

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

/** Small line drawings (24×24) for the doodle wallpaper. Original art. */
const DOODLES = [
  'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z', // heart
  'M12 3l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.6 6.7 19.5l1.1-6L3.4 9.3l6-.8z', // star
  'M7 18h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.4A3.4 3.4 0 0 0 7 18z', // cloud
  'M4 8h3l1.5-2h7L17 8h3v11H4zM12 16.5a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6z', // camera
  'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z', // music
  'M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3c-1 1.5 1 2.5 0 4M12 3c-1 1.5 1 2.5 0 4', // cup
  'M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5', // house
  'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8', // sun
  'M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5z', // moon
  'M3 12a9 9 0 0 1 18 0zM12 12v7a2 2 0 0 1-4 0', // umbrella
  'M12 15c-3.3 0-5.5-3-5.5-6.3a5.5 5.5 0 0 1 11 0C17.5 12 15.3 15 12 15zM12 15l-1 2h2zM12 17c0 2-2 2.5-1 5', // balloon
  'M4 10h16v4H4zM5 14h14v6H5zM12 10v10M12 10c-2-4-6-4-5-1.5S12 10 12 10zM12 10c2-4 6-4 5-1.5S12 10 12 10z', // gift
  'M3 6h18v12H3zM3 6l9 7 9-7', // envelope
  'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 9.5C10 6 12 3 12 3s2 3 0 6.5M14.5 12c3.5-2 6.5 0 6.5 0s-3 2-6.5 0M12 14.5c2 3.5 0 6.5 0 6.5s-2-3 0-6.5M9.5 12C6 14 3 12 3 12s3-2 6.5 0', // flower
  'M5 19C5 10 10 5 20 4c0 10-5 15-14 15zM5 19l8-8', // leaf
  'M3 12c3-5 9-6 13-2l4-3v10l-4-3c-4 4-10 3-13-2zM8 11v.1', // fish
  'M5 5l3 4h8l3-4v9a7 7 0 0 1-14 0zM9.5 13v.1M14.5 13v.1M11 16h2', // cat
  'M6 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 14l4-6h5l3 6M10 8l2 6h-6M14 6h3', // bike
  'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', // pencil
  'M9 17h6M10 20h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z', // bulb
  'M4 13h16v7H4zM6 13V10h12v3M9 10V7M12 10V7M15 10V7M4 16.5c2 1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 4 0', // cake
  'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2', // phone
  'M4 5h16v11H9l-5 4z', // bubble
  'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 14.5c1.8 2 5.2 2 7 0M9 9.5v.1M15 9.5v.1', // smile
  'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M9 16.5h2v-3l-2 1M13.5 13.5h2l-1.5 3', // calendar
  'M4 8l4 4 4-7 4 7 4-4-2 11H6z', // crown
  'M3 14l18-9-6 15-3-6zM12 14l9-9', // plane
  'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 15v2', // lock
  'M12 3c3 4 5 7 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z', // drop
  'M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9', // hourglass
  'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 4v16M4.5 9h15M4.5 15h15', // ball
  'M5 20V6M5 6c4-3 7 3 12 0v8c-5 3-8-3-12 0', // flag
]
let doodleCache: [string, string] | undefined

/** The doodle wallpaper: a tile of small line drawings, scattered and turned a little. */
export function doodleUrl(color: string) {
  if (doodleCache?.[0] === color) return doodleCache[1]
  let seed = 7
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const size = 360, cols = 6, rows = 7, cell = size / cols, rowH = size / rows
  let body = ''
  let k = 0
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const d = DOODLES[(k++ * 7 + y * 3) % DOODLES.length]
    const sc = 1.45 + r() * 0.5
    const cx = x * cell + cell / 2 + (y % 2 ? cell / 2 : 0) + (r() - 0.5) * 8
    const cy = y * rowH + rowH / 2 + (r() - 0.5) * 8
    const rot = Math.round((r() - 0.5) * 50)
    for (const dx of cx + 12 * sc > size ? [0, -size] : [0]) {
      body += `<path transform='translate(${(cx + dx).toFixed(1)} ${cy.toFixed(1)}) rotate(${rot}) scale(${sc.toFixed(2)}) translate(-12 -12)' d='${d}'/>`
    }
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 ${size} ${size}' fill='none' stroke='${color}' stroke-width='0.85' stroke-linecap='round' stroke-linejoin='round'>${body}</svg>`
  const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
  doodleCache = [color, url]
  return url
}
