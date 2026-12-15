import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, type TtLive, type TtLiveComment } from '../../db/schema'
import { deleteTt, updateTt, updateTtScreen } from '../../db/tiktok'
import { saveImage } from '../../db/drafting'
import { pickFile } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, TextArea, Toggle } from '../../ui/ios'
import { ScreenSection } from '../../ui/ScreenSection'
import { DeleteButton, DragHandle, SortableList } from '../../ui/Sortable'
import Avatar from '../../ui/Avatar'
import { Missing } from '../drafting/common'
import { IgAvatar, Photo } from '../instagram/common'
import { CharChips, Choice, ScreenPreview, ask } from '../instagram/editor'
import { useTtPeople, type TtPeople } from './common'
import { LiveView } from './LiveScreen'
import { ttTheme } from './theme'

export default function TtLiveEditor() {
  const { id = '' } = useParams()
  const l = useLiveQuery(() => db.ttLives.get(id).then((x) => x ?? null), [id])
  const people = useTtPeople(l?.projectId)
  if (l === null) return <Missing what="Live" />
  if (!l || !people) return null
  return <Form l={l} people={people} />
}

const who = (people: TtPeople, c: TtLiveComment) => (c.authorId ? people.user(c.authorId).name || people.user(c.authorId).username : c.name || 'user')

function Form({ l, people }: { l: TtLive; people: TtPeople }) {
  const navigate = useNavigate()
  const t = ttTheme(true)
  const set = (c: Partial<TtLive>) => updateTt('ttLives', l.id, c)
  const [viewers, setViewers] = useDraft(l.viewers, (v) => set({ viewers: v.trim() || '0' }))
  const [likes, setLikes] = useDraft(l.likes, (v) => set({ likes: v.trim() || '0' }))
  const [picked, setAuthor] = useState<string | undefined | null>(null)
  const author = picked === null ? people.chars.find((c) => c.id !== l.authorId)?.id : picked
  const [kind, setKind] = useState<TtLiveComment['kind']>('comment')
  const [draft, setDraft] = useState('')

  const add = () => {
    if (kind === 'comment' && !draft.trim()) return
    let name: string | undefined
    if (!author) {
      const n = ask('Username')
      if (!n) return
      name = n
    }
    const text = kind === 'gift' ? draft.trim() || 'Rose 🌹' : kind === 'joined' ? '' : draft.trim()
    set({ comments: [...l.comments, { id: newId(), authorId: author, name, text, kind }] })
    setDraft('')
  }

  return (
    <Page title="LIVE" back="/tiktok" backLabel="TikTok">
      <ScreenPreview font="var(--font-tt)" s={l.screen} t={t} filename={`${people.user(l.authorId).username} tiktok live.png`} statusColor="#ffffff" homeColor="#ffffff">
        {() => <LiveView l={l} people={people} />}
      </ScreenPreview>

      <Section header="Who's live?"><CharChips people={people} value={l.authorId} onChange={(v) => v && set({ authorId: v })} /></Section>
      <Section header="Seen on whose phone?" footer="A viewer sees Follow, the gift box and the rose; the host sees invite and more.">
        <CharChips people={people} value={l.viewerId} onChange={(v) => v && set({ viewerId: v })} />
      </Section>

      <Section header="Camera">
        <Row
          icon={<Photo assetId={l.assetId} className="h-[44px] w-[30px] rounded-[6px]" />}
          label={l.assetId ? 'Change Photo' : 'Choose Photo'}
          tone="action"
          onClick={async () => { const f = await pickFile('image/*'); if (f) set({ assetId: await saveImage(f, l.assetId, 1600) }) }}
        />
        <Field label="Viewers" value={viewers} onChange={setViewers} placeholder="1.2K" />
        <Field label="Likes" value={likes} onChange={setLikes} placeholder="24.5K" />
        <Row label="Floating Hearts" right={<Toggle checked={l.hearts} onChange={(v) => set({ hearts: v })} />} />
      </Section>

      <Section header="Comments" footer="The latest 7 show. Gifts get a pink banner, e.g. “Rose 🌹 x5”. Drag ≡ to reorder.">
        <SortableList
          items={l.comments}
          onReorder={(ids) => set({ comments: ids.map((i) => l.comments.find((c) => c.id === i)!) })}
          render={(c, handle) => (
            <div className="flex items-center gap-3 border-b border-black/[0.08] bg-white py-2 pl-4 pr-2">
              <DeleteButton onClick={() => set({ comments: l.comments.filter((x) => x.id !== c.id) })} />
              {c.authorId ? <IgAvatar user={people.user(c.authorId)} size={28} /> : <Avatar name={who(people, c)} size={28} />}
              <button
                type="button"
                onClick={() => { const x = ask(c.kind === 'gift' ? 'Gift' : 'Comment', c.text); if (x !== null && (x || c.kind !== 'comment')) set({ comments: l.comments.map((y) => (y.id === c.id ? { ...y, text: x } : y)) }) }}
                className="min-w-0 flex-1 py-1 text-left text-[15px] leading-snug"
              >
                <span className="font-semibold">{who(people, c)}</span>{' '}
                {c.kind === 'joined' ? <span className="text-black/50">joined</span> : c.kind === 'gift' ? <span className="text-[#fe2c55]">sent {c.text}</span> : c.text}
              </button>
              <DragHandle {...handle} />
            </div>
          )}
        />
        <CharChips people={people} value={author} none="Someone else" onChange={setAuthor} />
        <Choice label="Type" value={kind} options={[['comment', 'Comment'], ['joined', 'Joined'], ['gift', 'Gift']] as const} onChange={setKind} />
        {kind !== 'joined' && <TextArea value={draft} onChange={setDraft} minRows={1} placeholder={kind === 'gift' ? 'Rose 🌹 x5' : 'New comment…'} />}
        <Row label="Add" tone="action" disabled={kind === 'comment' && !draft.trim()} onClick={add} />
      </Section>

      <ScreenSection s={l.screen} onChange={(c) => updateTtScreen('ttLives', l.id, c)} noDark footer="Used for the status bar and the screen size." />

      <Section>
        <Row label="Delete Live" tone="danger" onClick={async () => { if (!confirm('Delete this live?')) return; await deleteTt('ttLives', l.id); navigate('/tiktok', { replace: true }) }} />
      </Section>
    </Page>
  )
}
