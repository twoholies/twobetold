import { useRef, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Chat, type Message } from '../../db/schema'
import { chatMessages, deleteChat, updateChat, updateMessage } from '../../db/messages'
import { setAppMode, useMode } from '../../lib/appearance'
import { useAssetUrl } from '../../lib/useAssetUrl'
import { avatarColors, chatName, glass, GlassBtn, has, listTime, othersOf, previewOf, SAFE_BOTTOM, SAFE_TOP, toggleIn, useLive, WaAvatar, type Tab } from './common'
import { timesOf } from './Bubbles'
import { Group, Item, openChatWith } from './Pages'
import { Ticks, W } from './icons'

export type Row = { c: Chat; msgs: Message[] }

/** Every WhatsApp chat this account is in. */
export function useWaChats() {
  const L = useLive()
  return useLiveQuery(async () => {
    const chats = await db.chats.where({ projectId: L.projectId }).filter((c) => c.app === 'whatsapp' && (c.povCharacterId === L.me || c.participantIds.includes(L.me))).toArray()
    const rows = await Promise.all(chats.map(async (c) => ({ c, msgs: await chatMessages(c.id) })))
    const last = (r: Row) => { const ts = timesOf(r.msgs, r.c.createdAt); return ts.at(-1) ?? r.c.createdAt }
    return rows.sort((a, b) => last(b) - last(a))
  }, [L.projectId, L.me]) ?? []
}

const unreadCount = (r: Row, me: string) => r.msgs.filter((m) => m.senderId !== me && m.status !== 'read' && m.kind !== 'typing' && m.kind !== 'system').length

/** Big title + header buttons used by every tab. */
function TabHeader({ title, left, right, children }: { title: string; left?: ReactNode; right?: ReactNode; children?: ReactNode }) {
  const L = useLive()
  return (
    <div className="sticky top-0 z-10" style={{ paddingTop: SAFE_TOP, background: `linear-gradient(${L.t.bg} 75%, transparent)` }}>
      <div className="flex h-[52px] items-center justify-between px-[16px]">{left ?? <span />}<span className="flex gap-[10px]">{right}</span></div>
      <div className="px-[18px] pb-[8px] text-[34px] font-bold leading-[40px] tracking-tight">{title}</div>
      {children}
    </div>
  )
}

function SearchField({ q, setQ, placeholder = 'Search' }: { q: string; setQ: (v: string) => void; placeholder?: string }) {
  const L = useLive()
  return (
    <div className="mx-[16px] mb-[10px] flex h-[40px] items-center gap-[8px] rounded-full px-[12px]" style={{ background: L.t.field }}>
      <W.search c={L.t.sub} s={17} />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-[16.5px] outline-none" style={{ color: L.t.text }} />
    </div>
  )
}

export function ChatRow({ r, onOpen }: { r: Row; onOpen: () => void }) {
  const L = useLive()
  const { t } = L
  const { c, msgs } = r
  const press = useRef<number | undefined>(undefined)
  const held = useRef(false)
  const others = othersOf(c, L.me)
  const u = L.people.user(others[0] ?? L.me)
  const real = msgs.filter((m) => m.kind !== 'typing')
  const last = real.at(-1)
  const typing = msgs.find((m) => m.kind === 'typing' && m.senderId !== L.me)
  const times = timesOf(msgs, c.createdAt)
  const n = unreadCount(r, L.me)
  const markedUnread = has(c.wa?.unreadBy, L.me)
  const pinned = has(c.wa?.pinnedBy, L.me)
  const muted = has(c.wa?.mutedBy, L.me)
  const wa = (k: 'pinnedBy' | 'mutedBy' | 'favBy' | 'archivedBy' | 'unreadBy') => updateChat(c.id, { wa: { ...c.wa, [k]: toggleIn(c.wa?.[k], L.me) } })
  const manage = () => L.sheet(chatName(c, L.me, L.people), [
    { label: pinned ? 'Unpin' : 'Pin', onClick: () => wa('pinnedBy') },
    { label: n || markedUnread ? 'Mark as read' : 'Mark as unread', onClick: async () => {
      if (n) { for (const m of msgs) if (m.senderId !== L.me && m.status !== 'read') await updateMessage(m.id, { status: 'read' }) }
      if (n || markedUnread) { if (markedUnread) wa('unreadBy') } else wa('unreadBy')
    } },
    { label: has(c.wa?.favBy, L.me) ? 'Remove from Favorites' : 'Add to Favorites', onClick: () => wa('favBy') },
    { label: muted ? 'Unmute' : 'Mute', onClick: () => wa('mutedBy') },
    { label: has(c.wa?.archivedBy, L.me) ? 'Unarchive' : 'Archive', onClick: () => wa('archivedBy') },
    { label: 'Save chat as image', onClick: () => L.shot(c.id) },
    { label: 'Delete chat', tone: 'danger' as const, onClick: () => { if (confirm('Delete this chat?')) deleteChat(c.id) } },
  ])
  const who = last && c.isGroup && last.kind !== 'system' ? (last.senderId === L.me ? 'You' : L.people.user(last.senderId).name) : ''
  return (
    <button type="button" className="flex w-full items-center gap-[12px] pl-[16px] text-left active:bg-black/[0.04] select-none [-webkit-touch-callout:none]"
      onPointerDown={() => { held.current = false; press.current = window.setTimeout(() => { held.current = true; navigator.vibrate?.(10); manage() }, 450) }}
      onPointerUp={() => clearTimeout(press.current)} onPointerLeave={() => clearTimeout(press.current)}
      onContextMenu={(e) => { e.preventDefault(); clearTimeout(press.current); held.current = true; manage() }}
      onClick={() => { if (!held.current) onOpen() }}>
      <WaAvatar id={others[0]} assetId={c.isGroup ? c.groupAvatarAssetId : u.avatarAssetId} size={52} group={c.isGroup} />
      <div className="flex min-h-[72px] min-w-0 flex-1 flex-col justify-center border-b pr-[16px]" style={{ borderColor: t.line }}>
        <div className="flex items-center gap-[6px]">
          <span className="truncate text-[17px] font-medium">{chatName(c, L.me, L.people)}</span>
          <span className="ml-auto shrink-0 text-[14px]" style={{ color: n || markedUnread ? t.greenText : t.sub }}>{listTime(last ? times[msgs.indexOf(last)] : c.createdAt)}</span>
        </div>
        <div className="mt-[2px] flex items-start gap-[6px]">
          <span className="line-clamp-2 flex-1 text-[15px] leading-[20px]" style={{ color: t.sub }}>
            {typing ? <span style={{ color: t.greenText }}>typing…</span> : last ? (
              <>
                {last.senderId === L.me && last.kind !== 'system' && <span className="mr-[3px] inline-block align-[-1px]"><Ticks status={last.status} c={t.sub} blue={t.tick} s={15} /></span>}
                {who && <span style={{ color: t.text }}>{who}: </span>}
                {previewOf(last, last.senderId === L.me ? 'You' : L.people.user(last.senderId).name)}
              </>
            ) : ''}
          </span>
          <span className="flex shrink-0 items-center gap-[6px] pt-[2px]">
            {muted && <W.mutedSmall c={t.sub} s={16} />}
            {pinned && <W.pin c={t.sub} s={15} />}
            {(n > 0 || markedUnread) && <span className="flex h-[21px] min-w-[21px] items-center justify-center rounded-full px-[6px] text-[13px] font-semibold" style={{ background: muted ? t.sub : t.green, color: '#fff' }}>{n || ''}</span>}
          </span>
        </div>
      </div>
    </button>
  )
}

export function ChatsTab() {
  const L = useLive()
  const { t } = L
  const rows = useWaChats()
  const [filter, setFilter] = useState<'all' | 'unread' | 'fav' | 'groups'>('all')
  const [q, setQ] = useState('')
  const archived = rows.filter((r) => has(r.c.wa?.archivedBy, L.me))
  const shown = rows.filter((r) => !has(r.c.wa?.archivedBy, L.me))
    .filter((r) => filter === 'all' || (filter === 'unread' ? unreadCount(r, L.me) > 0 || has(r.c.wa?.unreadBy, L.me) : filter === 'fav' ? has(r.c.wa?.favBy, L.me) : r.c.isGroup))
    .filter((r) => !q.trim() || chatName(r.c, L.me, L.people).toLowerCase().includes(q.trim().toLowerCase()) || r.msgs.some((m) => (m.text ?? '').toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => Number(has(b.c.wa?.pinnedBy, L.me)) - Number(has(a.c.wa?.pinnedBy, L.me)))
  const archivedUnread = archived.filter((r) => unreadCount(r, L.me) > 0).length
  const unreadTotal = rows.filter((r) => unreadCount(r, L.me) > 0).length
  const chips: [typeof filter, string][] = [['all', 'All'], ['unread', unreadTotal ? `Unread ${unreadTotal}` : 'Unread'], ['fav', 'Favorites'], ['groups', 'Groups']]
  const menu = () => L.sheet(undefined, [
    { label: 'Select chats', onClick: () => undefined },
    { label: 'Mark all as read', onClick: async () => { for (const r of rows) for (const m of r.msgs) if (m.senderId !== L.me && m.status !== 'read') await updateMessage(m.id, { status: 'read' }) } },
    { label: 'New group', onClick: () => L.push({ k: 'newgroup' }) },
  ])
  return (
    <>
      <TabHeader title="Chats"
        left={<GlassBtn label="More" onClick={menu}><W.dots c={t.text} s={20} /></GlassBtn>}
        right={<>
          <GlassBtn label="Camera"><W.camera c={t.text} s={21} /></GlassBtn>
          <button type="button" aria-label="New chat" onClick={() => L.push({ k: 'newchat' })} className="flex h-[38px] w-[38px] items-center justify-center rounded-full" style={{ background: t.green }}><W.plus c="#fff" s={22} w={2.4} /></button>
        </>}>
        <SearchField q={q} setQ={setQ} placeholder="Ask Meta AI or Search" />
        <div className="flex gap-[8px] overflow-x-auto px-[16px] pb-[8px]">
          {chips.map(([k, label]) => (
            <button key={k} type="button" onClick={() => setFilter(k)} className="h-[32px] shrink-0 rounded-full px-[14px] text-[15px] font-medium"
              style={filter === k ? { background: t.chipOn, color: t.chipOnText, boxShadow: `inset 0 0 0 1px ${t.dark ? '#1f7a52' : '#a8e6b8'}` } : { color: t.sub, boxShadow: `inset 0 0 0 1px ${t.line}` }}>{label}</button>
          ))}
          <button type="button" aria-label="Add list" className="flex h-[32px] w-[38px] shrink-0 items-center justify-center rounded-full" style={{ boxShadow: `inset 0 0 0 1px ${t.line}` }}><W.plus c={t.text} s={18} /></button>
        </div>
      </TabHeader>
      {archived.length > 0 && filter === 'all' && (
        <button type="button" onClick={() => L.push({ k: 'archived' })} className="flex w-full items-center gap-[12px] pl-[16px] text-left">
          <span className="flex w-[52px] justify-center"><W.archive c={t.sub} s={24} /></span>
          <span className="flex h-[52px] flex-1 items-center border-b pr-[16px]" style={{ borderColor: t.line }}>
            <span className="flex-1 text-[17px]" style={{ color: t.sub }}>Archived</span>
            {archivedUnread > 0 && <span className="text-[15px] font-medium" style={{ color: t.greenText }}>{archivedUnread}</span>}
          </span>
        </button>
      )}
      {shown.map((r) => <ChatRow key={r.c.id} r={r} onOpen={() => L.push({ k: 'chat', id: r.c.id })} />)}
      {!shown.length && (
        <div className="px-[40px] pt-[50px] text-center">
          <div className="text-[17px] font-semibold">{filter === 'all' ? 'No chats yet' : 'No chats here'}</div>
          <div className="mt-[6px] text-[15px] leading-[20px]" style={{ color: t.sub }}>Tap the + button to message another character. Switch accounts in the You tab to reply as them.</div>
        </div>
      )}
      <div className="flex items-center justify-center gap-[6px] pb-[130px] pt-[22px] text-[13px]" style={{ color: t.sub }}>
        <W.lock c={t.sub} s={12} w={2.2} />Your personal messages are <span style={{ color: t.greenText }}>end-to-end encrypted</span>
      </div>
    </>
  )
}

export function Archived() {
  const L = useLive()
  const rows = useWaChats().filter((r) => has(r.c.wa?.archivedBy, L.me))
  return (
    <div className="absolute inset-0 overflow-y-auto" style={{ background: L.t.bg, color: L.t.text }}>
      <div className="sticky top-0 z-10 flex h-[56px] items-center justify-center" style={{ marginTop: SAFE_TOP }}>
        <span className="absolute left-[12px]"><GlassBtn label="Back" onClick={L.pop} size={44}><W.back c={L.t.text} s={22} /></GlassBtn></span>
        <span className="text-[17px] font-semibold">Archived</span>
      </div>
      <p className="px-[30px] pb-[10px] text-center text-[13px]" style={{ color: L.t.sub }}>These chats are unarchived when new messages are received. <span style={{ color: L.t.greenText }}>Tap to change</span></p>
      {rows.map((r) => <ChatRow key={r.c.id} r={r} onOpen={() => L.push({ k: 'chat', id: r.c.id })} />)}
    </div>
  )
}

function StatusCard({ id }: { id: string }) {
  const L = useLive()
  const u = L.people.user(id)
  const url = useAssetUrl(u.avatarAssetId)
  const [bg] = avatarColors(id)
  return (
    <div className="relative h-[172px] w-[100px] shrink-0 overflow-hidden rounded-[16px]" style={{ background: url ? `center/cover url(${url})` : bg }}>
      <div className="absolute inset-0 bg-gradient-to-b from-transparent from-50% to-black/45" />
      <span className="absolute left-[7px] top-[7px] inline-flex rounded-full p-[2px]" style={{ background: L.t.green }}><span className="inline-flex rounded-full p-[1.5px]" style={{ background: '#fff' }}><WaAvatar id={id} assetId={u.avatarAssetId} size={34} /></span></span>
      <div className="absolute inset-x-[8px] bottom-[8px] line-clamp-2 text-[14px] font-semibold leading-[17px] text-white drop-shadow">{u.name}</div>
    </div>
  )
}

export function UpdatesTab() {
  const L = useLive()
  const { t } = L
  const me = L.people.user(L.me)
  const others = L.people.chars.filter((c) => c.id !== L.me)
  return (
    <>
      <TabHeader title="Updates" left={<GlassBtn label="More"><W.dots c={t.text} s={20} /></GlassBtn>} />
      <div className="flex items-center justify-between px-[18px] pb-[12px] pt-[6px]">
        <span className="text-[21px] font-bold">Status</span>
        <span className="flex gap-[10px]"><span className="flex h-[32px] w-[32px] items-center justify-center rounded-full" style={{ background: t.field }}><W.camera c={t.text} s={18} /></span><span className="flex h-[32px] w-[32px] items-center justify-center rounded-full" style={{ background: t.field }}><W.pencil c={t.text} s={17} /></span></span>
      </div>
      <div className="flex gap-[8px] overflow-x-auto px-[16px] pb-[22px]">
        <div className="relative flex h-[172px] w-[100px] shrink-0 flex-col items-center overflow-hidden rounded-[16px] pt-[28px]" style={{ background: t.dark ? '#1c1c1e' : '#f4f4f4', boxShadow: `inset 0 0 0 1px ${t.line}` }}>
          <span className="relative"><WaAvatar id={L.me} assetId={me.avatarAssetId} size={52} /><span className="absolute -bottom-[2px] -right-[4px] flex h-[22px] w-[22px] items-center justify-center rounded-full border-2" style={{ background: t.green, borderColor: t.dark ? '#1c1c1e' : '#f4f4f4' }}><W.plus c="#fff" s={13} w={3} /></span></span>
          <div className="absolute bottom-[12px] text-[14px] font-semibold">Add status</div>
        </div>
        {others.map((c) => <StatusCard key={c.id} id={c.id} />)}
      </div>
      <div className="flex items-center justify-between px-[18px] pb-[4px]"><span className="text-[21px] font-bold">Channels</span><span className="text-[15px] font-medium" style={{ color: t.greenText }}>Explore</span></div>
      <p className="px-[18px] pb-[14px] text-[15px] leading-[20px]" style={{ color: t.sub }}>Stay updated on topics that matter to you. Find channels to follow below.</p>
      <div className="h-[140px]" />
    </>
  )
}

/** Communities tab: groups this account is in, shown as communities. */
export function CommunitiesTab() {
  const L = useLive()
  const { t } = L
  const groups = useWaChats().filter((r) => r.c.isGroup)
  return (
    <>
      <TabHeader title="Communities" left={<GlassBtn label="More"><W.dots c={t.text} s={20} /></GlassBtn>} right={<GlassBtn label="New group" onClick={() => L.push({ k: 'newgroup' })}><W.plus c={t.text} s={21} /></GlassBtn>} />
      <button type="button" onClick={() => L.push({ k: 'newgroup' })} className="flex w-full items-center gap-[14px] px-[16px] py-[10px] text-left">
        <span className="relative flex h-[52px] w-[52px] items-center justify-center rounded-[14px]" style={{ background: t.field }}><W.group c={t.sub} s={28} /><span className="absolute -bottom-[3px] -right-[3px] flex h-[22px] w-[22px] items-center justify-center rounded-full border-2" style={{ background: t.green, borderColor: t.bg }}><W.plus c="#fff" s={13} w={3} /></span></span>
        <span className="text-[17px] font-semibold">New community</span>
      </button>
      <div className="mx-[16px] my-[8px] h-[8px] rounded-full" style={{ background: t.field }} />
      {groups.map((r) => (
        <button key={r.c.id} type="button" onClick={() => L.push({ k: 'chat', id: r.c.id })} className="flex w-full items-center gap-[14px] px-[16px] py-[8px] text-left">
          <span className="overflow-hidden rounded-[14px]"><WaAvatar id={r.c.id} assetId={r.c.groupAvatarAssetId} size={52} group style={{ borderRadius: 14 }} /></span>
          <span className="min-w-0 flex-1"><span className="block truncate text-[17px] font-semibold">{chatName(r.c, L.me, L.people)}</span><span className="block truncate text-[14px]" style={{ color: t.sub }}>{othersOf(r.c, L.me).length + 1} members</span></span>
        </button>
      ))}
      {!groups.length && <p className="px-[40px] pt-[30px] text-center text-[15px]" style={{ color: t.sub }}>Stay connected with a community: groups you make show up here.</p>}
      <div className="h-[140px]" />
    </>
  )
}

export function CallsTab() {
  const L = useLive()
  const { t } = L
  const others = L.people.chars.filter((c) => c.id !== L.me).map((c) => L.people.user(c.id))
  return (
    <>
      <TabHeader title="Calls" left={<GlassBtn label="More"><W.dots c={t.text} s={20} /></GlassBtn>} right={<GlassBtn label="New call"><W.plus c={t.text} s={21} /></GlassBtn>} />
      <div className="mx-[16px] mb-[18px] flex gap-[8px]">
        {([[W.phone, 'Call'], [W.calls, 'Schedule'], [W.qr, 'Keypad'], [W.star, 'Favourites']] as const).map(([Ic, label]) => (
          <span key={label} className="flex h-[70px] flex-1 flex-col items-center justify-center gap-[6px] rounded-[18px] text-[13px]" style={{ background: t.dark ? '#1c1c1e' : '#f2f2f4' }}><Ic c={t.text} s={22} />{label}</span>
        ))}
      </div>
      <div className="px-[18px] pb-[6px] text-[21px] font-bold">Recent</div>
      {others.map((u) => (
        <div key={u.id} className="flex items-center gap-[12px] pl-[16px]">
          <WaAvatar id={u.id} assetId={u.avatarAssetId} size={46} />
          <div className="flex min-h-[64px] flex-1 items-center border-b pr-[16px]" style={{ borderColor: t.line }}>
            <span className="min-w-0 flex-1"><span className="block truncate text-[17px] font-semibold">{u.name}</span><span className="flex items-center gap-[4px] text-[14px]" style={{ color: t.sub }}><W.phone c={t.sub} s={13} />Outgoing</span></span>
            <W.info c={t.greenText} s={22} />
          </div>
        </div>
      ))}
      <div className="h-[140px]" />
    </>
  )
}

export function ContactsTab({ onOpen }: { onOpen: (chatId: string) => void }) {
  const L = useLive()
  const { t } = L
  const [q, setQ] = useState('')
  const list = L.people.chars.filter((c) => c.id !== L.me).map((c) => L.people.user(c.id)).filter((u) => !q.trim() || u.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => a.name.localeCompare(b.name))
  return (
    <>
      <TabHeader title="Contacts" right={<GlassBtn label="New contact" onClick={L.addAccount}><W.personPlus c={t.text} s={21} /></GlassBtn>}>
        <SearchField q={q} setQ={setQ} placeholder="Search name or number" />
      </TabHeader>
      {list.map((u) => (
        <button key={u.id} type="button" onClick={async () => onOpen(await openChatWith(L.projectId, L.me, u.id))} className="flex w-full items-center gap-[12px] pl-[16px] text-left">
          <WaAvatar id={u.id} assetId={u.avatarAssetId} size={44} />
          <span className="flex min-h-[62px] min-w-0 flex-1 flex-col justify-center border-b pr-[16px]" style={{ borderColor: t.line }}>
            <span className="truncate text-[17px] font-semibold">{u.name}</span><span className="truncate text-[14px]" style={{ color: t.sub }}>{u.about}</span>
          </span>
        </button>
      ))}
      <div className="py-[18px] text-center text-[13px]" style={{ color: t.sub }}>{list.length} contacts on WhatsApp</div>
      <div className="h-[120px]" />
    </>
  )
}

export function YouTab({ onExit }: { onExit: () => void }) {
  const L = useLive()
  const { t } = L
  const mode = useMode('whatsapp')
  const me = L.people.user(L.me)
  const soon = () => undefined
  return (
    <div style={{ background: t.dark ? '#000' : '#f2f2f7', minHeight: '100%' }}>
      <div className="sticky top-0 z-10" style={{ paddingTop: SAFE_TOP }}>
        <div className="relative flex h-[56px] items-center justify-between px-[16px]">
          <GlassBtn label="Search"><W.search c={t.text} s={20} /></GlassBtn>
          <span className="flex h-[38px] items-center gap-[18px] rounded-full px-[14px]" style={glass(t)}><W.qr c={t.text} s={20} /><button type="button" aria-label="Edit profile" onClick={() => L.push({ k: 'profile' })}><W.pencil c={t.text} s={20} /></button></span>
        </div>
      </div>
      <div className="flex flex-col items-center pb-[20px] pt-[4px]">
        <button type="button" onClick={() => L.push({ k: 'profile' })}><WaAvatar id={L.me} assetId={me.avatarAssetId} size={100} /></button>
        <div className="mt-[10px] text-[26px] font-bold">{me.name}</div>
        <div className="mt-[2px] max-w-[80%] truncate text-[15px]" style={{ color: t.sub }}>{me.about}</div>
        <div className="text-[15px]" style={{ color: t.sub }}>{me.phone}</div>
      </div>
      <Group header="Accounts (switch to reply as them)">
        {L.people.chars.map((c) => {
          const u = L.people.user(c.id)
          return (
            <button key={c.id} type="button" onClick={() => L.switchTo(c.id)} className="flex h-[58px] w-full items-center gap-[12px] px-[16px] text-left" style={{ borderColor: t.line }}>
              <WaAvatar id={c.id} assetId={u.avatarAssetId} size={38} />
              <span className="min-w-0 flex-1"><span className="block truncate text-[16.5px] font-medium">{u.name}</span><span className="block truncate text-[13px]" style={{ color: t.sub }}>{u.phone}</span></span>
              {c.id === L.me && <W.checkCircle c={t.green} s={22} />}
            </button>
          )
        })}
        <Item icon={<W.plus c={t.greenText} s={22} />} label={<span style={{ color: t.greenText }}>Add account</span>} chevron={false} onClick={L.addAccount} />
      </Group>
      <Group>
        <Item icon={<W.star c={t.text} s={22} />} label="Starred" onClick={soon} />
        <Item icon={<W.media c={t.text} s={22} />} label="Linked devices" onClick={soon} />
      </Group>
      <Group>
        <Item icon={<W.key c={t.text} s={22} />} label="Account" onClick={soon} />
        <Item icon={<W.lock c={t.text} s={22} />} label="Privacy" onClick={soon} />
        <Item icon={<W.chat c={t.text} s={22} />} label="Chats" onClick={soon} />
        <Item icon={<W.palette c={t.text} s={22} />} label="Appearance" detail={mode === 'dark' ? 'Dark' : 'Light'} onClick={() => setAppMode('whatsapp', mode === 'dark' ? 'light' : 'dark')} />
        <Item icon={<W.bell c={t.text} s={22} />} label="Notifications" onClick={soon} />
        <Item icon={<W.swap c={t.text} s={22} />} label="Storage and data" onClick={soon} />
      </Group>
      <Group><Item icon={<W.heart c={t.text} s={22} />} label="Invite a friend" onClick={soon} /></Group>
      <Group><Item icon={<W.info c={t.text} s={22} />} label="Help and feedback" onClick={soon} /></Group>
      <Group><Item icon={<W.exit c="#ff3b30" s={22} />} label="Exit WhatsApp" danger onClick={onExit} /></Group>
      <div className="h-[130px]" />
    </div>
  )
}

/** Floating glass tab bar (iOS 26). */
export function TabBar({ tab, onTab, unread }: { tab: Tab | null; onTab: (t: Tab) => void; unread: number }) {
  const L = useLive()
  const { t } = L
  const me = L.people.user(L.me)
  const items: [Tab, string, (on: boolean) => ReactNode][] = [
    ['updates', 'Updates', (on) => <W.updates c={on ? t.text : t.text} s={25} fill={on} />],
    ['calls', 'Calls', (on) => <W.calls c={t.text} s={24} fill={on} />],
    ['communities', 'Communities', (on) => <W.communities c={t.text} s={27} fill={on} />],
    ['chats', 'Chats', (on) => <W.chats c={t.text} s={25} fill={on} />],
    ['you', 'You', () => <WaAvatar id={L.me} assetId={me.avatarAssetId} size={26} />],
  ]
  return (
    <div className="absolute inset-x-0 bottom-0 z-30 px-[14px]" style={{ paddingBottom: SAFE_BOTTOM }}>
      <div className="flex h-[62px] items-center rounded-full px-[4px]" style={glass(t)}>
        {items.map(([k, label, icon]) => {
          const on = tab === k
          return (
            <button key={k} type="button" onClick={() => onTab(k)} className="relative flex h-[54px] flex-1 flex-col items-center justify-center gap-[1px] rounded-full text-[11.5px] font-medium"
              style={{ background: on ? (t.dark ? 'rgb(255 255 255 / 0.12)' : 'rgb(0 0 0 / 0.07)') : undefined, color: t.text }}>
              {icon(on)}{label}
              {k === 'chats' && unread > 0 && <span className="absolute right-[12%] top-[4px] flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-[5px] text-[11.5px] font-semibold text-white" style={{ background: t.green }}>{unread}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export const totalUnread = (rows: Row[], me: string) => rows.filter((r) => !has(r.c.wa?.archivedBy, me) && (unreadCount(r, me) > 0 || has(r.c.wa?.unreadBy, me))).length
