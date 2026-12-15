import type { IgLive, IgLiveComment } from '../../db/schema'
import Avatar from '../../ui/Avatar'
import { Ig } from './icons'
import { IgAvatar, LiveBadge, Photo, type People } from './common'

const SHADOW = '0 1px 3px rgb(0 0 0 / 0.45)'

const Eye = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
    <path d="M1.8 12S5.6 5 12 5s10.2 7 10.2 7-3.8 7-10.2 7S1.8 12 1.8 12z" />
    <circle cx="12" cy="12" r="3.2" fill="#fff" stroke="none" />
  </svg>
)

const Question = () => (
  <svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.7">
    <path d="M12 2.8a9.2 9.2 0 1 0 0 18.4c1.2 0 2.4-.2 3.4-.7l4.2 1.3-1.2-3.9A9.2 9.2 0 0 0 12 2.8z" strokeLinejoin="round" />
    <path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.8v.3" strokeLinecap="round" />
    <circle cx="12" cy="16.9" r="1" fill="#fff" stroke="none" />
  </svg>
)

const HEARTS = [
  { b: 118, r: 22, s: 30, c: '#ff3040', o: 1 },
  { b: 168, r: 36, s: 24, c: '#ff6fa3', o: 0.9 },
  { b: 214, r: 18, s: 27, c: '#ffb340', o: 0.8 },
  { b: 262, r: 40, s: 21, c: '#ff3040', o: 0.65 },
  { b: 305, r: 24, s: 24, c: '#c86bff', o: 0.5 },
  { b: 350, r: 34, s: 18, c: '#ff6fa3', o: 0.32 },
]

function Comment({ c, people }: { c: IgLiveComment; people: People }) {
  const u = c.authorId ? people.user(c.authorId) : undefined
  const name = u?.username ?? (c.name?.trim() || 'someone')
  const avatar = u ? <IgAvatar user={u} size={30} /> : <Avatar name={name} size={30} />
  if (c.joined) {
    return (
      <div className="flex items-center gap-[10px]">
        {avatar}
        <span className="text-[14px] leading-[18px]"><span className="font-semibold">{name}</span> joined</span>
      </div>
    )
  }
  return (
    <div className="flex items-start gap-[10px]">
      {avatar}
      <div className="min-w-0 leading-[18px]">
        <div className="text-[13.5px] font-semibold">{name}</div>
        <div className="whitespace-pre-wrap break-words text-[14.5px]">{c.text}</div>
      </div>
    </div>
  )
}

/** Instagram Live, as seen by the host or a viewer. */
export function LiveView({ l, people, h }: { l: IgLive; people: People; h: number }) {
  const host = people.user(l.authorId)
  const guest = l.guestId ? people.user(l.guestId) : undefined
  const own = l.viewerId === l.authorId
  const half = Math.round(h / 2)
  return (
    <>
      {guest ? (
        <>
          <div className="absolute inset-x-0 top-0 overflow-hidden bg-[#1c1c1e]" style={{ height: half - 1 }}>
            <Photo assetId={l.assetId} className="h-full w-full" dark />
          </div>
          <div className="absolute inset-x-0 bottom-0 overflow-hidden bg-[#1c1c1e]" style={{ top: half + 1 }}>
            <Photo assetId={l.guestAssetId} className="h-full w-full" dark />
            <div className="absolute left-[12px] top-[10px] flex items-center gap-[6px] text-[13.5px] font-semibold text-white" style={{ textShadow: SHADOW }}>
              <IgAvatar user={guest} size={22} />
              {guest.username}
            </div>
          </div>
        </>
      ) : (
        <Photo assetId={l.assetId} className="absolute inset-0 h-full w-full" dark />
      )}
      <div className="absolute inset-x-0 top-0 h-[170px]" style={{ background: 'linear-gradient(180deg, rgb(0 0 0 / 0.45), rgb(0 0 0 / 0))' }} />
      <div className="absolute inset-x-0 bottom-0 h-[420px]" style={{ background: 'linear-gradient(0deg, rgb(0 0 0 / 0.55), rgb(0 0 0 / 0.25) 55%, rgb(0 0 0 / 0))' }} />

      {/* header */}
      <div className="absolute left-[12px] right-[12px] top-[56px] flex items-center gap-[9px] text-white" style={{ textShadow: SHADOW }}>
        <IgAvatar user={host} size={34} />
        <div className="min-w-0 flex-1 leading-[17px]">
          <div className="flex items-center gap-[4px] text-[14.5px] font-semibold">
            <span className="truncate">{host.username}</span>
            {host.verified && <span className="shrink-0"><Ig.verified s={13} /></span>}
          </div>
          {guest && <div className="truncate text-[12.5px] text-white/85">with {guest.username}</div>}
        </div>
        <LiveBadge size={12} />
        <span className="flex h-[24px] items-center gap-[4px] rounded-[5px] bg-black/35 px-[7px] text-[13px] font-semibold">
          <Eye />
          {l.viewers}
        </span>
        <span className="pl-[4px]"><Ig.close c="#fff" s={26} /></span>
      </div>

      {/* comments */}
      <div className="absolute bottom-[100px] left-[14px] right-[78px] flex flex-col gap-[14px] text-white" style={{ textShadow: SHADOW }}>
        {l.comments.slice(-6).map((c) => <Comment key={c.id} c={c} people={people} />)}
      </div>

      {l.hearts && HEARTS.map((x, i) => (
        <span key={i} className="absolute" style={{ bottom: x.b, right: x.r, opacity: x.o }}>
          <svg width={x.s} height={x.s} viewBox="0 0 24 24" fill={x.c}><path d="M12 21s-8.5-5.3-8.5-11.1A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 8.5 2.9C20.5 15.7 12 21 12 21z" /></svg>
        </span>
      ))}

      {/* bottom bar */}
      <div className="absolute inset-x-0 bottom-[38px] flex h-[46px] items-center gap-[18px] pl-[12px] pr-[16px] text-white">
        <span className="flex h-[44px] flex-1 items-center rounded-full border border-white/50 px-[18px] text-[15.5px] text-white/90">{own ? 'Add a comment...' : 'Comment'}</span>
        {own ? (
          <>
            <Ig.addPerson c="#fff" s={26} />
            <Question />
            <Ig.share c="#fff" s={26} />
          </>
        ) : (
          <>
            <Question />
            <Ig.share c="#fff" s={26} />
            <Ig.heart c="#fff" s={28} />
          </>
        )}
      </div>
    </>
  )
}
