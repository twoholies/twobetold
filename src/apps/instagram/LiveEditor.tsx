import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, type IgLive, type IgLiveComment } from '../../db/schema'
import { deleteLive, ensureProfile, updateIgScreen, updateLive, updateProfile } from '../../db/instagram'
import { saveImage } from '../../db/drafting'
import { pickFile } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, TextArea, Toggle } from '../../ui/ios'
import { Sheet } from '../../ui/sheets'
import { ScreenSection } from '../../ui/ScreenSection'
import { DeleteButton, DragHandle, SortableList } from '../../ui/Sortable'
import Avatar from '../../ui/Avatar'
import { Missing } from '../drafting/common'
import { IgAvatar, Photo, usePeople, type People } from './common'
import { CharChips, ScreenPreview, ask } from './editor'
import { LiveView } from './LiveScreen'
import { igTheme } from './theme'

export default function LiveEditor() {
  const { id = '' } = useParams()
  const l = useLiveQuery(() => db.igLives.get(id).then((x) => x ?? null), [id])
  const people = usePeople(l?.projectId)
  if (l === null) return <Missing what="Live" />
  if (!l || !people) return null
  return <Form l={l} people={people} />
}

const who = (people: People, c: IgLiveComment) => (c.authorId ? people.user(c.authorId).username : c.name?.trim() || 'someone')

function CommentSheet({ l, people, c, onClose }: { l: IgLive; people: People; c: IgLiveComment; onClose: () => void }) {
  const save = (x: Partial<IgLiveComment>) => updateLive(l.id, { comments: l.comments.map((y) => (y.id === c.id ? { ...y, ...x } : y)) })
  const [text, setText] = useDraft(c.text, (v) => save({ text: v }), 250)
  return (
    <Sheet open onClose={onClose} title="Comment">
      <div className="overflow-hidden rounded-[18px] bg-white [&>*+*]:border-t [&>*+*]:border-black/[0.08]">
        <CharChips
          people={people}
          value={c.authorId}
          none="Someone else"
          onChange={(v) => {
            if (v) return save({ authorId: v })
            const name = ask('Username', c.name ?? '')
            if (name) save({ authorId: undefined, name })
          }}
        />
        <Row label="Joined (no text)" right={<Toggle checked={!!c.joined} onChange={(v) => save({ joined: v })} />} />
        {!c.joined && <TextArea value={text} onChange={setText} minRows={2} placeholder="Comment…" />}
      </div>
      <button
        type="button"
        onClick={() => { updateLive(l.id, { comments: l.comments.filter((y) => y.id !== c.id) }); onClose() }}
        className="mt-2 min-h-[54px] w-full rounded-[18px] bg-white text-[17px] text-[#ff3b30]"
      >
        Delete Comment
      </button>
      <button type="button" onClick={onClose} className="mt-2 min-h-[54px] w-full rounded-[18px] bg-white text-[17px] font-semibold text-[var(--ui-ink)]">Done</button>
    </Sheet>
  )
}

function Form({ l, people }: { l: IgLive; people: People }) {
  const navigate = useNavigate()
  const t = igTheme(true)
  const set = (c: Partial<IgLive>) => updateLive(l.id, c)
  const host = people.user(l.authorId)
  const [viewers, setViewers] = useDraft(l.viewers, (v) => set({ viewers: v.trim() || '0' }))
  // null = not picked yet: default to the first character who isn't live (characters may load after mount)
  const [picked, setAuthor] = useState<string | undefined | null>(null)
  const author = picked === null ? people.chars.find((c) => c.id !== l.authorId)?.id : picked
  const [name, setName] = useState('')
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const editComment = l.comments.find((c) => c.id === editing)

  const photo = async (key: 'assetId' | 'guestAssetId') => {
    const f = await pickFile('image/*')
    if (f) set({ [key]: await saveImage(f, l[key], 1600) })
  }
  const add = (joined: boolean) => {
    const text = draft.trim()
    if (!joined && !text) return
    if (!author && !name.trim()) return alert('Pick who comments, or type a username.')
    const c: IgLiveComment = { id: newId(), authorId: author, name: author ? undefined : name.trim(), text: joined ? '' : text, joined: joined || undefined }
    set({ comments: [...l.comments, c] })
    if (!joined) setDraft('')
  }
  const setLiveRing = async (v: boolean) => {
    const c = await db.characters.get(l.authorId)
    if (c) await updateProfile(await ensureProfile(c), { live: v })
  }

  return (
    <Page title="Live" back="/instagram" backLabel="Instagram">
      <ScreenPreview s={l.screen} t={t} filename={`${host.username} live.png`} statusColor="#ffffff" homeColor="#ffffff">
        {({ h }) => <LiveView l={l} people={people} h={h} />}
      </ScreenPreview>

      <Section header="Who's live?" footer="LIVE Ring shows the pink ring and LIVE badge on their avatar in the home feed, inbox and profile.">
        <CharChips people={people} value={l.authorId} onChange={(v) => v && set({ authorId: v, guestId: l.guestId === v ? undefined : l.guestId })} />
        <Row label="LIVE Ring" right={<Toggle checked={!!host.profile?.live} onChange={setLiveRing} />} />
      </Section>
      <Section header="Seen on whose phone?" footer="The host sees Add a comment + invite; a viewer sees Comment + heart.">
        <CharChips people={people} value={l.viewerId} onChange={(v) => v && set({ viewerId: v })} />
      </Section>

      <Section header="Camera">
        <Row
          icon={<Photo assetId={l.assetId} className="h-[44px] w-[30px] rounded-[6px]" />}
          label={l.assetId ? 'Change Photo' : 'Choose Photo'}
          tone="action"
          onClick={() => photo('assetId')}
        />
        <Field label="Viewers" value={viewers} onChange={setViewers} placeholder="1,204" />
        <Row label="Floating Hearts" right={<Toggle checked={l.hearts} onChange={(v) => set({ hearts: v })} />} />
      </Section>

      <Section header="Live with" footer="Pick a guest to split the screen in two.">
        <CharChips people={{ ...people, chars: people.chars.filter((c) => c.id !== l.authorId) }} value={l.guestId} none="No guest" onChange={(v) => set({ guestId: v })} />
        {l.guestId && (
          <Row
            icon={<Photo assetId={l.guestAssetId} className="h-[44px] w-[30px] rounded-[6px]" />}
            label={l.guestAssetId ? "Change Guest's Photo" : "Choose Guest's Photo"}
            tone="action"
            onClick={() => photo('guestAssetId')}
          />
        )}
      </Section>

      <Section header="Comments" footer="The latest 6 show at the bottom left. Drag ≡ to reorder, tap one to edit.">
        <SortableList
          items={l.comments}
          onReorder={(ids) => set({ comments: ids.map((i) => l.comments.find((c) => c.id === i)!) })}
          render={(c, handle) => (
            <div className="flex items-center gap-3 border-b border-black/[0.08] bg-white py-2 pl-4 pr-2">
              <DeleteButton onClick={() => set({ comments: l.comments.filter((x) => x.id !== c.id) })} />
              {c.authorId ? <IgAvatar user={people.user(c.authorId)} size={28} /> : <Avatar name={who(people, c)} size={28} />}
              <button type="button" onClick={() => setEditing(c.id)} className="min-w-0 flex-1 py-1 text-left text-[15px] leading-snug">
                <span className="font-semibold">{who(people, c)}</span> {c.joined ? <span className="text-black/50">joined</span> : c.text}
              </button>
              <DragHandle {...handle} />
            </div>
          )}
        />
        <CharChips people={people} value={author} none="Someone else" onChange={setAuthor} />
        {!author && <Field label="Username" value={name} onChange={setName} placeholder="mia.lee" />}
        <TextArea value={draft} onChange={setDraft} minRows={1} placeholder="New comment…" />
        <Row label="Add Comment" tone="action" disabled={!draft.trim()} onClick={() => add(false)} />
        <Row label="Add “joined”" tone="action" onClick={() => add(true)} />
      </Section>

      <ScreenSection s={l.screen} onChange={(c) => updateIgScreen('igLives', l.id, c)} noDark footer="Lives are always dark. Used for the status bar and the screen size." />

      <Section>
        <Row label="Delete Live" tone="danger" onClick={async () => { if (!confirm('Delete this live?')) return; await deleteLive(l.id); navigate('/instagram', { replace: true }) }} />
      </Section>

      {editComment && <CommentSheet key={editComment.id} l={l} people={people} c={editComment} onClose={() => setEditing(null)} />}
    </Page>
  )
}
