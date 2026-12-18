import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Message } from '../../db/schema'
import { addMessage, chatMessages, deleteMessage, updateChat, updateMessage } from '../../db/messages'
import { saveImage } from '../../db/drafting'
import { pickFiles } from '../../lib/files'
import { ask } from '../instagram/editor'
import { DialogueImport } from '../messages/DialogueImport'
import { useKeyboardInset } from '../x/live/LiveCompose'
import { BubbleBlur, chatName, glass, headBar, GlassBtn, tintedGlass, has, othersOf, previewOf, SAFE_TOP, toggleIn, useLive, WaAvatar } from './common'
import { chatTheme, E2ENote, MessageList, useWallpaper } from './Bubbles'
import { Ticks, W } from './icons'
import { nameColor } from './theme'

const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏', '🔥']

type TickStatus = Message['status']
const TICKS: [string, TickStatus][] = [['Sent', undefined], ['Delivered', 'delivered'], ['Read', 'read']]
const tickName = (st: TickStatus) => TICKS.find(([, v]) => v === st)?.[0] ?? 'Sent'

/** Ticks given to new messages you send (remembered on this device). */
const NEW_TICKS_KEY = 'wa.newTicks'
const readNewTicks = (): TickStatus => { const v = localStorage.getItem(NEW_TICKS_KEY); return v === 'delivered' || v === 'read' ? v : undefined }

/** A sheet to pick Sent / Delivered / Read. */
function pickTicks(L: ReturnType<typeof useLive>, title: string, cur: TickStatus, set: (st: TickStatus) => void) {
  L.sheet(title, TICKS.map(([label, st]) => ({
    label: <span className="flex items-center gap-[10px]">{label}<Ticks status={st} c="#8e8e93" blue="#3e7fc6" s={17} /></span>,
    selected: cur === st,
    onClick: () => set(st),
  })))
}

/** Header line under the name. */
export function statusLine(chat: { isGroup: boolean; wa?: { status?: string } }, names: string[]) {
  if (chat.wa?.status !== undefined) return chat.wa.status
  return chat.isGroup ? names.join(', ') : ''
}

/** Change who sent a message: in a 1:1 chat it flips, in a group it asks. */
export function changeSender(L: ReturnType<typeof useLive>, m: Message, ids: string[]) {
  if (ids.length === 2) return updateMessage(m.id, { senderId: ids.find((x) => x !== m.senderId)!, status: undefined })
  L.sheet('Sent by', ids.map((id) => ({ label: id === L.me ? 'You' : L.people.user(id).name, selected: id === m.senderId, onClick: () => updateMessage(m.id, { senderId: id }) })))
}

function MessageMenu({ m, mine, onClose, onReply, onEdit, onSender }: { m: Message; mine: boolean; onClose: () => void; onReply: () => void; onEdit: () => void; onSender: () => void }) {
  const L = useLive()
  const chat = useLiveQuery(() => db.chats.get(m.chatId), [m.chatId])
  const t = chatTheme(chat, L.t)
  const react = (e: string) => {
    const mineR = m.reactions.find((r) => r.characterId === L.me)
    const rest = m.reactions.filter((r) => r.characterId !== L.me)
    updateMessage(m.id, { reactions: mineR?.emoji === e ? rest : [...rest, { characterId: L.me, emoji: e }] })
    onClose()
  }
  const forward = () => {
    onClose()
    db.chats.where({ projectId: L.projectId }).filter((c) => c.app === 'whatsapp' && c.id !== m.chatId && (c.povCharacterId === L.me || c.participantIds.includes(L.me))).toArray().then((list) =>
      L.sheet('Forward to…', list.map((c) => ({
        label: chatName(c, L.me, L.people),
        onClick: () => addMessage(c.id, { kind: m.kind, text: m.text, assetIds: m.assetIds, poll: m.poll, contactId: m.contactId, voiceDuration: m.voiceDuration, senderId: L.me, at: Date.now(), forwarded: true }),
      }))))
  }
  const items: [string, (p: { c: string; s: number }) => React.ReactNode, () => void, boolean?][] = [
    ['Reply', W.reply, () => { onReply(); onClose() }],
    ['Forward', W.forward, forward],
    ['Copy', W.copy, () => { navigator.clipboard?.writeText(m.text ?? '').catch(() => undefined); onClose() }],
    [m.starred ? 'Unstar' : 'Star', (p) => <W.star {...p} />, () => { updateMessage(m.id, { starred: !m.starred }); onClose() }],
    ['Edit', W.pencil, () => { onClose(); onEdit() }],
    ['Change sender', W.swap, () => { onClose(); onSender() }],
    ...(mine && m.kind !== 'system' && m.kind !== 'unread' && m.kind !== 'typing'
      ? [[`Ticks: ${tickName(m.status)}`, (p: { c: string; s: number }) => <Ticks status="read" c={p.c} blue={p.c} s={p.s} />, () => { onClose(); pickTicks(L, 'Ticks', m.status, (st) => updateMessage(m.id, { status: st })) }] as [string, (p: { c: string; s: number }) => React.ReactNode, () => void]]
      : []),
    ['Delete', W.trash, () => { onClose(); if (confirm('Delete this message?')) deleteMessage(m.id) }, true],
  ]
  const card = { ...glass(t), background: t.dark ? 'rgb(40 40 42 / 0.88)' : 'rgb(250 250 250 / 0.9)' }
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-center px-[14px]" style={{ background: t.dark ? 'rgb(0 0 0 / 0.45)' : 'rgb(0 0 0 / 0.18)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' }} onClick={onClose}>
      <div className={`pointer-events-none flex flex-col ${mine ? 'items-end' : 'items-start'} [&>*]:pointer-events-auto`}>
        <div className="flex items-center gap-[1px] rounded-full px-[8px] py-[6px]" style={card} onClick={(e) => e.stopPropagation()}>
          {EMOJIS.map((e) => (
            <button key={e} type="button" onClick={() => react(e)} className="flex h-[40px] w-[40px] items-center justify-center rounded-full text-[26px]"
              style={{ background: m.reactions.some((r) => r.characterId === L.me && r.emoji === e) ? (t.dark ? '#3a3a3c' : '#e9e9eb') : undefined }}>{e}</button>
          ))}
          <button type="button" aria-label="More emoji" onClick={() => { const v = ask('Any emoji'); if (v) react(v) }} className="ml-[2px] flex h-[36px] w-[36px] items-center justify-center rounded-full" style={{ background: t.dark ? '#3a3a3c' : '#eeeef0' }}><W.plus c={t.sub} s={20} /></button>
        </div>
        <div className="my-[10px] max-w-[80%] whitespace-pre-wrap rounded-[18px] px-[11px] py-[7px] text-[16.5px] leading-[21px]" style={{ background: mine ? t.outBg : t.inBg, color: t.text }}>{previewOf(m) || ' '}</div>
        <div className="w-[240px] overflow-hidden rounded-[26px] py-[8px]" style={card} onClick={(e) => e.stopPropagation()}>
          {items.map(([label, Ic, f, danger]) => (
            <button key={label} type="button" onClick={f} className="flex h-[44px] w-full items-center gap-[14px] px-[22px] text-[17px]" style={{ color: danger ? '#e5332a' : t.text }}>
              <Ic c={danger ? '#e5332a' : t.text} s={21} />{label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Tap the name: quick actions under the header. */
function Shortcuts({ id, onSearch, onClose }: { id: string; onSearch: () => void; onClose: () => void }) {
  const L = useLive()
  const chat = useLiveQuery(() => db.chats.get(id), [id])
  const t = chatTheme(chat, L.t)
  if (!chat) return null
  const muted = has(chat.wa?.mutedBy, L.me)
  const items: [string, React.ReactNode, () => void][] = [
    ['Search', <W.search c={t.text} s={22} />, () => { onClose(); onSearch() }],
    [chat.isGroup ? 'Group info' : 'Contact info', <W.info c={t.text} s={22} />, () => { onClose(); L.push({ k: 'info', id }) }],
    ['Media, links', <W.media c={t.text} s={22} />, () => { onClose(); L.push({ k: 'media', id }) }],
    ['Theme', <W.palette c={t.text} s={22} />, () => { onClose(); L.push({ k: 'theme', id }) }],
    [muted ? 'Unmute' : 'Mute', muted ? <W.bell c={t.text} s={22} /> : <W.bellOff c={t.text} s={22} />, () => { updateChat(id, { wa: { ...chat.wa, mutedBy: toggleIn(chat.wa?.mutedBy, L.me) } }); onClose() }],
  ]
  return (
    <>
      <div className="absolute inset-0 z-[19]" onClick={onClose} />
      <div className="absolute inset-x-[10px] z-20 flex justify-between rounded-[24px] px-[6px] py-[10px]" style={{ top: `calc(${SAFE_TOP} + 54px)`, ...glass(t) }}>
        {items.map(([label, icon, f]) => (
          <button key={label} type="button" onClick={f} className="flex w-[64px] flex-col items-center gap-[4px] text-[11.5px] leading-[13px]" style={{ color: t.text }}>{icon}<span className="text-center">{label}</span></button>
        ))}
      </div>
    </>
  )
}

export function ChatRoom({ id, w }: { id: string; w: number }) {
  const L = useLive()
  const chat = useLiveQuery(() => db.chats.get(id), [id])
  const msgs = useLiveQuery(() => chatMessages(id), [id]) ?? []
  const unreadElsewhere = useLiveQuery(async () => {
    const list = await db.chats.where({ projectId: L.projectId }).filter((c) => c.app === 'whatsapp' && c.id !== id && (c.povCharacterId === L.me || c.participantIds.includes(L.me))).toArray()
    let n = 0
    for (const c of list) if ((await chatMessages(c.id)).some((m) => m.senderId !== L.me && m.status !== 'read') || has(c.wa?.unreadBy, L.me)) n++
    return n
  }, [L.projectId, L.me, id]) ?? 0
  const t = chatTheme(chat, L.t)
  const wall = useWallpaper(chat, t, L.people.chars.find((c) => c.id === L.me)?.chatWallpaperAssetId)
  const [text, setText] = useState('')
  const [as, setAs] = useState<string | null>(null)
  const [replyTo, setReplyTo] = useState<Message | null>(null)
  const [menu, setMenu] = useState<Message | null>(null)
  const [shortcuts, setShortcuts] = useState(false)
  const [search, setSearch] = useState<string | null>(null)
  const [dialogue, setDialogue] = useState(false)
  const [newTicks, setNewTicks] = useState<TickStatus>(readNewTicks)
  const scroller = useRef<HTMLDivElement>(null)
  const press = useRef<number | undefined>(undefined)
  const kb = useKeyboardInset()

  // opening the chat: the other side's messages are read
  useEffect(() => {
    const unseen = msgs.filter((m) => m.senderId !== L.me && m.status !== 'read' && m.kind !== 'typing')
    if (unseen.length) Promise.all(unseen.map((m) => updateMessage(m.id, { status: 'read' })))
    if (chat && has(chat.wa?.unreadBy, L.me)) updateChat(id, { wa: { ...chat.wa, unreadBy: toggleIn(chat.wa?.unreadBy, L.me) } })
  }, [msgs, L.me, chat, id])
  const n = msgs.length
  useLayoutEffect(() => {
    const down = () => scroller.current?.scrollTo({ top: 1e9 })
    down()
    // photos and fonts can arrive a moment later and push the last message down
    const a = setTimeout(down, 80), b = setTimeout(down, 400)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [n, kb])

  if (!chat) return null
  const ids = [chat.povCharacterId, ...chat.participantIds]
  const others = othersOf(chat, L.me)
  const other = L.people.user(others[0] ?? L.me)
  const title = chatName(chat, L.me, L.people)
  const sender = as ?? L.me

  const send = async (extra: Partial<Message> = {}) => {
    const body = text.trim()
    if (!body && !extra.assetIds) return
    const typing = msgs.find((m) => m.kind === 'typing' && m.senderId === sender)
    if (typing) await deleteMessage(typing.id)
    await addMessage(id, { kind: extra.assetIds ? 'photo' : 'text', senderId: sender, text: body || undefined, replyToId: replyTo?.id, at: Date.now(), ...(sender === L.me ? { status: newTicks } : {}), ...extra })
    setText('')
    setReplyTo(null)
  }
  const photos = async () => {
    const files = await pickFiles('image/*')
    if (!files.length) return
    const assetIds = await Promise.all(files.map((f) => saveImage(f, undefined, 1600)))
    await send({ assetIds })
  }
  const typing = async (who: string) => {
    const cur = msgs.find((m) => m.kind === 'typing' && m.senderId === who)
    if (cur) await deleteMessage(cur.id)
    else await addMessage(id, { kind: 'typing', senderId: who, at: Date.now() })
  }
  const post = (msg: Partial<Message>) => addMessage(id, { kind: 'text', senderId: sender, at: Date.now(), ...(sender === L.me ? { status: newTicks } : {}), ...msg } as Parameters<typeof addMessage>[1])
  const chooseNewTicks = () => pickTicks(L, 'Ticks for new messages you send', newTicks, (st) => { setNewTicks(st); if (st) localStorage.setItem(NEW_TICKS_KEY, st); else localStorage.removeItem(NEW_TICKS_KEY) })
  const allTicks = () => pickTicks(L, 'Set the ticks of all your messages in this chat', undefined, (st) =>
    Promise.all(msgs.filter((m) => m.senderId === L.me && !['system', 'unread', 'typing'].includes(m.kind)).map((m) => updateMessage(m.id, { status: st }))))
  const voice = () => { const v = prompt('Voice note length (seconds)', '5'); const sec = Number(v); if (v !== null && sec > 0) post({ kind: 'voice', voiceDuration: sec }) }
  const location = () => { const v = prompt('Place name (optional)', ''); if (v !== null) post({ kind: 'location', text: v.trim() || undefined }) }
  const poll = () => {
    const q = prompt('Poll question')?.trim()
    if (!q) return
    const opts = (prompt('Options, separated by commas', 'Yes, No') ?? '').split(',').map((x) => x.trim()).filter(Boolean)
    if (opts.length < 2) return
    post({ kind: 'poll', poll: { question: q, options: opts, votes: opts.map(() => 0), multi: confirm('Allow more than one answer?') } })
  }
  const call = () => L.sheet('Call in the chat', [
    { label: 'Voice call', onClick: () => { const v = prompt('Length (e.g. 49 min, 35 sec)', '1 min'); if (v !== null) post({ kind: 'call', call: { length: v.trim() || undefined } }) } },
    { label: 'Video call', onClick: () => { const v = prompt('Length (e.g. 12 min)', '1 min'); if (v !== null) post({ kind: 'call', call: { video: true, length: v.trim() || undefined } }) } },
    { label: 'Missed voice call', onClick: () => post({ kind: 'call', call: { missed: true } }) },
    { label: 'Missed video call', onClick: () => post({ kind: 'call', call: { missed: true, video: true } }) },
  ])
  const contact = () => L.sheet('Share contact', L.people.chars.map((c) => ({ label: L.people.user(c.id).name, onClick: () => post({ kind: 'contact', contactId: c.id }) })))
  async function sticker() {
    const files = await pickFiles('image/*')
    if (files[0]) post({ kind: 'sticker', assetIds: [await saveImage(files[0], undefined, 512)] })
  }
  const plus = () => L.sheet(undefined, [
    { label: 'Photos', onClick: photos },
    { label: 'Location', onClick: location },
    { label: 'Contact', onClick: contact },
    { label: 'Poll', onClick: poll },
    { label: 'Voice note', onClick: voice },
    { label: 'Call (voice / video, missed)', onClick: call },
    { label: '“Unread messages” line here', onClick: () => post({ kind: 'unread' }) },
    { label: 'Sticker (from a photo)', onClick: sticker },
    ...others.map((o) => ({ label: as === o ? `Stop sending as ${L.people.user(o).name}` : `Send as ${L.people.user(o).name}`, onClick: () => setAs(as === o ? null : o) })),
    ...others.slice(0, chat.isGroup ? 3 : 1).map((o) => ({ label: msgs.some((m) => m.kind === 'typing' && m.senderId === o) ? `Hide “typing…” (${L.people.user(o).name})` : `Show “typing…” (${L.people.user(o).name})`, onClick: () => typing(o) })),
    { label: 'Dialogue from Story…', onClick: () => setDialogue(true) },
    { label: `Ticks for new messages: ${tickName(newTicks)}`, onClick: chooseNewTicks },
    { label: 'Ticks of all my messages…', onClick: allTicks },
    { label: 'Save chat as image', onClick: () => L.shot(id) },
  ])
  const hold = (m: Message) => ({
    onPointerDown: () => { press.current = window.setTimeout(() => { navigator.vibrate?.(10); setMenu(m) }, 450) },
    onPointerUp: () => clearTimeout(press.current), onPointerLeave: () => clearTimeout(press.current),
    onContextMenu: (e: React.MouseEvent) => { e.preventDefault(); setMenu(m) },
  })
  const jump = (mid: string) => scroller.current?.querySelector(`[data-msg="${mid}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  const chars = new Map(L.people.chars.map((c) => [c.id, c]))
  const iconC = t.text
  const bottomSpace = (kb || 0) + 90 + (replyTo ? 58 : 0) + (as ? 30 : 0)

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ ...wall, color: t.text }}>
      {/* messages */}
      <div ref={scroller} className="absolute inset-0 overflow-y-auto overscroll-contain" style={{ paddingTop: `calc(${SAFE_TOP} + 72px)` }}>
        {/* the space under the last message is inside this box, so the sticky blur can reach the bottom of the screen (Safari keeps it inside) */}
        <div style={{ filter: 'opacity(1)' }}>
          <E2ENote t={t} />
          <MessageList chat={chat} msgs={msgs} me={L.me} people={L.people} t={t} width={w} query={search ?? undefined} hold={hold} onQuote={jump} />
          <div aria-hidden style={{ height: bottomSpace }} />
          <BubbleBlur height={bottomSpace + 24} />
        </div>
      </div>

      {/* header */}
      <div className="absolute inset-x-0 top-0 z-10" style={{ paddingTop: SAFE_TOP }}>
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: headBar(t) }} />
        {search === null ? (
          <div className="relative flex h-[62px] items-center gap-[10px] px-[20px] pb-[6px]">
            <GlassBtn label="Back" onClick={L.pop} size={44} style={{ ...glass(t), width: unreadElsewhere ? 'auto' : 44, padding: unreadElsewhere ? '0 12px 0 9px' : 0, gap: 2 }}>
              <W.back c={iconC} s={22} />{unreadElsewhere > 0 && <span className="text-[16px] font-medium">{unreadElsewhere}</span>}
            </GlassBtn>
            <button type="button" aria-label={chat.isGroup ? 'Group info' : 'Contact info'} className="shrink-0" onClick={() => L.push({ k: 'info', id })}><WaAvatar id={others[0]} assetId={chat.isGroup ? chat.groupAvatarAssetId : other.avatarAssetId} size={40} group={chat.isGroup} /></button>
            <button type="button" onClick={() => setShortcuts(!shortcuts)} className="min-w-0 flex-1 text-left leading-[19px]">
              <span className="block truncate text-[17.5px] font-medium">{title}</span>
              {statusLine(chat, others.map((o) => L.people.user(o).name).concat('You')) && <span className="block truncate text-[13px]" style={{ color: t.sub }}>{statusLine(chat, others.map((o) => L.people.user(o).name).concat('You'))}</span>}
            </button>
            {chat.isGroup
              ? <span className="flex h-[44px] shrink-0 items-center gap-[2px] rounded-full px-[13px]" style={glass(t)}><W.video c={iconC} s={25} /><span className="-rotate-90"><W.back c={iconC} s={12} w={2.4} /></span></span>
              : <span className="flex h-[44px] shrink-0 items-center gap-[26px] rounded-full px-[15px]" style={glass(t)}><W.video c={iconC} s={26} w={1.7} /><W.phone c={iconC} s={23} w={1.7} /></span>}
          </div>
        ) : (
          <div className="relative flex h-[56px] items-center gap-[10px] px-[12px]">
            <div className="flex h-[40px] flex-1 items-center gap-[8px] rounded-full px-[12px]" style={glass(t)}>
              <W.search c={t.sub} s={17} />
              <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" style={{ color: t.text }}
                onKeyDown={(e) => { if (e.key === 'Enter') { const hit = msgs.find((m) => (m.text ?? '').toLowerCase().includes(search.toLowerCase())); if (hit) jump(hit.id) } }} />
            </div>
            <button type="button" onClick={() => setSearch(null)} className="text-[16px] font-medium">Cancel</button>
          </div>
        )}
      </div>
      {shortcuts && <Shortcuts id={id} onSearch={() => setSearch('')} onClose={() => setShortcuts(false)} />}

      {/* composer */}
      <div className="absolute inset-x-0 bottom-0 z-10" style={{ paddingBottom: kb ? kb + 6 : 'max(env(safe-area-inset-bottom), 10px)', transition: 'padding .25s' }}>
        {as && (
          <div className="relative mx-[12px] mb-[6px] flex items-center justify-between rounded-full px-[14px] py-[5px] text-[13px]" style={glass(t)}>
            <span>Sending as <b className="font-semibold">{L.people.user(as).name}</b></span>
            <button type="button" aria-label="Stop" onClick={() => setAs(null)}><W.close c={t.sub} s={15} /></button>
          </div>
        )}
        {replyTo && (
          <div className="relative mx-[12px] mb-[6px] flex items-stretch gap-[8px] overflow-hidden rounded-[18px] p-[6px]" style={glass(t)}>
            <span className="w-[4px] shrink-0 rounded-full" style={{ background: replyTo.senderId === L.me ? t.you : nameColor(replyTo.senderId, t.dark) }} />
            <div className="min-w-0 flex-1 py-[2px]">
              <div className="text-[13px] font-semibold" style={{ color: replyTo.senderId === L.me ? t.you : nameColor(replyTo.senderId, t.dark) }}>{replyTo.senderId === L.me ? 'You' : L.people.user(replyTo.senderId).name}</div>
              <div className="truncate text-[14px]" style={{ color: t.sub }}>{previewOf(replyTo)}</div>
            </div>
            <button type="button" aria-label="Cancel reply" onClick={() => setReplyTo(null)} className="px-[6px]"><W.close c={t.sub} s={16} /></button>
          </div>
        )}
        <div className="relative flex items-end gap-[10px] px-[16px] pb-[2px] pt-[6px]">
          <button type="button" aria-label="Attach" onClick={plus} className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={glass(t)}><W.plus c={iconC} s={24} w={1.8} /></button>
          <div className="flex min-h-[40px] flex-1 items-center rounded-[20px] pl-[14px] pr-[9px]" style={glass(t)}>
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="" rows={1}
              className="block max-h-[120px] w-full resize-none bg-transparent py-[8px] text-[17px] leading-[22px] outline-none [field-sizing:content]" style={{ color: t.text, caretColor: t.green }} />
            <button type="button" aria-label="Sticker" onClick={sticker}><W.sticker c={iconC} s={23} /></button>
          </div>
          {text.trim() ? (
            <button type="button" aria-label="Send" onClick={() => send()} className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={tintedGlass(t)}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="#fff"><path d="M4 20.5V14l9-2-9-2V3.5L21.5 12z" /></svg>
            </button>
          ) : (
            <>
              <button type="button" aria-label="Camera" onClick={photos} className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={glass(t)}><W.camera c={iconC} s={23} /></button>
              <button type="button" aria-label="Voice note" onClick={voice} className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={tintedGlass(t)}><W.mic c={t.dark ? '#0a0a0a' : '#fff'} s={21} w={2} /></button>
            </>
          )}
        </div>
      </div>

      {menu && <MessageMenu m={menu} mine={menu.senderId === L.me} onClose={() => setMenu(null)} onReply={() => setReplyTo(menu)} onEdit={() => L.push({ k: 'edit', id: menu.id })} onSender={() => changeSender(L, menu, ids)} />}
      <DialogueImport chat={chat} chars={chars} messages={msgs} open={dialogue} onClose={() => setDialogue(false)}
        commit={(fn) => fn()} who={(cid) => { const u = L.people.user(cid); return { name: u.name, avatarAssetId: u.avatarAssetId } }} />
    </div>
  )
}
