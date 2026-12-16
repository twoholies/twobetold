import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, type TtInbox, type TtInboxRow } from '../../db/schema'
import { deleteTt, updateTt, updateTtScreen } from '../../db/tiktok'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, Toggle } from '../../ui/ios'
import { Sheet } from '../../ui/sheets'
import { ScreenSection } from '../../ui/ScreenSection'
import Avatar from '../../ui/Avatar'
import { Missing } from '../drafting/common'
import { IgAvatar } from '../instagram/common'
import { CharChips, ScreenPreview } from '../instagram/editor'
import { useTtPeople, type TtPeople } from './common'
import { InboxView } from './InboxScreen'
import { ttTheme } from './theme'

export default function InboxEditor() {
  const { id = '' } = useParams()
  const sc = useLiveQuery(() => db.ttInboxes.get(id).then((x) => x ?? null), [id])
  const people = useTtPeople(sc?.projectId)
  if (sc === null) return <Missing what="Inbox" />
  if (!sc || !people) return null
  return <Form sc={sc} people={people} />
}

const num = (v: string) => Math.max(0, Math.min(999, Number(v) || 0))

function SystemFields({ label, value, onChange }: { label: string; value: { text: string; badge: number }; onChange: (v: { text: string; badge: number }) => void }) {
  const [text, setText] = useDraft(value.text, (v) => onChange({ ...value, text: v }))
  return (
    <>
      <Field label={label} value={text} onChange={setText} />
      <Field label="Badge" value={value.badge ? String(value.badge) : ''} onChange={(v) => onChange({ ...value, badge: num(v) })} placeholder="none" inputMode="numeric" />
    </>
  )
}

function RowSheet({ sc, people, r, onClose }: { sc: TtInbox; people: TtPeople; r: TtInboxRow; onClose: () => void }) {
  const save = (c: Partial<TtInboxRow>) => updateTt('ttInboxes', sc.id, { rows: sc.rows.map((x) => (x.id === r.id ? { ...x, ...c } : x)) })
  const [name, setName] = useDraft(r.name, (v) => save({ name: v }))
  const [text, setText] = useDraft(r.text, (v) => save({ text: v }))
  const [time, setTime] = useDraft(r.time ?? '', (v) => save({ time: v.trim() || undefined }))
  return (
    <Sheet open onClose={onClose} title="Conversation">
      <div className="overflow-hidden rounded-[18px] bg-white [&>*+*]:border-t [&>*+*]:border-black/[0.08]">
        <CharChips people={people} value={r.characterId} none="Someone else" onChange={(v) => save({ characterId: v })} />
        <Field label="Name" value={name} onChange={setName} placeholder={r.characterId ? people.user(r.characterId).name : 'Name'} />
        <Field label="Message" value={text} onChange={setText} />
        <Field label="Time" value={time} onChange={setTime} placeholder="2h" />
        <Field label="Unread" value={r.unread ? String(r.unread) : ''} onChange={(v) => save({ unread: num(v) })} placeholder="0" inputMode="numeric" />
        <Row label="Online" right={<Toggle checked={r.online} onChange={(v) => save({ online: v })} />} />
      </div>
      <button type="button" onClick={() => { updateTt('ttInboxes', sc.id, { rows: [r, ...sc.rows.filter((x) => x.id !== r.id)] }); onClose() }} className="mt-2 min-h-[54px] w-full rounded-[18px] bg-white text-[17px] text-[var(--ui-ink)]">Move to Top</button>
      <button type="button" onClick={() => { updateTt('ttInboxes', sc.id, { rows: sc.rows.filter((x) => x.id !== r.id) }); onClose() }} className="mt-2 min-h-[54px] w-full rounded-[18px] bg-white text-[17px] text-[#ff3b30]">Delete</button>
    </Sheet>
  )
}

function Form({ sc, people }: { sc: TtInbox; people: TtPeople }) {
  const navigate = useNavigate()
  const t = ttTheme(sc.screen.darkMode)
  const set = (c: Partial<TtInbox>) => updateTt('ttInboxes', sc.id, c)
  const [editing, setEditing] = useState<string | null>(null)
  const row = sc.rows.find((r) => r.id === editing)
  const add = (characterId?: string) => {
    const r: TtInboxRow = { id: newId(), characterId, name: '', text: 'Sent a video', time: '1h', unread: 0, online: false }
    set({ rows: [...sc.rows, r] })
    setEditing(r.id)
  }
  return (
    <Page title="Inbox" back="/tiktok" backLabel="TikTok">
      <ScreenPreview font="var(--font-tt)" s={sc.screen} t={t} filename={`${people.user(sc.viewerId).username} tiktok inbox.png`}>
        {() => <InboxView sc={sc} people={people} t={t} />}
      </ScreenPreview>

      <Section header="Whose phone?"><CharChips people={people} value={sc.viewerId} onChange={(v) => v && set({ viewerId: v })} /></Section>

      <Section header="Notifications" footer="Badges are the red numbers on the right; leave empty for none.">
        <SystemFields label="New followers" value={sc.followers} onChange={(v) => set({ followers: v })} />
        <SystemFields label="Activity" value={sc.activity} onChange={(v) => set({ activity: v })} />
        <SystemFields label="System" value={sc.system} onChange={(v) => set({ system: v })} />
        <Field label="Inbox Tab" value={sc.tabBadge ? String(sc.tabBadge) : ''} onChange={(v) => set({ tabBadge: num(v) || undefined })} placeholder="badge" inputMode="numeric" />
      </Section>

      <Section header="Messages" footer="Tap a row to edit it.">
        {sc.rows.map((r) => {
          const u = r.characterId ? people.user(r.characterId) : undefined
          const name = r.name || u?.name || u?.username || 'Someone'
          return <Row key={r.id} icon={u ? <IgAvatar user={u} size={34} /> : <Avatar name={name} size={34} />} label={<span>{name}<span className="ml-2 text-[15px] text-black/40">{r.text}</span></span>} onClick={() => setEditing(r.id)} chevron />
        })}
        {people.chars.filter((c) => c.id !== sc.viewerId && !sc.rows.some((r) => r.characterId === c.id)).map((c) => (
          <Row key={c.id} label={`Add ${people.user(c.id).name || people.user(c.id).username}`} tone="action" onClick={() => add(c.id)} />
        ))}
        <Row label="Add Someone Else" tone="action" onClick={() => add()} />
      </Section>

      <ScreenSection s={sc.screen} onChange={(c) => updateTtScreen('ttInboxes', sc.id, c)} />

      <Section>
        <Row label="Delete Inbox" tone="danger" onClick={async () => { if (!confirm('Delete this inbox screen?')) return; await deleteTt('ttInboxes', sc.id); navigate('/tiktok', { replace: true }) }} />
      </Section>

      {row && <RowSheet key={row.id} sc={sc} people={people} r={row} onClose={() => setEditing(null)} />}
    </Page>
  )
}
