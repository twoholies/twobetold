import type { TtComment, TtVideo } from '../../db/schema'
import Avatar from '../../ui/Avatar'
import { IgAvatar, Photo, type IgUser } from '../instagram/common'
import { Tt } from './icons'
import { TAB_H, TtCaption, TtTabBar, type TtPeople } from './common'
import { TT_RED, ttTheme } from './theme'

const SHADOW = '0 1px 2px rgb(0 0 0 / 0.35)'
const ICON_SHADOW = 'drop-shadow(0 1px 2px rgb(0 0 0 / 0.3))'

const REACTIONS = ['😁', '🥰', '😂', '😳', '😏', '😅', '🥺']

function RailItem({ icon, count }: { icon: React.ReactNode; count: string }) {
  return (
    <div className="flex flex-col items-center">
      <span style={{ filter: ICON_SHADOW }}>{icon}</span>
      <span className="mt-[1px] text-[13px] font-semibold leading-[16px]" style={{ textShadow: SHADOW }}>{count}</span>
    </div>
  )
}

/** The For You / Following tab: full-height video with the action rail and caption. */
function Feed({ v, people, h }: { v: TtVideo; people: TtPeople; h: number }) {
  const author = people.user(v.authorId)
  const own = v.viewerId === v.authorId
  const sound = v.sound.trim() || `original sound - ${author.name || author.username}`
  return (
    <>
      <div className="absolute inset-x-0 top-0 overflow-hidden bg-[#111]" style={{ bottom: TAB_H }}>
        <Photo assetId={v.assetId} className="h-full w-full" dark />
        <div className="absolute inset-x-0 top-0 h-[150px]" style={{ background: 'linear-gradient(180deg, rgb(0 0 0 / 0.35), rgb(0 0 0 / 0))' }} />
        <div className="absolute inset-x-0 bottom-0 h-[260px]" style={{ background: 'linear-gradient(0deg, rgb(0 0 0 / 0.45), rgb(0 0 0 / 0))' }} />
      </div>

      {/* top tabs */}
      <div className="absolute inset-x-0 top-[50px] flex h-[44px] items-center px-[14px] text-white" style={{ textShadow: SHADOW }}>
        <span style={{ filter: ICON_SHADOW }}><Tt.liveTv s={30} /></span>
        <div className="flex flex-1 items-center justify-center gap-[18px] text-[17px]">
          {(['Explore', 'Following', 'For You'] as const).map((label) => {
            const on = (label === 'For You' && v.tab === 'foryou') || (label === 'Following' && v.tab === 'following')
            return (
              <span key={label} className={`relative ${on ? 'font-bold text-white' : 'font-semibold text-white/65'}`}>
                {label}
                {on && <span className="absolute -bottom-[7px] left-1/2 h-[3px] w-[28px] -translate-x-1/2 rounded-full bg-white" />}
              </span>
            )
          })}
        </div>
        <span style={{ filter: ICON_SHADOW }}><Tt.search s={27} /></span>
      </div>

      {/* right rail */}
      <div className="absolute right-[8px] flex w-[56px] flex-col items-center gap-[15px] text-white" style={{ bottom: TAB_H + 14 }}>
        <div className="relative mb-[6px]">
          <span className="block rounded-full" style={{ boxShadow: '0 0 0 1.5px #fff' }}><IgAvatar user={author} size={47} /></span>
          {!own && (
            <span className="absolute -bottom-[10px] left-1/2 flex h-[21px] w-[21px] -translate-x-1/2 items-center justify-center rounded-full" style={{ background: v.following ? '#fff' : TT_RED }}>
              {v.following ? <Tt.check c={TT_RED} s={12} /> : <Tt.plus c="#fff" s={12} />}
            </span>
          )}
        </div>
        <RailItem icon={<Tt.heart c={v.liked ? TT_RED : '#fff'} s={38} />} count={v.likes} />
        <RailItem icon={<Tt.comment s={36} />} count={v.comments} />
        <RailItem icon={<Tt.bookmark c={v.saved ? '#facd00' : '#fff'} s={33} />} count={v.saves} />
        <RailItem icon={<Tt.share s={34} />} count={v.shares} />
        <span className="mt-[4px] flex h-[46px] w-[46px] items-center justify-center rounded-full" style={{ background: 'radial-gradient(circle, #3a3a3a 0 45%, #161616 46% 100%)' }}>
          <IgAvatar user={author} size={26} />
        </span>
      </div>

      {/* caption */}
      <div className="absolute left-[12px] right-[80px] text-white" style={{ bottom: TAB_H + 16, textShadow: SHADOW }}>
        <div className="flex items-center gap-[5px] text-[16.5px] font-semibold leading-[22px]">
          <span className="truncate">{author.name || author.username}</span>
          {author.verified && <span className="shrink-0"><Tt.verified s={14} /></span>}
          {v.time && <span className="shrink-0 text-[14px] font-normal text-white/75">· {v.time}</span>}
        </div>
        {v.caption && <div className="mt-[3px] line-clamp-3 text-[15px] leading-[20px]"><TtCaption text={v.caption} /></div>}
        <div className="mt-[8px] flex items-center gap-[6px] text-[14px] leading-[18px]">
          <Tt.music s={13} />
          <span className="truncate">{sound}</span>
        </div>
      </div>
      <TtTabBar t={ttTheme(true)} active="home" />
    </>
  )
}

function CommentRow({ c, people, creatorId, reply }: { c: TtComment; people: TtPeople; creatorId: string; reply?: boolean }) {
  const u: IgUser | undefined = c.authorId ? people.user(c.authorId) : undefined
  const name = u?.name || u?.username || c.name?.trim() || 'user'
  const creator = c.authorId === creatorId
  const size = reply ? 24 : 34
  return (
    <div className={`flex gap-[11px] ${reply ? 'pl-[45px] pt-[12px]' : 'pt-[16px]'}`}>
      {u ? <IgAvatar user={u} size={size} /> : <Avatar name={name} size={size} />}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-[5px] text-[13.5px] leading-[17px] text-[#8a8b91]">
          <span className="truncate font-medium">{name}</span>
          {creator && <span className="shrink-0 font-semibold" style={{ color: TT_RED }}>· Creator</span>}
        </div>
        <div className="mt-[2px] text-[15px] leading-[20px] text-[#161823]"><TtCaption text={c.text} /></div>
        <div className="mt-[5px] flex items-center gap-[16px] text-[13px] leading-[16px] text-[#8a8b91]">
          <span>{c.time}</span>
          <span className="font-semibold">Reply</span>
        </div>
        {c.likedByCreator && !creator && (
          <div className="mt-[6px] flex items-center gap-[5px] text-[12px] text-[#8a8b91]">
            <span className="rounded-full" style={{ boxShadow: `0 0 0 1px ${TT_RED}` }}><IgAvatar user={people.user(creatorId)} size={14} /></span>
            Liked by creator
          </div>
        )}
      </div>
      <div className="flex w-[30px] shrink-0 flex-col items-center pt-[14px]">
        {c.liked ? <Tt.heart c={TT_RED} s={18} /> : <Tt.heartLine s={18} />}
        <span className="text-[12px] text-[#8a8b91]">{c.likes !== '0' ? c.likes : ''}</span>
      </div>
    </div>
  )
}

/** The comments sheet over a shrunken video. */
function Comments({ v, people, h }: { v: TtVideo; people: TtPeople; h: number }) {
  const top = Math.round(h * 0.3)
  const viewer = people.user(v.viewerId)
  const roots = v.thread.filter((c) => !c.replyToId)
  return (
    <>
      <div className="absolute inset-x-0 top-0 overflow-hidden bg-black" style={{ height: top + 12 }}>
        <Photo assetId={v.assetId} className="h-full w-full" dark />
      </div>
      <div className="absolute inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-[12px] bg-white" style={{ top }}>
        <div className="relative flex h-[46px] shrink-0 items-center justify-center text-[13.5px] font-semibold text-[#161823]">
          {(v.commentCount?.trim() || v.comments) + ' comments'}
          <span className="absolute right-[16px]"><Tt.close c="#161823" s={20} /></span>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden px-[16px]">
          {roots.map((c) => {
            const replies = v.thread.filter((r) => r.replyToId === c.id)
            return (
              <div key={c.id}>
                <CommentRow c={c} people={people} creatorId={v.authorId} />
                {replies.slice(0, 1).map((r) => <CommentRow key={r.id} c={r} people={people} creatorId={v.authorId} reply />)}
                {replies.length > 1 && (
                  <div className="flex items-center gap-[6px] pl-[45px] pt-[10px] text-[13px] font-semibold text-[#8a8b91]">
                    <span className="h-px w-[22px] bg-[#d0d0d2]" />
                    View {replies.length - 1} more {replies.length - 1 === 1 ? 'reply' : 'replies'}
                    <Tt.chevronDown c="#8a8b91" s={12} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
        <div className="shrink-0 border-t border-[#e3e3e4] bg-white px-[14px] pb-[34px] pt-[8px]">
          <div className="flex justify-between px-[6px] pb-[10px] text-[24px] leading-[28px]">{REACTIONS.map((e) => <span key={e}>{e}</span>)}</div>
          <div className="flex items-center gap-[10px]">
            <IgAvatar user={viewer} size={32} />
            <span className="flex h-[40px] flex-1 items-center gap-[12px] rounded-full bg-[#f1f1f2] pl-[14px] pr-[12px] text-[15px] text-[#8a8b91]">
              <span className="flex-1">Add comment...</span>
              <Tt.at c="#161823" s={22} />
              <Tt.smile c="#161823" s={22} />
            </span>
          </div>
        </div>
      </div>
    </>
  )
}

export function VideoView({ v, people, h }: { v: TtVideo; people: TtPeople; h: number }) {
  return v.showComments ? <Comments v={v} people={people} h={h} /> : <Feed v={v} people={people} h={h} />
}
