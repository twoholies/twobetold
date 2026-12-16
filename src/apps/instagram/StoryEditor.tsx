import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, type IgStory, type IgStoryText } from '../../db/schema'
import { deleteStoryIg, ensureProfile, updateIgScreen, updateProfile, updateStoryIg } from '../../db/instagram'
import { saveImage } from '../../db/drafting'
import { pickFile } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, TextArea, Toggle } from '../../ui/ios'
import { Segmented, Sheet } from '../../ui/sheets'
import { ScreenSection } from '../../ui/ScreenSection'
import { Missing } from '../drafting/common'
import { Photo, usePeople, type People } from './common'
import { CharChips, ScreenPreview } from './editor'
import { StoryView, TEXT_STYLES } from './StoryScreen'
import { igTheme } from './theme'

const COLORS = ['#ffffff', '#000000', '#3897f0', '#70c050', '#fdcb5c', '#fd8d32', '#ed4956', '#d10869', '#a307ba']
const BGS = ['#3b2a4d', '#1e100f', '#4d0c12', '#24425c', '#2f4a3a', '#c06c84', '#f6f3e4', '#111111']

export default function StoryEditor() {
  const { id = '' } = useParams()
  const s = useLiveQuery(() => db.igStories.get(id).then((x) => x ?? null), [id])
  const people = usePeople(s?.projectId)
  if (s === null) return <Missing what="Story" />
  if (!s || !people) return null
  return <Form s={s} people={people} />
}

function Swatches({ colors, value, onChange, label }: { colors: string[]; value: string; onChange: (c: string) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-2 px-4 py-3">
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={`${label} ${c}`}
          onClick={() => onChange(c)}
          className="h-[30px] w-[30px] rounded-full"
          style={{ background: c, boxShadow: value === c ? '0 0 0 2px #fff, 0 0 0 4px #007aff' : 'inset 0 0 0 1px rgb(0 0 0 / 0.15)' }}
        />
      ))}
    </div>
  )
}

function Form({ s, people }: { s: IgStory; people: People }) {
  const navigate = useNavigate()
  const t = igTheme(true)
  const set = (c: Partial<IgStory>) => updateStoryIg(s.id, c)
  const [time, setTime] = useDraft(s.time, (v) => set({ time: v }))
  const [song, setSong] = useDraft(s.music?.title ?? '', (v) => set({ music: v.trim() ? { title: v.trim(), artist: s.music?.artist ?? '' } : undefined }))
  const [artist, setArtist] = useDraft(s.music?.artist ?? '', (v) => s.music && set({ music: { ...s.music, artist: v.trim() } }))
  const [editing, setEditing] = useState<string | null>(null)
  const author = people.user(s.authorId)
  const text = s.texts.find((x) => x.id === editing)
  const patchText = (id: string, c: Partial<IgStoryText>) => set({ texts: s.texts.map((x) => (x.id === id ? { ...x, ...c } : x)) })

  const addText = () => {
    const x: IgStoryText = { id: newId(), text: 'Text', y: 0.45, size: 28, color: '#ffffff', style: 'classic', highlight: false }
    set({ texts: [...s.texts, x] })
    setEditing(x.id)
  }

  return (
    <Page title="Story" back="/instagram" backLabel="Instagram">
      <ScreenPreview s={s.screen} t={t} filename={`${author.username} story.png`} statusColor="#ffffff" homeColor="#ffffff">
        {({ h }) => <StoryView s={s} people={people} height={h} />}
      </ScreenPreview>

      <Section header="Whose story?"><CharChips people={people} value={s.authorId} onChange={(v) => v && set({ authorId: v })} /></Section>
      <Section header="Seen on whose phone?" footer="The owner sees Activity at the bottom; anyone else sees the Send message bar.">
        <CharChips people={people} value={s.viewerId} onChange={(v) => v && set({ viewerId: v })} />
      </Section>

      <Section header="Background">
        <Row
          icon={<span className="block h-[44px] w-[30px] overflow-hidden rounded-[6px]" style={{ background: s.bg }}><Photo assetId={s.assetId} className="h-full w-full" /></span>}
          label={s.assetId ? 'Change Photo' : 'Choose Photo'}
          tone="action"
          onClick={async () => { const f = await pickFile('image/*'); if (f) set({ assetId: await saveImage(f, s.assetId, 1600) }) }}
        />
        {s.assetId && <Row label="Remove Photo" tone="danger" onClick={async () => { await db.assets.delete(s.assetId!); set({ assetId: undefined }) }} />}
        <Swatches colors={BGS} value={s.bg} onChange={(bg) => set({ bg })} label="Background" />
      </Section>

      <Section header="Text">
        {s.texts.map((x) => <Row key={x.id} label={x.text || 'Empty text'} detail={TEXT_STYLES.find((st) => st.value === x.style)?.label} onClick={() => setEditing(x.id)} chevron />)}
        <Row label="Add Text" tone="action" onClick={addText} />
      </Section>

      <Section header="Details" footer="Close Friends adds the green star badge and turns the author’s story ring green.">
        <Field label="Time" value={time} onChange={setTime} placeholder="3h" />
        <div className="flex min-h-[50px] items-center gap-3 px-4">
          <span className="w-[104px] shrink-0 text-[17px]">Stories</span>
          <input type="range" min={1} max={10} value={s.segments} onChange={(e) => { const n = Number(e.target.value); set({ segments: n, current: Math.min(s.current, n) }) }} className="flex-1" />
          <span className="w-10 text-right text-[15px] text-black/50">{s.segments}</span>
        </div>
        {s.segments > 1 && (
          <div className="flex min-h-[50px] items-center gap-3 px-4">
            <span className="w-[104px] shrink-0 text-[17px]">Showing</span>
            <input type="range" min={1} max={s.segments} value={s.current} onChange={(e) => set({ current: Number(e.target.value) })} className="flex-1" />
            <span className="w-10 text-right text-[15px] text-black/50">{s.current}</span>
          </div>
        )}
        <Field label="Song" value={song} onChange={setSong} placeholder="optional" />
        {s.music && <Field label="Artist" value={artist} onChange={setArtist} />}
        <Row label="Close Friends" right={<Toggle checked={!!s.closeFriends} onChange={async (v) => {
          set({ closeFriends: v })
          // the author's story ring turns green too (profile, feed, inbox)
          const c = await db.characters.get(s.authorId)
          if (c) await updateProfile(await ensureProfile(c), v ? { closeFriends: true, hasStory: true } : { closeFriends: false })
        }} />} />
      </Section>

      <ScreenSection s={s.screen} onChange={(c) => updateIgScreen('igStories', s.id, c)} footer="Stories are always dark, like the app. Used for the status bar and the screen size." />

      <Section>
        <Row label="Delete Story" tone="danger" onClick={async () => { if (!confirm('Delete this story?')) return; await deleteStoryIg(s.id); navigate('/instagram', { replace: true }) }} />
      </Section>

      {text && (
        <Sheet open onClose={() => setEditing(null)} title="Text">
          <div className="overflow-hidden rounded-[18px] bg-white">
            <TextArea value={text.text} onChange={(v) => patchText(text.id, { text: v })} minRows={2} />
          </div>
          <div className="mt-3"><Segmented options={TEXT_STYLES} value={text.style} onChange={(style) => patchText(text.id, { style })} /></div>
          <div className="mt-3 overflow-hidden rounded-[18px] bg-white [&>*+*]:border-t [&>*+*]:border-black/[0.08]">
            <Swatches colors={COLORS} value={text.color} onChange={(color) => patchText(text.id, { color })} label="Text color" />
            <Row label="Highlight" right={<Toggle checked={text.highlight} onChange={(highlight) => patchText(text.id, { highlight })} />} />
            <div className="flex min-h-[50px] items-center gap-3 px-4">
              <span className="w-[80px] shrink-0 text-[17px]">Size</span>
              <input type="range" min={14} max={64} value={text.size} onChange={(e) => patchText(text.id, { size: Number(e.target.value) })} className="flex-1" />
            </div>
            <div className="flex min-h-[50px] items-center gap-3 px-4">
              <span className="w-[80px] shrink-0 text-[17px]">Position</span>
              <input type="range" min={8} max={92} value={Math.round(text.y * 100)} onChange={(e) => patchText(text.id, { y: Number(e.target.value) / 100 })} className="flex-1" />
            </div>
            <Row label="Delete Text" tone="danger" onClick={() => { set({ texts: s.texts.filter((x) => x.id !== text.id) }); setEditing(null) }} />
          </div>
          <button onClick={() => setEditing(null)} className="mt-3 h-[54px] w-full rounded-[18px] bg-white text-[17px] font-semibold text-[var(--ui-ink)]">Done</button>
        </Sheet>
      )}
    </Page>
  )
}
