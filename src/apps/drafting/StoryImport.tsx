import { useState } from 'react'
import { useNavigate } from 'react-router'
import { db, newId, type Project } from '../../db/schema'

type Draft = { title: string; synopsis: string }

function parseStories(value: string): Draft[] {
  const rows = value.trim().split('\n\n')
  if (value.length > 16000 || rows.length > 50) return []
  const drafts = rows.map(row => {
    const [title, ...body] = row.split('\n')
    return { title: title.trim(), synopsis: body.join('\n').trim() }
  })
  return drafts.every(d => d.title && d.synopsis) ? drafts : []
}

const normalize = (title: string) => title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

function planImport(drafts: Draft[], stories: Project[]) {
  const seen = new Set<string>()
  return drafts.map(draft => {
    const volume = draft.synopsis.match(/\bvol\.?\s+([ivxlcdm]+|\d+)\s*[-–—]\s*([^\n]+)$/i)
    const names = [draft.title]
    if (volume) names.push(volume[2], volume[0])
    const keys = names.map(normalize).filter(Boolean)
    const conflict = keys.some(k => seen.has(k))
    keys.forEach(k => seen.add(k))
    const matches = stories.filter(s => keys.includes(normalize(s.title)))
    const story = matches[0]
    return {
      story, conflict: conflict || matches.length > 1,
      rename: !!story && normalize(story.title) !== normalize(draft.title),
    }
  })
}

export default function StoryImport({ value, stories }: { value: string; stories: Project[] }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const drafts = parseStories(value)
  const close = () => navigate('/drafting', { replace: true })
  const plan = planImport(drafts, stories)
  const conflict = plan.some(p => p.conflict)
  const save = async () => {
    setBusy(true)
    try {
      const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
      const key = 'story-import-' + Array.from(new Uint8Array(hash)).join('-')
      const added = await db.transaction('rw', db.projects, db.meta, async () => {
        if (await db.meta.get(key)) return 0
        const current = planImport(drafts, await db.projects.toArray())
        if (current.some((p, i) => p.conflict || p.story?.id !== plan[i].story?.id || p.story?.title !== plan[i].story?.title)) {
          throw new Error('Story matches changed')
        }
        let count = 0
        const now = Date.now()
        for (const [i, { title, synopsis }] of drafts.entries()) {
          const { story, rename } = current[i]
          const time = now - i
          if (story) {
            if (!rename) continue
            // Keep the original ID and every project reference, including active chats.
            const old = story.synopsis ?? ''
            const combined = old.trim() && !old.includes(synopsis) ? synopsis + '\n\n' + old : old.trim() ? old : synopsis
            await db.projects.update(story.id, { title, synopsis: combined, updatedAt: time })
          } else {
            await db.projects.add({ id: newId(), title, synopsis, genre: '', tags: [], status: 'draft', createdAt: time, updatedAt: time })
          }
          count++
        }
        await db.meta.put({ key, value: true })
        return count
      })
      if (added < drafts.length) alert(added ? `Imported ${added}. Existing stories were skipped.` : 'These stories have already been imported or have matching titles.')
      close()
    } catch {
      setMessage('Could not save stories. Review the matches and check available storage before retrying.')
      setBusy(false)
    }
  }
  return (
    <div className="mx-4 mb-4 rounded-[20px] bg-white p-4 text-black">
      <h2 className="text-lg font-semibold">{drafts.length ? 'Import stories' : 'Invalid story link'}</h2>
      {drafts.map((d, i) => <div key={i} className="mt-3 break-words">
        {plan[i].story && <p className="text-sm text-black/60">
          {plan[i].rename ? `Keep draft and rename “${plan[i].story?.title}” to` : 'Already in your library'}
        </p>}
        <p className="font-semibold">{d.title}</p>
        <p className="whitespace-pre-line text-sm text-black/60">{d.synopsis}</p>
      </div>)}
      {conflict && <p role="alert">Multiple titles match. Give each draft a distinct name before importing. No stories have been changed.</p>}
      {message && <p role="alert">{message}</p>}
      <div className="mt-4 flex items-center justify-between">
        <button disabled={busy} onClick={close}>Cancel</button>
        {!!drafts.length && !conflict && <button disabled={busy} className="rounded-full bg-[var(--ui-ink)] px-4 py-2 font-semibold text-[var(--ui-on-ink)]" onClick={save}>
          {busy ? 'Saving…' : plan.some(p => p.rename) ? 'Import and rename drafts' : `Add ${drafts.length} stories`}
        </button>}
      </div>
    </div>
  )
}
