import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type TtComment, type TtVideo } from '../../db/schema'
import { deleteTt, newTtComment, updateTt, updateTtScreen } from '../../db/tiktok'
import { saveImage } from '../../db/drafting'
import { pickFile } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, TextArea, Toggle } from '../../ui/ios'
import { ActionSheet } from '../../ui/sheets'
import { ScreenSection } from '../../ui/ScreenSection'
import Avatar from '../../ui/Avatar'
import { Missing } from '../drafting/common'
import { IgAvatar, Photo } from '../instagram/common'
import { CharChips, Choice, ScreenPreview, ask } from '../instagram/editor'
import { useTtPeople, type TtPeople } from './common'
import { VideoView } from './VideoScreen'
import { ttTheme } from './theme'

export default function VideoEditor() {
  const { id = '' } = useParams()
  const v = useLiveQuery(() => db.ttVideos.get(id).then((x) => x ?? null), [id])
  const people = useTtPeople(v?.projectId)
  if (v === null) return <Missing what="Video" />
  if (!v || !people) return null
  return <Form v={v} people={people} />
}

const commenter = (people: TtPeople, c: TtComment) => (c.authorId ? people.user(c.authorId).name || people.user(c.authorId).username : c.name || 'user')

function Form({ v, people }: { v: TtVideo; people: TtPeople }) {
  const navigate = useNavigate()
  const t = ttTheme(true)
  const set = (c: Partial<TtVideo>) => updateTt('ttVideos', v.id, c)
  const [caption, setCaption] = useDraft(v.caption, (x) => set({ caption: x }))
  const [sound, setSound] = useDraft(v.sound, (x) => set({ sound: x }))
  const [time, setTime] = useDraft(v.time, (x) => set({ time: x }))
  const [likes, setLikes] = useDraft(v.likes, (x) => set({ likes: x.trim() || '0' }))
  const [comments, setComments] = useDraft(v.comments, (x) => set({ comments: x.trim() || '0' }))
  const [saves, setSaves] = useDraft(v.saves, (x) => set({ saves: x.trim() || '0' }))
  const [shares, setShares] = useDraft(v.shares, (x) => set({ shares: x.trim() || '0' }))
  const [author, setAuthor] = useState<string | undefined | null>(null)
  const [draft, setDraft] = useState('')
  const [replyTo, setReplyTo] = useState<string | undefined>()
  const [menu, setMenu] = useState<string | null>(null)
  const who = author === null ? people.chars.find((c) => c.id !== v.authorId)?.id : author
  const c = v.thread.find((x) => x.id === menu)
  const patch = (id: string, x: Partial<TtComment>) => set({ thread: v.thread.map((y) => (y.id === id ? { ...y, ...x } : y)) })
  const ordered = v.thread.filter((x) => !x.replyToId).flatMap((r) => [r, ...v.thread.filter((x) => x.replyToId === r.id)])

  const post = () => {
    if (!draft.trim()) return
    let name: string | undefined
    if (!who) {
      const n = ask('Commenter name')
      if (!n) return
      name = n
    }
    set({ thread: [...v.thread, newTtComment(who, draft.trim(), replyTo, name)] })
    setDraft('')
    setReplyTo(undefined)
  }

  return (
    <Page title="Video" back="/tiktok" backLabel="TikTok">
      <ScreenPreview font="var(--font-tt)" s={v.screen} t={t} filename={`${people.user(v.authorId).username} tiktok.png`} statusColor="#ffffff" homeColor={v.showComments ? '#000000' : '#ffffff'}>
        {({ h }) => <VideoView v={v} people={people} h={h} />}
      </ScreenPreview>

      <Section>
        <Row label="Show Comments" right={<Toggle checked={v.showComments} onChange={(x) => set({ showComments: x })} />} />
      </Section>
      <Section header="Posted by"><CharChips people={people} value={v.authorId} onChange={(x) => x && set({ authorId: x })} /></Section>
      <Section header="Seen on whose phone?" footer="Someone else sees the red + to follow under the avatar."><CharChips people={people} value={v.viewerId} onChange={(x) => x && set({ viewerId: x })} /></Section>

      <Section header="Video">
        <Row
          icon={<Photo assetId={v.assetId} className="h-[44px] w-[30px] rounded-[6px]" />}
          label={v.assetId ? 'Change Frame' : 'Choose Frame (photo)'}
          tone="action"
          onClick={async () => { const f = await pickFile('image/*'); if (f) set({ assetId: await saveImage(f, v.assetId, 1600) }) }}
        />
        <TextArea label="Caption" value={caption} onChange={setCaption} minRows={2} placeholder="Caption… #tags and @mentions are bold" />
        <Field label="Sound" value={sound} onChange={setSound} placeholder="original sound - name" />
        <Field label="Time" value={time} onChange={setTime} placeholder="1d ago" />
        <Choice label="Tab" value={v.tab} options={[['foryou', 'For You'], ['following', 'Following']] as const} onChange={(x) => set({ tab: x })} />
        <Row label="Liked" right={<Toggle checked={v.liked} onChange={(x) => set({ liked: x })} />} />
        <Row label="Saved" right={<Toggle checked={v.saved} onChange={(x) => set({ saved: x })} />} />
        <Row label="Following" right={<Toggle checked={v.following} onChange={(x) => set({ following: x })} />} />
      </Section>

      <Section header="Counts" footer="Free text, e.g. 1.2M or 3,464.">
        <Field label="Likes" value={likes} onChange={setLikes} />
        <Field label="Comments" value={comments} onChange={setComments} />
        <Field label="Saves" value={saves} onChange={setSaves} />
        <Field label="Shares" value={shares} onChange={setShares} />
      </Section>

      <Section header="Comments" footer="Tap a comment for reply, likes, “Liked by creator” and more. Comments by the poster get the Creator tag.">
        {ordered.map((x) => (
          <button key={x.id} type="button" onClick={() => setMenu(x.id)} className={`flex w-full items-start gap-3 border-b border-black/[0.08] py-2.5 pr-4 text-left ${x.replyToId ? 'pl-12' : 'pl-4'}`}>
            {x.authorId ? <IgAvatar user={people.user(x.authorId)} size={28} /> : <Avatar name={x.name || 'user'} size={28} />}
            <span className="min-w-0 flex-1 text-[15px] leading-snug"><span className="font-semibold">{commenter(people, x)}</span> {x.text}<span className="block text-[12px] text-black/40">{x.time} · {x.likes} likes{x.likedByCreator ? ' · liked by creator' : ''}</span></span>
          </button>
        ))}
        <CharChips people={people} value={who} none="Someone else" onChange={setAuthor} />
        {replyTo && <Row label={`Replying to ${commenter(people, v.thread.find((x) => x.id === replyTo)!)}`} detail="Cancel" onClick={() => setReplyTo(undefined)} />}
        <TextArea value={draft} onChange={setDraft} minRows={1} placeholder="New comment…" />
        <Row label="Post Comment" tone="action" disabled={!draft.trim()} onClick={post} />
        <Field label="Sheet Title" value={v.commentCount ?? ''} onChange={(x) => set({ commentCount: x.trim() || undefined })} placeholder={`${v.comments} comments`} />
      </Section>

      <ScreenSection s={v.screen} onChange={(x) => updateTtScreen('ttVideos', v.id, x)} noDark footer="Used for the status bar and the screen size." />

      <Section>
        <Row label="Delete Video" tone="danger" onClick={async () => { if (!confirm('Delete this video?')) return; await deleteTt('ttVideos', v.id); navigate('/tiktok', { replace: true }) }} />
      </Section>

      <ActionSheet
        open={!!c}
        onClose={() => setMenu(null)}
        title={c ? `${commenter(people, c)}: ${c.text}` : ''}
        actions={c ? [
          ...(c.replyToId ? [] : [{ label: 'Reply', onClick: () => setReplyTo(c.id) }]),
          { label: 'Edit Text', onClick: () => { const x = ask('Comment', c.text); if (x) patch(c.id, { text: x }) } },
          { label: `Time: ${c.time}`, onClick: () => { const x = ask('Time', c.time); if (x) patch(c.id, { time: x }) } },
          { label: `Likes: ${c.likes}`, onClick: () => { const x = ask('Likes', c.likes); if (x) patch(c.id, { likes: x }) } },
          { label: c.liked ? 'Unlike' : 'Like (red heart)', onClick: () => patch(c.id, { liked: !c.liked }) },
          { label: c.likedByCreator ? 'Remove “Liked by creator”' : 'Liked by creator', onClick: () => patch(c.id, { likedByCreator: !c.likedByCreator }) },
          { label: 'Delete', tone: 'danger', onClick: () => set({ thread: v.thread.filter((y) => y.id !== c.id && y.replyToId !== c.id) }) },
        ] : []}
      />
    </Page>
  )
}
