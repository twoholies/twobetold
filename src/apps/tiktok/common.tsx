import { useMemo, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type TtProfile } from '../../db/schema'
import { suggestUsername } from '../../db/instagram'
import { appAvatar, appNameOverride } from '../../lib/appIdentity'
import type { People } from '../instagram/common'
import type { IgTheme } from '../instagram/theme'
import { Tt } from './icons'
import { TT_CYAN, TT_RED } from './theme'

export type TtPeople = People & { tt: (id: string) => TtProfile | undefined }

/** Characters of a story with their TikTok names (profile, else the shared username). */
export function useTtPeople(projectId: string | undefined): TtPeople | undefined {
  const chars = useLiveQuery(() => (projectId ? db.characters.where({ projectId }).sortBy('createdAt') : []), [projectId])
  const profiles = useLiveQuery(() => (projectId ? db.ttProfiles.where({ projectId }).toArray() : []), [projectId])
  return useMemo(() => {
    if (!chars || !profiles) return undefined
    const byChar = new Map(chars.map((c) => [c.id, c]))
    const byProfile = new Map(profiles.map((p) => [p.characterId, p]))
    return {
      chars,
      tt: (id: string) => byProfile.get(id),
      user: (id: string) => {
        const c = byChar.get(id)
        const p = byProfile.get(id)
        return { id, username: appNameOverride(c, 'tiktok') || p?.username || suggestUsername(c), name: p?.name || c?.name || '', avatarAssetId: appAvatar(c, 'tiktok'), verified: !!p?.verified, character: c }
      },
    }
  }, [chars, profiles])
}

/** #tags and @mentions in bold. */
export function TtCaption({ text, className = '' }: { text: string; className?: string }) {
  return (
    <span className={`whitespace-pre-wrap [overflow-wrap:anywhere] ${className}`}>
      {text.split(/([#@][\p{L}\p{N}._]+)/u).map((part, i) => (/^[#@]/.test(part) ? <span key={i} className="font-semibold">{part}</span> : part))}
    </span>
  )
}

/** The + (create) button of the tab bar, with its cyan/pink edges. */
const CreateButton = ({ dark }: { dark: boolean }) => (
  <span className="relative block h-[30px] w-[46px]">
    <span className="absolute inset-y-0 left-0 w-[40px] rounded-[9px]" style={{ background: TT_CYAN }} />
    <span className="absolute inset-y-0 right-0 w-[40px] rounded-[9px]" style={{ background: TT_RED }} />
    <span className="absolute inset-y-0 left-[3px] right-[3px] flex items-center justify-center rounded-[8px]" style={{ background: dark ? '#ffffff' : '#161823' }}>
      <Tt.plus c={dark ? '#000' : '#fff'} s={17} />
    </span>
  </span>
)

/** Home · Friends · + · Inbox · Profile. */
export function TtTabBar({ t, active, badge }: { t: IgTheme; active?: 'home' | 'friends' | 'inbox' | 'profile'; badge?: number }) {
  const item = (key: typeof active, label: string, icon: (on: boolean) => ReactNode, extra?: ReactNode) => {
    const on = active === key
    return (
      <span className="relative flex w-[56px] flex-col items-center gap-[2px]" style={{ color: t.text, opacity: on ? 1 : 0.62 }}>
        {icon(on)}
        <span className={`text-[10.5px] leading-[12px] ${on ? 'font-semibold' : 'font-medium'}`}>{label}</span>
        {extra}
      </span>
    )
  }
  return (
    <div className="absolute inset-x-0 bottom-0 z-20 pb-[30px]" style={{ background: t.bg, borderTop: t.dark ? 'none' : `0.5px solid ${t.line}` }}>
      <div className="flex h-[53px] items-center justify-around px-[6px] pt-[4px]">
        {item('home', 'Home', (on) => <Tt.home c={t.text} s={26} filled={on} />)}
        {item('friends', 'Friends', (on) => <Tt.friends c={t.text} s={26} filled={on} />)}
        <CreateButton dark={t.dark} />
        {item('inbox', 'Inbox', (on) => <Tt.inbox c={t.text} s={26} filled={on} />, !!badge && (
          <span className="absolute -top-[5px] left-[32px] flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-[5px] text-[11px] font-semibold text-white" style={{ background: TT_RED }}>
            {badge > 99 ? '99+' : badge}
          </span>
        ))}
        {item('profile', 'Profile', (on) => <Tt.profile c={t.text} s={26} filled={on} />)}
      </div>
    </div>
  )
}

export const TAB_H = 83
