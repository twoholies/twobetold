import type { IgComment, IgPost } from '../../db/schema'
import { useAsset } from '../../lib/useAssetUrl'
import { Ig } from './icons'
import { IgAvatar, Photo, TabBar, Username, formatCount, type People } from './common'
import type { IgTheme } from './theme'

/** The first photo decides the height, between 1.91:1 and 4:5 like the app. */
function Carousel({ ids, t, width }: { ids: string[]; t: IgTheme; width: number }) {
  const first = useAsset(ids[0])
  const ratio = first ? Math.min(1.25, Math.max(1 / 1.91, first.height / first.width)) : 1.25
  return (
    <>
      <div className="relative" style={{ width, height: width * ratio }}>
        <Photo assetId={ids[0]} dark={t.dark} className="h-full w-full" />
        {ids.length > 1 && (
          <span className="absolute right-[12px] top-[12px] rounded-full bg-black/60 px-[9px] py-[3px] text-[12px] font-medium text-white">1/{ids.length}</span>
        )}
      </div>
      {ids.length > 1 && (
        <div className="flex justify-center gap-[4px] pt-[10px]">
          {ids.slice(0, 5).map((_, i) => (
            <span key={i} className="h-[6px] w-[6px] rounded-full" style={{ background: i === 0 ? t.blue : t.dark ? '#555' : '#c4c4c4' }} />
          ))}
        </div>
      )}
    </>
  )
}

/** Caption with the author's username in bold, and #tags / @mentions in the link color. */
export function RichCaption({ text, t }: { text: string; t: IgTheme }) {
  return (
    <>
      {text.split(/([#@][\p{L}\p{N}._]+)/u).map((part, i) =>
        /^[#@]/.test(part) ? <span key={i} style={{ color: t.link }}>{part}</span> : <span key={i}>{part}</span>,
      )}
    </>
  )
}

export function PostView({ p, people, t, width }: { p: IgPost; people: People; t: IgTheme; width: number }) {
  const author = people.user(p.authorId)
  const viewer = people.user(p.viewerId)
  const likedBy = p.likedById ? people.user(p.likedById) : undefined
  return (
    <>
      <div className="absolute inset-x-0 top-[50px] z-10 flex h-[44px] items-center px-[12px]" style={{ background: t.bg }}>
        <Ig.back c={t.text} s={26} />
        <span className="flex-1 text-center text-[17px] font-bold">Posts</span>
        <span className="w-[26px]" />
      </div>
      <div className="absolute inset-x-0 bottom-[80px] top-[94px] overflow-hidden">
        <div className="flex h-[54px] items-center gap-[10px] px-[12px]">
          <IgAvatar user={author} size={32} />
          <div className="min-w-0 flex-1 leading-[17px]">
            <Username user={author} className="text-[14px] font-semibold" badge={12} />
            {p.location && <div className="truncate text-[12px]">{p.location}</div>}
          </div>
          <Ig.more c={t.text} s={22} />
        </div>
        <div className="relative">
          <Carousel ids={p.assetIds} t={t} width={width} />
        </div>
        <div className="flex h-[46px] items-center gap-[16px] px-[12px] text-[14px] font-semibold">
          <span className="flex items-center gap-[6px]">
            <Ig.heart c={p.liked ? t.like : t.text} filled={p.liked} />
            {p.likes !== '0' && formatCount(p.likes)}
          </span>
          <span className="flex items-center gap-[6px]">
            <Ig.comment c={t.text} />
            {p.comments.length > 0 && p.comments.length}
          </span>
          <Ig.repost c={t.text} />
          <Ig.share c={t.text} />
          <span className="flex-1" />
          <Ig.bookmark c={t.text} filled={p.saved} />
        </div>
        <div className="px-[12px] text-[14px] leading-[18px]">
          {likedBy && (
            <div className="mb-[4px] flex items-center gap-[6px]">
              <IgAvatar user={likedBy} size={18} />
              <span>Liked by <b className="font-semibold">{likedBy.username}</b> and <b className="font-semibold">others</b></span>
            </div>
          )}
          {p.caption && (
            <div className="whitespace-pre-wrap">
              <b className="mr-[5px] font-semibold">{author.username}</b>
              <RichCaption text={p.caption} t={t} />
            </div>
          )}
          {p.comments.length > 1 && (
            <div className="mt-[4px]" style={{ color: t.sub }}>View all {p.comments.length} comments</div>
          )}
          {p.comments.length === 1 && (
            <div className="mt-[4px]">
              <b className="mr-[5px] font-semibold">{people.user(p.comments[0].authorId).username}</b>
              {p.comments[0].text}
            </div>
          )}
          <div className="mt-[4px] text-[12px]" style={{ color: t.sub }}>{p.time}</div>
        </div>
      </div>
      <TabBar t={t} me={viewer} />
    </>
  )
}

function CommentRow({ c, p, people, t, reply }: { c: IgComment; p: IgPost; people: People; t: IgTheme; reply?: boolean }) {
  const u = people.user(c.authorId)
  const author = people.user(p.authorId)
  return (
    <div className={`flex gap-[12px] py-[9px] ${reply ? 'pl-[56px]' : ''} pr-[14px] ${reply ? '' : 'pl-[14px]'}`}>
      <IgAvatar user={u} size={reply ? 26 : 34} />
      <div className="min-w-0 flex-1 text-[14px] leading-[18px]">
        <div className="flex items-center gap-[6px] text-[13px]">
          <Username user={u} className="font-semibold" badge={11} />
          {c.authorId === p.authorId && <span style={{ color: t.sub }}>· Author</span>}
          <span style={{ color: t.sub }}>{c.time}</span>
        </div>
        <div className="whitespace-pre-wrap"><RichCaption text={c.text} t={t} /></div>
        <div className="mt-[5px] flex items-center gap-[14px] text-[12px] font-semibold" style={{ color: t.sub }}>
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
      <div className="absolute inset-0 z-20 bg-black/45" />
      <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-[16px]" style={{ top: Math.round(height * 0.13), background: t.sheet }}>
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
