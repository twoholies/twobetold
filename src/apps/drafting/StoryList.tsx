import { useNavigate, Link, useSearchParams } from 'react-router'
import StoryImport from './StoryImport'
import { AppModeButton } from '../../ui/AppMode'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { createStory } from '../../db/drafting'
import { useAssetUrl } from '../../lib/useAssetUrl'
import { NavButton, Page, PlusIcon } from '../../ui/ios'
import { StatusPill } from './common'
import type { Project } from '../../db/schema'

function Cover({ story, size = 64 }: { story: Project; size?: number }) {
  const url = useAssetUrl(story.coverAssetId)
  return (
    <div
      className="shrink-0 overflow-hidden rounded-[14px] bg-[var(--ui-ink)]"
      style={{ width: size, height: size * 1.3 }}
    >
      {url ? (
        <img src={url} alt="" className="h-full w-full object-cover" draggable={false} />
      ) : (
        <div className="flex h-full items-center justify-center px-1 text-center font-serif text-[11px] leading-tight text-[var(--ui-on-ink)]/80">
          {story.title.slice(0, 24)}
        </div>
      )}
    </div>
  )
}
export { Cover }

export default function StoryList() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const incoming = params.get('stories')
  const stories = useLiveQuery(() => db.projects.orderBy('updatedAt').reverse().toArray())
  const chapterCounts = useLiveQuery(async () => {
    const all = await db.chapters.toArray()
    return all.reduce<Record<string, number>>((m, c) => ((m[c.projectId] = (m[c.projectId] ?? 0) + 1), m), {})
  })

  const add = async () => navigate(`/drafting/${await createStory()}/info?new=1`)

  return (
    <Page
      app="drafting"
      title="Drafting Kit"
      back="/home"
      backLabel="Home"
      right={<div className="flex gap-2"><AppModeButton app="drafting" /><NavButton onClick={add} label="New story">{PlusIcon}</NavButton></div>}
    >
      {incoming !== null && stories && <StoryImport stories={stories} value={incoming} />}
      {incoming === null && stories?.length === 0 && (
        <div className="mx-4 flex flex-col items-center rounded-[22px] bg-white px-6 py-10 text-center">
          <div className="font-serif text-[22px] text-black">Every story starts here.</div>
          <p className="mt-2 text-[15px] text-black/50">Create your first story, add characters, then write chapter by chapter.</p>
          <button onClick={add} className="mt-5 rounded-full bg-[var(--ui-ink)] px-6 py-2.5 text-[16px] font-semibold text-[var(--ui-on-ink)] active:scale-95">
            New Story
          </button>
        </div>
      )}
      <div className="space-y-3 px-4">
        {stories?.map((s) => (
          <Link key={s.id} to={`/drafting/${s.id}`} className="flex gap-4 rounded-[20px] bg-white p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_6px_20px_rgb(0_0_0/0.05)] active:bg-black/[0.04]">
            <Cover story={s} />
            <div className="min-w-0 flex-1 py-1">
              <div className="truncate text-[17px] font-semibold">{s.title || 'Untitled Story'}</div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-black/45">
                <StatusPill status={s.status} />
                <span>{chapterCounts?.[s.id] ?? 0} {(chapterCounts?.[s.id] ?? 0) === 1 ? 'chapter' : 'chapters'}</span>
                {s.genre && <span>· {s.genre}</span>}
              </div>
              {s.synopsis && <p className="mt-1.5 line-clamp-2 text-[14px] leading-snug text-black/60">{s.synopsis}</p>}
            </div>
          </Link>
        ))}
      </div>
    </Page>
  )
}
