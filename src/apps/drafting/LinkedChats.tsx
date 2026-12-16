import { useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Chapter, type Chat } from '../../db/schema'
import { linkChat } from '../../db/drafting'
import { Sheet } from '../../ui/sheets'
import { ChatAvatar } from '../messages/PhoneScreen'
import { chatTitle } from '../messages/names'

const APP_LABEL: Record<NonNullable<Chat['app']>, string> = { imessage: 'iMessage', instagram: 'Instagram DM', tiktok: 'TikTok DM', x: 'X DM', whatsapp: 'WhatsApp' }
export const chatHref = (c: Chat) => (c.app === 'instagram' ? `/instagram/dm/${c.id}` : c.app === 'tiktok' ? `/tiktok/dm/${c.id}` : c.app === 'x' ? '/x/app' : c.app === 'whatsapp' ? '/whatsapp' : `/messages/${c.id}`)

/** Blueprint: the chats (Messages, Instagram / TikTok DMs) that belong to this chapter. */
export default function LinkedChats({ chapter }: { chapter: Chapter }) {
  const [sheet, setSheet] = useState(false)
  const data = useLiveQuery(async () => {
    const [chats, characters, chapters] = await Promise.all([
      db.chats.where({ projectId: chapter.projectId }).reverse().sortBy('updatedAt'),
      db.characters.where({ projectId: chapter.projectId }).toArray(),
      db.chapters.where({ projectId: chapter.projectId }).toArray(),
    ])
    return { chats, chars: new Map(characters.map((c) => [c.id, c])), chapters: new Map(chapters.map((c) => [c.id, c.title])) }
  }, [chapter.projectId])
  if (!data) return null
  const linked = data.chats.filter((c) => c.chapterId === chapter.id)
  const row = (c: Chat) => (
    <>
      <ChatAvatar chat={c} chars={data.chars} size={34} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px]">{chatTitle(c, data.chars) || 'Chat'}</span>
        <span className="block truncate text-[12.5px] text-black/45">
          {APP_LABEL[c.app ?? 'imessage']}
          {c.chapterId && c.chapterId !== chapter.id && ` · in ${data.chapters.get(c.chapterId) ?? 'another chapter'}`}
        </span>
      </span>
    </>
  )

  return (
    <>
      <h2 className="mb-2 mt-6 px-1 text-[20px] font-bold">Chats</h2>
      <div className="overflow-hidden rounded-[18px] border border-black/10 bg-white [&>*+*]:border-t [&>*+*]:border-black/[0.08]">
        {linked.map((c) => (
          <Link key={c.id} to={chatHref(c)} className="flex min-h-[54px] items-center gap-3 px-3 active:bg-black/[0.04]">
            {row(c)}
            <svg width="8" height="14" viewBox="0 0 8 14" className="shrink-0 text-black/25"><path d="m1 1 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </Link>
        ))}
        <button type="button" onClick={() => setSheet(true)} className="flex min-h-[50px] w-full items-center gap-2 px-4 text-[15px] text-[var(--ui-ink)] active:bg-black/[0.05]">
          {linked.length ? 'Link or Unlink Chats' : '+ Link a Chat'}
        </button>
      </div>
      <p className="mt-1.5 px-2 text-[13px] text-black/40">Chats from Messages, Instagram and TikTok that happen in this chapter.</p>

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Chats in this chapter">
        <div className="max-h-[55vh] overflow-y-auto rounded-[18px] bg-white [&>*+*]:border-t [&>*+*]:border-black/[0.08]">
          {data.chats.length === 0 && <p className="px-4 py-5 text-center text-[15px] text-black/40">No chats in this story yet. Start one in Messages, Instagram or TikTok.</p>}
          {data.chats.map((c) => {
            const on = c.chapterId === chapter.id
            return (
              <button key={c.id} type="button" onClick={() => linkChat(c.id, on ? undefined : chapter.id)} className="flex min-h-[56px] w-full items-center gap-3 px-3 text-left active:bg-black/[0.06]">
                {row(c)}
                {on && <span className="text-[var(--ui-ink)]">✓</span>}
              </button>
            )
          })}
        </div>
        <button type="button" onClick={() => setSheet(false)} className="mt-2 min-h-[54px] w-full rounded-[18px] bg-white text-[17px] font-semibold text-[var(--ui-ink)]">Done</button>
      </Sheet>
    </>
  )
}
