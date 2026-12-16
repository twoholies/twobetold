import { asApp } from '../../lib/appIdentity'
import { useState } from 'react'
import { setAppMode, useMode } from '../../lib/appearance'
import { MoonIcon, SunIcon } from '../../ui/AppMode'
import { Link, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Character, type Message } from '../../db/schema'
import { deleteChat } from '../../db/messages'
import { ActionSheet } from '../../ui/sheets'
import { BackPill, ChatAvatar, EdgeFade, glassStyle } from './PhoneScreen'
import { chatTitle, contactName } from './names'
import { theme } from './theme'

function preview(m: Message | undefined, chars: Map<string, Character>, povId: string, isGroup: boolean) {
  if (!m) return 'No messages yet'
  const who = isGroup ? (m.senderId === povId ? 'You: ' : `${contactName(chars.get(m.senderId))}: `) : ''
  switch (m.kind) {
    case 'text': return who + (m.text ?? '')
    case 'photo': {
      const n = m.assetIds?.length ?? 0
      return who + (n > 1 ? `Attachments: ${n} Photos` : 'Attachment: 1 Image')
    }
    case 'voice': return who + 'Audio Message'
    case 'file': return who + (m.file?.name || 'Attachment')
    case 'music': return who + [m.music?.title, m.music?.artist].filter(Boolean).join(' · ')
    case 'location': return who + (m.location?.mode === 'pin' ? 'Location' : 'Sharing location')
    case 'typing': return `${contactName(chars.get(m.senderId))} is typing…`
    case 'unsent': return 'Unsent message'
    default: return m.text ?? ''
  }
}

const SearchIcon = (c: string) => (
  <svg width="17" height="17" viewBox="0 0 17 17" fill="none" stroke={c} strokeWidth="2.1" strokeLinecap="round"><circle cx="7" cy="7" r="5.6" /><path d="m11.3 11.3 4.4 4.4" /></svg>
)
const ComposeIcon = (c: string) => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15.2 2.3 17.7 4.8 10 12.5l-3.3.8.8-3.3z" /><path d="M16 11v4.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 2 15.5v-9A2.5 2.5 0 0 1 4.5 4H9" /></svg>
)
const FilterIcon = (c: string) => (
  <svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke={c} strokeWidth="1.9" strokeLinecap="round"><path d="M1 2h16M4 7h10M7 12h4" /></svg>
)

export default function ChatList() {
  const navigate = useNavigate()
  const mode = useMode('messages')
  const t = theme(mode === 'dark')
  const g = glassStyle(t)
  const [editing, setEditing] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [storyId, setStoryId] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const data = useLiveQuery(async () => {
    const chats = await db.chats.orderBy('updatedAt').reverse().filter((c) => (c.app ?? 'imessage') === 'imessage').toArray()
    const projects = new Map((await db.projects.toArray()).map((p) => [p.id, p]))
    const chars = new Map((await db.characters.toArray()).map((c) => [c.id, asApp(c, 'messages')]))
    const last = await Promise.all(
      chats.map(async (c) => {
        const list = await db.messages.where('[chatId+order]').between([c.id, -Infinity], [c.id, Infinity]).toArray()
        return [...list].reverse().find((m) => m.kind !== 'timestamp')
      }),
    )
    return { chats, projects, chars, last }
  })

  const q = query.trim().toLowerCase()
  const rows = (data?.chats ?? [])
    .map((chat, i) => ({ chat, last: data!.last[i] }))
    .filter(({ chat }) => !storyId || chat.projectId === storyId)
    .filter(({ chat, last }) => !q || `${chatTitle(chat, data!.chars)} ${last?.text ?? ''}`.toLowerCase().includes(q))
  const storyIds = [...new Set((data?.chats ?? []).map((c) => c.projectId))]

  const remove = (id: string, name: string) => {
    if (confirm(`Delete the chat with ${name}? Its messages and photos are removed too.`)) deleteChat(id)
  }

  return (
    <div className="relative h-full overflow-hidden" style={{ background: t.bg, color: t.text }}>
      <div className="absolute inset-0 overflow-y-auto pb-[120px] pt-[calc(env(safe-area-inset-top)+64px)]">
        <h1 className="px-[20px] pb-[10px] text-[34px] font-bold tracking-tight">Messages</h1>
        {storyId && (
          <button onClick={() => setStoryId(null)} className="mx-[20px] mb-2 rounded-full px-3 py-1 text-[13px] font-medium" style={{ ...g, color: '#0a84ff' }}>
            {data?.projects.get(storyId)?.title || 'Untitled Story'} ✕
          </button>
        )}

        {data && data.chats.length === 0 && (
          <div className="flex flex-col items-center px-8 py-16 text-center">
            <div className="text-[20px] font-semibold">No chats yet</div>
            <p className="mt-2 text-[15px]" style={{ color: t.sub }}>Start a chat between characters from one of your stories.</p>
            <button onClick={() => navigate('/messages/new')} className="mt-5 rounded-full bg-[#0a84ff] px-6 py-2.5 text-[16px] font-semibold text-white active:scale-95">
              New Chat
            </button>
          </div>
        )}

        {data && rows.map(({ chat, last }) => {
          const name = chatTitle(chat, data.chars)
          return (
            <div key={chat.id} className="flex items-center">
              {editing && (
                <button aria-label={`Delete ${name}`} onClick={() => remove(chat.id, name)} className="ml-[16px] flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#ff3b30]">
                  <span className="h-[2px] w-[10px] rounded bg-white" />
                </button>
              )}
              <Link to={`/messages/${chat.id}`} className="flex min-w-0 flex-1 items-center gap-[12px] pl-[16px] active:opacity-60">
                <span className="py-[10px]"><ChatAvatar chat={chat} chars={data.chars} size={48} ring={t.bg} /></span>
                <div className="min-w-0 flex-1 self-stretch border-b py-[10px] pr-[16px]" style={{ borderColor: t.separator }}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[17px] font-semibold">{name}</span>
                    <span className="flex shrink-0 items-center gap-[6px] text-[15px]" style={{ color: t.sub }}>
                      {chat.screen.time}
                      <svg width="7" height="12" viewBox="0 0 7 12"><path d="m1 1 5 5-5 5" fill="none" stroke={t.sub} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                  </div>
                  <div className="line-clamp-2 text-[15px] leading-[20px]" style={{ color: t.sub }}>
                    {preview(last, data.chars, chat.povCharacterId, chat.isGroup)}
                  </div>
                  <div className="mt-[2px] truncate text-[11.5px] opacity-70" style={{ color: t.sub }}>
                    {data.projects.get(chat.projectId)?.title || 'Untitled Story'} · {data.chars.get(chat.povCharacterId)?.name || contactName(data.chars.get(chat.povCharacterId))}'s phone
                  </div>
                </div>
              </Link>
            </div>
          )
        })}
        {data && data.chats.length > 0 && rows.length === 0 && (
          <p className="px-8 py-12 text-center text-[15px]" style={{ color: t.sub }}>No results</p>
        )}
      </div>

      {/* top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[calc(env(safe-area-inset-top)+64px)]">
        <EdgeFade t={t} side="top" height="100%" />
        <div className="pointer-events-auto relative flex items-center justify-between px-[16px] pt-[calc(env(safe-area-inset-top)+8px)]">
          <div className="flex gap-[8px]">
            <Link to="/home" aria-label="Home"><BackPill t={t} /></Link>
            {!!data?.chats.length && (
              <button onClick={() => setEditing((v) => !v)} className="h-[44px] rounded-full px-[18px] text-[17px] font-medium" style={{ ...g, color: editing ? '#0a84ff' : t.text }}>
                {editing ? 'Done' : 'Edit'}
              </button>
            )}
          </div>
          <div className="flex gap-[8px]">
            <button aria-label={mode === 'dark' ? 'Light Mode' : 'Dark Mode'} onClick={() => setAppMode('messages', mode === 'dark' ? 'light' : 'dark')} className="flex h-[44px] w-[44px] items-center justify-center rounded-full" style={g}>
              {mode === 'dark' ? SunIcon(t.text) : MoonIcon(t.text)}
            </button>
            <button aria-label="Filter by story" onClick={() => setFilterOpen(true)} className="flex h-[44px] w-[44px] items-center justify-center rounded-full" style={g}>
              {FilterIcon(storyId ? '#0a84ff' : t.icon)}
            </button>
          </div>
        </div>
      </div>

      {/* bottom bar */}
      <div className="absolute inset-x-0 bottom-0 pb-[calc(env(safe-area-inset-bottom)+10px)]">
        <EdgeFade t={t} side="bottom" height="100%" />
        <div className="relative flex items-center gap-[12px] px-[16px] pt-[16px]">
          <label className="flex h-[48px] flex-1 items-center gap-[8px] rounded-full px-[16px]" style={g}>
            {SearchIcon(t.text)}
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className="min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-[var(--ph)]"
              style={{ color: t.text, ['--ph' as string]: t.sub }}
            />
          </label>
          <button aria-label="New chat" onClick={() => navigate('/messages/new')} className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full" style={g}>
            {ComposeIcon(t.text)}
          </button>
        </div>
      </div>

      <ActionSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Show chats from"
        actions={[
          { label: 'All Stories', selected: !storyId, onClick: () => setStoryId(null) },
          ...storyIds.map((id) => ({ label: data?.projects.get(id)?.title || 'Untitled Story', selected: storyId === id, onClick: () => setStoryId(id) })),
        ]}
      />
    </div>
  )
}
