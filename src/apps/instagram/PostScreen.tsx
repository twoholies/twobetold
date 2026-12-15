import type { IgComment, IgPost } from '../../db/schema'
import { useAsset } from '../../lib/useAssetUrl'
import { Ig } from './icons'
import { IgAvatar, Photo, Username, formatCount, type People } from './common'
import type { IgTheme } from './theme'

/** Photos sit inset from the screen edges; the first one decides the height (between 1.91:1 and 3:4). */
function Carousel({ ids, t, width }: { ids: string[]; t: IgTheme; width: number }) {
  const first = useAsset(ids[0])
  const w = width - 24
  const ratio = first ? Math.min(4 / 3, Math.max(1 / 1.91, first.height / first.width)) : 4 / 3
  return (
    <>
      <div className="relative mx-[12px]" style={{ width: w, height: Math.round(w * ratio) }}>
        <Photo assetId={ids[0]} dark={t.dark} className="h-full w-full" />
        {ids.length > 1 && (
          <span className="absolute right-[12px] top-[12px] rounded-full px-[9px] py-[3px] text-[12.5px] font-medium text-white" style={{ background: 'rgb(30 34 38 / 0.75)' }}>
            1/{ids.length}
          </span>
        )}
      </div>
      {ids.length > 1 && (
        <div className="flex h-[26px] items-center justify-center gap-[4px]">
          {Array.from({ length: Math.min(5, ids.length) }, (_, i) => {
            const size = ids.length > 4 && i === 4 ? 3.5 : ids.length > 3 && i === 3 ? 5 : 6.5
            return <span key={i} className="rounded-full" style={{ width: size, height: size, background: i === 0 ? t.dot : t.dark ? '#5d636a' : '#c4c4c4' }} />
          })}
        </div>
      )}
    </>
  )
}

/** Caption with #tags / @mentions in the link color. */
export function RichCaption({ text, t }: { text: string; t: IgTheme }) {
  return (
    <>
      {text.split(/([#@][\p{L}\p{N}._]+)/u).map((part, i) =>
        /^[#@]/.test(part) ? <span key={i} style={{ color: t.link }}>{part}</span> : <span key={i}>{part}</span>,
      )}
    </>
  )
}

/** One post in a feed: header, photos, actions, likes, caption, first comment, time. */
export function PostCard({ p, people, t, width, ring = 'seen' }: { p: IgPost; people: People; t: IgTheme; width: number; ring?: 'story' | 'seen' }) {
  const author = people.user(p.authorId)
  const likedBy = p.likedById ? people.user(p.likedById) : undefined
  const others = people.chars.filter((c) => c.id !== p.likedById && c.id !== p.authorId).slice(0, 2).map((c) => people.user(c.id))
  const comments = p.commentCount?.trim() || (p.comments.length ? String(p.comments.length) : '')
  const first = p.comments.find((c) => !c.replyToId)
  return (
    <>
      <div className="flex h-[51px] items-center gap-[10px] border-b pl-[10px] pr-[18px]" style={{ borderColor: t.line }}>
        <IgAvatar user={author} size={author.profile?.hasStory || author.profile?.live ? 33 : 37} ring={author.profile?.hasStory || author.profile?.live ? ring : undefined} t={t} />
        <div className="min-w-0 flex-1 leading-[19px]">
          <Username user={author} className="text-[16px] font-semibold" badge={15} />
          {p.music ? (
            <div className="flex items-center gap-[5px] text-[12.5px] leading-[15px]">
              <span className="shrink-0"><Ig.music c={t.text} s={10} /></span>
              <span className="truncate">{p.music.title}{p.music.artist ? ` · ${p.music.artist}` : ''}</span>
            </div>
          ) : p.location && <div className="truncate text-[12.5px] leading-[15px]">{p.location}</div>}
        </div>
        <Ig.lines c={t.text} s={26} />
      </div>
      <Carousel ids={p.assetIds} t={t} width={width} />
      <div className={`flex h-[44px] items-center gap-[15px] px-[11px] text-[15px] font-semibold ${p.assetIds.length > 1 ? '' : 'mt-[4px]'}`}>
        <span className="flex items-center gap-[7px]">
          <Ig.heart c={p.liked ? t.like : t.text} filled={p.liked} s={26} />
          {p.likes !== '0' && formatCount(p.likes)}
        </span>
        <span className="flex items-center gap-[7px]">
          <Ig.comment c={t.text} s={26} />
          {comments && formatCount(comments)}
        </span>
        <span className="flex items-center gap-[7px]">
          <Ig.repost c={t.text} s={26} />
          {p.reposts && formatCount(p.reposts)}
        </span>
        <span className="flex items-center gap-[7px]">
          <Ig.share c={t.text} s={25} />
          {p.shares && formatCount(p.shares)}
        </span>
        <span className="flex-1" />
        <Ig.bookmark c={t.text} filled={p.saved} s={26} />
      </div>
      <div className="px-[12px] text-[15px] leading-[19px]">
        {likedBy && (
          <div className="mb-[3px] flex items-center gap-[8px]">
            <span className="flex">
              {[likedBy, ...others].map((u, i) => (
                <span key={u.id} className="rounded-full" style={{ marginLeft: i ? -7 : 0, boxShadow: `0 0 0 1.5px ${t.bg}`, zIndex: 3 - i }}><IgAvatar user={u} size={20} /></span>
              ))}
            </span>
            <span>Liked by <b className="font-semibold">{likedBy.username}</b> and <b className="font-semibold">others</b></span>
          </div>
        )}
        {p.caption && (
          <div className="whitespace-pre-wrap">
            <b className="mr-[5px] font-semibold">{author.username}</b>
            <RichCaption text={p.caption} t={t} />
          </div>
        )}
        {first && (
          <div className="mt-[1px] flex items-start gap-[8px]">
            <div className="min-w-0 flex-1">
              <b className="mr-[5px] font-semibold">{people.user(first.authorId).username}</b>
              <RichCaption text={first.text} t={t} />
            </div>
            <span className="pt-[2px]"><Ig.heart c={first.liked ? t.like : t.sub} filled={first.liked} s={15} /></span>
          </div>
        )}
        <div className="mt-[3px] text-[13px]" style={{ color: t.sub }}>
          {p.time}
          {p.seeTranslation && <> · <span className="font-semibold" style={{ color: t.dark ? '#d7dade' : '#262626' }}>See translation</span></>}
        </div>
      </div>
    </>
  )
}

/** The single-post page ("Posts" with the username under it). */
export function PostView({ p, people, t, width }: { p: IgPost; people: People; t: IgTheme; width: number }) {
  const author = people.user(p.authorId)
  return (
    <>
      <div className="absolute inset-x-0 top-[44px] z-10 flex h-[53px] items-center border-b px-[22px]" style={{ background: t.bg, borderColor: t.line }}>
        <Ig.back c={t.text} s={26} />
        <span className="flex flex-1 flex-col items-center leading-[17px]">
          <span className="text-[17px] font-bold">Posts</span>
          <span className="text-[13px]" style={{ color: t.sub }}>{author.username}</span>
        </span>
        <span className="w-[26px]" />
      </div>
      <div className="absolute inset-x-0 bottom-0 top-[97px] overflow-hidden">
        <PostCard p={p} people={people} t={t} width={width} />
      </div>
    </>
  )
}

function CommentRow({ c, p, people, t, reply }: { c: IgComment; p: IgPost; people: People; t: IgTheme; reply?: boolean }) {
  const u = people.user(c.authorId)
  const author = people.user(p.authorId)
  return (
    <div className={`flex gap-[12px] py-[9px] ${reply ? 'pl-[58px]' : 'pl-[14px]'} pr-[14px]`}>
      <IgAvatar user={u} size={reply ? 26 : 36} />
      <div className="min-w-0 flex-1 text-[14.5px] leading-[19px]">
        <div className="flex items-center gap-[6px] text-[13px]">
          <Username user={u} className="font-semibold" badge={11} />
          {c.authorId === p.authorId && <span style={{ color: t.sub }}>· Author</span>}
          <span style={{ color: t.sub }}>{c.time}</span>
        </div>
        <div className="whitespace-pre-wrap"><RichCaption text={c.text} t={t} /></div>
        <div className="mt-[5px] flex items-center gap-[14px] text-[12.5px] font-semibold" style={{ color: t.sub }}>
          <span>Reply</span>
          {c.likedByAuthor && (
            <span className="flex items-center gap-[4px] font-normal">
              <span className="relative">
                <IgAvatar user={author} size={14} />
                <span className="absolute -bottom-[3px] -right-[4px]"><Ig.heart c={t.like} s={9} filled /></span>
              </span>
              by author
            </span>
          )}
        </div>
      </div>
      <div className="flex w-[22px] flex-col items-center pt-[8px]">
        <Ig.heart c={c.liked ? t.like : t.sub} s={15} filled={c.liked} />
        {c.likes > 0 && <span className="text-[11px]" style={{ color: t.sub }}>{c.likes}</span>}
      </div>
    </div>
  )
}

/** The comments sheet open over the post. */
export function CommentsView({ p, people, t, width, height }: { p: IgPost; people: People; t: IgTheme; width: number; height: number }) {
  const viewer = people.user(p.viewerId)
  const author = people.user(p.authorId)
  const top = p.comments.filter((c) => !c.replyToId || !p.comments.some((x) => x.id === c.replyToId))
  return (
    <>
      <PostView p={p} people={people} t={t} width={width} />
      <div className="absolute inset-0 z-20 bg-black/50" />
      <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-[18px]" style={{ top: Math.round(height * 0.13), background: t.sheet }}>
        <div className="mx-auto mt-[8px] h-[4px] w-[38px] rounded-full" style={{ background: t.sub, opacity: 0.6 }} />
        <div className="py-[12px] text-center text-[16px] font-bold">Comments</div>
        <div className="min-h-0 flex-1 overflow-hidden">
          {top.map((c) => (
            <div key={c.id}>
              <CommentRow c={c} p={p} people={people} t={t} />
              {p.comments.filter((r) => r.replyToId === c.id).map((r) => (
                <CommentRow key={r.id} c={r} p={p} people={people} t={t} reply />
              ))}
            </div>
          ))}
          {p.comments.length === 0 && (
            <div className="pt-[60px] text-center">
              <div className="text-[22px] font-bold">No comments yet</div>
              <div className="mt-[4px] text-[14px]" style={{ color: t.sub }}>Start the conversation.</div>
            </div>
          )}
        </div>
        <div className="border-t px-[12px] pb-[34px] pt-[8px]" style={{ borderColor: t.sheetLine, background: t.sheet }}>
          <div className="flex justify-around pb-[10px] text-[24px]">
            {['❤️', '🙌', '🔥', '👏', '😢', '😍', '😮', '😂'].map((e) => <span key={e}>{e}</span>)}
          </div>
          <div className="flex items-center gap-[10px]">
            <IgAvatar user={viewer} size={34} />
            <span className="flex h-[40px] flex-1 items-center rounded-full border px-[14px] text-[14px]" style={{ borderColor: t.sheetLine, color: t.sub }}>
              Add a comment for {author.username}...
            </span>
          </div>
        </div>
      </div>
    </>
  )
}
