import type { ReactNode } from 'react'
import type { XLivePost } from '../../../db/schema'
import { ago, clock, count, deleteLive, parseWhen, shortDate, toggleLive, updateLive, views } from '../../../db/xlive'
import { ask } from '../../instagram/editor'
import { toBlob } from 'html-to-image'
import { bestRatio, cleanName } from '../../../ui/PhonePreview'
import { saveFile } from '../../../lib/files'
import { NameLine, XAvatar, XMedia, XText } from '../common'
import { X } from '../icons'
import { useLive } from './ctx'

/** Counts and the viewer's own taps for a post. */
export function useStats(p: XLivePost) {
  const { posts, me } = useLive()
  const replies = posts.filter((x) => x.replyToId === p.id).length
  const quotes = posts.filter((x) => x.quoteId === p.id).length
  return {
    replies: replies ? String(replies) : '',
    reposts: count(p.baseReposts, p.repostedBy.length + quotes),
    likes: count(p.baseLikes, p.likedBy.length),
    bookmarks: p.bookmarkedBy.length ? String(p.bookmarkedBy.length) : '',
    liked: p.likedBy.includes(me),
    reposted: p.repostedBy.includes(me),
    bookmarked: p.bookmarkedBy.includes(me),
  }
}

/** Save one post (as it looks on screen) as a PNG. */
export async function savePostImage(id: string, bg: string, filename: string) {
  const el = document.querySelector<HTMLElement>(`[data-xpost="${id}"]`)
  if (!el) return
  const w = el.offsetWidth
  const h = el.offsetHeight
  const opts = { pixelRatio: bestRatio(w, h), width: w, height: h, backgroundColor: bg, cacheBust: false }
  await toBlob(el, opts)
  const blob = await toBlob(el, opts)
  if (blob) await saveFile(blob, cleanName(filename))
}

const tap = (f: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); f() }

/** Repost / Quote, then like etc. */
export function usePostActions(p: XLivePost) {
  const L = useLive()
  const repost = () => L.sheet(undefined, [
    { label: p.repostedBy.includes(L.me) ? 'Undo repost' : 'Repost', onClick: () => toggleLive(p.id, 'repostedBy', L.me) },
    { label: 'Quote', onClick: () => L.push({ k: 'compose', quote: p.id }) },
  ])
  const more = () => {
    const mine = p.authorId === L.me
    L.sheet('More', [
      ...(mine && !p.replyToId ? [{ label: p.pinned ? 'Unpin from profile' : 'Pin to your profile', onClick: () => updateLive(p.id, { pinned: !p.pinned }) }] : []),
      { label: `Change time (${ago(p.createdAt)})…`, onClick: () => { const v = ask('When? e.g. 5m, 2h, 3d, or 16/12/26 21.25', ''); const t = v ? parseWhen(v) : null; if (t) updateLive(p.id, { createdAt: t }) } },
      { label: 'Extra likes / reposts / views…', onClick: () => {
        const l = ask('Extra likes (e.g. 14K, empty = none)', p.baseLikes ?? ''); if (l === null) return
        const r = ask('Extra reposts (e.g. 1,8K)', p.baseReposts ?? ''); if (r === null) return
        const v = ask('Views (e.g. 35K, empty = automatic)', p.baseViews ?? ''); if (v === null) return
        updateLive(p.id, { baseLikes: l || undefined, baseReposts: r || undefined, baseViews: v || undefined })
      } },
      { label: 'Delete post', tone: 'danger', onClick: async () => { if (confirm('Delete this post?')) await deleteLive(p.id) } },
    ])
  }
  const changeAccount = () => L.sheet('Posted by', L.people.chars.map((c) => {
    const u = L.people.user(c.id)
    return { label: `@${u.handle}`, selected: c.id === p.authorId, icon: <XAvatar u={u} size={28} />, onClick: () => updateLive(p.id, { authorId: c.id }) }
  }))
  const save = () => savePostImage(p.id, L.t.bg, `${L.people.user(p.authorId).handle} post.png`)
  const share = () => L.sheet(undefined, [
    { label: 'Save image', onClick: save },
    { label: p.bookmarkedBy.includes(L.me) ? 'Remove from Bookmarks' : 'Bookmark', onClick: () => toggleLive(p.id, 'bookmarkedBy', L.me) },
  ])
  const menu = () => L.sheet(undefined, [
    { label: 'Edit post', onClick: () => L.push({ k: 'compose', edit: p.id }) },
    { label: 'Change account', onClick: changeAccount },
    { label: 'Repost / Quote', onClick: repost },
    { label: 'Save image', onClick: save },
    { label: 'More', onClick: more },
  ])
  return { repost, menu, share }
}

function Stat({ icon, n, color, onClick }: { icon: ReactNode; n?: string; color: string; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick ? tap(onClick) : undefined} className="flex items-center gap-[5px] text-[13.5px]" style={{ color }}>
      {icon}{n && <span>{n}</span>}
    </button>
  )
}

export function Actions({ p, size = 17, big }: { p: XLivePost; size?: number; big?: boolean }) {
  const L = useLive()
  const { t, me } = L
  const s = useStats(p)
  const { repost, share } = usePostActions(p)
  return (
    <div className={`flex items-center justify-between ${big ? 'px-[9px] text-[14.5px]' : 'pr-[2px]'}`}>
      <Stat icon={<X.reply c={t.sub} s={size} />} n={s.replies} color={t.sub} onClick={() => L.push({ k: 'compose', replyTo: p.id })} />
      <Stat icon={<X.repost c={s.reposted ? t.repost : t.sub} s={size} />} n={s.reposts} color={s.reposted ? t.repost : t.sub} onClick={repost} />
      <Stat icon={<X.like c={s.liked ? t.like : t.sub} s={size} filled={s.liked} />} n={s.likes} color={s.liked ? t.like : t.sub} onClick={() => toggleLive(p.id, 'likedBy', me)} />
      {big ? (
        <>
          <Stat icon={<X.bookmark c={s.bookmarked ? t.blue : t.sub} s={size} filled={s.bookmarked} />} n={s.bookmarks} color={s.bookmarked ? t.blue : t.sub} onClick={() => toggleLive(p.id, 'bookmarkedBy', me)} />
          <Stat icon={<X.share c={t.sub} s={size} />} color={t.sub} onClick={share} />
        </>
      ) : (
        <span className="flex items-center gap-[18px]">
          <Stat icon={<X.views c={t.sub} s={size} />} n={views(p)} color={t.sub} />
          <span className="flex items-center gap-[14px]">
            <Stat icon={<X.bookmark c={s.bookmarked ? t.blue : t.sub} s={size} filled={s.bookmarked} />} color={t.sub} onClick={() => toggleLive(p.id, 'bookmarkedBy', me)} />
            <Stat icon={<X.share c={t.sub} s={size} />} color={t.sub} onClick={share} />
          </span>
        </span>
      )}
    </div>
  )
}

/** A quoted post inside another one. */
export function LiveQuote({ id, width }: { id: string; width: number }) {
  const L = useLive()
  const q = L.byId.get(id)
  const { t } = L
  if (!q) return <div className="rounded-[14px] px-[13px] py-[12px] text-[14.5px]" style={{ border: `1px solid ${t.line}`, color: t.sub }}>This post is unavailable.</div>
  const u = L.people.user(q.authorId)
  return (
    <div role="button" onClick={tap(() => L.push({ k: 'post', id }))} className="overflow-hidden" style={{ width, border: `1px solid ${t.line}`, borderRadius: 14 }}>
      <div className="flex items-center gap-[5px] px-[13px] pt-[11px] text-[14.5px] leading-[18px]">
        <XAvatar u={u} size={17} />
        <NameLine u={u} t={t} size={14.5} className="max-w-[45%]" />
        <span className="truncate" style={{ color: t.sub }}>@{u.handle} · {ago(q.createdAt)}</span>
      </div>
      {q.text && <div className="px-[13px] pt-[5px] text-[14.5px] leading-[20px]"><XText text={q.text} t={t} /></div>}
      {q.assetIds.length > 0 ? <div className="px-[13px] pb-[13px] pt-[10px]"><XMedia ids={q.assetIds} t={t} width={width - 28} maxH={200} radius={9} /></div> : <div className="h-[11px]" />}
    </div>
  )
}

/** A post in a list (timeline, profile, replies). */
export function LivePostRow({ p, w, logo, by }: { p: XLivePost; w: number; logo?: boolean; by?: string }) {
  const L = useLive()
  const { t } = L
  const u = L.people.user(p.authorId)
  const parent = p.replyToId ? L.byId.get(p.replyToId) : undefined
  const { menu } = usePostActions(p)
  const inner = w - 62 - 9
  return (
    <div role="button" data-xpost={p.id} onClick={() => L.push({ k: 'post', id: p.id })} style={{ borderBottom: `0.5px solid ${t.line}` }}>
      {(p.pinned && logo) || by ? (
        <div className="flex items-center gap-[8px] pl-[34px] pt-[10px] text-[13.5px] font-bold" style={{ color: t.sub }}>
          {by ? <><X.repost c={t.sub} s={15} /> {by}</> : <><X.pin c={t.sub} s={14} /> Pinned</>}
        </div>
      ) : null}
      <div className={`flex pl-[8.5px] pr-[9px] ${(p.pinned && logo) || by ? 'pt-[4px]' : 'pt-[11px]'} pb-[11px]`}>
        <button type="button" className="h-fit shrink-0" onClick={tap(() => L.push({ k: 'profile', id: p.authorId }))}><XAvatar u={u} size={40} /></button>
        <div className="ml-[8.5px] min-w-0 flex-1">
          <div className="flex items-center gap-[4px] text-[15px] leading-[20px]">
            <NameLine u={u} t={t} size={15} className="max-w-[55%]" />
            <span className="min-w-0 truncate" style={{ color: t.sub }}>@{u.handle} · {ago(p.createdAt)}</span>
            <button type="button" className="ml-auto shrink-0 pl-2" onClick={tap(menu)}>{logo ? <X.logo c={t.text} s={18} /> : <X.dots c={t.sub} s={17} />}</button>
          </div>
          {parent && <div className="text-[15px] leading-[20px]" style={{ color: t.sub }}>Replying to <span style={{ color: t.blue }}>@{L.people.user(parent.authorId).handle}</span></div>}
          {p.text && <div className="mt-[1px] text-[15px] leading-[20px]"><XText text={p.text} t={t} /></div>}
          {p.assetIds.length > 0 && <div className="mt-[9px]"><XMedia ids={p.assetIds} t={t} width={inner} maxH={320} /></div>}
          {p.quoteId && <div className="mt-[9px]"><LiveQuote id={p.quoteId} width={inner} /></div>}
          <div className="mt-[10px]"><Actions p={p} /></div>
        </div>
      </div>
    </div>
  )
}

/** The post page body: the post big, then its replies. */
export function LivePostPage({ id, w }: { id: string; w: number }) {
  const L = useLive()
  const { t } = L
  const p = L.byId.get(id)
  if (!p) return <div className="px-4 pt-10 text-center text-[15px]" style={{ color: t.sub }}>This post was deleted.</div>
  const u = L.people.user(p.authorId)
  const parent = p.replyToId ? L.byId.get(p.replyToId) : undefined
  const replies = L.posts.filter((x) => x.replyToId === p.id).sort((a, b) => a.createdAt - b.createdAt)
  const { menu } = usePostActions(p)
  return (
    <div>
      {parent && <LivePostRow p={parent} w={w} />}
      <div data-xpost={p.id}>
      <div className="flex items-center px-[8.5px] pt-[12px]">
        <button type="button" onClick={() => L.push({ k: 'profile', id: p.authorId })}><XAvatar u={u} size={42} /></button>
        <div className="ml-[8.5px] min-w-0 flex-1 leading-[20px]">
          <div><NameLine u={u} t={t} /></div>
          <div className="truncate text-[15px]" style={{ color: t.sub }}>@{u.handle}</div>
        </div>
        <button type="button" onClick={menu} className="mr-[6px]"><X.dots c={t.sub} s={18} /></button>
      </div>
      {parent && <div className="px-[8.5px] pt-[10px] text-[15px]" style={{ color: t.sub }}>Replying to <span style={{ color: t.blue }}>@{L.people.user(parent.authorId).handle}</span></div>}
      {p.text && <div className="mt-[12px] px-[8.5px] text-[16.5px] leading-[22px]"><XText text={p.text} t={t} /></div>}
      {p.assetIds.length > 0 && <div className="mt-[14px] pl-[8.5px]"><XMedia ids={p.assetIds} t={t} width={w - 25} maxH={460} radius={8} /></div>}
      {p.quoteId && <div className="mt-[14px] px-[8.5px]"><LiveQuote id={p.quoteId} width={w - 17} /></div>}
      <div className="mt-[16px] px-[8.5px] text-[15px]" style={{ color: t.sub }}>
        {clock(p.createdAt)} · {shortDate(p.createdAt)} · <b className="font-bold" style={{ color: t.text }}>{views(p)}</b> Views
      </div>
      <div className="mt-[14px] pb-[14px]" style={{ borderBottom: `0.5px solid ${t.line}` }}><Actions p={p} size={20} big /></div>
      </div>
      {replies.length > 0 && (
        <div className="flex items-center justify-between px-[8.5px] py-[12px] text-[14.5px] font-bold" style={{ color: t.sub, borderBottom: `0.5px solid ${t.line}` }}>
          <span className="flex items-center gap-[3px]">Relevant <X.chevronDown c={t.sub} s={13} /></span>
        </div>
      )}
      {replies.map((r) => <LivePostRow key={r.id} p={r} w={w} />)}
      <div className="h-[140px]" />
    </div>
  )
}
