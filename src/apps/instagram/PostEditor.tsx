import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type IgComment, type IgPost } from '../../db/schema'
import { deletePost, newComment, updateIgScreen, updatePost } from '../../db/instagram'
import { saveImage } from '../../db/drafting'
import { pickFiles } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, TextArea, Toggle } from '../../ui/ios'
import { ActionSheet } from '../../ui/sheets'
import { ScreenSection } from '../../ui/ScreenSection'
import { Missing } from '../drafting/common'
import { IgAvatar, Photo, usePeople, type People } from './common'
import { CharChips, ScreenPreview, ask } from './editor'
import { CommentsView, PostView } from './PostScreen'
import { igTheme } from './theme'

export default function PostEditor() {
  const { id = '' } = useParams()
  const p = useLiveQuery(() => db.igPosts.get(id).then((x) => x ?? null), [id])
  const people = usePeople(p?.projectId)
  if (p === null) return <Missing what="Post" />
  if (!p || !people) return null
  return <Form p={p} people={people} />
}

function Form({ p, people }: { p: IgPost; people: People }) {
  const navigate = useNavigate()
  const t = igTheme(p.screen.darkMode)
  const set = (c: Partial<IgPost>) => updatePost(p.id, c)
  const [caption, setCaption] = useDraft(p.caption, (v) => set({ caption: v }))
  const [song, setSong] = useDraft(p.music?.title ?? '', (v) => set({ music: v.trim() ? { title: v.trim(), artist: p.music?.artist ?? '' } : undefined }))
  const [artist, setArtist] = useDraft(p.music?.artist ?? '', (v) => p.music && set({ music: { ...p.music, artist: v.trim() } }))
  const [location, setLocation] = useDraft(p.location ?? '', (v) => set({ location: v.trim() || undefined }))
  const [likes, setLikes] = useDraft(p.likes, (v) => set({ likes: v.trim() || '0' }))
  const [time, setTime] = useDraft(p.time, (v) => set({ time: v }))
  const [commentCount, setCommentCount] = useDraft(p.commentCount ?? '', (v) => set({ commentCount: v.trim() || undefined }))
  const [reposts, setReposts] = useDraft(p.reposts ?? '', (v) => set({ reposts: v.trim() || undefined }))
  const [shares, setShares] = useDraft(p.shares ?? '', (v) => set({ shares: v.trim() || undefined }))
  const [commenter, setCommenter] = useState(p.viewerId)
  const [draft, setDraft] = useState('')
  const [replyTo, setReplyTo] = useState<IgComment | null>(null)
  const [menu, setMenu] = useState<IgComment | null>(null)
  const [photoMenu, setPhotoMenu] = useState<string | null>(null)
  const author = people.user(p.authorId)

  const setComments = (comments: IgComment[]) => set({ comments })
  const patchComment = (id: string, c: Partial<IgComment>) => setComments(p.comments.map((x) => (x.id === id ? { ...x, ...c } : x)))
  const addComment = () => {
    const text = draft.trim()
    if (!text) return
    const root = replyTo?.replyToId ?? replyTo?.id
    const c = newComment(commenter, text, root)
    // replies sit right after their thread
    if (root) {
      const lastInThread = p.comments.map((x, i) => (x.id === root || x.replyToId === root ? i : -1)).reduce((a, b) => Math.max(a, b), -1)
      const next = [...p.comments]
      next.splice(lastInThread + 1, 0, c)
      setComments(next)
    } else setComments([...p.comments, c])
    setDraft('')
    setReplyTo(null)
  }

  return (
    <Page title="Post" back="/instagram" backLabel="Instagram">
      <ScreenPreview s={p.screen} t={t} filename={`${author.username} post${p.showComments ? ' comments' : ''}.png`}>
        {({ w, h }) => (p.showComments ? <CommentsView p={p} people={people} t={t} width={w} height={h} /> : <PostView p={p} people={people} t={t} width={w} />)}
      </ScreenPreview>

      <Section>
        <Row label="Show Comments" right={<Toggle checked={p.showComments} onChange={(v) => set({ showComments: v })} />} />
      </Section>

      <Section header="Posted by"><CharChips people={people} value={p.authorId} onChange={(v) => v && set({ authorId: v })} /></Section>
      <Section header="Seen on whose phone?"><CharChips people={people} value={p.viewerId} onChange={(v) => v && set({ viewerId: v })} /></Section>

      <Section header="Photos" footer="The first photo sets the shape (between landscape and 3:4 portrait). More photos make a carousel.">
        {p.assetIds.length > 0 && (
          <div className="grid grid-cols-4 gap-1 p-2">
            {p.assetIds.map((a, i) => (
              <button key={a} type="button" aria-label={`Photo ${i + 1}`} onClick={() => setPhotoMenu(a)}>
                <Photo assetId={a} className="aspect-square w-full rounded-[6px]" />
              </button>
            ))}
          </div>
        )}
        <Row
          label="Add Photos"
          tone="action"
          onClick={async () => {
            const files = await pickFiles('image/*')
            if (!files.length) return
            const ids = await Promise.all(files.map((f) => saveImage(f, undefined, 1440)))
            set({ assetIds: [...p.assetIds, ...ids] })
          }}
        />
      </Section>

      <Section header="Post" footer="Song shows under the username like Instagram. If a location is also set, the song takes its place.">
        <TextArea label="Caption" value={caption} onChange={setCaption} minRows={2} placeholder="Write a caption… #tags and @mentions turn blue" />
        <Field label="Location" value={location} onChange={setLocation} placeholder="optional" />
        <Field label="Song" value={song} onChange={setSong} placeholder="optional" />
        {p.music && <Field label="Artist" value={artist} onChange={setArtist} />}
        <Field label="Time" value={time} onChange={setTime} placeholder="1 week ago" />
        <Row label="See translation" right={<Toggle checked={!!p.seeTranslation} onChange={(v) => set({ seeTranslation: v })} />} />
        <Row label="Liked" right={<Toggle checked={p.liked} onChange={(v) => set({ liked: v })} />} />
        <Row label="Saved" right={<Toggle checked={p.saved} onChange={(v) => set({ saved: v })} />} />
      </Section>

      <Section header="Counts" footer="Free text works, e.g. 551K or 3.464. Leave Comments empty to count the comments below; leave Reposts / Shares empty to hide the number.">
        <Field label="Likes" value={likes} onChange={setLikes} placeholder="0" />
        <Field label="Comments" value={commentCount} onChange={setCommentCount} placeholder={String(p.comments.length)} />
        <Field label="Reposts" value={reposts} onChange={setReposts} placeholder="none" />
        <Field label="Shares" value={shares} onChange={setShares} placeholder="none" />
      </Section>

      <Section header="“Liked by … and others”">
        <CharChips people={people} value={p.likedById} onChange={(v) => set({ likedById: v })} none="Hide" />
      </Section>

      <Section header={`Comments (${p.comments.length})`} footer="Tap a comment to edit it, like it, or reply.">
        {p.comments.map((c) => {
          const u = people.user(c.authorId)
          return (
            <Row
              key={c.id}
              icon={<span className={c.replyToId ? 'pl-6' : ''}><IgAvatar user={u} size={c.replyToId ? 24 : 30} /></span>}
              label={<span><b className="font-semibold">{u.username}</b> <span className="text-black/60">{c.text}</span></span>}
              detail={c.liked || c.likes ? `♥ ${c.likes}` : undefined}
              onClick={() => setMenu(c)}
            />
          )
        })}
        <CharChips people={people} value={commenter} onChange={(v) => v && setCommenter(v)} />
        {replyTo && (
          <div className="flex items-center gap-2 px-4 py-2 text-[14px] text-black/60">
            <span className="flex-1 truncate">Replying to {people.user(replyTo.authorId).username}</span>
            <button className="font-semibold text-[var(--ui-ink)]" onClick={() => setReplyTo(null)}>Cancel</button>
          </div>
        )}
        <div className="flex items-center gap-2 px-4 py-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) addComment() }}
            placeholder={`Comment as ${people.user(commenter).username}`}
            aria-label="New comment"
            className="min-w-0 flex-1 rounded-full bg-black/[0.05] px-4 py-2 text-[16px] outline-none"
          />
          <button type="button" onClick={addComment} disabled={!draft.trim()} className="font-semibold text-[var(--ui-ink)] disabled:opacity-40">Post</button>
        </div>
      </Section>

      <ScreenSection s={p.screen} onChange={(c) => updateIgScreen('igPosts', p.id, c)} />

      <Section>
        <Row label="Delete Post" tone="danger" onClick={async () => { if (!confirm('Delete this post?')) return; await deletePost(p.id); navigate('/instagram', { replace: true }) }} />
      </Section>

      <ActionSheet
        open={!!menu}
        onClose={() => setMenu(null)}
        title={menu ? `“${menu.text.slice(0, 50)}”` : undefined}
        actions={menu ? [
          { label: 'Reply', onClick: () => { setReplyTo(menu); setCommenter(p.authorId === menu.authorId ? p.viewerId : p.authorId) } },
          { label: 'Edit Text', onClick: () => { const v = ask('Comment', menu.text); if (v) patchComment(menu.id, { text: v }) } },
          { label: `Time (${menu.time})…`, onClick: () => { const v = ask('Time, e.g. 2h, 3d, 1w', menu.time); if (v) patchComment(menu.id, { time: v }) } },
          { label: `Likes (${menu.likes})…`, onClick: () => { const v = ask('Number of likes', String(menu.likes)); if (v !== null) patchComment(menu.id, { likes: Math.max(0, Number(v) || 0) }) } },
          { label: menu.liked ? 'Unlike (as viewer)' : 'Like (as viewer)', onClick: () => patchComment(menu.id, { liked: !menu.liked, likes: Math.max(0, menu.likes + (menu.liked ? -1 : 1)) }) },
          { label: menu.likedByAuthor ? 'Remove “Liked by author”' : 'Liked by author', onClick: () => patchComment(menu.id, { likedByAuthor: !menu.likedByAuthor }) },
          {
            label: 'Change Author…',
            onClick: () => {
              const names = people.chars.map((c) => people.user(c.id).username)
              const v = ask(`Username (${names.join(', ')})`, people.user(menu.authorId).username)
              const c = people.chars.find((x) => people.user(x.id).username === v)
              if (c) patchComment(menu.id, { authorId: c.id })
            },
          },
          { label: 'Delete', tone: 'danger', onClick: () => setComments(p.comments.filter((x) => x.id !== menu.id && x.replyToId !== menu.id)) },
        ] : []}
      />
      <ActionSheet
        open={!!photoMenu}
        onClose={() => setPhotoMenu(null)}
        actions={photoMenu ? [
          { label: 'Make First', onClick: () => set({ assetIds: [photoMenu, ...p.assetIds.filter((x) => x !== photoMenu)] }) },
          { label: 'Remove', tone: 'danger', onClick: async () => { await db.assets.delete(photoMenu); set({ assetIds: p.assetIds.filter((x) => x !== photoMenu) }) } },
        ] : []}
      />
    </Page>
  )
}
