import { useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Message } from '../../db/schema'
import { addMessage, chatMessages, createChat, deleteChat, deleteMessage, updateChat, updateMessage } from '../../db/messages'
import { saveImage, updateCharacter } from '../../db/drafting'
import { pickFiles } from '../../lib/files'
import { setAppIdentity } from '../../lib/appIdentity'
import { useAsset } from '../../lib/useAssetUrl'
import { chatName, clock, glass, useDoodle, GlassBtn, has, othersOf, previewOf, SAFE_TOP, toggleIn, useLive, WaAvatar } from './common'
import { chatTheme, timesOf, useWallpaper } from './Bubbles'
import { statusLine } from './ChatRoom'
import { W } from './icons'
import { WALL_COLORS } from './theme'

/** A pushed page with a glass header (back on the left, title in the middle). */
export function Page({ title, right, children, left, bg }: { title: string; right?: ReactNode; left?: ReactNode; children: ReactNode; bg?: string }) {
  const L = useLive()
  const { t } = L
  return (
    <div className="absolute inset-0 overflow-y-auto overscroll-contain" style={{ background: bg ?? (t.dark ? '#000' : '#f2f2f7'), color: t.text }}>
      <div className="sticky top-0 z-10" style={{ paddingTop: SAFE_TOP }}>
        <div className="relative flex h-[56px] items-center justify-center px-[12px]">
          <span className="absolute left-[12px]">{left ?? <GlassBtn label="Back" onClick={L.pop} size={44}><W.back c={t.text} s={22} /></GlassBtn>}</span>
          {title && <span className="rounded-full px-[16px] py-[8px] text-[17px] font-semibold" style={glass(t)}>{title}</span>}
          {right && <span className="absolute right-[12px]">{right}</span>}
        </div>
      </div>
      {children}
      <div className="h-[60px]" />
    </div>
  )
}

export function Group({ children, header, footer }: { children: ReactNode; header?: string; footer?: string }) {
  const L = useLive()
  return (
    <div className="mx-[16px] mb-[18px]">
      {header && <div className="px-[16px] pb-[6px] text-[13px] font-medium" style={{ color: L.t.sub }}>{header}</div>}
      <div className="overflow-hidden rounded-[22px] [&>*+*]:border-t" style={{ background: L.t.card, borderColor: L.t.line }}>{children}</div>
      {footer && <div className="px-[16px] pt-[6px] text-[13px]" style={{ color: L.t.sub }}>{footer}</div>}
    </div>
  )
}

export function Item({ icon, label, detail, onClick, danger, chevron = true, right }: { icon?: ReactNode; label: ReactNode; detail?: ReactNode; onClick?: () => void; danger?: boolean; chevron?: boolean; right?: ReactNode }) {
  const L = useLive()
  const { t } = L
  return (
    <button type="button" onClick={onClick} className="flex min-h-[50px] w-full items-center gap-[14px] px-[16px] text-left active:opacity-60" style={{ borderColor: t.line }}>
      {icon && <span className="flex w-[24px] shrink-0 justify-center">{icon}</span>}
      <span className="min-w-0 flex-1 truncate text-[16.5px]" style={{ color: danger ? '#ff3b30' : t.text }}>{label}</span>
      {detail !== undefined && <span className="shrink-0 text-[16px]" style={{ color: t.sub }}>{detail}</span>}
      {right}
      {chevron && onClick && !danger && <W.chevron c={t.sub} s={15} />}
    </button>
  )
}

const pad = (n: number) => String(n).padStart(2, '0')

/* ---------- Edit message (simulator) ---------- */

export function EditMessage({ id }: { id: string }) {
  const L = useLive()
  const { t } = L
  const m = useLiveQuery(() => db.messages.get(id), [id])
  const chat = useLiveQuery(() => (m ? db.chats.get(m.chatId) : undefined), [m?.chatId])
  const msgs = useLiveQuery(() => (m ? chatMessages(m.chatId) : []), [m?.chatId]) ?? []
  const [draft, setDraft] = useState<Partial<Message> | null>(null)
  if (!m || !chat) return null
  const d = { ...m, ...draft }
  const set = (c: Partial<Message>) => setDraft({ ...draft, ...c })
  const shown = timesOf(msgs, chat.createdAt)[msgs.findIndex((x) => x.id === id)] ?? Date.now()
  const at = d.at ?? shown
  const dt = new Date(at)
  const ids = [chat.povCharacterId, ...chat.participantIds]
  const save = async () => { if (draft) await updateMessage(id, { ...draft, edited: draft.text !== undefined && draft.text !== m.text ? m.edited : m.edited }); L.pop() }
  const setTime = (v: string) => { const [h, mi] = v.split(':').map(Number); const x = new Date(at); x.setHours(h, mi); set({ at: x.getTime() }) }
  const setDate = (v: string) => { const [y, mo, da] = v.split('-').map(Number); const x = new Date(at); x.setFullYear(y, mo - 1, da); set({ at: x.getTime() }) }
  const seg = (opts: [string, boolean, () => void][]) => (
    <div className="flex gap-[4px] rounded-full p-[3px]" style={{ background: t.dark ? '#2c2c2e' : '#e9e9eb' }}>
      {opts.map(([label, on, f]) => <button key={label} type="button" onClick={f} className="h-[32px] min-w-0 flex-1 truncate rounded-full px-[8px] text-[14.5px] font-medium" style={on ? { background: t.dark ? '#636366' : '#fff', boxShadow: '0 1px 3px rgb(0 0 0 / 0.12)' } : { color: t.sub }}>{label}</button>)}
    </div>
  )
  return (
    <Page title="Edit Message" left={<button type="button" onClick={L.pop} className="rounded-full px-[14px] py-[9px] text-[16px]" style={glass(t)}>Cancel</button>}
      right={<button type="button" onClick={save} className="rounded-full px-[14px] py-[9px] text-[16px] font-semibold text-white" style={{ background: t.green }}>Save</button>}>
      <div className="h-[8px]" />
      {m.kind !== 'typing' && (
        <Group header="Message">
          <textarea value={d.text ?? ''} onChange={(e) => set({ text: e.target.value })} rows={3} placeholder={m.kind === 'photo' ? 'Caption' : 'Message'}
            className="block w-full resize-none bg-transparent px-[16px] py-[12px] text-[16.5px] leading-[22px] outline-none [field-sizing:content]" style={{ color: t.text }} />
        </Group>
      )}
      <Group header="Sender"><div className="p-[8px]">{seg(ids.map((x) => [x === L.me ? 'You' : L.people.user(x).name, d.senderId === x, () => set({ senderId: x })]))}</div></Group>
      <Group header="Time">
        <label className="flex h-[50px] items-center px-[16px] text-[16.5px]"><span className="flex-1">Time</span><input type="time" value={`${pad(dt.getHours())}:${pad(dt.getMinutes())}`} onChange={(e) => setTime(e.target.value)} className="bg-transparent text-right outline-none" style={{ color: t.sub }} /></label>
        <label className="flex h-[50px] items-center px-[16px] text-[16.5px]" style={{ borderColor: t.line }}><span className="flex-1">Date</span><input type="date" value={`${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`} onChange={(e) => setDate(e.target.value)} className="bg-transparent text-right outline-none" style={{ color: t.sub }} /></label>
      </Group>
      <Group header="Status (ticks)">
        <div className="p-[8px]">{seg([['Sent', !d.status, () => set({ status: undefined })], ['Delivered', d.status === 'delivered', () => set({ status: 'delivered' })], ['Read', d.status === 'read', () => set({ status: 'read' })]])}</div>
      </Group>
      <Group>
        <Item icon={<W.pencil c={t.text} s={20} />} label="Show “Edited”" chevron={false} onClick={() => set({ edited: !d.edited })} right={<Check on={d.edited} />} />
        <Item icon={<W.star c={t.text} s={20} />} label="Starred" chevron={false} onClick={() => set({ starred: !d.starred })} right={<Check on={!!d.starred} />} />
      </Group>
      <Group>
        <Item icon={<W.duplicate c={t.text} s={20} />} label="Duplicate message" chevron={false} onClick={async () => {
          const { id: _i, chatId: _c, order: _o, ...rest } = { ...m, ...draft }
          await addMessage(m.chatId, rest, m.id); L.pop()
        }} />
        <Item icon={<W.trash c="#ff3b30" s={20} />} label="Delete message" danger onClick={async () => { if (confirm('Delete this message?')) { await deleteMessage(id); L.pop() } }} />
      </Group>
    </Page>
  )
}

function Check({ on }: { on: boolean }) {
  const L = useLive()
  return on ? <W.checkCircle c={L.t.green} s={22} /> : <W.circle c={L.t.sub} s={22} />
}

/* ---------- Contact / group info ---------- */

export function ChatInfo({ id }: { id: string }) {
  const L = useLive()
  const { t } = L
  const chat = useLiveQuery(() => db.chats.get(id), [id])
  const msgs = useLiveQuery(() => chatMessages(id), [id]) ?? []
  if (!chat) return null
  const others = othersOf(chat, L.me)
  const u = L.people.user(others[0] ?? L.me)
  const media = msgs.reduce((n, m) => n + (m.assetIds?.length ?? 0), 0)
  const starred = msgs.filter((m) => m.starred).length
  const muted = has(chat.wa?.mutedBy, L.me)
  const edit = () => {
    if (chat.isGroup) {
      L.sheet('Edit group', [
        { label: 'Group name', onClick: () => { const v = prompt('Group name', chat.groupName ?? ''); if (v !== null) updateChat(id, { groupName: v.trim() || undefined }) } },
        { label: 'Group photo', onClick: async () => { const f = await pickFiles('image/*'); if (f[0]) updateChat(id, { groupAvatarAssetId: await saveImage(f[0], undefined, 800) }) } },
        { label: 'Header line', onClick: () => editStatus() },
      ])
      return
    }
    const c = L.people.chars.find((x) => x.id === others[0])
    if (!c) return
    L.sheet('Edit contact', [
      { label: 'Name in WhatsApp', onClick: () => { const v = prompt('Name', u.name); if (v !== null) setAppIdentity(c.id, 'whatsapp', { name: v }) } },
      { label: 'Photo', onClick: async () => { const f = await pickFiles('image/*'); if (f[0]) setAppIdentity(c.id, 'whatsapp', { avatarAssetId: await saveImage(f[0], undefined, 800) }) } },
      { label: 'About', onClick: () => { const v = prompt('About', u.about); if (v !== null) updateCharacter(c.id, { wa: { ...c.wa, about: v } }) } },
      { label: 'Phone number', onClick: () => { const v = prompt('Phone number', u.phone); if (v !== null) updateCharacter(c.id, { wa: { ...c.wa, phone: v.trim() || undefined } }) } },
      { label: 'Header line (online, last seen…)', onClick: () => editStatus() },
    ])
  }
  const editStatus = () => L.sheet('Under the name', [
    ...['online', 'typing…', 'last seen today at ' + clock(Date.now()), 'last seen recently'].map((s) => ({ label: s, selected: chat.wa?.status === s, onClick: () => updateChat(id, { wa: { ...chat.wa, status: s } }) })),
    { label: 'Custom…', onClick: () => { const v = prompt('Line under the name', chat.wa?.status ?? ''); if (v !== null) updateChat(id, { wa: { ...chat.wa, status: v } }) } },
    { label: chat.isGroup ? 'Member names' : '“tap here for contact info”', selected: chat.wa?.status === undefined, onClick: () => updateChat(id, { wa: { ...chat.wa, status: undefined } }) },
  ])
  const action = (icon: ReactNode, label: string, f?: () => void) => (
    <button type="button" onClick={f} className="flex flex-1 flex-col items-center gap-[7px] text-[14px]">
      <span className="flex h-[58px] w-[58px] items-center justify-center rounded-full" style={{ background: t.card, boxShadow: '0 1px 4px rgb(0 0 0 / 0.06)' }}>{icon}</span>{label}
    </button>
  )
  const more = () => L.sheet(undefined, [
    { label: chat.isGroup ? 'Edit name & picture' : 'Edit contact', onClick: edit },
    { label: chat.isGroup ? 'Edit description' : 'Edit About', onClick: () => {
      if (chat.isGroup) { const v = prompt('Group description', chat.wa?.status ?? ''); if (v !== null) updateChat(id, { wa: { ...chat.wa, desc: v.trim() || undefined } }) }
      else { const c = L.people.chars.find((x) => x.id === others[0]); const v = prompt('About', u.about); if (c && v !== null) updateCharacter(c.id, { wa: { ...c.wa, about: v } }) }
    } },
    { label: 'Line under the name', onClick: editStatus },
    { label: 'Export chat (save image)', onClick: () => L.shot(id) },
  ])
  const settingsRows = (
    <>
      <Group>
        <Item icon={<W.media c={t.text} s={21} />} label="Media, links and docs" detail={media} onClick={() => L.push({ k: 'media', id })} />
        <Item icon={<W.star c={t.text} s={21} />} label="Starred" detail={starred || 'None'} onClick={() => L.push({ k: 'starred', id })} />
      </Group>
      <Group>
        <Item icon={<W.bellOff c={t.text} s={21} />} label="Mute" detail={muted ? 'On' : 'Off'} onClick={() => updateChat(id, { wa: { ...chat.wa, mutedBy: toggleIn(chat.wa?.mutedBy, L.me) } })} />
        <Item icon={<W.palette c={t.text} s={21} />} label="Chat theme" onClick={() => L.push({ k: 'theme', id })} />
        <Item icon={<W.lock c={t.text} s={21} />} label="Encryption" chevron={false} onClick={() => undefined} />
      </Group>
      <Group>
        <Item label="Clear chat" danger onClick={async () => { if (confirm('Clear every message in this chat?')) for (const m of msgs) await deleteMessage(m.id) }} />
        <Item label={chat.isGroup ? 'Exit group' : 'Delete chat'} danger onClick={async () => { if (confirm('Delete this chat?')) { L.pop(); L.pop(); await deleteChat(id) } }} />
      </Group>
    </>
  )
  const members = [L.me, ...others]
  return (
    <Page title="" right={<GlassBtn label="More" onClick={more} size={44}><W.dots c={t.text} s={20} /></GlassBtn>}>
      <div className="flex flex-col items-center px-[20px] pb-[20px] text-center">
        <WaAvatar id={chat.isGroup ? id : others[0]} assetId={chat.isGroup ? chat.groupAvatarAssetId : u.avatarAssetId} size={120} group={chat.isGroup} />
        <div className="mt-[12px] text-[28px] font-bold leading-[32px]">{chatName(chat, L.me, L.people)}</div>
        <div className="mt-[4px] text-[15px]" style={{ color: t.sub }}>{chat.isGroup ? `Group · ${members.length} members` : u.phone}</div>
        {chat.isGroup
          ? <button type="button" onClick={more} className="mt-[6px] text-[15px]" style={{ color: t.greenText }}>{chat.wa?.desc || 'Add group description'}</button>
          : <div className="mt-[6px] max-w-[85%] text-[15px]" style={{ color: t.sub }}>{u.about}</div>}
      </div>
      <div className="mx-[16px] mb-[22px] flex">
        {chat.isGroup
          ? <>{action(<W.video c={t.text} s={25} />, 'Call')}{action(<W.updates c={t.text} s={25} />, 'Status')}{action(<W.download c={t.text} s={24} />, 'Export', () => L.shot(id))}{action(<W.search c={t.text} s={23} />, 'Search', L.pop)}</>
          : <>{action(<W.phone c={t.text} s={23} />, 'Audio')}{action(<W.video c={t.text} s={25} />, 'Video')}{action(<W.download c={t.text} s={24} />, 'Export', () => L.shot(id))}{action(<W.search c={t.text} s={23} />, 'Search', L.pop)}</>}
      </div>
      {chat.isGroup ? <GroupTabs id={id} members={members} admin={chat.povCharacterId} settings={settingsRows} /> : settingsRows}
    </Page>
  )
}

function GroupTabs({ id, members, admin, settings }: { id: string; members: string[]; admin: string; settings: ReactNode }) {
  const L = useLive()
  const { t } = L
  const [tab, setTab] = useState<'members' | 'media' | 'settings'>('members')
  return (
    <>
      <div className="mb-[16px] flex justify-center gap-[6px]">
        {(['members', 'media', 'settings'] as const).map((k) => (
          <button key={k} type="button" onClick={() => setTab(k)} className="h-[38px] rounded-full px-[18px] text-[16px] font-medium capitalize" style={tab === k ? { background: t.card, boxShadow: '0 1px 4px rgb(0 0 0 / 0.08)' } : { color: t.sub }}>{k}</button>
        ))}
      </div>
      {tab === 'members' && (
        <>
          <div className="flex items-center justify-between px-[32px] pb-[8px] text-[17px] font-semibold" style={{ color: t.sub }}>{members.length} members<W.search c={t.sub} s={18} /></div>
          <Group>
            {members.map((x) => (
              <div key={x} className="flex h-[62px] items-center gap-[12px] px-[16px]" style={{ borderColor: t.line }}>
                <WaAvatar id={x} assetId={L.people.user(x).avatarAssetId} size={44} self={x === L.me && !L.people.user(x).avatarAssetId} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px]">{x === L.me ? 'You' : L.people.user(x).name}</span>
                  <span className="block truncate text-[13.5px]" style={{ color: x === L.me ? t.greenText : t.sub, fontWeight: x === L.me ? 600 : 400 }}>{x === L.me ? 'Add member tag' : L.people.user(x).about}</span>
                </span>
                {x === admin && <span className="text-[15px]" style={{ color: t.sub }}>Admin</span>}
                {x !== L.me && <W.chevron c={t.sub} s={15} />}
              </div>
            ))}
          </Group>
        </>
      )}
      {tab === 'media' && <MediaGrid id={id} />}
      {tab === 'settings' && settings}
    </>
  )
}

/* ---------- Chat theme & wallpaper ---------- */

export function ChatTheme({ id }: { id: string }) {
  const L = useLive()
  const chat = useLiveQuery(() => db.chats.get(id), [id])
  const t = chatTheme(chat, L.t)
  const accountWall = L.people.chars.find((c) => c.id === L.me)?.chatWallpaperAssetId
  const wall = useWallpaper(chat, t, accountWall)
  const lines = useDoodle(t.doodle)
  if (!chat) return null
  const cur = chat.wa?.wallpaper ?? accountWall ?? 'doodle'
  const set = (wa: Partial<NonNullable<typeof chat.wa>>) => updateChat(id, { wa: { ...chat.wa, ...wa } })
  const photo = async () => { const f = await pickFiles('image/*'); if (f[0]) set({ wallpaper: await saveImage(f[0], undefined, 1600) }) }
  const isAsset = cur !== 'doodle' && cur !== 'none' && !cur.startsWith('#')
  const custom = cur.startsWith('#') && !WALL_COLORS.includes(cur)
  const swatch = (key: string, style: React.CSSProperties, label?: string) => (
    <button key={key} type="button" aria-label={label ?? key} onClick={() => set({ wallpaper: key })} className="relative h-[64px] w-full shrink-0 rounded-[14px]" style={{ ...style, boxShadow: `inset 0 0 0 0.5px ${L.t.line}` }}>
      {cur === key && <span className="absolute right-[5px] top-[5px]"><W.checkCircle c="#111" s={20} /></span>}
    </button>
  )
  const theme = chat.wa?.theme ?? 'default'
  return (
    <Page title="Chat theme">
      <div className="mx-[16px] flex gap-[12px]">
        <div className="relative h-[360px] flex-1 overflow-hidden rounded-[22px] p-[12px]" style={wall}>
          <div className="mb-[8px] w-[70%] rounded-[14px] px-[10px] py-[6px] text-[14px]" style={{ background: t.inBg, color: t.text }}>Hey 👋</div>
          <div className="mb-[8px] ml-auto w-[60%] rounded-[14px] px-[10px] py-[6px] text-[14px]" style={{ background: t.outBg, color: t.text }}>Heyy, what's up?</div>
          <div className="w-[75%] rounded-[14px] px-[10px] py-[6px] text-[14px]" style={{ background: t.inBg, color: t.text }}>Are you free later?</div>
        </div>
        <div className="flex h-[360px] w-[84px] flex-col gap-[8px] overflow-y-auto">
          {swatch('doodle', { backgroundColor: t.wall, backgroundImage: lines, backgroundSize: '200% auto', backgroundPosition: 'center' }, 'Default')}
          {WALL_COLORS.map((c) => swatch(c, { background: c }))}
          {/* any colour: the system colour picker */}
          <label className="relative flex h-[64px] w-full shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-[14px]"
            style={custom ? { background: cur, boxShadow: `inset 0 0 0 0.5px ${L.t.line}` } : { background: 'conic-gradient(#ff3b30, #ff9500, #ffcc00, #34c759, #00c7be, #007aff, #af52de, #ff2d55, #ff3b30)' }}>
            <input type="color" aria-label="Pick a colour" value={cur.startsWith('#') ? cur : '#1d2a32'} onChange={(e) => set({ wallpaper: e.target.value })} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            {custom ? <span className="absolute right-[5px] top-[5px]"><W.checkCircle c="#111" s={20} /></span> : <span className="rounded-full bg-black/35 px-[7px] py-[2px] text-[11px] font-semibold text-white">Pick</span>}
          </label>
          <button type="button" onClick={photo} className="relative flex h-[64px] w-full shrink-0 items-center justify-center overflow-hidden rounded-[14px]" style={{ background: L.t.card }}>
            {isAsset ? <AssetThumb id={cur} /> : <W.media c={L.t.text} s={24} />}
            {isAsset && <span className="absolute right-[5px] top-[5px]"><W.checkCircle c="#111" s={20} /></span>}
          </button>
        </div>
      </div>
      <div className="mx-[16px] mt-[14px] flex gap-[4px] rounded-full p-[3px]" style={{ background: L.t.dark ? '#2c2c2e' : '#e3e3e8' }}>
        {(['default', 'light', 'dark'] as const).map((k) => (
          <button key={k} type="button" onClick={() => set({ theme: k })} className="h-[34px] flex-1 rounded-full text-[15px] font-medium capitalize" style={theme === k ? { background: L.t.dark ? '#636366' : '#fff', boxShadow: '0 1px 3px rgb(0 0 0 / 0.12)' } : { color: L.t.sub }}>{k}</button>
        ))}
      </div>
      {cur.startsWith('#') && (
        <div className="mx-[16px] mt-[14px]"><Group><Item label="Doodles" chevron={false} onClick={() => set({ doodle: chat.wa?.doodle === false })} right={<Check on={chat.wa?.doodle !== false} />} /></Group></div>
      )}
      <p className="mx-[32px] mt-[10px] text-[13px]" style={{ color: L.t.sub }}>Default is the WhatsApp doodle and follows light or dark. Pick any colour with the rainbow tile, or a photo with the last tile. Without a choice, the chat uses the chat wallpaper from this person’s Character info.</p>
    </Page>
  )
}

function AssetThumb({ id }: { id: string }) {
  const a = useAsset(id)
  return a ? <img src={a.url} alt="" className="h-full w-full object-cover" /> : null
}

function MediaGrid({ id }: { id: string }) {
  const L = useLive()
  const msgs = useLiveQuery(() => chatMessages(id), [id]) ?? []
  const all = msgs.flatMap((m) => (m.kind === 'photo' ? m.assetIds ?? [] : []))
  return (
    <>
      <div className="grid grid-cols-3 gap-[2px] px-[2px]">{all.map((a) => <div key={a} className="aspect-square overflow-hidden"><AssetThumb id={a} /></div>)}</div>
      {!all.length && <p className="px-[40px] pt-[30px] text-center text-[15px]" style={{ color: L.t.sub }}>Photos you share in this chat will appear here.</p>}
    </>
  )
}

export function MediaPage({ id }: { id: string }) {
  const L = useLive()
  const msgs = useLiveQuery(() => chatMessages(id), [id]) ?? []
  const all = msgs.flatMap((m) => m.assetIds ?? [])
  return (
    <Page title="Media">
      <div className="grid grid-cols-3 gap-[2px] px-[2px]">
        {all.map((a) => <div key={a} className="aspect-square overflow-hidden"><AssetThumb id={a} /></div>)}
      </div>
      {!all.length && <p className="px-[40px] pt-[60px] text-center text-[15px]" style={{ color: L.t.sub }}>Photos you share in this chat will appear here.</p>}
    </Page>
  )
}

export function Starred({ id }: { id: string }) {
  const L = useLive()
  const { t } = L
  const msgs = useLiveQuery(() => chatMessages(id), [id]) ?? []
  const list = msgs.filter((m) => m.starred)
  return (
    <Page title="Starred messages">
      <div className="h-[6px]" />
      {list.length > 0 && (
        <Group>
          {list.map((m) => (
            <button key={m.id} type="button" onClick={() => updateMessage(m.id, { starred: false })} className="block w-full px-[16px] py-[10px] text-left" style={{ borderColor: t.line }}>
              <div className="text-[13px] font-semibold" style={{ color: t.sub }}>{m.senderId === L.me ? 'You' : L.people.user(m.senderId).name}</div>
              <div className="text-[16px]">{previewOf(m)}</div>
            </button>
          ))}
        </Group>
      )}
      {!list.length && <p className="px-[40px] pt-[60px] text-center text-[15px]" style={{ color: t.sub }}>Tap and hold on any message to star it, so you can easily find it later.</p>}
    </Page>
  )
}

/* ---------- New chat / group ---------- */

export async function openChatWith(projectId: string, me: string, other: string) {
  const all = await db.chats.where({ projectId }).filter((c) => c.app === 'whatsapp' && !c.isGroup).toArray()
  const found = all.find((c) => { const ids = [c.povCharacterId, ...c.participantIds]; return ids.length === 2 && ids.includes(me) && ids.includes(other) })
  return found?.id ?? createChat({ projectId, povCharacterId: me, participantIds: [other], app: 'whatsapp' })
}

export function NewChat({ onOpen }: { onOpen: (chatId: string) => void }) {
  const L = useLive()
  const { t } = L
  const [q, setQ] = useState('')
  const list = L.people.chars.filter((c) => c.id !== L.me).map((c) => L.people.user(c.id)).filter((u) => !q.trim() || u.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name))
  const letters = [...new Set(list.map((u) => u.name[0]?.toUpperCase() ?? '#'))]
  return (
    <Page title="New chat" left={<GlassBtn label="Close" onClick={L.pop} size={44}><W.close c={t.text} s={20} /></GlassBtn>}>
      <div className="mx-[16px] mb-[14px] flex h-[40px] items-center gap-[8px] rounded-full px-[12px]" style={{ background: t.dark ? '#1c1c1e' : '#e3e3e8' }}>
        <W.search c={t.sub} s={17} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or number" className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" style={{ color: t.text }} />
      </div>
      <Group>
        <Item icon={<W.group c={t.text} s={22} />} label="New group" onClick={() => L.push({ k: 'newgroup' })} chevron={false} />
        <Item icon={<W.personPlus c={t.text} s={22} />} label="New contact" chevron={false} onClick={L.addAccount} right={<W.qr c={t.text} s={20} />} />
        <Item icon={<W.qr c={t.text} s={21} />} label="Scan QR code" chevron={false} onClick={() => undefined} />
      </Group>
      <div className="px-[32px] pb-[6px] text-[13px] font-medium" style={{ color: t.sub }}>Contacts on WhatsApp</div>
      {letters.map((l) => (
        <Group key={l} header={l}>
          {list.filter((u) => (u.name[0]?.toUpperCase() ?? '#') === l).map((u) => (
            <button key={u.id} type="button" onClick={async () => onOpen(await openChatWith(L.projectId, L.me, u.id))} className="flex h-[60px] w-full items-center gap-[12px] px-[16px] text-left" style={{ borderColor: t.line }}>
              <WaAvatar id={u.id} assetId={u.avatarAssetId} size={40} />
              <span className="min-w-0"><span className="block truncate text-[16.5px] font-medium">{u.name}</span><span className="block truncate text-[13.5px]" style={{ color: t.sub }}>{u.about}</span></span>
            </button>
          ))}
        </Group>
      ))}
      {!list.length && <p className="px-[40px] pt-[30px] text-center text-[15px]" style={{ color: t.sub }}>No contacts. Tap New contact to add a character.</p>}
    </Page>
  )
}

export function NewGroup() {
  const L = useLive()
  const { t } = L
  const [ids, setIds] = useState<string[]>([])
  const list = L.people.chars.filter((c) => c.id !== L.me).map((c) => L.people.user(c.id))
  return (
    <Page title="Add members" right={<button type="button" disabled={!ids.length} onClick={() => L.push({ k: 'groupname', ids })} className="rounded-full px-[14px] py-[9px] text-[16px] font-semibold disabled:opacity-40" style={glass(t)}>Next</button>}>
      {ids.length > 0 && (
        <div className="flex gap-[14px] overflow-x-auto px-[20px] pb-[14px]">
          {ids.map((x) => <button key={x} type="button" onClick={() => setIds(ids.filter((y) => y !== x))} className="flex w-[56px] shrink-0 flex-col items-center gap-[4px] text-[12px]"><WaAvatar id={x} assetId={L.people.user(x).avatarAssetId} size={50} /><span className="w-full truncate text-center">{L.people.user(x).name}</span></button>)}
        </div>
      )}
      <Group header="Contacts">
        {list.map((u) => (
          <button key={u.id} type="button" onClick={() => setIds(toggleIn(ids, u.id))} className="flex h-[60px] w-full items-center gap-[12px] px-[16px] text-left" style={{ borderColor: t.line }}>
            <Check on={ids.includes(u.id)} />
            <WaAvatar id={u.id} assetId={u.avatarAssetId} size={40} />
            <span className="min-w-0"><span className="block truncate text-[16.5px] font-medium">{u.name}</span><span className="block truncate text-[13.5px]" style={{ color: t.sub }}>{u.about}</span></span>
          </button>
        ))}
      </Group>
    </Page>
  )
}

export function GroupName({ ids, onCreated }: { ids: string[]; onCreated: (chatId: string) => void }) {
  const L = useLive()
  const { t } = L
  const [name, setName] = useState('')
  const [photo, setPhoto] = useState<string | undefined>()
  const create = async () => {
    const id = await createChat({ projectId: L.projectId, povCharacterId: L.me, participantIds: ids, groupName: name || 'New group', app: 'whatsapp' })
    if (photo) await updateChat(id, { groupAvatarAssetId: photo })
    if (ids.length === 1) await updateChat(id, { isGroup: true })
    await addMessage(id, { kind: 'system', senderId: L.me, text: `{who} created group “${name || 'New group'}”`, at: Date.now() })
    onCreated(id)
  }
  return (
    <Page title="New group" right={<button type="button" onClick={create} className="rounded-full px-[14px] py-[9px] text-[16px] font-semibold text-white" style={{ background: t.green }}>Create</button>}>
      <Group>
        <div className="flex items-center gap-[12px] px-[16px] py-[12px]">
          <button type="button" aria-label="Group photo" onClick={async () => { const f = await pickFiles('image/*'); if (f[0]) setPhoto(await saveImage(f[0], undefined, 800)) }}>
            {photo ? <WaAvatar assetId={photo} size={56} /> : <span className="flex h-[56px] w-[56px] items-center justify-center rounded-full" style={{ background: t.dark ? '#2c2c2e' : '#e9e9eb' }}><W.camera c={t.greenText} s={24} /></span>}
          </button>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Group name (optional)" className="min-w-0 flex-1 bg-transparent text-[17px] outline-none" style={{ color: t.text }} />
        </div>
      </Group>
      <Group header={`Members: ${ids.length}`}>
        <div className="flex flex-wrap gap-[14px] p-[14px]">
          {ids.map((x) => <span key={x} className="flex w-[56px] flex-col items-center gap-[4px] text-[12px]"><WaAvatar id={x} assetId={L.people.user(x).avatarAssetId} size={50} /><span className="w-full truncate text-center">{L.people.user(x).name}</span></span>)}
        </div>
      </Group>
    </Page>
  )
}

/* ---------- My profile ---------- */

export function EditProfile() {
  const L = useLive()
  const { t } = L
  const me = L.people.user(L.me)
  const c = L.people.chars.find((x) => x.id === L.me)
  if (!c) return null
  return (
    <Page title="Profile">
      <div className="flex flex-col items-center pb-[20px] pt-[6px]">
        <WaAvatar id={L.me} assetId={me.avatarAssetId} size={120} />
        <button type="button" onClick={async () => { const f = await pickFiles('image/*'); if (f[0]) setAppIdentity(c.id, 'whatsapp', { avatarAssetId: await saveImage(f[0], undefined, 800) }) }} className="mt-[10px] text-[16px] font-medium" style={{ color: t.greenText }}>Edit</button>
      </div>
      <Group header="Name"><Item label={me.name} onClick={() => { const v = prompt('Name', me.name); if (v !== null) setAppIdentity(c.id, 'whatsapp', { name: v }) }} /></Group>
      <Group header="About"><Item label={me.about} onClick={() => { const v = prompt('About', me.about); if (v !== null) updateCharacter(c.id, { wa: { ...c.wa, about: v } }) }} /></Group>
      <Group header="Phone number"><Item label={me.phone} onClick={() => { const v = prompt('Phone number', me.phone); if (v !== null) updateCharacter(c.id, { wa: { ...c.wa, phone: v.trim() || undefined } }) }} /></Group>
    </Page>
  )
}
