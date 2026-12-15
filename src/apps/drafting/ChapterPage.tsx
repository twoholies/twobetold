import { formatWords } from '../../lib/wordcount'
import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Chapter } from '../../db/schema'
import { deleteChapter, updateChapter, chapterWords } from '../../db/drafting'
import { MoreIcon, NavButton, Page } from '../../ui/ios'
import { ActionSheet, Segmented } from '../../ui/sheets'
import { FormatBar, RichText } from '../../ui/RichText'
import { Missing } from './common'
import DialogueTab from './DialogueTab'
import BlueprintTab from './BlueprintTab'

type Tab = 'dialogue' | 'narration' | 'blueprint' | 'notes'
const TABS: { value: Tab; label: string }[] = [
  { value: 'dialogue', label: 'Dialogue' },
  { value: 'narration', label: 'Narration' },
  { value: 'blueprint', label: 'Blueprint' },
  { value: 'notes', label: 'Notes' },
]

export default function ChapterPage() {
  const { chapterId = '' } = useParams()
  const chapter = useLiveQuery(() => db.chapters.get(chapterId).then((c) => c ?? null), [chapterId])
  if (chapter === null) return <Missing what="Chapter" />
  if (!chapter) return null
  return <ChapterView chapter={chapter} />
}

function ChapterView({ chapter }: { chapter: Chapter }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'dialogue'
  const setTab = (t: Tab) => {
    setEditing(false)
    setParams({ tab: t }, { replace: true })
  }
  const [menu, setMenu] = useState(false)
  const [editing, setEditing] = useState(false)
  const storyHref = `/drafting/${chapter.projectId}`
  const words = useLiveQuery(() => chapterWords([chapter.id]), [chapter.id])?.[chapter.id]

  const rename = () => {
    const t = prompt('Chapter name', chapter.title)
    if (t?.trim()) updateChapter(chapter.id, { title: t.trim() })
  }
  const remove = async () => {
    if (!confirm(`Delete “${chapter.title}”?\n\nIts dialogue, narration, blueprint and notes will be deleted.`)) return
    await deleteChapter(chapter.id)
    navigate(storyHref, { replace: true })
  }
  const canEdit = tab === 'dialogue' || tab === 'blueprint'

  return (
    <div className="relative h-full">
      <Page
        title={chapter.title}
        subtitle={words !== undefined ? formatWords(words) : undefined}
        back={storyHref}
        backLabel="Chapters"
        bottomPad={tab === 'blueprint' ? 32 : 110}
        right={
          editing ? (
            <NavButton onClick={() => setEditing(false)} bold>Done</NavButton>
          ) : (
            <NavButton onClick={() => setMenu(true)} label="More">{MoreIcon}</NavButton>
          )
        }
      >
        <div className="sticky top-[calc(env(safe-area-inset-top)+52px)] z-10 -mt-1 mb-3 bg-[var(--ui-bg)] px-4 pb-2 pt-1">
          <Segmented options={TABS} value={tab} onChange={setTab} />
        </div>

        {tab === 'dialogue' && <DialogueTab chapter={chapter} editing={editing} />}
        {tab === 'blueprint' && <BlueprintTab chapter={chapter} editing={editing} />}
        {tab === 'narration' && (
          <div className="mx-4 rounded-[22px] bg-white px-4 py-4">
            <RichText
              key={`n-${chapter.id}`}
              html={chapter.narration}
              onChange={(narration) => updateChapter(chapter.id, { narration })}
              placeholder="Write the narration for this chapter…"
              className="min-h-[50vh] text-[17px] leading-relaxed"
            />
          </div>
        )}
        {tab === 'notes' && (
          <div className="mx-4 rounded-[22px] bg-white px-4 py-4">
            <RichText
              key={`o-${chapter.id}`}
              html={chapter.notes}
              onChange={(notes) => updateChapter(chapter.id, { notes })}
              placeholder="Ideas, research, reminders for this chapter…"
              className="min-h-[50vh] text-[17px] leading-relaxed"
            />
          </div>
        )}
      </Page>

      {tab !== 'blueprint' && !editing && <FormatBar />}

      <ActionSheet
        open={menu}
        onClose={() => setMenu(false)}
        title={chapter.title}
        actions={[
          { label: 'Rename Chapter', onClick: rename },
          ...(canEdit ? [{ label: tab === 'dialogue' ? 'Reorder & Delete Lines' : 'Reorder & Delete Beats', onClick: () => setEditing(true) }] : []),
          { label: 'Delete Chapter', tone: 'danger' as const, onClick: remove },
        ]}
      />
    </div>
  )
}
