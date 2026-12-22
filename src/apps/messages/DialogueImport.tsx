import { dialogueOf, dialoguesOf } from '../../db/dialogues'
import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Character, type Chat, type Message } from '../../db/schema'
import { addMessage } from '../../db/messages'
import Avatar from '../../ui/Avatar'
import { Sheet } from '../../ui/sheets'
import { contactName } from './names'

/** Rich text of a dialogue line → one plain text per paragraph (each becomes a bubble). */
export function dialogueTexts(html: string) {
  const doc = new DOMParser().parseFromString(html.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div)>/gi, '\n'), 'text/html')
  return (doc.body.textContent ?? '').split(/\n+/).map((s) => s.trim()).filter(Boolean)
}

/**
 * Pick dialogue lines from a chapter and add them to the chat as text messages,
 * sent by each line's speaker. Lines already in the chat start unticked.
 */
export function DialogueImport({ chat, chars, messages, open, onClose, afterId, commit, onAdded, who, speakerId }: {
  chat: Chat
  chars: Map<string, Character>
  messages: Message[]
  open: boolean
  onClose: () => void
  afterId?: string | null
  commit: (fn: () => Promise<unknown>) => Promise<unknown>
  onAdded?: (lastId: string) => void
  /** Instagram / TikTok DMs: usernames and that app's photos */
  who?: (id: string) => { name: string; avatarAssetId?: string }
  speakerId?: (characterId: string) => string
}) {
  const chapters = useLiveQuery(() => db.chapters.where({ projectId: chat.projectId }).sortBy('order'), [chat.projectId]) ?? []
  const [chapterId, setChapterId] = useState(chat.chapterId ?? '')
  useEffect(() => {
    if (chapters.length && !chapters.some((c) => c.id === chapterId)) setChapterId(chat.chapterId && chapters.some((c) => c.id === chat.chapterId) ? chat.chapterId : chapters[0].id)
  }, [chapters, chapterId, chat.chapterId])
  const chapter = chapters.find(c => c.id === chapterId)
  const groups = chapter ? dialoguesOf(chapter) : []
  const [selected, select] = useState('')
  const active = groups.find(g => g.id === selected) ?? groups[0]
  const all = useLiveQuery(() => (chapterId ? db.dialogue.where({ chapterId }).sortBy('order') : []), [chapterId]) ?? []
  const lines = all.filter(l => l.chapterId === chapterId && dialogueOf(l) === active?.id)
  const members = useMemo(() => new Set([chat.povCharacterId, ...chat.participantIds]), [chat])
  const existing = useMemo(() => new Set(messages.filter((m) => m.kind === 'text').map((m) => `${m.senderId}\u0000${m.text?.trim()}`)), [messages])

  const rows = lines.map((line) => {
    const l = speakerId ? { ...line, characterId: speakerId(line.characterId) } : line
    const texts = dialogueTexts(l.html)
    const inChat = members.has(l.characterId)
    const added = texts.length > 0 && texts.every((t) => existing.has(`${l.characterId}\u0000${t}`))
    return { l, texts, inChat, added, usable: inChat && texts.length > 0 }
  })
  const [picked, setPicked] = useState<Set<string>>(new Set())
  // a fresh default whenever the chapter (or its lines) change: everything usable and not yet in the chat
  const key = `${chapterId}:${lines.map((l) => l.id).join()}`
  useEffect(() => {
    setPicked(new Set(rows.filter((r) => r.usable && !r.added).map((r) => r.l.id)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, open])

  const chosen = rows.filter((r) => r.usable && picked.has(r.l.id))
  const count = chosen.reduce((a, r) => a + r.texts.length, 0)
  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })

  const addAll = async () => {
    let after = afterId ?? null
    await commit(async () => {
      for (const r of chosen) {
        for (const text of r.texts) after = await addMessage(chat.id, { kind: 'text', senderId: r.l.characterId, text }, after)
      }
    })
    if (after) onAdded?.(after)
    onClose()
  }

  const base = (id: string) => who?.(id).name ?? contactName(chars.get(id))
  const name = (id: string) => (id === chat.povCharacterId ? `${base(id)} (Me)` : base(id))
  return (
    <Sheet open={open} onClose={onClose} title={`Dialogue → messages${afterId ? ' (after selected message)' : ''}`}>
      {chapters.length === 0 ? (
        <p className="px-4 py-6 text-center text-[15px] text-black/50">This story has no chapters yet. Write dialogue in the Drafting Kit first.</p>
      ) : (
        <>
          <div className="flex gap-1.5 overflow-x-auto px-2 pb-3">
            {chapters.map((c, i) => (
              <button
                key={c.id}
                type="button"
                onClick={() => { setChapterId(c.id); select('') }}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[14px] font-medium ${chapterId === c.id ? 'bg-[var(--ui-ink)] text-[var(--ui-on-ink)]' : 'bg-black/[0.06]'}`}
              >
                {c.title.trim() || `Chapter ${i + 1}`}{c.id === chat.chapterId ? ' · linked' : ''}
              </button>
            ))}
          </div>
          {groups.length > 1 && (
            <div className="mx-2 mb-3">
              <select aria-label="Dialogue" className="w-full truncate rounded-xl bg-black/5 px-3 py-2 text-[16px]"
                value={active.id} onChange={e => select(e.target.value)}>
                {groups.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
              </select>
            </div>
          )}
          {rows.length === 0 && <p className="px-4 py-6 text-center text-[15px] text-black/50">No lines in this dialogue.</p>}
          {rows.length > 0 && (
            <div className="mb-3 flex items-center justify-between px-3 text-[13px] font-medium text-black/50">
              <span>{picked.size} of {rows.filter((r) => r.usable).length} lines</span>
              <span className="flex gap-3">
                <button type="button" className="text-[var(--ui-ink)]" onClick={() => setPicked(new Set(rows.filter((r) => r.usable).map((r) => r.l.id)))}>All</button>
                <button type="button" className="text-[var(--ui-ink)]" onClick={() => setPicked(new Set())}>None</button>
              </span>
            </div>
          )}
          <div className="overflow-hidden rounded-[14px] bg-white">
            {rows.map((r) => {
              const c = chars.get(r.l.characterId)
              const on = r.usable && picked.has(r.l.id)
              return (
                <button
                  key={r.l.id}
                  type="button"
                  disabled={!r.usable}
                  onClick={() => toggle(r.l.id)}
                  aria-pressed={on}
                  className="flex w-full items-start gap-3 border-b border-black/[0.06] px-3 py-2.5 text-left last:border-0 disabled:opacity-40"
                >
                  <span className={`mt-1 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 ${on ? 'border-[var(--ui-ink)] bg-[var(--ui-ink)]' : 'border-black/20'}`}>
                    {on && <svg width="12" height="12" viewBox="0 0 12 12"><path d="m2.5 6.2 2.4 2.4 4.6-5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                  </span>
                  <Avatar assetId={who ? who(r.l.characterId).avatarAssetId : c?.avatarAssetId} name={r.l.characterId ? base(r.l.characterId) : '?'} size={28} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-black/60">
                      {r.l.characterId ? name(r.l.characterId) : 'No speaker'}
                      {!r.inChat && r.l.characterId && <span className="font-normal"> · not in this chat</span>}
                      {r.added && <span className="font-normal text-[#34c759]"> · already added</span>}
                    </span>
                    <span className="block text-[15px] leading-snug">{r.texts.join(' / ') || <span className="text-black/30">Empty line</span>}</span>
                  </span>
                </button>
              )
            })}
          </div>
          <button
            type="button"
            disabled={!count}
            onClick={addAll}
            className="mt-3 h-12 w-full rounded-[14px] bg-[var(--ui-ink)] text-[17px] font-semibold text-white disabled:opacity-40"
          >
            Add {count} Message{count === 1 ? '' : 's'}
          </button>
          <p className="px-3 pt-2 text-[12px] text-black/45">Each line is sent by its speaker; a line with several paragraphs becomes several bubbles. Bold / italic are dropped. You can still edit, reorder or type messages by hand afterwards.</p>
        </>
      )}
    </Sheet>
  )
}
