import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Chapter, type Character, type DialogueLine } from '../../db/schema'
import { addDialogue, createCharacter, reorder } from '../../db/drafting'
import { RichText, type RichTextHandle } from '../../ui/RichText'
import { ActionSheet } from '../../ui/sheets'
import { DeleteButton, DragHandle, SortableList } from '../../ui/Sortable'
import Avatar from '../../ui/Avatar'
import { holdKeyboard, takeHeldText } from '../../lib/keyboard'
import { displayName } from './common'

export default function DialogueTab({ chapter, editing }: { chapter: Chapter; editing: boolean }) {
  const navigate = useNavigate()
  const lines = useLiveQuery(
    () => db.dialogue.where('[chapterId+order]').between([chapter.id, -Infinity], [chapter.id, Infinity]).toArray(),
    [chapter.id],
  )
  const characters = useLiveQuery(() => db.characters.where({ projectId: chapter.projectId }).sortBy('createdAt'), [chapter.projectId]) ?? []
  const byId = new Map(characters.map((c) => [c.id, c]))
  const editors = useRef(new Map<string, RichTextHandle>())
  const [focusId, setFocusId] = useState<string | null>(null)
  const [pickFor, setPickFor] = useState<DialogueLine | null>(null)

  useEffect(() => {
    if (!focusId) return
    const ed = editors.current.get(focusId)
    if (ed) {
      const held = takeHeldText()
      ed.focus()
      if (held) document.execCommand('insertText', false, held)
      setFocusId(null)
    }
  }, [focusId, lines])

  /** Who speaks next: the most recent different speaker before this point (ping-pong), else another cast member. */
  const nextSpeaker = (index: number) => {
    const list = lines ?? []
    const current = list[index]?.characterId
    for (let i = index - 1; i >= 0; i--) if (list[i].characterId && list[i].characterId !== current) return list[i].characterId
    const cast = chapter.blueprint.characterIds.length ? chapter.blueprint.characterIds : characters.map((c) => c.id)
    return cast.find((id) => id !== current) ?? current ?? cast[0] ?? ''
  }

  const addAfter = async (index: number) => {
    const list = lines ?? []
    const id = await addDialogue(chapter.id, nextSpeaker(index), list[index]?.order)
    setFocusId(id)
  }
  const addAtEnd = async () => {
    holdKeyboard()
    const list = lines ?? []
    setFocusId(await addDialogue(chapter.id, list.length ? nextSpeaker(list.length - 1) : nextSpeaker(-1)))
  }
  const removeLine = async (index: number) => {
    const list = lines ?? []
    await db.dialogue.delete(list[index].id)
    if (index > 0) setFocusId(list[index - 1].id)
  }

  if (!lines) return null

  return (
    <>
      {characters.length === 0 && (
        <div className="mx-4 mb-3 rounded-[18px] bg-[var(--ui-ink)]/10 px-4 py-3 text-[15px] text-black/70">
          No characters yet.{' '}
          <Link to={`/drafting/${chapter.projectId}/info?section=characters`} className="font-semibold text-[var(--ui-ink)]">
            Add characters
          </Link>{' '}
          to pick who's speaking.
        </div>
      )}

      <div className="mx-4 overflow-hidden rounded-[22px] bg-white">
        {lines.length === 0 && (
          <p className="px-4 py-6 text-center text-[15px] text-black/35">No dialogue yet. Tap “Add dialogue” to start.</p>
        )}
        <SortableList
          items={lines}
          onReorder={(ids) => reorder('dialogue', ids)}
          render={(line, handle, dragging) => {
            const index = lines.indexOf(line)
            const speaker = byId.get(line.characterId)
            return (
              <div className={`flex items-start gap-2 border-b border-black/[0.07] px-4 py-3 ${dragging ? 'bg-white shadow-lg' : ''}`}>
                {editing && <span className="pt-0.5"><DeleteButton onClick={() => db.dialogue.delete(line.id)} /></span>}
                <button
                  type="button"
                  disabled={editing}
                  onClick={() => setPickFor(line)}
                  className={`w-[88px] shrink-0 truncate pt-px text-left text-[17px] font-semibold ${speaker ? 'text-black' : 'text-[var(--ui-ink)]'}`}
                >
                  {speaker ? `${displayName(speaker)}:` : 'Speaker'}
                </button>
                {editing ? (
                  <div className="rich min-w-0 flex-1 text-[17px] leading-snug" dangerouslySetInnerHTML={{ __html: line.html || '<span class="text-black/25">Empty line</span>' }} />
                ) : (
                  <RichText
                    key={line.id}
                    ref={(h) => {
                      if (h) editors.current.set(line.id, h)
                      else editors.current.delete(line.id)
                    }}
                    html={line.html}
                    onChange={(html) => db.dialogue.update(line.id, { html })}
                    onEnter={() => void addAfter(index)}
                    onBackspaceEmpty={() => removeLine(index)}
                    placeholder="Type a line…"
                    className="min-w-0 flex-1 text-[17px] leading-snug"
                  />
                )}
                {editing && <DragHandle {...handle} />}
              </div>
            )
          }}
        />
      </div>

      {!editing && (
        <button
          type="button"
          onClick={addAtEnd}
          className="mx-4 mt-3 flex h-12 w-[calc(100%-2rem)] items-center justify-center gap-2 rounded-[18px] bg-black/[0.06] text-[16px] font-semibold active:bg-black/10"
        >
          <span className="text-[20px] leading-none">+</span> Add dialogue
        </button>
      )}
      {!editing && (
        <p className="mx-8 mt-2 text-center text-[12px] text-black/35">
          Return adds the next line · tap a name to change the speaker
        </p>
      )}

      <SpeakerSheet
        line={pickFor}
        characters={characters}
        onClose={() => setPickFor(null)}
        onPick={async (l, characterId) => {
          holdKeyboard()
          await db.dialogue.update(l.id, { characterId })
          setFocusId(l.id) // keep writing where you were
        }}
        onAddCharacter={async () => navigate(`/drafting/${chapter.projectId}/characters/${await createCharacter(chapter.projectId)}?new=1`)}
      />
    </>
  )
}

function SpeakerSheet({ line, characters, onClose, onPick, onAddCharacter }: {
  line: DialogueLine | null
  characters: Character[]
  onClose: () => void
  onPick: (line: DialogueLine, characterId: string) => void
  onAddCharacter: () => void
}) {
  return (
    <ActionSheet
      open={!!line}
      onClose={onClose}
      title="Who's speaking?"
      actions={[
        ...characters.map((c) => ({
          label: displayName(c),
          icon: <Avatar assetId={c.avatarAssetId} name={displayName(c)} size={32} />,
          selected: line?.characterId === c.id,
          onClick: () => line && onPick(line, c.id),
        })),
        { label: <span className="text-[var(--ui-ink)]">New Character…</span>, onClick: onAddCharacter },
      ]}
    />
  )
}
