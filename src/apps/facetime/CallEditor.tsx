import { dialogueOf, dialoguesOf } from '../../db/dialogues'
import { asApp } from '../../lib/appIdentity'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, type Call, type CallLine, type Character } from '../../db/schema'
import { deleteCall, updateCall, updateCallScreen } from '../../db/facetime'
import { saveImage } from '../../db/drafting'
import { pickFile } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, TextArea, Toggle } from '../../ui/ios'
import { ActionSheet, Sheet } from '../../ui/sheets'
import { ScreenSection } from '../../ui/ScreenSection'
import { MiniPhone, PhonePreview } from '../../ui/PhonePreview'
import { DeleteButton, DragHandle, SortableList } from '../../ui/Sortable'
import { htmlToText } from '../../ui/RichText'
import Avatar from '../../ui/Avatar'
import { Missing, displayName } from '../drafting/common'
import { Choice } from '../instagram/editor'
import { CallPhone, callName, callSize } from './CallScreen'

export default function CallEditor() {
  const { id = '' } = useParams()
  const call = useLiveQuery(() => db.calls.get(id).then((x) => x ?? null), [id])
  const chars = useLiveQuery(async () => (call ? (await db.characters.where({ projectId: call.projectId }).sortBy('createdAt')).map((c) => asApp(c, 'facetime')) : undefined), [call?.projectId])
  if (call === null) return <Missing what="Call" />
  if (!call || !chars) return null
  return <Form call={call} chars={chars} />
}

function People({ chars, value, onChange, exclude }: { chars: Character[]; value?: string; onChange: (id: string) => void; exclude?: string }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto px-4 py-3">
      {chars.filter((c) => c.id !== exclude).map((c) => {
        const on = value === c.id
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            aria-label={`Choose ${displayName(c)}`}
            onClick={() => onChange(c.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[14px] font-medium ${on ? 'bg-[var(--ui-ink)] text-[var(--ui-on-ink)]' : 'bg-black/[0.06]'}`}
          >
            <Avatar assetId={c.avatarAssetId} name={displayName(c)} size={26} />
            {displayName(c)}
          </button>
        )
      })}
    </div>
  )
}

/** Two-way switch between the phone owner and the other character. */
function SpeakerSwitch({ call, chars, value, onChange }: { call: Call; chars: Character[]; value?: string; onChange: (id: string) => void }) {
  const ids = [call.ownerId, call.otherId].filter(Boolean) as string[]
  return (
    <div className="flex gap-1.5 px-4 pt-3">
      {ids.map((id) => {
        const c = chars.find((x) => x.id === id)
        const on = value === id
        return (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(id)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[14px] font-medium ${on ? 'bg-[var(--ui-ink)] text-[var(--ui-on-ink)]' : 'bg-black/[0.06]'}`}
          >
            <Avatar assetId={c?.avatarAssetId} name={displayName(c)} size={26} />
            <span className="truncate">{displayName(c)}{id === call.ownerId ? ' (phone)' : ''}</span>
          </button>
        )
      })}
    </div>
  )
}

function LineSheet({ call, chars, line, onClose }: { call: Call; chars: Character[]; line: CallLine; onClose: () => void }) {
  const save = (c: Partial<CallLine>) => updateCall(call.id, { lines: call.lines.map((l) => (l.id === line.id ? { ...l, ...c } : l)) })
  const [text, setText] = useDraft(line.text, (v) => save({ text: v }), 250)
  return (
    <Sheet open onClose={onClose} title="Subtitle">
      <div className="overflow-hidden rounded-[18px] bg-white pb-1">
        <SpeakerSwitch call={call} chars={chars} value={line.speakerId} onChange={(id) => save({ speakerId: id })} />
        <TextArea value={text} onChange={setText} minRows={2} placeholder="What they say…" />
      </div>
      <button
        type="button"
        onClick={() => { updateCall(call.id, { lines: call.lines.filter((l) => l.id !== line.id) }); onClose() }}
        className="mt-2 min-h-[54px] w-full rounded-[18px] bg-white text-[17px] text-[#ff3b30]"
      >
        Delete Line
      </button>
      <button type="button" onClick={onClose} className="mt-2 min-h-[54px] w-full rounded-[18px] bg-white text-[17px] font-semibold text-[var(--ui-ink)]">Done</button>
    </Sheet>
  )
}

function Form({ call, chars }: { call: Call; chars: Character[] }) {
  const navigate = useNavigate()
  const set = (c: Partial<Call>) => updateCall(call.id, c)
  const other = chars.find((c) => c.id === call.otherId)
  const owner = chars.find((c) => c.id === call.ownerId)
  const video = call.kind === 'video'
  const [open, setOpen] = useState(false)
  const [name, setName] = useDraft(call.name ?? '', (v) => set({ name: v.trim() || undefined }))
  const [status, setStatus] = useDraft(call.status, (v) => set({ status: v }))
  const [speaker, setSpeaker] = useState<string | undefined>(call.otherId ?? call.ownerId)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const chapters = useLiveQuery(() => db.chapters.where({ projectId: call.projectId }).sortBy('order'), [call.projectId]) ?? []
  const { w, h } = callSize(call)
  const screen = <CallPhone call={call} other={other} />
  const filename = `${callName(call, other)} ${video ? 'video' : 'voice'} call.png`

  const addLine = () => {
    const text = draft.trim()
    if (!text) return
    set({ lines: [...call.lines, { id: newId(), speakerId: speaker, text }] })
    setDraft('')
    // the next line is usually the other person's reply
    setSpeaker(speaker === call.ownerId ? call.otherId : call.ownerId)
  }
  const importChapter = async (chapterId: string, dialogueId: string) => {
    const rows = await db.dialogue.where('[chapterId+order]').between([chapterId, -Infinity], [chapterId, Infinity]).toArray()
    const both = new Set([call.ownerId, call.otherId])
    const lines = rows
      .filter((r) => dialogueOf(r) === dialogueId && both.has(r.characterId))
      .map((r) => ({ id: newId(), speakerId: r.characterId, text: htmlToText(r.html).trim() }))
      .filter((l) => l.text)
    if (!lines.length) return alert(`No dialogue lines by ${displayName(owner)} or ${displayName(other)} in that dialogue.`)
    set({ lines: [...call.lines, ...lines] })
  }
  const choose = async (key: 'remoteAssetId' | 'selfAssetId') => {
    const f = await pickFile('image/*')
    if (f) set({ [key]: await saveImage(f, call[key], 1600) })
  }
  const remove = async () => {
    if (!confirm('Delete this call?')) return
    await deleteCall(call.id)
    navigate('/facetime', { replace: true })
  }
  const editLine = call.lines.find((l) => l.id === editing)

  return (
    <Page title={callName(call, other)} subtitle={video ? 'Video Call' : 'Voice Call'} back="/facetime" backLabel="FaceTime">
      <div className="mb-7">
        <MiniPhone w={w} h={h} onOpen={() => setOpen(true)}>{screen}</MiniPhone>
        {open && <PhonePreview w={w} h={h} filename={filename} onClose={() => setOpen(false)}>{screen}</PhonePreview>}
      </div>

      <Section>
        <Choice label="Call" value={call.kind} options={[['voice', 'Voice'], ['video', 'Video']] as const} onChange={(v) => set({ kind: v, status: v === 'voice' ? '00:20' : 'FaceTime Video' })} />
      </Section>

      <Section header="Whose phone?">
        <People chars={chars} value={call.ownerId} onChange={(id) => set({ ownerId: id, otherId: id === call.otherId ? call.ownerId : call.otherId })} />
      </Section>
      <Section header="Talking with" footer="Shown at the top of the call with their photo. Name defaults to the contact name.">
        <People chars={chars} value={call.otherId} exclude={call.ownerId} onChange={(id) => set({ otherId: id })} />
        <Field label="Name" value={name} onChange={setName} placeholder={other?.contactName || other?.name || 'Name'} />
        <Field label={video ? 'Below Name' : 'Timer'} value={status} onChange={setStatus} placeholder={video ? 'FaceTime Video' : '00:20'} />
      </Section>

      {video && (
        <Section header="Cameras" footer="Their camera fills the screen; yours is the small window.">
          <Row label="Their Camera" detail={call.remoteAssetId ? 'Change' : 'Choose'} onClick={() => choose('remoteAssetId')} />
          {call.remoteAssetId && <Row label="Remove Their Camera" tone="danger" onClick={() => set({ remoteAssetId: undefined })} />}
          <Row label="Your Camera" detail={call.selfAssetId ? 'Change' : 'Choose'} onClick={() => choose('selfAssetId')} />
          {call.selfAssetId && <Row label="Remove Your Camera" tone="danger" onClick={() => set({ selfAssetId: undefined })} />}
        </Section>
      )}

      <Section header="Buttons" footer="On buttons are white.">
        <Row label="Speaker" right={<Toggle checked={call.speaker} onChange={(v) => set({ speaker: v })} />} />
        {video && <Row label="Camera" right={<Toggle checked={call.camera} onChange={(v) => set({ camera: v })} />} />}
        <Row label="Mute" right={<Toggle checked={call.mute} onChange={(v) => set({ mute: v })} />} />
      </Section>

      <Section
        header="Subtitles"
        footer={
          video
            ? 'Small subtitles at the bottom left: one person in white, the other in yellow. The latest lines show. Drag ≡ to reorder, tap a line to edit.'
            : "One person's lines are white and right-aligned; the other's are yellow and left-aligned. When there are more lines than fit, the latest ones show. Drag ≡ to reorder, tap a line to edit."
        }
      >
        <Choice
          label="White"
          value={call.bright}
          options={[['them', displayName(other)], ['me', displayName(owner)]] as const}
          onChange={(v) => set({ bright: v })}
        />
        <SortableList
          items={call.lines}
          onReorder={(ids) => set({ lines: ids.map((i) => call.lines.find((l) => l.id === i)!) })}
          render={(l, handle) => {
            const c = chars.find((x) => x.id === l.speakerId)
            return (
              <div className="flex items-center gap-3 border-t border-black/[0.08] bg-white py-2 pl-4 pr-2">
                <DeleteButton onClick={() => set({ lines: call.lines.filter((x) => x.id !== l.id) })} />
                <Avatar assetId={c?.avatarAssetId} name={displayName(c)} size={28} />
                <button type="button" onClick={() => setEditing(l.id)} className="min-w-0 flex-1 py-1 text-left text-[16px] leading-snug">
                  <span className="line-clamp-3 whitespace-pre-wrap">{l.text}</span>
                </button>
                <DragHandle {...handle} />
              </div>
            )
          }}
        />
        <div className="border-t border-black/[0.08]">
          <SpeakerSwitch call={call} chars={chars} value={speaker} onChange={setSpeaker} />
          <TextArea value={draft} onChange={setDraft} minRows={2} placeholder="New subtitle line…" />
        </div>
        <Row label="Add Line" tone="action" disabled={!draft.trim()} onClick={addLine} />
        {chapters.length > 0 && <Row label="Import from Chapter Dialogue…" tone="action" onClick={() => setImporting(true)} />}
      </Section>

      <ScreenSection s={call.screen} onChange={(c) => updateCallScreen(call.id, c)} noDark footer="Call screens are always dark. Used for the status bar and the screen size." />

      <Section>
        <Row label="Delete Call" tone="danger" onClick={remove} />
      </Section>

      {editLine && <LineSheet key={editLine.id} call={call} chars={chars} line={editLine} onClose={() => setEditing(null)} />}
      <ActionSheet
        open={importing}
        onClose={() => setImporting(false)}
        title={`Adds the lines ${displayName(owner)} and ${displayName(other)} say in the chapter's dialogue`}
        actions={chapters.flatMap((ch, i) => dialoguesOf(ch).map(group => ({
          label: [ch.title || `Chapter ${i + 1}`, group.title].join(' · '),
          onClick: () => importChapter(ch.id, group.id),
        })))}
      />
    </Page>
  )
}
