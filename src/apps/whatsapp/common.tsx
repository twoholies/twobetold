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

export type Tab = 'updates' | 'calls' | 'contacts' | 'chats' | 'you'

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

/** Round photo, or WhatsApp's gray silhouette when there is none. */
export function WaAvatar({ id, assetId, size = 40, group, style }: { id?: string; assetId?: string; size?: number; group?: boolean; style?: CSSProperties }) {
  const url = useAssetUrl(assetId)
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full" data-id={id} style={{ width: size, height: size, background: url ? undefined : '#c7cdd1', ...style }}>
      {url ? <img src={url} alt="" className="h-full w-full object-cover" draggable={false} style={{ maxWidth: 'none' }} />
        : group
          ? <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="#fff"><circle cx="8.5" cy="8.5" r="3.4" /><path d="M2 19.5c.6-3.6 3.2-5.6 6.5-5.6S14.4 16 15 19.5z" /><circle cx="16.5" cy="9" r="2.8" /><path d="M16.5 13.6c3 0 5 1.7 5.5 5.2h-5.2c-.3-2-1.1-3.7-2.5-4.9.7-.2 1.4-.3 2.2-.3z" /></svg>
          : <svg width={size * 0.8} height={size * 0.8} viewBox="0 0 24 24" fill="#fff" style={{ marginTop: size * 0.18 }}><circle cx="12" cy="8" r="4.6" /><path d="M2.5 23c.6-5.3 4.6-8.6 9.5-8.6s8.9 3.3 9.5 8.6z" /></svg>}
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
export const clock = (t: number) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }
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
  if (m.kind === 'typing') return 'typing…'
  if (m.kind === 'unsent') return '🚫 This message was deleted'
  return m.text ?? ''
}

/** The doodle wallpaper: a tile of small line drawings (original art). */
export function doodleUrl(color: string) {
  const c = color
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180' fill='none' stroke='${c}' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'>`
    + `<path d='M20 30c0-6 5-10 10-10s10 4 10 10-5 10-10 10l-6 4 1-6c-3-2-5-5-5-8z'/>`
    + `<path d='M70 18l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z'/>`
    + `<circle cx='130' cy='28' r='9'/><path d='M126 26h0M134 26h0M126 31c2 2 6 2 8 0'/>`
    + `<path d='M160 60c-6 0-8 8-2 10M152 54l14 12'/>`
    + `<rect x='18' y='70' width='22' height='16' rx='3'/><circle cx='29' cy='78' r='4'/>`
    + `<path d='M70 70c4-6 12-6 14 0 2-6 10-6 14 0 3 6-7 14-14 18-7-4-17-12-14-18z'/>`
    + `<path d='M120 80l10-10 10 10-10 10z'/><path d='M140 110c0 8-6 12-12 12'/>`
    + `<path d='M30 120c6-8 18-8 24 0M34 126h16'/><path d='M80 120a10 10 0 1 0 20 0 10 10 0 1 0-20 0M86 116l8 8'/>`
    + `<path d='M150 140c-4-4-4-10 0-14s10-4 14 0M20 160l8-8 8 8-8 8z'/><path d='M60 150h20v14H60zM64 150v-4h12v4'/>`
    + `<path d='M110 150c2-4 8-4 10 0s8 4 10 0'/><circle cx='100' cy='40' r='3'/><circle cx='50' cy='100' r='2.5'/><circle cx='160' cy='100' r='2.5'/>`
    + `</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
