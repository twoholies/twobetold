import { setActiveStory } from '../../lib/activeStory'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { chapterWords, createChapter, deleteChapter, reorder } from '../../db/drafting'
import { formatWords } from '../../lib/wordcount'
import { NavButton, Page, Section } from '../../ui/ios'
import Avatar from '../../ui/Avatar'
import { DeleteButton, DragHandle, SortableList } from '../../ui/Sortable'
import { Cover } from './StoryList'
import { displayName, Missing, StatusPill } from './common'

export default function StoryPage() {
  const { storyId = '' } = useParams()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const story = useLiveQuery(() => db.projects.get(storyId).then((s) => s ?? null), [storyId])
  // opening a story makes it the one every app shows
  useEffect(() => { if (story) setActiveStory(story.id) }, [story])
  const characters = useLiveQuery(() => db.characters.where({ projectId: storyId }).sortBy('createdAt'), [storyId])
  const chapters = useLiveQuery(
    () => db.chapters.where('[projectId+order]').between([storyId, -Infinity], [storyId, Infinity]).toArray(),
    [storyId],
  )
  const lineCounts = useLiveQuery(async () => {
    const ids = (chapters ?? []).map((c) => c.id)
    const lines = await db.dialogue.where('chapterId').anyOf(ids).toArray()
    return lines.reduce<Record<string, number>>((m, l) => ((m[l.chapterId] = (m[l.chapterId] ?? 0) + 1), m), {})
  }, [chapters])
  const words = useLiveQuery(async () => {
    return chapterWords((chapters ?? []).map((c) => c.id))
  }, [chapters])
  const chatCounts = useLiveQuery(async () => {
    const chats = await db.chats.where({ projectId: storyId }).toArray()
    return chats.reduce<Record<string, number>>((m, c) => (c.chapterId ? ((m[c.chapterId] = (m[c.chapterId] ?? 0) + 1), m) : m), {})
  }, [storyId])
  const total = Object.values(words ?? {}).reduce((a, b) => a + b, 0)

  if (story === null) return <Missing what="Story" />
  if (!story) return null

  const addChapter = async () => navigate(`/drafting/${storyId}/chapters/${await createChapter(storyId)}`)
  const removeChapter = async (id: string, title: string) => {
    if (confirm(`Delete “${title}”?\n\nIts dialogue, narration, blueprint and notes will be deleted.`)) await deleteChapter(id)
  }

  return (
    <Page
      title={story.title || 'Untitled Story'}
      back="/drafting"
      backLabel="Stories"
      right={<NavButton onClick={() => navigate(`/drafting/${storyId}/info`)}>Story Info</NavButton>}
    >
      <Link to={`/drafting/${storyId}/info`} className="mx-4 mb-7 flex gap-4 rounded-[22px] bg-white p-3 active:bg-black/[0.04]">
        <Cover story={story} size={72} />
        <div className="min-w-0 flex-1 py-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={story.status} />
            {story.genre && <span className="text-[13px] text-black/45">{story.genre}</span>}
            {!!chapters?.length && <span className="text-[13px] text-black/45">{chapters.length} {chapters.length === 1 ? 'chapter' : 'chapters'} · {formatWords(total)}</span>}
          </div>
          <p className="mt-1.5 line-clamp-3 text-[14px] leading-snug text-black/60">
            {story.synopsis || <span className="text-black/30">Add a synopsis, tags and characters in Story Info.</span>}
          </p>
          {story.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {story.tags.map((t) => (
                <span key={t} className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[12px] text-black/55">#{t}</span>
              ))}
            </div>
          )}
        </div>
      </Link>

      <Section header="Characters">
        {characters?.length ? (
          <Link to={`/drafting/${storyId}/info?section=characters`} className="flex items-center gap-3 overflow-x-auto px-4 py-3 active:bg-black/[0.04]">
            {characters.map((c) => (
              <span key={c.id} className="flex w-14 shrink-0 flex-col items-center gap-1">
                <Avatar assetId={c.avatarAssetId} name={displayName(c)} size={48} />
                <span className="w-full truncate text-center text-[12px] text-black/60">{displayName(c)}</span>
              </span>
            ))}
          </Link>
        ) : (
          <Link to={`/drafting/${storyId}/info?section=characters`} className="block px-4 py-3.5 text-[17px] text-[var(--ui-ink)] active:bg-black/[0.04]">
            Add characters
          </Link>
        )}
      </Section>

      <section className="mb-7 px-4">
        <div className="flex items-end justify-between px-4 pb-1.5">
          <h2 className="text-[17px] font-semibold tracking-tight text-black">Chapters</h2>
          {!!chapters?.length && (
            <button onClick={() => setEditing((v) => !v)} className="text-[15px] text-[var(--ui-ink)]">
              {editing ? 'Done' : 'Edit'}
            </button>
          )}
        </div>
        <div className="overflow-hidden rounded-[22px] bg-white">
          <SortableList
            items={chapters ?? []}
            onReorder={(ids) => reorder('chapters', ids)}
            render={(ch, handle, dragging) => (
              <div className={`flex min-h-[60px] items-center gap-3 border-b border-black/[0.08] px-4 ${dragging ? 'bg-white shadow-lg' : ''}`}>
                {editing && <DeleteButton onClick={() => removeChapter(ch.id, ch.title)} />}
                {editing ? (
                  <div className="min-w-0 flex-1 py-2.5">
                    <div className="truncate text-[17px]">{ch.title}</div>
                  </div>
                ) : (
                  <Link to={`/drafting/${storyId}/chapters/${ch.id}`} className="min-w-0 flex-1 py-2.5">
                    <div className="truncate text-[17px]">{ch.title}</div>
                    <div className="truncate text-[13px] text-black/45">
                      {ch.blueprint.title || 'No blueprint title'} · {lineCounts?.[ch.id] ?? 0} {lineCounts?.[ch.id] === 1 ? 'line' : 'lines'} · {formatWords(words?.[ch.id] ?? 0)}
                      {!!chatCounts?.[ch.id] && ` · ${chatCounts[ch.id]} ${chatCounts[ch.id] === 1 ? 'chat' : 'chats'}`}
                    </div>
                  </Link>
                )}
                {editing ? <DragHandle {...handle} /> : (
                  <svg width="8" height="14" viewBox="0 0 8 14" className="shrink-0 text-black/25"><path d="m1 1 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                )}
              </div>
            )}
          />
          <button onClick={addChapter} className="flex min-h-[52px] w-full items-center gap-2 px-4 text-[17px] text-[var(--ui-ink)] active:bg-black/[0.06]">
            <span className="text-[22px] leading-none">+</span> New Chapter
          </button>
        </div>
      </section>
    </Page>
  )
}
