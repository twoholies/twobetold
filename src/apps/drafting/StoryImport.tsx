import { useState } from 'react'
import { useNavigate } from 'react-router'
import { db, newId } from '../../db/schema'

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

// Only the recipient's browser sees the library data in the URL fragment.
export default function StoryImport({ value }: { value: string }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const drafts = parseStories(value)
  const close = () => navigate('/drafting', { replace: true })
  const save = async () => {
    setBusy(true)
    try {
      const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
      const key = 'story-import-' + Array.from(new Uint8Array(hash)).join('-')
      const added = await db.transaction('rw', db.projects, db.meta, async () => {
        if (await db.meta.get(key)) return 0
        const normalize = (title: string) => title.trim().normalize().toLowerCase()
        const titles = new Set((await db.projects.toArray()).map(p => normalize(p.title)))
        let count = 0
        const now = Date.now()
        for (const { title, synopsis } of drafts) {
          if (titles.has(normalize(title))) continue
          const time = now - count
          await db.projects.add({ id: newId(), title, synopsis, genre: '', tags: [], status: 'draft', createdAt: time, updatedAt: time })
          titles.add(normalize(title))
          count++
        }
        await db.meta.put({ key, value: true })
        return count
      })
      if (added < drafts.length) alert(added ? `Added ${added}. Existing stories were skipped.` : 'These stories have already been imported or have matching titles.')
      close()
    } catch {
      setMessage('Could not save stories. Check available storage and try again.')
      setBusy(false)
    }
  }
  return (
    <div className="mx-4 mb-4 rounded-[20px] bg-white p-4 text-black">
      <h2 className="text-lg font-semibold">{drafts.length ? 'Import stories' : 'Invalid story link'}</h2>
      {drafts.map((d, i) => <div key={i} className="mt-3 break-words">
        <p className="font-semibold">{d.title}</p>
        <p className="whitespace-pre-line text-sm text-black/60">{d.synopsis}</p>
      </div>)}
      {message && <p role="alert">{message}</p>}
      <div className="mt-4 flex items-center justify-between">
        <button disabled={busy} onClick={close}>Cancel</button>
        {!!drafts.length && <button disabled={busy} className="rounded-full bg-[var(--ui-ink)] px-4 py-2 font-semibold text-[var(--ui-on-ink)]" onClick={save}>
          {busy ? 'Saving…' : `Add ${drafts.length} stories`}
        </button>}
      </div>
    </div>
  )
}
