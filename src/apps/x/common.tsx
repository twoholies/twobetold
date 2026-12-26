import { useEffect, useMemo, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Character, type ScreenSettings, type XPerson, type XPost, type XProfile } from '../../db/schema'
import { defaultHandle, ensureXProfile, xAccountId } from '../../db/x'
import { useShaped } from '../../ui/shape'
import Avatar from '../../ui/Avatar'
import { useAsset } from '../../lib/useAssetUrl'
import StatusBar from '../messages/StatusBar'
import { DEVICES } from '../messages/PhoneScreen'
import { X } from './icons'
import type { XTheme } from './theme'

export type XUser = { id?: string; name: string; handle: string; avatarAssetId?: string; verified: XProfile['verified']; locked: boolean; profile?: XProfile; character?: Character }
export type XPeople = { characters: Character[]; accounts: Character[]; user: (id: string) => XUser; who: (p: XPerson) => XUser; profile: (id: string) => XProfile | undefined }

/** Characters of a story as they look on X: display name, @handle, X photo. */
export function useXPeople(projectId: string | undefined): XPeople | undefined {
  const chars = useLiveQuery(() => (projectId ? db.characters.where({ projectId }).sortBy('createdAt') : []), [projectId])
  const profiles = useLiveQuery(() => (projectId ? db.xProfiles.where({ projectId }).toArray() : []), [projectId])
  useEffect(() => {
    if (!chars || !profiles) return
    const ready = new Set(profiles.filter(p => !p.alternate && p.accountId).map(p => p.characterId))
    for (const c of chars) if (c.projectId === projectId && !ready.has(c.id)) void ensureXProfile(c)
  }, [chars, profiles, projectId])
  return useMemo(() => {
    if (!chars || !profiles || chars.some(c => c.projectId !== projectId)) return undefined
    const byChar = new Map(chars.map(c => [c.id, c]))
    const primary = new Map(profiles.filter(p => !p.alternate && p.accountId).map(p => [p.characterId, p]))
    if (chars.some(c => !primary.has(c.id))) return undefined
    const ordered = [
      ...chars.map(c => primary.get(c.id)!),
      ...profiles.filter(p => p.alternate && byChar.has(p.characterId)).sort((a, b) => a.createdAt - b.createdAt),
    ]
    const byAccount = new Map(ordered.map(p => [xAccountId(p), p]))
    for (const p of ordered) byAccount.set(p.id, p)
    const profile = (id: string) => byAccount.get(id) ?? primary.get(id)
    const user = (id: string): XUser => {
      const p = profile(id)
      const c = p && byChar.get(p.characterId)
      return {
        id: p ? xAccountId(p) : id, name: p?.name || p?.username || '', handle: p?.username || (c ? defaultHandle(c) : 'user'),
        avatarAssetId: p?.avatarAssetId, verified: p?.verified ?? false, locked: !!p?.locked, profile: p, character: c,
      }
    }
    // The DM dialogue picker needs character-shaped data. Never persist these views.
    const accounts = ordered.map(p => {
      const c = byChar.get(p.characterId)!
      const u = user(xAccountId(p))
      return { ...c, id: xAccountId(p), name: u.name, contactName: u.name, username: u.handle, avatarAssetId: u.avatarAssetId }
    })
    const who = (p: XPerson): XUser => {
      if (p.authorId) return user(p.authorId)
      return { name: p.name ?? '', handle: p.handle || (p.name ?? 'user').toLowerCase().replace(/\s+/g, ''), avatarAssetId: p.avatarAssetId, verified: !!p.verified, locked: false }
    }
    return { characters: chars, accounts, user, who, profile }
  }, [chars, profiles, projectId])
}

export const XAvatar = ({ u, size }: { u: XUser; size: number }) => <Avatar assetId={u.avatarAssetId} name={u.name || u.handle} size={size} />

export function VerificationChoice({ value, onChange }: {
  value: XProfile['verified']
  onChange: (value: XProfile['verified']) => void
}) {
  return (
    <div role="group" aria-label="Verification" className="flex rounded-full bg-current/5 p-1 text-[13px] font-medium">
      {([[false, 'None'], [true, 'Blue'], ['gold', 'Gold']] as const).map(([badge, label]) => (
        <button type="button" key={label} aria-pressed={value === badge} onClick={() => onChange(badge)}
          className="flex h-8 items-center justify-center gap-1 rounded-full px-2 aria-pressed:bg-current/10 aria-pressed:font-bold">
          {badge && <X.verified s={16} gold={badge === 'gold'} />}{label}
        </button>
      ))}
    </div>
  )
}

/** Name (bold) with the verified badge / lock. */
export function NameLine({ u, t, size = 15.5, className = '' }: { u: XUser; t: XTheme; size?: number; className?: string }) {
  return (
    <span className={`inline-flex min-w-0 items-center gap-[3px] font-bold ${className}`} style={{ fontSize: size, color: t.text }}>
      {u.name && <span className="truncate">{u.name}</span>}
      {u.verified && <span className="shrink-0" role="img" aria-label={u.verified === 'gold' ? 'Gold verified' : 'Blue verified'}><X.verified gold={u.verified === 'gold'} s={size * 1.15} /></span>}
      {u.locked && <span aria-label="Private account" role="img" className="shrink-0"><X.lock c={t.text} s={size * 1.05} /></span>}
    </span>
  )
}

/** Post text: @mentions, #hashtags and links in blue. */
export function XText({ text, t, className = '', style }: { text: string; t: XTheme; className?: string; style?: React.CSSProperties }) {
  return (
    <span className={`whitespace-pre-wrap [overflow-wrap:anywhere] ${className}`} style={{ color: t.text, ...style }}>
      {text.split(/([@#][\p{L}\p{N}_]+|https?:\/\/\S+|\b[\w-]+\.(?:com|io|net|org|id|co|me|ly)(?:\/\S*)?)/u).map((part, i) =>
        i % 2 ? <span key={i} style={{ color: t.blue }}>{part}</span> : part,
      )}
    </span>
  )
}

function PostPhoto({ id, span }: { id: string; span: boolean }) {
  const photo = useAsset(id)
  return (
    <div className="flex min-h-0 min-w-0 items-center justify-center" style={{ gridRow: span ? 'span 2' : undefined }}>
      {photo && <img src={photo.url} alt="" draggable={false} className="h-full w-full object-cover" />}
    </div>
  )
}

/** Keep every attachment inside the post, including in non-interactive exports. */
export function XMedia({ ids, t, width, maxH = 420, radius = 15 }: { ids: string[]; t: XTheme; width: number; maxH?: number; radius?: number }) {
  if (!ids.length) return null
  const rows = Math.ceil(ids.length / 2)
  const aspectRatio = ids.length === 1 ? 4 / 5 : 16 / 9
  // Overlay separators so the grid tracks retain exact 8:9 and 16:9 proportions.
  return (
    <div className="relative grid overflow-hidden" style={{
      width: Math.min(width, maxH * aspectRatio), maxWidth: '100%', aspectRatio,
      borderRadius: radius, background: t.card,
      gridTemplateColumns: ids.length === 1 ? '1fr' : 'repeat(2, minmax(0, 1fr))',
      gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
    }}>
      {ids.map((id, i) => <PostPhoto key={id} id={id} span={ids.length === 3 && i === 0} />)}
      {ids.length > 1 && <div className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2" style={{ background: t.bg }} />}
      {rows === 2 && <div className="absolute right-0 top-1/2 h-[2px] -translate-y-1/2" style={{ left: ids.length === 3 ? '50%' : 0, background: t.bg }} />}
      <div className="pointer-events-none absolute inset-0" style={{ borderRadius: radius, border: `0.5px solid ${t.line}` }} />
    </div>
  )
}

/** A quoted post inside a post. */
export function QuoteCard({ q, people, t, width, big }: { q: NonNullable<XPost['quote']>; people: XPeople; t: XTheme; width: number; big?: boolean }) {
  const u = people.who(q.who)
  return (
    <div className="overflow-hidden" style={{ width, border: `1px solid ${t.line}`, borderRadius: 14 }}>
      <div className="flex items-center gap-[5px] px-[13px] pt-[11px] text-[14.5px] leading-[18px]">
        <XAvatar u={u} size={17} />
        <NameLine u={u} t={t} size={14.5} className="max-w-[45%]" />
        <span className="truncate" style={{ color: t.sub }}>@{u.handle} · {q.time}</span>
      </div>
      {q.text && <div className="px-[13px] pt-[5px] text-[14.5px] leading-[20px]"><XText text={q.text} t={t} /></div>}
      {q.assetIds.length > 0 && (
        <div className="px-[13px] pb-[13px] pt-[10px]">
          <XMedia ids={q.assetIds} t={t} width={width - 28} maxH={big ? 200 : 160} radius={9} />
        </div>
      )}
      {!q.assetIds.length && <div className="h-[11px]" />}
    </div>
  )
}

/** Reply / repost / like / views / bookmark / share under a post in a list. */
export function ActionRow({ p, t, size = 17, showViews }: { p: XPost; t: XTheme; size?: number; showViews?: boolean }) {
  const n = 'ml-[5px] text-[13.5px]'
  return (
    <div className="flex items-center justify-between pr-[2px]" style={{ color: t.sub }}>
      <span className="flex items-center"><X.reply c={t.sub} s={size} />{p.replies && <span className={n}>{p.replies}</span>}</span>
      <span className="flex items-center" style={{ color: p.reposted ? t.repost : t.sub }}><X.repost c={p.reposted ? t.repost : t.sub} s={size} />{p.reposts && <span className={n}>{p.reposts}</span>}</span>
      <span className="flex items-center" style={{ color: p.liked ? t.like : t.sub }}><X.like c={p.liked ? t.like : t.sub} s={size} filled={p.liked} />{p.likes && <span className={n}>{p.likes}</span>}</span>
      {showViews && <span className="flex items-center"><X.views c={t.sub} s={size} />{p.views && <span className={n}>{p.views}</span>}</span>}
      <span className="flex items-center gap-[18px]">
        <span className="flex items-center"><X.bookmark c={p.bookmarked ? t.blue : t.sub} s={size} filled={p.bookmarked} />{!showViews && p.bookmarks && <span className={n}>{p.bookmarks}</span>}</span>
        <X.share c={t.sub} s={size} />
      </span>
    </div>
  )
}

/** A post as a row in a list (profile timeline, replies). */
export function PostRow({ p, people, t, w, logo, divider = true }: { p: XPost; people: XPeople; t: XTheme; w: number; logo?: boolean; divider?: boolean }) {
  const u = people.who(p.who)
  const inner = w - 62 - 9
  return (
    <div style={{ borderBottom: divider ? `0.5px solid ${t.line}` : undefined }}>
      {p.pinned && (
        <div className="flex items-center gap-[8px] pl-[42px] pt-[11px] text-[13.5px] font-bold" style={{ color: t.sub }}>
          <X.pin c={t.sub} s={14} /> Pinned
        </div>
      )}
      <div className={`flex pl-[8.5px] pr-[9px] ${p.pinned ? 'pt-[4px]' : 'pt-[11px]'} pb-[11px]`}>
        <span className="shrink-0"><XAvatar u={u} size={45} /></span>
        <div className="ml-[8.5px] min-w-0 flex-1">
          <div className="flex items-center gap-[4px] text-[15.5px] leading-[20px]">
            <NameLine u={u} t={t} className="max-w-[55%]" />
            <span className="min-w-0 truncate" style={{ color: t.sub }}>@{u.handle} · {p.time}</span>
            <span className="ml-auto shrink-0">{logo ? <X.logo c={t.text} s={19} /> : <X.dots c={t.sub} s={17} />}</span>
          </div>
          {p.text && <div className="mt-[1px] text-[15.5px] leading-[20px]"><XText text={p.text} t={t} /></div>}
          {p.assetIds.length > 0 && <div className="mt-[9px]"><XMedia ids={p.assetIds} t={t} width={inner} maxH={320} /></div>}
          {p.quote && <div className="mt-[9px]"><QuoteCard q={p.quote} people={people} t={t} width={inner} /></div>}
          <div className="mt-[10px]"><ActionRow p={p} t={t} /></div>
        </div>
      </div>
    </div>
  )
}

export type XTab = 'home' | 'search' | 'spark' | 'bell' | 'chat'
/** Bottom tab bar: Home, Search, assistant, Notifications, Chat. */
export function XTabBar({ t, active, dot }: { t: XTheme; active?: XTab; dot?: boolean }) {
  const s = 22
  return (
    <div className="absolute inset-x-0 bottom-0 z-20 h-[81px]" style={{ background: t.bg, borderTop: `0.5px solid ${t.line}` }}>
      <div className="flex h-[48px] items-center justify-around px-[16px] pt-[2px]">
        <span className="relative">
          <X.home c={t.text} s={s} filled={active === 'home'} />
          {dot && <span className="absolute -top-[2px] left-[8px] h-[6px] w-[6px] rounded-full" style={{ background: t.blue }} />}
        </span>
        <X.search c={t.text} s={s} />
        <X.spark c={t.text} s={s} />
        <X.bell c={t.text} s={s} filled={active === 'bell'} />
        <X.chat c={t.text} s={s} filled={active === 'chat'} />
      </div>
    </div>
  )
}

/** The blue round floating button. */
export const Fab = ({ t, children, bottom = 96 }: { t: XTheme; children: ReactNode; bottom?: number }) => (
  <span className="absolute right-[9px] z-20 flex h-[53px] w-[53px] items-center justify-center rounded-full" style={{ bottom, background: t.blue, boxShadow: '0 4px 12px rgb(0 0 0 / 0.25)' }}>{children}</span>
)

/** A full X phone screen for preview / export. */
export function XPhone({ s, t, children, statusColor }: { s: ScreenSettings; t: XTheme; children: ReactNode; statusColor?: string }) {
  const { w, h } = useShaped(DEVICES[s.device ?? 'pro'])
  return (
    <div className="relative overflow-hidden" style={{ width: w, height: h, background: t.bg, color: t.text, fontFamily: 'var(--font-x)' }}>
      {children}
      <div className="absolute inset-x-0 top-0 z-30"><StatusBar s={s} color={statusColor ?? (t.dark ? '#ffffff' : '#000000')} /></div>
      <div className="absolute bottom-[8px] left-1/2 z-30 h-[5px] w-[139px] -translate-x-1/2 rounded-full" style={{ background: t.text }} />
    </div>
  )
}
export const xSize = (s: ScreenSettings) => DEVICES[s.device ?? 'pro']
