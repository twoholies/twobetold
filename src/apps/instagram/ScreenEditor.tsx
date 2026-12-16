import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, type IgInboxRow, type IgScreen } from '../../db/schema'
import { deleteScreenIg, updateIgScreen, updateScreenIg } from '../../db/instagram'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, Toggle } from '../../ui/ios'
import { ActionSheet, Sheet } from '../../ui/sheets'
import { ScreenSection } from '../../ui/ScreenSection'
import { Missing } from '../drafting/common'
import { IgAvatar, Photo, usePeople, type People } from './common'
import { CharChips, ScreenPreview, ask } from './editor'
import { FeedView, InboxView } from './HomeScreens'
import { igTheme } from './theme'

export default function ScreenEditor() {
  const { id = '' } = useParams()
  const sc = useLiveQuery(() => db.igScreens.get(id).then((x) => x ?? null), [id])
  const people = usePeople(sc?.projectId)
  if (sc === null) return <Missing what="Screen" />
  if (!sc || !people) return null
  return <Form sc={sc} people={people} />
}

function Form({ sc, people }: { sc: IgScreen; people: People }) {
  const navigate = useNavigate()
  const t = igTheme(sc.screen.darkMode)
  const set = (c: Partial<IgScreen>) => updateScreenIg(sc.id, c)
  const posts = useLiveQuery(() => db.igPosts.where({ projectId: sc.projectId }).reverse().sortBy('updatedAt'), [sc.projectId]) ?? []
  const post = posts.find((p) => p.id === sc.postId)
  const [pickPost, setPickPost] = useState(false)
  const [rowId, setRowId] = useState<string | null>(null)
  const [myNote, setMyNote] = useDraft(sc.myNote ?? '', (v) => set({ myNote: v.trim() || undefined }))
  const feed = sc.kind === 'feed'
  const me = people.user(sc.viewerId)
  const row = sc.rows.find((r) => r.id === rowId)
  const patchRow = (id: string, c: Partial<IgInboxRow>) => set({ rows: sc.rows.map((r) => (r.id === id ? { ...r, ...c } : r)) })
  const addRow = (characterId?: string) => {
    const u = characterId ? people.user(characterId) : undefined
    const r: IgInboxRow = { id: newId(), characterId, name: u ? u.name || u.username : 'Friend', text: '1 new message', time: '1h', unread: true, ring: false, camera: true }
    set({ rows: [...sc.rows, r] })
  }
  const others = people.chars.filter((c) => c.id !== sc.viewerId)

  return (
    <Page title={feed ? 'Home Feed' : 'Inbox'} back="/instagram" backLabel="Instagram">
      <ScreenPreview s={sc.screen} t={t} filename={`${me.username} ${feed ? 'feed' : 'inbox'}.png`}>
        {({ w }) => (feed ? <FeedView sc={sc} post={post} people={people} t={t} width={w} /> : <InboxView sc={sc} people={people} t={t} />)}
      </ScreenPreview>

      <Section header="Whose phone?"><CharChips people={people} value={sc.viewerId} onChange={(v) => v && set({ viewerId: v })} /></Section>

      {feed ? (
        <>
          <Section header="Stories row" footer="Tap to show or hide each character's story after “Your story”.">
            {others.map((c) => {
              const u = people.user(c.id)
              const on = sc.storyIds.includes(c.id)
              return (
                <Row
                  key={c.id}
                  icon={<IgAvatar user={u} size={30} />}
                  label={u.username}
                  right={<Toggle checked={on} onChange={() => set({ storyIds: on ? sc.storyIds.filter((x) => x !== c.id) : [...sc.storyIds, c.id] })} />}
                />
              )
            })}
          </Section>
          <Section header="Post in the feed">
            <Row
              icon={<Photo assetId={post?.assetIds[0]} className="h-[40px] w-[40px] rounded-[8px]" />}
              label={post ? `${people.user(post.authorId).username}: ${post.caption || 'No caption'}` : 'Choose a post'}
              onClick={() => setPickPost(true)}
              chevron
            />
            <Row label="Activity dot on ♡" right={<Toggle checked={sc.activityDot} onChange={(v) => set({ activityDot: v })} />} />
          </Section>
        </>
      ) : (
        <>
          <Section header="Notes" footer="Short notes shown above the profile photos.">
            <Field label="Your note" value={myNote} onChange={setMyNote} placeholder="Note..." />
            {others.map((c) => {
              const u = people.user(c.id)
              const n = sc.notes.find((x) => x.characterId === c.id)
              return (
                <Row
                  key={c.id}
                  icon={<IgAvatar user={u} size={30} />}
                  label={u.username}
                  detail={n ? n.text : 'No note'}
                  onClick={() => {
                    const v = ask(`${u.username}'s note (empty to remove)`, n?.text ?? '')
                    if (v === null) return
                    const rest = sc.notes.filter((x) => x.characterId !== c.id)
                    set({ notes: v ? [...(n ? sc.notes.map((x) => (x.characterId === c.id ? { ...x, text: v } : x)) : [...rest, { characterId: c.id, text: v }])] : rest })
                  }}
                />
              )
            })}
          </Section>
          <Section header="Conversations" footer="Tap a row to edit it. Add characters or anyone else by name.">
            {sc.rows.map((r) => {
              const u = r.characterId ? people.user(r.characterId) : { id: r.id, username: r.name, name: r.name, verified: false }
              return <Row key={r.id} icon={<IgAvatar user={u} size={34} />} label={r.name} detail={r.text} onClick={() => setRowId(r.id)} chevron />
            })}
            {others.filter((c) => !sc.rows.some((r) => r.characterId === c.id)).map((c) => (
              <Row key={c.id} tone="action" label={`Add ${people.user(c.id).username}`} onClick={() => addRow(c.id)} />
            ))}
            <Row tone="action" label="Add Someone Else" onClick={() => addRow()} />
          </Section>
        </>
      )}

      <Section header="Tab bar">
        <div className="flex min-h-[50px] items-center gap-3 px-4">
          <span className="w-[104px] shrink-0 text-[17px]">DM Badge</span>
          <input
            type="number" inputMode="numeric" min={0} max={999} placeholder="none" aria-label="DM badge"
            value={sc.dmBadge || ''}
            onChange={(e) => set({ dmBadge: Math.max(0, Math.min(999, Number(e.target.value) || 0)) || undefined })}
            className="min-w-0 flex-1 bg-transparent text-right text-[17px] outline-none"
          />
        </div>
      </Section>

      <ScreenSection s={sc.screen} onChange={(c) => updateIgScreen('igScreens', sc.id, c)} />

      <Section>
        <Row label={`Delete ${feed ? 'Feed' : 'Inbox'}`} tone="danger" onClick={async () => { if (!confirm('Delete this screen?')) return; await deleteScreenIg(sc.id); navigate('/instagram', { replace: true }) }} />
      </Section>

      <ActionSheet
        open={pickPost}
        onClose={() => setPickPost(false)}
        title="Post in the feed"
        actions={posts.map((p) => ({
          label: `${people.user(p.authorId).username}: ${p.caption.slice(0, 40) || 'No caption'}`,
          icon: <Photo assetId={p.assetIds[0]} className="h-[34px] w-[34px] rounded-[6px]" />,
          selected: p.id === sc.postId,
          onClick: () => set({ postId: p.id }),
        }))}
      />

      {row && (
        <Sheet open onClose={() => setRowId(null)} title="Conversation">
          <RowForm key={row.id} row={row} people={people} onChange={(c) => patchRow(row.id, c)} />
          <div className="mt-3 overflow-hidden rounded-[18px] bg-white [&>*+*]:border-t [&>*+*]:border-black/[0.08]">
            <Row label="Move to Top" onClick={() => { set({ rows: [row, ...sc.rows.filter((r) => r.id !== row.id)] }); setRowId(null) }} />
            <Row label="Delete" tone="danger" onClick={() => { set({ rows: sc.rows.filter((r) => r.id !== row.id) }); setRowId(null) }} />
          </div>
          <button onClick={() => setRowId(null)} className="mt-3 h-[54px] w-full rounded-[18px] bg-white text-[17px] font-semibold text-[var(--ui-ink)]">Done</button>
        </Sheet>
      )}
    </Page>
  )
}

function RowForm({ row, people, onChange }: { row: IgInboxRow; people: People; onChange: (c: Partial<IgInboxRow>) => void }) {
  const [name, setName] = useDraft(row.name, (v) => onChange({ name: v }))
  const [text, setText] = useDraft(row.text, (v) => onChange({ text: v }))
  const [time, setTime] = useDraft(row.time ?? '', (v) => onChange({ time: v.trim() || undefined }))
  return (
    <div className="overflow-hidden rounded-[18px] bg-white [&>*+*]:border-t [&>*+*]:border-black/[0.08]">
      <CharChips people={people} value={row.characterId} onChange={(v) => onChange({ characterId: v })} none="No photo" />
      <Field label="Name" value={name} onChange={setName} />
      <Field label="Text" value={text} onChange={setText} placeholder="3 new messages" />
      <Field label="Time" value={time} onChange={setTime} placeholder="6d" />
      <Row label="Unread (bold + dot)" right={<Toggle checked={row.unread} onChange={(v) => onChange({ unread: v })} />} />
      <Row label="Story ring" right={<Toggle checked={row.ring} onChange={(v) => onChange({ ring: v })} />} />
      <Row label="Camera icon" right={<Toggle checked={row.camera} onChange={(v) => onChange({ camera: v })} />} />
    </div>
  )
}
