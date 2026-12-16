import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Beat, type Chapter } from '../../db/schema'
import { addBeat, reorder } from '../../db/drafting'
import { holdKeyboard, takeHeldText } from '../../lib/keyboard'
import { useDraft } from '../../lib/useDraft'
import { Sheet } from '../../ui/sheets'
import { DeleteButton, DragHandle, SortableList } from '../../ui/Sortable'
import Avatar from '../../ui/Avatar'
import { displayName } from './common'
import LinkedChats from './LinkedChats'

const Check = ({ on }: { on: boolean }) => (
  <span className={`flex h-[22px] w-[22px] items-center justify-center rounded-[6px] border-2 ${on ? 'border-black bg-black text-[var(--color-white)]' : 'border-black/30'}`}>
    {on && <svg width="12" height="10" viewBox="0 0 12 10"><path d="M1 5l3.5 3.5L11 1" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
  </span>
)

function BeatRow({ beat, editing, autoFocus, onEnter, onBackspaceEmpty }: {
  beat: Beat
  editing: boolean
  autoFocus: boolean
  onEnter: () => void
  onBackspaceEmpty: () => void
}) {
  const [text, setText, flush] = useDraft(beat.text, (v) => db.beats.update(beat.id, { text: v }))
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!autoFocus) return
    const held = takeHeldText()
    input.current?.focus()
    if (held) setText(held)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFocus])
  return (
    <>
      <button type="button" disabled={editing} onClick={() => db.beats.update(beat.id, { done: !beat.done })} aria-label={beat.done ? 'Mark not done' : 'Mark done'}>
        <Check on={beat.done} />
      </button>
      <input
        ref={input}
        value={text}
        readOnly={editing}
        onChange={(e) => setText(e.target.value)}
        onBlur={flush}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            flush()
            onEnter()
          } else if (e.key === 'Backspace' && !text) {
            e.preventDefault()
            onBackspaceEmpty()
          }
        }}
        placeholder="Beat"
        className={`min-w-0 flex-1 bg-transparent py-2.5 text-[16px] outline-none placeholder:text-black/25 ${beat.done ? 'text-black/40 line-through' : ''}`}
      />
    </>
  )
}

export default function BlueprintTab({ chapter, editing }: { chapter: Chapter; editing: boolean }) {
  const bp = chapter.blueprint
  // Update individual blueprint fields by key path so concurrent saves never overwrite each other.
  const saveBp = (changes: Partial<Chapter['blueprint']>) =>
    db.chapters.update(chapter.id, {
      ...Object.fromEntries(Object.entries(changes).map(([k, v]) => [`blueprint.${k}`, v])),
      updatedAt: Date.now(),
    })
  const [title, setTitle] = useDraft(bp.title, (v) => saveBp({ title: v }))
  const [plot, setPlot] = useDraft(bp.plot, (v) => saveBp({ plot: v }))
  const [focusBeat, setFocusBeat] = useState<string | null>(null)
  const [castSheet, setCastSheet] = useState(false)

  const beats = useLiveQuery(
    () => db.beats.where('[chapterId+order]').between([chapter.id, -Infinity], [chapter.id, Infinity]).toArray(),
    [chapter.id],
  ) ?? []
  const characters = useLiveQuery(() => db.characters.where({ projectId: chapter.projectId }).sortBy('createdAt'), [chapter.projectId]) ?? []
  const cast = bp.characterIds.map((id) => characters.find((c) => c.id === id)).filter(Boolean) as typeof characters

  const toggleCast = (id: string) =>
    saveBp({ characterIds: bp.characterIds.includes(id) ? bp.characterIds.filter((x) => x !== id) : [...bp.characterIds, id] })

  return (
    <div className="px-4">
      <h2 className="mb-2 px-1 text-[20px] font-bold">Chapter Blueprint</h2>
      <div className="mb-6 space-y-3 rounded-[22px] bg-white p-4">
        <label className="flex items-center gap-3">
          <span className="w-12 shrink-0 text-[15px] font-medium text-black/60">Title</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`${chapter.title} — …`}
            className="min-w-0 flex-1 rounded-[12px] border border-black/10 px-3 py-2.5 text-[16px] outline-none focus:border-[var(--ui-ink)] placeholder:text-black/25"
          />
        </label>
        <label className="flex items-start gap-3">
          <span className="w-12 shrink-0 pt-2.5 text-[15px] font-medium text-black/60">Plot</span>
          <textarea
            value={plot}
            rows={3}
            onChange={(e) => setPlot(e.target.value)}
            placeholder="What happens in this chapter?"
            className="min-w-0 flex-1 resize-none rounded-[12px] border border-black/10 px-3 py-2.5 text-[16px] leading-snug outline-none [field-sizing:content] focus:border-[var(--ui-ink)] placeholder:text-black/25"
          />
        </label>
      </div>

      <h2 className="mb-2 px-1 text-[20px] font-bold">Beats</h2>
      <div className="mb-6 overflow-hidden rounded-[22px] bg-white">
        <SortableList
          items={beats}
          onReorder={(ids) => reorder('beats', ids)}
          render={(beat, handle, dragging) => {
            const index = beats.indexOf(beat)
            return (
              <div className={`flex items-center gap-3 border-b border-black/[0.07] px-4 ${dragging ? 'bg-white shadow-lg' : ''}`}>
                {editing && <DeleteButton onClick={() => db.beats.delete(beat.id)} />}
                <BeatRow
                  beat={beat}
                  editing={editing}
                  autoFocus={focusBeat === beat.id}
                  onEnter={async () => setFocusBeat(await addBeat(chapter.id, beat.order))}
                  onBackspaceEmpty={async () => {
                    await db.beats.delete(beat.id)
                    setFocusBeat(beats[index - 1]?.id ?? null)
                  }}
                />
                {editing && <DragHandle {...handle} />}
              </div>
            )
          }}
        />
        {!editing && (
          <button
            type="button"
            onClick={async () => {
              holdKeyboard()
              setFocusBeat(await addBeat(chapter.id))
            }}
            className="flex min-h-[46px] w-full items-center gap-2 px-4 text-[15px] text-black/50 active:bg-black/[0.05]"
          >
            <span className="text-[18px] leading-none">+</span> Add beat
          </button>
        )}
      </div>

      <h2 className="mb-2 px-1 text-[20px] font-bold">Characters</h2>
      <button
        type="button"
        onClick={() => setCastSheet(true)}
        className="flex min-h-[52px] w-full flex-wrap items-center gap-2 rounded-[18px] border border-black/10 bg-white px-3 py-2 text-left active:bg-black/[0.03]"
      >
        {cast.length ? (
          cast.map((c) => (
            <span key={c.id} className="flex items-center gap-1.5 rounded-full bg-black/[0.05] py-1 pl-1 pr-3 text-[15px]">
              <Avatar assetId={c.avatarAssetId} name={displayName(c)} size={24} />
              {displayName(c)}
            </span>
          ))
        ) : (
          <span className="px-1 text-[16px] text-black/30">Who appears in this chapter?</span>
        )}
      </button>

      <LinkedChats chapter={chapter} />

      <Sheet open={castSheet} onClose={() => setCastSheet(false)} title="Characters in this chapter">
        <div className="overflow-hidden rounded-[18px] bg-white [&>*+*]:border-t [&>*+*]:border-black/[0.08]">
          {characters.length === 0 && <p className="px-4 py-5 text-center text-[15px] text-black/40">Add characters in Story Info first.</p>}
          {characters.map((c) => (
            <button key={c.id} type="button" onClick={() => toggleCast(c.id)} className="flex min-h-[54px] w-full items-center gap-3 px-4 text-left text-[17px] active:bg-black/[0.06]">
              <Avatar assetId={c.avatarAssetId} name={displayName(c)} size={32} />
              <span className="flex-1">{displayName(c)}</span>
              {bp.characterIds.includes(c.id) && <span className="text-[var(--ui-ink)]">✓</span>}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setCastSheet(false)} className="mt-2 min-h-[54px] w-full rounded-[18px] bg-white text-[17px] font-semibold text-[var(--ui-ink)]">
          Done
        </button>
      </Sheet>
    </div>
  )
}
