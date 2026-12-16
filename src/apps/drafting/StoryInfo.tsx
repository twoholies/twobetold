import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Character, type Project, type ProjectStatus } from '../../db/schema'
import { createCharacter, deleteStory, saveImage, updateCharacter, updateStory } from '../../db/drafting'
import { useAssetUrl } from '../../lib/useAssetUrl'
import { pickFile } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, TextArea } from '../../ui/ios'
import { ActionSheet, Segmented } from '../../ui/sheets'
import Avatar from '../../ui/Avatar'
import { Cover } from './StoryList'
import { displayName, Missing, STATUS } from './common'

export default function StoryInfo() {
  const { storyId = '' } = useParams()
  const story = useLiveQuery(() => db.projects.get(storyId).then((s) => s ?? null), [storyId])
  if (story === null) return <Missing what="Story" />
  if (!story) return null
  return <StoryInfoForm story={story} />
}

function StoryInfoForm({ story }: { story: Project }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const save = (changes: Partial<Project>) => updateStory(story.id, changes)
  const [title, setTitle] = useDraft(story.title, (v) => save({ title: v }))
  const [genre, setGenre] = useDraft(story.genre, (v) => save({ genre: v }))
  const [tags, setTags] = useDraft(story.tags.join(', '), (v) =>
    save({ tags: v.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean) }),
  )
  const [synopsis, setSynopsis] = useDraft(story.synopsis, (v) => save({ synopsis: v }))
  const [coverSheet, setCoverSheet] = useState(false)
  const [wallFor, setWallFor] = useState<Character | null>(null)
  const chooseWallpaper = async (c: Character) => {
    const file = await pickFile('image/*')
    if (file) updateCharacter(c.id, { chatWallpaperAssetId: await saveImage(file, c.chatWallpaperAssetId, 1600) })
  }
  const charsRef = useRef<HTMLDivElement>(null)
  const characters = useLiveQuery(() => db.characters.where({ projectId: story.id }).sortBy('createdAt'), [story.id])

  useEffect(() => {
    if (params.get('section') === 'characters') setTimeout(() => charsRef.current?.scrollIntoView({ behavior: 'smooth' }), 150)
  }, [params])

  const chooseCover = async () => {
    const file = await pickFile('image/*')
    if (file) save({ coverAssetId: await saveImage(file, story.coverAssetId) })
  }
  const removeCover = async () => {
    if (story.coverAssetId) await db.assets.delete(story.coverAssetId)
    save({ coverAssetId: undefined })
  }
  const addCharacter = async () => navigate(`/drafting/${story.id}/characters/${await createCharacter(story.id)}?new=1`)
  const remove = async () => {
    if (!confirm(`Delete “${story.title || 'Untitled Story'}”?\n\nAll chapters, characters, Messages chats and Instagram posts in this story will be deleted.`)) return
    await deleteStory(story.id)
    navigate('/drafting', { replace: true })
  }

  return (
    <Page title="Story Info" back={`/drafting/${story.id}`} backLabel={story.title || 'Story'}>
      <div className="mb-6 flex flex-col items-center">
        <button onClick={() => (story.coverAssetId ? setCoverSheet(true) : chooseCover())} className="active:opacity-70">
          <Cover story={story} size={96} />
        </button>
        <button onClick={() => (story.coverAssetId ? setCoverSheet(true) : chooseCover())} className="mt-2 text-[15px] text-[var(--ui-ink)]">
          {story.coverAssetId ? 'Edit Cover' : 'Add Cover'}
        </button>
      </div>

      <Section>
        <Field label="Title" value={title} onChange={setTitle} placeholder="Untitled Story" />
        <Field label="Genre" value={genre} onChange={setGenre} placeholder="Romance, AU, Angst…" />
        <Field label="Tags" value={tags} onChange={setTags} placeholder="enemies to lovers, college au" />
      </Section>

      <Section header="Status">
        <div className="p-2">
          <Segmented<ProjectStatus>
            value={story.status}
            onChange={(status) => save({ status })}
            options={(Object.keys(STATUS) as ProjectStatus[]).map((k) => ({ value: k, label: STATUS[k].label }))}
          />
        </div>
      </Section>

      <Section header="Synopsis">
        <TextArea value={synopsis} onChange={setSynopsis} placeholder="What is this story about?" minRows={4} />
      </Section>

      <div ref={charsRef} className="scroll-mt-20">
        <Section header="Characters" footer="Characters are used as speakers in Dialogue, in chapter blueprints, and later in Messages.">
          {characters?.map((c) => (
            <Row
              key={c.id}
              to={`/drafting/${story.id}/characters/${c.id}`}
              icon={<Avatar assetId={c.avatarAssetId} name={displayName(c)} size={36} />}
              label={
                <span>
                  {displayName(c)}
                  {c.contactName && c.contactName !== c.name && <span className="text-black/40"> · {c.contactName}</span>}
                </span>
              }
            />
          ))}
          <Row label="Add Character" tone="action" onClick={addCharacter} icon={<span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--ui-ink)]/10 text-[22px] text-[var(--ui-ink)]">+</span>} />
        </Section>
      </div>

      {!!characters?.length && (
        <Section header="Chat Backgrounds" footer="The wallpaper behind Messages chats. Each chat uses the background of the character whose phone it is.">
          {characters.map((c) => (
            <Row
              key={c.id}
              icon={<Avatar assetId={c.avatarAssetId} name={displayName(c)} size={36} />}
              label={`${displayName(c)}'s phone`}
              right={<WallpaperThumb assetId={c.chatWallpaperAssetId} />}
              onClick={() => (c.chatWallpaperAssetId ? setWallFor(c) : chooseWallpaper(c))}
            />
          ))}
        </Section>
      )}

      <Section>
        <Row label="Delete Story" tone="danger" onClick={remove} />
      </Section>

      <ActionSheet
        open={!!wallFor}
        onClose={() => setWallFor(null)}
        title={wallFor ? `${displayName(wallFor)}'s chat background` : undefined}
        actions={[
          { label: 'Choose New Background', onClick: () => wallFor && chooseWallpaper(wallFor) },
          {
            label: 'Remove Background', tone: 'danger',
            onClick: async () => {
              const c = wallFor
              if (!c?.chatWallpaperAssetId) return
              await db.assets.delete(c.chatWallpaperAssetId)
              updateCharacter(c.id, { chatWallpaperAssetId: undefined })
            },
          },
        ]}
      />
      <ActionSheet
        open={coverSheet}
        onClose={() => setCoverSheet(false)}
        actions={[
          { label: 'Choose New Cover', onClick: chooseCover },
          { label: 'Remove Cover', tone: 'danger', onClick: removeCover },
        ]}
      />
    </Page>
  )
}

function WallpaperThumb({ assetId }: { assetId?: string }) {
  const url = useAssetUrl(assetId)
  if (!url) return <span className="text-[15px] text-[var(--ui-ink)]">Add</span>
  return <img src={url} alt="" className="h-[52px] w-[30px] rounded-[6px] object-cover ring-1 ring-black/10" />
}
