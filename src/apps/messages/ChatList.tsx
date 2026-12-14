import { Link, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Character, type Message } from '../../db/schema'
import { NavButton, Page } from '../../ui/ios'
import { ChatAvatar } from './PhoneScreen'
import { chatTitle, contactName } from './names'

function preview(m: Message | undefined, chars: Map<string, Character>, povId: string, isGroup: boolean) {
  if (!m) return 'No messages yet'
  const who = m.senderId === povId ? 'You: ' : isGroup ? `${contactName(chars.get(m.senderId))}: ` : ''
  switch (m.kind) {
    case 'text': return who + (m.text ?? '')
    case 'typing': return `${contactName(chars.get(m.senderId))} is typing…`
    case 'unsent': return 'Unsent message'
    case 'timestamp': return m.text ?? ''
    default: return who + m.kind
  }
}

export default function ChatList() {
  const navigate = useNavigate()
  const data = useLiveQuery(async () => {
    const chats = await db.chats.orderBy('updatedAt').reverse().toArray()
    const projects = new Map((await db.projects.toArray()).map((p) => [p.id, p]))
    const chars = new Map((await db.characters.toArray()).map((c) => [c.id, c]))
    const last = await Promise.all(
      chats.map(async (c) => {
        const list = await db.messages.where('[chatId+order]').between([c.id, -Infinity], [c.id, Infinity]).toArray()
        return [...list].reverse().find((m) => m.kind !== 'timestamp')
      }),
    )
    return { chats, projects, chars, last }
  })

  return (
    <Page
      title="Messages"
      back="/home"
      backLabel="Home"
      right={
        <NavButton onClick={() => navigate('/messages/new')} label="New chat">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2.5 17.5 5.5 9 14l-4 1 1-4z" /><path d="M16 11v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5" /></svg>
        </NavButton>
      }
    >
      {data?.chats.length === 0 && (
        <div className="mx-4 flex flex-col items-center rounded-[22px] bg-white px-6 py-10 text-center">
          <div className="text-[20px] font-semibold">No chats yet</div>
          <p className="mt-2 text-[15px] text-black/50">Start a chat between characters from one of your stories.</p>
          <button onClick={() => navigate('/messages/new')} className="mt-5 rounded-full bg-[#0b84fe] px-6 py-2.5 text-[16px] font-semibold text-white active:scale-95">
            New Chat
          </button>
        </div>
      )}
      <div className="mx-4 overflow-hidden rounded-[22px] bg-white">
        {data?.chats.map((chat, i) => (
          <Link key={chat.id} to={`/messages/${chat.id}`} className="flex items-center gap-3 border-b border-black/[0.07] px-4 py-3 last:border-0 active:bg-black/[0.05]">
            <ChatAvatar chat={chat} chars={data.chars} size={52} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-[17px] font-semibold">{chatTitle(chat, data.chars)}</span>
                <span className="shrink-0 text-[13px] text-black/40">{chat.screen.time}</span>
              </div>
              <div className="line-clamp-2 text-[15px] leading-snug text-black/50">
                {preview(data.last[i], data.chars, chat.povCharacterId, chat.isGroup)}
              </div>
              <div className="mt-0.5 truncate text-[12px] text-black/35">
                {data.projects.get(chat.projectId)?.title || 'Untitled Story'} · {data.chars.get(chat.povCharacterId)?.name || contactName(data.chars.get(chat.povCharacterId))}'s phone
              </div>
            </div>
          </Link>
        ))}
      </div>
    </Page>
  )
}
