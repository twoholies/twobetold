import { useShaped } from '../../ui/shape'
import { useMemo, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Character, type IgProfile, type ScreenSettings } from '../../db/schema'
import { suggestUsername } from '../../db/instagram'
import { appAvatar, appNameOverride } from '../../lib/appIdentity'
import { useAsset } from '../../lib/useAssetUrl'
import Avatar from '../../ui/Avatar'
import StatusBar from '../messages/StatusBar'
import { DEVICES } from '../messages/PhoneScreen'
import { Ig } from './icons'
import type { IgTheme } from './theme'

export type IgUser = { id: string; username: string; name: string; avatarAssetId?: string; verified: boolean; character?: Character; profile?: IgProfile }
export type People = { chars: Character[]; user: (id: string) => IgUser }

/** Characters of a story with their Instagram usernames. */
export function usePeople(projectId: string | undefined, app: 'instagram' | 'bereal' = 'instagram'): People | undefined {
  const chars = useLiveQuery(() => (projectId ? db.characters.where({ projectId }).sortBy('createdAt') : []), [projectId])
  const profiles = useLiveQuery(() => (projectId ? db.igProfiles.where({ projectId }).toArray() : []), [projectId])
  return useMemo(() => {
    if (!chars || !profiles) return undefined
    const byChar = new Map(chars.map((c) => [c.id, c]))
    const byProfile = new Map(profiles.map((p) => [p.characterId, p]))
    return {
      chars,
      user: (id: string) => {
        const c = byChar.get(id)
        const p = byProfile.get(id)
        return { id, username: appNameOverride(c, app) || appNameOverride(c, 'instagram') || p?.username || suggestUsername(c), name: p?.name ?? c?.name ?? '', avatarAssetId: appAvatar(c, app), verified: !!p?.verified, character: c, profile: p }
      },
    }
  }, [chars, profiles, app])
}

export const RING_STORY = 'linear-gradient(45deg,#fdc468,#fa7e1e 30%,#d62976 60%,#962fbf 85%,#4f5bd5)'
export const RING_CLOSE = 'linear-gradient(45deg,#1bc94a,#3ee06a)'
export const RING_LIVE = 'linear-gradient(45deg,#ff8a00,#ff2d55 35%,#e1306c 60%,#c13584 85%,#833ab4)'
export const LIVE_BADGE = 'linear-gradient(90deg,#e6005c,#ff2d55 50%,#ff5f40)'

/** The pink "LIVE" label. */
export const LiveBadge = ({ size = 10, border }: { size?: number; border?: string }) => (
  <span
    className="inline-flex items-center justify-center rounded-[4px] font-bold leading-none tracking-[0.04em] text-white"
    style={{ background: LIVE_BADGE, fontSize: size, padding: `${size * 0.28}px ${size * 0.42}px`, boxShadow: border ? `0 0 0 ${Math.max(2, size * 0.25)}px ${border}` : undefined }}
  >
    LIVE
  </span>
)

/** Avatar, optionally inside the story ring: green for Close Friends, pink with a LIVE badge when live. */
export function IgAvatar({ user, size, ring, t }: { user?: IgUser; size: number; ring?: 'story' | 'seen'; t?: IgTheme }) {
  const avatar = <Avatar assetId={user?.avatarAssetId} name={user?.name || user?.username || '?'} size={size} />
  if (!ring) return avatar
  const pad = Math.max(2, Math.round(size * 0.045))
  const live = ring === 'story' && !!user?.profile?.live
  const bg = live ? RING_LIVE : ring === 'story' ? (user?.profile?.closeFriends ? RING_CLOSE : RING_STORY) : t?.dark ? '#3a3a3a' : '#c7c7c7'
  return (
    <span className="relative inline-flex shrink-0 rounded-full" style={{ padding: pad, background: bg }}>
      <span className="inline-flex rounded-full" style={{ padding: pad, background: t?.bg ?? '#fff' }}>{avatar}</span>
      {live && size >= 28 && (
        <span className="absolute bottom-0 left-1/2 flex -translate-x-1/2 translate-y-[30%]">
          <LiveBadge size={Math.max(7, Math.round(size * 0.135))} border={t?.bg ?? '#fff'} />
        </span>
      )}
    </span>
  )
}

export const Username = ({ user, className = '', badge = 13 }: { user: IgUser; className?: string; badge?: number }) => (
  <span className={`inline-flex min-w-0 items-center gap-[4px] ${className}`}>
    <span className="truncate">{user.username}</span>
    {user.verified && <span className="shrink-0"><Ig.verified s={badge} /></span>}
  </span>
)

/** A stored photo filling its box, or a soft placeholder. */
export function Photo({ assetId, className = '', style, dark }: { assetId?: string; className?: string; style?: React.CSSProperties; dark?: boolean }) {
  const a = useAsset(assetId)
  if (!a) return <div className={className} style={{ background: dark ? '#262626' : '#efefef', ...style }} />
  return <img src={a.url} alt="" draggable={false} className={`object-cover ${className}`} style={style} />
}

/** "1234" → "1,234"; free text stays as typed. */
export const formatCount = (v: string | number) => {
  const s = String(v).trim()
  return /^\d+$/.test(s) ? Number(s).toLocaleString('en-US') : s
}

/** The bottom navigation bar: Home, Reels, Messages (with badge), Search, Profile. */
export function TabBar({ t, me, active, badge }: { t: IgTheme; me?: IgUser; active?: 'home' | 'dm' | 'profile'; badge?: number }) {
  return (
    <div className="absolute inset-x-0 bottom-0 z-20 pb-[31px]" style={{ background: t.bg }}>
      <div className="flex h-[50px] items-center justify-around px-[10px]">
        <Ig.home c={t.text} s={27} filled={active === 'home'} />
        <Ig.reels c={t.text} s={27} />
        <span className="relative">
          <Ig.share c={t.text} s={27} />
          {!!badge && (
            <span className="absolute -bottom-[5px] -right-[8px] flex h-[19px] min-w-[19px] items-center justify-center rounded-full px-[5px] text-[11.5px] font-semibold text-white" style={{ background: t.badge, boxShadow: `0 0 0 2px ${t.bg}` }}>
              {badge > 99 ? '99+' : badge}
            </span>
          )}
        </span>
        <Ig.search c={t.text} s={27} />
        {me?.avatarAssetId ? (
          <span className="rounded-full" style={{ boxShadow: active === 'profile' ? `0 0 0 1.5px ${t.bg}, 0 0 0 3px ${t.text}` : undefined }}>
            <IgAvatar user={me} size={27} />
          </span>
        ) : (
          <Ig.person c={t.text} s={28} />
        )}
      </div>
    </div>
  )
}

/** A full phone screen for preview / export. */
export function IgPhone({ s, t, children, statusColor, homeColor, font = 'var(--font-ig)' }: { s: ScreenSettings; t: IgTheme; children: ReactNode; statusColor?: string; homeColor?: string; font?: string }) {
  const { w, h } = useShaped(DEVICES[s.device ?? 'pro'])
  return (
    <div className="relative overflow-hidden" style={{ width: w, height: h, background: t.bg, color: t.text, fontFamily: font }}>
      {children}
      <div className="absolute inset-x-0 top-0 z-30"><StatusBar s={s} color={statusColor ?? (t.dark ? '#ffffff' : '#000000')} /></div>
      <div className="absolute bottom-[8px] left-1/2 z-30 h-[5px] w-[139px] -translate-x-1/2 rounded-full" style={{ background: homeColor ?? t.text }} />
    </div>
  )
}

export const deviceSize = (s: ScreenSettings) => DEVICES[s.device ?? 'pro']
