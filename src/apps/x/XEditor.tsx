import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, type XNotif, type XPerson, type XPost, type XScreen } from '../../db/schema'
import { deleteXScreen, ensureXProfile, newXPost, updateXScreen, updateXScreenSettings } from '../../db/x'
import { saveImage } from '../../db/drafting'
import { pickFile } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, TextArea, Toggle } from '../../ui/ios'
import { ScreenSection } from '../../ui/ScreenSection'
import { MiniPhone, PhonePreview } from '../../ui/PhonePreview'
import { ActionSheet } from '../../ui/sheets'
import Avatar from '../../ui/Avatar'
import { useShaped } from '../../ui/shape'
import { DEVICES } from '../messages/PhoneScreen'
import { Missing } from '../drafting/common'
import { Photo } from '../instagram/common'
import { Choice, ask } from '../instagram/editor'
import { useXPeople, type XPeople } from './common'
import { XScreenView } from './screens'

export const KINDS: [XScreen['kind'], string][] = [
  ['post', 'Post + replies'],
  ['profile', 'Profile'],
  ['notifications', 'Notifications'],
  ['compose', 'New post'],
  ['drawer', 'Side menu'],
]

/** Pick one character (avatar + @handle). */
export function XChips({ people, value, onChange, none }: { people: XPeople; value?: string; onChange: (id: string | undefined) => void; none?: string }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto px-4 py-3">
      {none && (
        <button type="button" onClick={() => onChange(undefined)} className={`shrink-0 rounded-full px-3 py-1.5 text-[14px] font-medium ${!value ? 'bg-[var(--ui-ink)] text-[var(--ui-on-ink)]' : 'bg-black/[0.06]'}`}>{none}</button>
      )}
      {people.chars.map((c) => {
        const u = people.user(c.id)
        const on = value === c.id
        return (
          <button key={c.id} type="button" aria-pressed={on} aria-label={`Choose ${u.handle}`} onClick={() => onChange(c.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[14px] font-medium ${on ? 'bg-[var(--ui-ink)] text-[var(--ui-on-ink)]' : 'bg-black/[0.06]'}`}>
            <Avatar assetId={u.avatarAssetId} name={u.name || u.handle} size={26} />@{u.handle}
          </button>
        )
      })}
    </div>
  )
}

const photo = async (previous?: string, max = 1600) => {
  const f = await pickFile('image/*')
  return f ? saveImage(f, previous, max) : null
}

/** A character, or someone else typed in. */
function PersonSheet({ people, open, onClose, onPick }: { people: XPeople; open: boolean; onClose: () => void; onPick: (p: XPerson) => void }) {
  return (
    <ActionSheet open={open} onClose={onClose} title="Who?" actions={[
      ...people.chars.map((c) => {
        const u = people.user(c.id)
        return { label: `@${u.handle}`, icon: <Avatar assetId={u.avatarAssetId} name={u.name || u.handle} size={28} />, onClick: () => onPick({ authorId: c.id }) }
      }),
      {
        label: 'Someone else…',
        onClick: async () => {
          const name = ask('Display name')
          if (name === null) return
          const handle = ask('@handle (without @)', name.toLowerCase().replace(/\s+/g, ''))
          if (!handle) return
          const verified = confirm('Verified (blue check)?')
          const id = confirm('Add a photo for them?') ? await photo(undefined, 400) : null
          onPick({ name, handle: handle.replace(/^@/, ''), verified, avatarAssetId: id ?? undefined })
        },
      },
    ]} />
  )
}

const whoLabel = (people: XPeople, p: XPerson) => { const u = people.who(p); return u.name ? `${u.name} @${u.handle}` : `@${u.handle}` }

function Photos({ ids, onChange, max = 4, title = 'Photos' }: { ids: string[]; onChange: (ids: string[]) => void; max?: number; title?: string }) {
  return (
    <>
      {ids.map((id, i) => (
        <Row key={id} icon={<Photo assetId={id} className="h-[40px] w-[40px] rounded-[6px]" />} label={`${title} ${i + 1}`} detail="Remove" onClick={async () => { await db.assets.delete(id); onChange(ids.filter((x) => x !== id)) }} />
      ))}
      {ids.length < max && <Row label={`Add ${title === 'Photos' ? 'Photo' : title}`} tone="action" onClick={async () => { const id = await photo(); if (id) onChange([...ids, id]) }} />}
    </>
  )
}

/** Every field of one post. */
function PostFields({ p, onChange, people, big }: { p: XPost; onChange: (p: XPost) => void; people: XPeople; big?: boolean }) {
  const set = (c: Partial<XPost>) => onChange({ ...p, ...c })
  const [text, setText] = useDraft(p.text, (v) => set({ text: v }))
  const [time, setTime] = useDraft(p.time, (v) => set({ time: v }))
  const [date, setDate] = useDraft(p.date ?? '', (v) => set({ date: v }))
  const [views, setViews] = useDraft(p.views ?? '', (v) => set({ views: v }))
  const [replies, setReplies] = useDraft(p.replies ?? '', (v) => set({ replies: v }))
  const [reposts, setReposts] = useDraft(p.reposts ?? '', (v) => set({ reposts: v }))
  const [likes, setLikes] = useDraft(p.likes ?? '', (v) => set({ likes: v }))
  const [bookmarks, setBookmarks] = useDraft(p.bookmarks ?? '', (v) => set({ bookmarks: v }))
  const q = p.quote
  const setQ = (c: Partial<NonNullable<XPost['quote']>>) => q && set({ quote: { ...q, ...c } })
  const [qText, setQText] = useDraft(q?.text ?? '', (v) => setQ({ text: v }))
  const [qTime, setQTime] = useDraft(q?.time ?? '', (v) => setQ({ time: v }))
  const [who, setWho] = useState<'post' | 'quote' | null>(null)
  return (
    <>
      <Section header="Post" footer="@names, #tags and links turn blue.">
        <Row icon={<Avatar assetId={people.who(p.who).avatarAssetId} name={people.who(p.who).name || people.who(p.who).handle} size={30} />} label={whoLabel(people, p.who)} detail="Change" onClick={() => setWho('post')} />
        <TextArea value={text} onChange={setText} placeholder="What’s happening?" />
        {big && <Row label="Show translation" right={<Toggle checked={!!p.translation} onChange={(v) => set({ translation: v })} />} />}
        {!big && <Row label="Pinned" right={<Toggle checked={!!p.pinned} onChange={(v) => set({ pinned: v })} />} />}
      </Section>
      <Section header="Photos" footer="2 or more photos show as a row you’d swipe."><Photos ids={p.assetIds} onChange={(ids) => set({ assetIds: ids })} /></Section>
      <Section header="Quoted post">
        {q ? (
          <>
            <Row label={whoLabel(people, q.who)} detail="Change" onClick={() => setWho('quote')} />
            <Field label="Text" value={qText} onChange={setQText} placeholder="optional" />
            <Field label="Time" value={qTime} onChange={setQTime} placeholder="16h" />
            <Photos ids={q.assetIds} onChange={(ids) => setQ({ assetIds: ids })} />
            <Row label="Remove Quote" tone="danger" onClick={async () => { await db.assets.bulkDelete(q.assetIds); set({ quote: undefined }) }} />
          </>
        ) : <Row label="Add Quoted Post" tone="action" onClick={() => set({ quote: { who: { authorId: people.chars.find((c) => c.id !== p.who.authorId)?.id }, text: '', time: '16h', assetIds: [] } })} />}
      </Section>
      <Section header="Numbers" footer="Leave empty to show only the icon.">
        <Field label="Time" value={time} onChange={setTime} placeholder={big ? '13.52' : '8h'} />
        {big && <Field label="Date" value={date} onChange={setDate} placeholder="16/12/26" />}
        {big && <Field label="Views" value={views} onChange={setViews} placeholder="35K" />}
        <Field label="Replies" value={replies} onChange={setReplies} />
        <Field label="Reposts" value={reposts} onChange={setReposts} />
        <Field label="Likes" value={likes} onChange={setLikes} />
        <Field label="Bookmarks" value={bookmarks} onChange={setBookmarks} />
        <Row label="Liked" right={<Toggle checked={!!p.liked} onChange={(v) => set({ liked: v })} />} />
        <Row label="Reposted" right={<Toggle checked={!!p.reposted} onChange={(v) => set({ reposted: v })} />} />
        <Row label="Bookmarked" right={<Toggle checked={!!p.bookmarked} onChange={(v) => set({ bookmarked: v })} />} />
      </Section>
      <PersonSheet people={people} open={!!who} onClose={() => setWho(null)} onPick={(x) => (who === 'quote' ? setQ({ who: x }) : set({ who: x }))} />
    </>
  )
}

/** A list of posts (replies, profile timeline): tap one to edit it below. */
function PostList({ title, posts, onChange, people, defaultWho, footer }: { title: string; posts: XPost[]; onChange: (p: XPost[]) => void; people: XPeople; defaultWho: () => XPerson; footer?: string }) {
  const [sel, setSel] = useState<string | null>(null)
  const [menu, setMenu] = useState<string | null>(null)
  const cur = posts.find((p) => p.id === sel)
  const move = (id: string, d: number) => {
    const xs = [...posts]; const i = xs.findIndex((x) => x.id === id); const j = i + d
    if (j < 0 || j >= xs.length) return
    ;[xs[i], xs[j]] = [xs[j], xs[i]]; onChange(xs)
  }
  return (
    <>
      <Section header={`${title} (${posts.length})`} footer={footer}>
        {posts.map((p) => {
          const u = people.who(p.who)
          return (
            <Row key={p.id} icon={<Avatar assetId={u.avatarAssetId} name={u.name || u.handle} size={30} />}
              label={<span><b className="font-semibold">@{u.handle}</b> <span className="text-black/60">{p.text.slice(0, 40) || (p.assetIds.length ? '📷' : '…')}</span></span>}
              detail={sel === p.id ? 'Editing' : p.time} onClick={() => setMenu(p.id)} />
          )
        })}
        <Row label={`Add ${title === 'Replies' ? 'Reply' : 'Post'}`} tone="action" onClick={() => { const p = newXPost('', { who: defaultWho(), time: '1h' }); onChange([...posts, p]); setSel(p.id) }} />
      </Section>
      {cur && <PostFields key={cur.id} p={cur} people={people} onChange={(np) => onChange(posts.map((x) => (x.id === np.id ? np : x)))} />}
      <ActionSheet open={!!menu} onClose={() => setMenu(null)} actions={menu ? [
        { label: 'Edit', onClick: () => setSel(menu) },
        { label: 'Move Up', onClick: () => move(menu, -1) },
        { label: 'Move Down', onClick: () => move(menu, 1) },
        { label: 'Delete', tone: 'danger' as const, onClick: () => { onChange(posts.filter((x) => x.id !== menu)); if (sel === menu) setSel(null) } },
      ] : []} />
    </>
  )
}

const NOTIF_TYPES: [XNotif['type'], string, string][] = [
  ['like', 'Like', 'liked your post'],
  ['repost', 'Repost', 'reposted your post'],
  ['follow', 'Follow', 'followed you'],
  ['reply', 'Reply', 'replied to your post'],
]

function NotifList({ s, people }: { s: XScreen; people: XPeople }) {
  const list = s.notifs ?? []
  const setList = (notifs: XNotif[]) => updateXScreen(s.id, { notifs })
  const patch = (id: string, c: Partial<XNotif>) => setList(list.map((n) => (n.id === id ? { ...n, ...c } : n)))
  const [menu, setMenu] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [addPerson, setAddPerson] = useState<string | null>(null)
  const n = list.find((x) => x.id === menu)
  const move = (id: string, d: number) => {
    const xs = [...list]; const i = xs.findIndex((x) => x.id === id); const j = i + d
    if (j < 0 || j >= xs.length) return
    ;[xs[i], xs[j]] = [xs[j], xs[i]]; setList(xs)
  }
  return (
    <>
      <Section header="Tab"><Choice label="Selected" value={s.tab ?? 'all'} options={[['all', 'All'], ['priority', 'Priority'], ['mentions', 'Mentions']] as const} onChange={(v) => updateXScreen(s.id, { tab: v })} /></Section>
      <Section header={`Notifications (${list.length})`} footer="Tap one to add people, change the text, the post snippet or the photo on the right.">
        {list.map((x) => {
          const first = x.people[0] ? people.who(x.people[0]) : undefined
          return (
            <Row key={x.id} icon={<span className="text-[20px]">{x.type === 'like' ? '❤️' : x.type === 'repost' ? '🔁' : x.type === 'follow' ? '👤' : '💬'}</span>}
              label={<span><b className="font-semibold">{first?.name || first?.handle || '—'}</b>{x.people.length > 1 && ` +${x.people.length - 1}`}{x.others && ` and ${x.others} others`} <span className="text-black/60">{x.action}</span></span>}
              detail={x.time} onClick={() => setMenu(x.id)} />
          )
        })}
        <Row label="Add Notification" tone="action" onClick={() => setAdding(true)} />
      </Section>
      <ActionSheet open={adding} onClose={() => setAdding(false)} title="Type" actions={NOTIF_TYPES.map(([type, label, action]) => ({
        label, onClick: () => { const id = newId(); setList([...list, { id, type, people: [], action, time: '1m' }]); setAddPerson(id) },
      }))} />
      <PersonSheet people={people} open={!!addPerson} onClose={() => setAddPerson(null)} onPick={(p) => { const x = list.find((y) => y.id === addPerson); if (x) patch(x.id, { people: [...x.people, p] }) }} />
      <ActionSheet open={!!n} onClose={() => setMenu(null)} title={n?.action} actions={n ? [
        { label: `Add Person (${n.people.length})`, onClick: () => setAddPerson(n.id) },
        ...(n.people.length ? [{ label: 'Remove Last Person', onClick: () => patch(n.id, { people: n.people.slice(0, -1) }) }] : []),
        { label: `“and … others” (${n.others || 'none'})…`, onClick: () => { const v = ask('Number of others, e.g. 28 (empty = none)', n.others ?? ''); if (v !== null) patch(n.id, { others: v || undefined }) } },
        { label: 'Text…', onClick: () => { const v = ask('Text after the names', n.action); if (v) patch(n.id, { action: v }) } },
        { label: `Time (${n.time})…`, onClick: () => { const v = ask('Time, e.g. 1m, 3h', n.time); if (v !== null) patch(n.id, { time: v }) } },
        { label: 'Post Snippet…', onClick: () => { const v = ask('Gray text under it (empty = none)', n.snippet ?? ''); if (v !== null) patch(n.id, { snippet: v || undefined }) } },
        { label: n.thumbAssetId ? 'Change Photo' : 'Add Photo on the Right', onClick: async () => { const id = await photo(n.thumbAssetId, 400); if (id) patch(n.id, { thumbAssetId: id }) } },
        ...(n.thumbAssetId ? [{ label: 'Remove Photo', onClick: async () => { await db.assets.delete(n.thumbAssetId!); patch(n.id, { thumbAssetId: undefined }) } }] : []),
        { label: 'Move Up', onClick: () => move(n.id, -1) },
        { label: 'Move Down', onClick: () => move(n.id, 1) },
        { label: 'Delete', tone: 'danger' as const, onClick: () => setList(list.filter((x) => x.id !== n.id)) },
      ] : []} />
    </>
  )
}

export default function XEditor() {
  const { id = '' } = useParams()
  const s = useLiveQuery(() => db.xScreens.get(id).then((x) => x ?? null), [id])
  if (s === null) return <Missing what="X screen" />
  if (!s) return null
  return <Form s={s} />
}

function Form({ s }: { s: XScreen }) {
  const navigate = useNavigate()
  const people = useXPeople(s.projectId)
  const set = (c: Partial<XScreen>) => updateXScreen(s.id, c)
  const [compose, setCompose] = useDraft(s.composeText ?? '', (v) => set({ composeText: v }))
  const [open, setOpen] = useState(false)
  const { w, h } = useShaped(DEVICES[s.screen.device ?? 'pro'])
  if (!people) return null
  const screen = <XScreenView s={s} />
  const title = KINDS.find(([k]) => k === s.kind)?.[1] ?? 'X'
  const owner = people.user(s.ownerId)
  const ensure = async (cid: string) => { const c = people.chars.find((x) => x.id === cid); if (c) await ensureXProfile(c) }

  return (
    <Page title="X" subtitle={`@${people.user(s.viewerId).handle} · ${title}`} back="/x" backLabel="X">
      <div className="mb-7">
        <MiniPhone w={w} h={h} onOpen={() => setOpen(true)}>{screen}</MiniPhone>
        {open && <PhonePreview w={w} h={h} filename={`${owner.handle} x ${s.kind}.png`} onClose={() => setOpen(false)}>{screen}</PhonePreview>}
      </div>

      <Section header="Whose phone" footer={s.kind === 'profile' ? 'Your own profile shows Edit Profile; someone else’s shows Follow.' : 'Their photo shows in the header or the reply bar.'}>
        <XChips people={people} value={s.viewerId} onChange={(v) => v && set({ viewerId: v })} />
      </Section>

      {s.kind === 'post' && s.post && (
        <>
          <Section header="Page">
            <Row label="“X.com” label" right={<Toggle checked={!!s.xcom} onChange={(v) => set({ xcom: v })} />} />
            <Row label="“View quotes”" right={<Toggle checked={!!s.viewQuotes} onChange={(v) => set({ viewQuotes: v })} />} />
          </Section>
          <PostFields p={s.post} people={people} big onChange={(post) => set({ post, ownerId: post.who.authorId ?? s.ownerId })} />
          <PostList title="Replies" posts={s.replies ?? []} people={people} onChange={(replies) => set({ replies })}
            defaultWho={() => ({ authorId: people.chars.find((c) => c.id !== s.post?.who.authorId)?.id ?? s.viewerId })} />
        </>
      )}

      {s.kind === 'profile' && (
        <>
          <Section header="Profile shown" footer="Name, bio, banner, numbers and the blue check are kept per character and shared by every X screen.">
            <XChips people={people} value={s.ownerId} onChange={async (v) => { if (v) { await ensure(v); set({ ownerId: v }) } }} />
            <Row label={`Edit @${owner.handle}’s X Profile`} to={`/x/profile/${s.ownerId}`} chevron />
          </Section>
          <PostList title="Posts" posts={s.posts ?? []} people={people} onChange={(posts) => set({ posts })} defaultWho={() => ({ authorId: s.ownerId })} footer="Tap a post to edit, move or delete it." />
        </>
      )}

      {s.kind === 'notifications' && <NotifList s={s} people={people} />}

      {s.kind === 'compose' && (
        <Section header="New post" footer="Empty shows the gray “What’s happening?” and a faded Post button.">
          <TextArea value={compose} onChange={setCompose} placeholder="What’s happening?" />
          <Photos ids={s.composeAssetIds ?? []} onChange={(ids) => set({ composeAssetIds: ids })} />
        </Section>
      )}

      {s.kind === 'drawer' && (
        <>
          <Section header="Other account" footer="The small photo at the top right of the menu.">
            <XChips people={people} value={s.otherAccountId} none="None" onChange={(v) => set({ otherAccountId: v })} />
          </Section>
          <Section><Row label={`Edit @${people.user(s.viewerId).handle}’s Following / Followers`} to={`/x/profile/${s.viewerId}`} chevron /></Section>
        </>
      )}

      <ScreenSection s={s.screen} onChange={(c) => updateXScreenSettings(s.id, c)} />

      <Section footer={<>Names and photos come from <Link to="/x" className="text-[var(--ui-ink)]">X › Names & Photos</Link>.</>}>
        <Row label="Delete" tone="danger" onClick={async () => { if (!confirm('Delete this screen?')) return; await deleteXScreen(s.id); navigate('/x', { replace: true }) }} />
      </Section>
    </Page>
  )
}
