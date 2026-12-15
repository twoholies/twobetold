import type { TtLive, TtLiveComment } from '../../db/schema'
import Avatar from '../../ui/Avatar'
import { IgAvatar, Photo } from '../instagram/common'
import { Tt } from './icons'
import type { TtPeople } from './common'
import { TT_RED } from './theme'

const SHADOW = '0 1px 2px rgb(0 0 0 / 0.45)'

const HEARTS = [
  { b: 120, r: 26, s: 30, c: '#fe2c55', o: 1 },
  { b: 170, r: 40, s: 24, c: '#ff7ab0', o: 0.9 },
  { b: 216, r: 20, s: 27, c: '#ffc53d', o: 0.75 },
  { b: 262, r: 38, s: 21, c: '#7ad3ff', o: 0.6 },
  { b: 304, r: 26, s: 22, c: '#fe2c55', o: 0.42 },
]

function Line({ c, people }: { c: TtLiveComment; people: TtPeople }) {
  const u = c.authorId ? people.user(c.authorId) : undefined
  const name = u?.name || u?.username || c.name?.trim() || 'user'
  const avatar = u ? <IgAvatar user={u} size={26} /> : <Avatar name={name} size={26} />
  if (c.kind === 'gift') {
    return (
      <div className="flex w-max max-w-full items-center gap-[8px] rounded-full py-[3px] pl-[3px] pr-[12px]" style={{ background: 'linear-gradient(90deg, rgb(254 44 85 / 0.75), rgb(254 44 85 / 0.15))' }}>
        {avatar}
        <div className="min-w-0 leading-[16px]">
          <div className="truncate text-[13px] font-semibold">{name}</div>
          <div className="truncate text-[12px] text-white/85">sent {c.text || 'Rose 🌹'}</div>
        </div>
      </div>
    )
  }
  return (
    <div className="flex items-start gap-[8px]">
      {avatar}
      <div className={`min-w-0 text-[14px] leading-[18px] ${c.kind === 'joined' ? 'pt-[4px]' : ''}`}>
        <span className="font-semibold text-white/70">{name}</span>
        {c.kind === 'joined' ? <span className="text-white/85"> joined 👋</span> : <div className="whitespace-pre-wrap break-words">{c.text}</div>}
      </div>
    </div>
  )
}

/** TikTok LIVE, as seen by the host or a viewer. */
export function LiveView({ l, people }: { l: TtLive; people: TtPeople }) {
  const host = people.user(l.authorId)
  const own = l.viewerId === l.authorId
  const top3 = people.chars.filter((c) => c.id !== l.authorId).slice(0, 3).map((c) => people.user(c.id))
  return (
    <>
      <Photo assetId={l.assetId} className="absolute inset-0 h-full w-full" dark />
      <div className="absolute inset-x-0 top-0 h-[170px]" style={{ background: 'linear-gradient(180deg, rgb(0 0 0 / 0.4), rgb(0 0 0 / 0))' }} />
      <div className="absolute inset-x-0 bottom-0 h-[380px]" style={{ background: 'linear-gradient(0deg, rgb(0 0 0 / 0.5), rgb(0 0 0 / 0))' }} />

      {/* host pill + viewers */}
      <div className="absolute left-[10px] right-[10px] top-[54px] flex items-center gap-[8px] text-white">
        <div className="flex h-[40px] min-w-0 items-center gap-[7px] rounded-full bg-black/35 py-[3px] pl-[3px] pr-[4px]">
          <IgAvatar user={host} size={34} />
          <div className="min-w-0 leading-[15px]">
            <div className="flex max-w-[110px] items-center gap-[3px] text-[13.5px] font-semibold">
              <span className="truncate">{host.name || host.username}</span>
              {host.verified && <Tt.verified s={12} />}
            </div>
            <div className="text-[11.5px] text-white/80">{l.likes} likes</div>
          </div>
          {!own && <span className="ml-[2px] flex h-[30px] items-center rounded-full px-[12px] text-[13px] font-semibold" style={{ background: TT_RED }}>Follow</span>}
        </div>
        <span className="flex-1" />
        <span className="flex">
          {top3.map((u, i) => <span key={u.id} className="inline-flex rounded-full" style={{ marginLeft: i ? -8 : 0, borderRadius: '50%', boxShadow: '0 0 0 1.5px rgb(0 0 0 / 0.3)' }}><IgAvatar user={u} size={30} /></span>)}
        </span>
        <span className="flex h-[30px] items-center gap-[4px] rounded-full bg-black/35 px-[9px] text-[13px] font-semibold">
          <Tt.eye s={13} /> {l.viewers}
        </span>
        <Tt.close c="#fff" s={24} />
      </div>
      <div className="absolute left-[10px] top-[100px] flex gap-[6px] text-[11.5px] font-semibold text-white">
        <span className="rounded-full bg-black/30 px-[9px] py-[4px]">🔥 Popular LIVE</span>
        <span className="rounded-full bg-black/30 px-[9px] py-[4px]">Explore</span>
      </div>

      {/* comments */}
      <div className="absolute bottom-[96px] left-[10px] right-[88px] flex flex-col gap-[10px] text-white" style={{ textShadow: SHADOW }}>
        {l.comments.slice(-7).map((c) => <Line key={c.id} c={c} people={people} />)}
      </div>

      {l.hearts && HEARTS.map((x, i) => (
        <span key={i} className="absolute" style={{ bottom: x.b, right: x.r, opacity: x.o }}><Tt.heart c={x.c} s={x.s} /></span>
      ))}

      {/* bottom bar */}
      <div className="absolute inset-x-0 bottom-[36px] flex h-[44px] items-center gap-[14px] pl-[10px] pr-[12px] text-white">
        <span className="flex h-[40px] flex-1 items-center rounded-full bg-black/35 px-[16px] text-[15px] text-white/80">Add comment...</span>
        {own ? (
          <>
            <Tt.addPerson c="#fff" s={26} />
            <Tt.shareLine c="#fff" s={26} />
            <Tt.more c="#fff" s={26} />
          </>
        ) : (
          <>
            <Tt.shareLine c="#fff" s={26} />
            <Tt.gift s={32} />
            <span className="flex h-[36px] w-[36px] items-center justify-center rounded-full bg-black/35 text-[20px]">🌹</span>
          </>
        )}
      </div>
    </>
  )
}
