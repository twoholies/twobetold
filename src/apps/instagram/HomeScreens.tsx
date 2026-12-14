import type { IgPost, IgScreen } from '../../db/schema'
import { Ig } from './icons'
import { IgAvatar, TabBar, type IgUser, type People } from './common'
import { PostCard } from './PostScreen'
import type { IgTheme } from './theme'

/** The app's wordmark is drawn as plain text in a script face (not the official logo). */
const Wordmark = ({ t }: { t: IgTheme }) => (
  <span className="flex items-center gap-[6px]">
    <span className="text-[31px] leading-none tracking-[-0.01em]" style={{ fontFamily: '"Snell Roundhand", "Segoe Script", "Brush Script MT", cursive', fontWeight: 600 }}>Instagram</span>
    <Ig.chevronDown c={t.text} s={14} />
  </span>
)

/** Home feed: top bar, stories row, one post, tab bar. */
export function FeedView({ sc, post, people, t, width }: { sc: IgScreen; post?: IgPost; people: People; t: IgTheme; width: number }) {
  const me = people.user(sc.viewerId)
  return (
    <>
      <div className="absolute inset-x-0 top-[44px] z-10 flex h-[50px] items-center justify-between px-[16px]" style={{ background: t.bg }}>
        <Ig.plus c={t.text} s={29} />
        <Wordmark t={t} />
        <span className="relative">
          <Ig.heart c={t.text} s={28} />
          {sc.activityDot && <span className="absolute right-[-1px] top-[-1px] h-[9px] w-[9px] rounded-full" style={{ background: t.badge, boxShadow: `0 0 0 1.5px ${t.bg}` }} />}
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-0 top-[94px] overflow-hidden">
        <div className="flex gap-[15px] overflow-hidden pl-[8px] pt-[4px]">
          <StoryBubble user={me} label="Your story" t={t} own />
          {sc.storyIds.map((id) => <StoryBubble key={id} user={people.user(id)} label={people.user(id).username} t={t} />)}
        </div>
        <div className="pt-[14px]">
          {post ? (
            <PostCard p={post} people={people} t={t} width={width} ring="story" />
          ) : (
            <div className="px-[30px] pt-[60px] text-center text-[15px]" style={{ color: t.sub }}>Choose a post for the feed.</div>
          )}
        </div>
      </div>
      <TabBar t={t} me={me} active="home" badge={sc.dmBadge} />
    </>
  )
}

function StoryBubble({ user, label, t, own }: { user: IgUser; label: string; t: IgTheme; own?: boolean }) {
  return (
    <div className="flex w-[84px] shrink-0 flex-col items-center gap-[5px]">
      <span className="relative">
        {own ? (
          <span className="block p-[5px]"><IgAvatar user={user} size={74} /></span>
        ) : (
          <IgAvatar user={user} size={74} ring="story" t={t} />
        )}
        {own && (
          <span className="absolute bottom-[3px] right-[1px] flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ background: t.dark ? '#ffffff' : '#000000', boxShadow: `0 0 0 3px ${t.bg}` }}>
            <Ig.plus c={t.dark ? '#000000' : '#ffffff'} s={17} />
          </span>
        )}
      </span>
      <span className="w-full truncate text-center text-[12.5px]" style={{ color: t.text }}>{label}</span>
    </div>
  )
}

/** Direct inbox: account switcher, search, notes, conversations. */
export function InboxView({ sc, people, t }: { sc: IgScreen; people: People; t: IgTheme }) {
  const me = people.user(sc.viewerId)
  const notes = [{ characterId: sc.viewerId, text: sc.myNote ?? '' }, ...sc.notes]
  return (
    <>
      <div className="absolute inset-x-0 top-[44px] z-10 flex h-[50px] items-center justify-center px-[16px]" style={{ background: t.bg }}>
        <span className="flex items-center gap-[6px] text-[22px] font-bold">
          {me.username}
          <Ig.chevronDown c={t.text} s={14} />
        </span>
        <span className="absolute right-[16px]"><Ig.compose c={t.text} s={27} /></span>
      </div>
      <div className="absolute inset-x-0 bottom-0 top-[101px] overflow-hidden">
        <div className="mx-[13px] flex h-[42px] items-center gap-[10px] rounded-full px-[14px] text-[17px]" style={{ background: t.dark ? '#1d212a' : '#efefef', color: t.sub }}>
          <Ig.searchAi c={t.sub} s={21} />
          Search or ask Meta AI
        </div>
        <div className="flex gap-[19px] overflow-hidden pl-[18px] pt-[30px]">
          {notes.map((n, i) => {
            const u = people.user(n.characterId)
            const mine = i === 0
            return (
              <div key={n.characterId + i} className="relative flex w-[88px] shrink-0 flex-col items-center pt-[14px]">
                <IgAvatar user={u} size={74} />
                {(n.text || mine) && (
                  <span
                    className="absolute left-1/2 top-[-16px] w-max min-w-[58px] max-w-[84px] -translate-x-1/2 rounded-[16px] px-[10px] py-[6px] text-center text-[12.5px] leading-[14px]"
                    style={{ background: t.dark ? '#2b3036' : '#ffffff', color: n.text ? t.text : t.sub, boxShadow: t.dark ? undefined : '0 1px 6px rgb(0 0 0 / 0.15)' }}
                  >
                    <span className="line-clamp-3">{n.text || 'Note...'}</span>
                    <span className="absolute -bottom-[4px] left-[22px] h-[8px] w-[8px] rounded-full" style={{ background: t.dark ? '#2b3036' : '#ffffff' }} />
                  </span>
                )}
                <span className="mt-[6px] w-full truncate text-center text-[13px]" style={{ color: mine ? t.sub : t.text }}>
                  {mine ? 'Your note' : u.name.split(' ')[0] || u.username}
                </span>
              </div>
            )
          })}
        </div>
        <div className="flex items-center justify-between px-[16px] pb-[6px] pt-[24px]">
          <span className="text-[17px] font-bold">Messages</span>
          <span className="text-[15px] font-semibold" style={{ color: t.sub }}>Requests</span>
        </div>
        {sc.rows.map((r) => {
          const u = r.characterId ? people.user(r.characterId) : { id: r.id, username: r.name, name: r.name, verified: false }
          return (
            <div key={r.id} className="flex h-[69px] items-center gap-[12px] px-[11px]">
              <span className="flex w-[62px] shrink-0 justify-center">
                {r.ring ? <IgAvatar user={u} size={54} ring="story" t={t} /> : <IgAvatar user={u} size={54} />}
              </span>
              <div className="min-w-0 flex-1 leading-[20px]">
                <div className="truncate text-[16px]">{r.name || u.name || u.username}</div>
                <div className={`truncate text-[15px] ${r.unread ? 'font-semibold' : ''}`} style={{ color: r.unread ? t.text : t.sub }}>
                  {r.text}{r.time && <span className="font-normal" style={{ color: t.sub }}> · {r.time}</span>}
                </div>
              </div>
              {r.unread && <span className="h-[8px] w-[8px] shrink-0 rounded-full" style={{ background: t.dot }} />}
              {r.camera ? <span className="pl-[14px]"><Ig.camera c={t.text} s={27} /></span> : <span className="w-[8px]" />}
            </div>
          )
        })}
      </div>
      <TabBar t={t} me={me} active="dm" badge={sc.dmBadge} />
    </>
  )
}
