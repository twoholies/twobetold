import { ChatScrollProvider, ScrollBar, useChatColumn, useChatScroll } from '../../messages/chatScroll'
import { InsertSheet } from '../../messages/InsertSheet'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Chat, type Message } from '../../../db/schema'
import { addMessage, reorderMessages, chatMessages, createChat, deleteMessage, updateMessage } from '../../../db/messages'
import { saveImage } from '../../../db/drafting'
import { count } from '../../../db/xlive'
import { pickFiles } from '../../../lib/files'
import { useAsset } from '../../../lib/useAssetUrl'
import { ask } from '../../instagram/editor'
import { DialogueImport } from '../../messages/DialogueImport'
import { PhonePreview } from '../../../ui/PhonePreview'
import { Sheet } from '../../../ui/sheets'
import { ScreenSection } from '../../../ui/ScreenSection'
import { DragHandle, SortableList } from '../../../ui/Sortable'
import { VoiceContent } from '../../messages/Media'
import { theme } from '../../messages/theme'
import { NameLine, XAvatar, XPhone, xSize } from '../common'
import { X } from '../icons'
import { useKeyboardInset } from './LiveCompose'
import { SAFE_TOP, useLive } from './ctx'

const EMOJIS = ['❤️', '😂', '😮', '😢', '😡', '👍', '🔥', '🥹', '😭', '🙏', '💀', '🫶']
const pad = (n: number) => String(n).padStart(2, '0')
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const divider = (t: number) => { const d = new Date(t); return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} at ${pad(d.getHours())}.${pad(d.getMinutes())}` }

/** Every X chat this account is in (as the owner or as the other person). */
export function useXChats() {
  const L = useLive()
  return useLiveQuery(async () => {
    const chats = await db.chats.where({ projectId: L.projectId }).filter((c) => c.app === 'x' && (c.povCharacterId === L.me || c.participantIds.includes(L.me))).toArray()
    const withLast = await Promise.all(chats.map(async (c) => ({ c, msgs: await chatMessages(c.id) })))
    return withLast.sort((a, b) => b.c.updatedAt - a.c.updatedAt)
  }, [L.projectId, L.me]) ?? []
}

/** The people on the other side of a chat, seen from this account. */
export const othersOf = (c: Chat, me: string) => [c.povCharacterId, ...c.participantIds].filter((id) => id !== me)

export async function openChatWith(projectId: string, me: string, other: string) {
  const all = await db.chats.where({ projectId }).filter((c) => c.app === 'x' && !c.isGroup).toArray()
  const found = all.find((c) => { const ids = [c.povCharacterId, ...c.participantIds]; return ids.length === 2 && ids.includes(me) && ids.includes(other) })
  if (found) return found.id
  return createChat({ projectId, povCharacterId: me, participantIds: [other], app: 'x' })
}

function Photo({ id, mine }: { id: string; mine: boolean }) {
  const a = useAsset(id)
  const ratio = a ? a.width / a.height : 0.8
  const w = 230
  return (
    <div className={`overflow-hidden rounded-[18px] bg-[#2a2a2a] ${mine ? 'ml-auto' : ''}`} style={{ width: w, height: Math.min(320, w / Math.max(ratio, 0.6)) }}>
      {a && <img src={a.url} alt="" className="h-full w-full object-cover" style={{ maxWidth: 'none' }} />}
    </div>
  )
}

/** Long-press menu: a row of emoji, then the actions. */
function MessageMenu({ m, mine, onClose, onReply }: { m: Message; mine: boolean; onClose: () => void; onReply: () => void }) {
  const L = useLive()
  const { t } = L
  const card = t.dark ? '#1f1f1f' : '#ffffff'
  const react = (e: string) => {
    const has = m.reactions.find((r) => r.characterId === L.me)
    const rest = m.reactions.filter((r) => r.characterId !== L.me)
    updateMessage(m.id, { reactions: has?.emoji === e ? rest : [...rest, { characterId: L.me, emoji: e }] })
    onClose()
  }
  const items: [string, () => void, boolean?][] = [
    ['Reply', () => { onReply(); onClose() }],
    ['Forward', onClose], ['Pin', onClose],
    ...(mine && m.kind === 'text' ? [['Edit', () => { const v = ask('Edit message', m.text ?? ''); if (v) updateMessage(m.id, { text: v, edited: true }); onClose() }] as [string, () => void]] : []),
    ['Copy', () => { navigator.clipboard?.writeText(m.text ?? '').catch(() => undefined); onClose() }],
    ['Info', onClose],
    ['Delete', () => { if (confirm('Delete this message?')) deleteMessage(m.id); onClose() }, true],
  ]
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-center px-[14px]" style={{ background: t.dark ? 'rgb(0 0 0 / 0.6)' : 'rgb(0 0 0 / 0.25)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' }} onClick={onClose}>
      <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`} onClick={(e) => e.stopPropagation()}>
        <div className="flex max-w-full flex-wrap gap-[6px] rounded-[26px] p-[7px]" style={{ background: card, width: 'min(100%, 340px)' }}>
          {EMOJIS.map((e) => (
            <button key={e} type="button" onClick={() => react(e)} className="flex h-[40px] w-[40px] items-center justify-center rounded-full text-[24px]"
              style={{ background: m.reactions.some((r) => r.characterId === L.me && r.emoji === e) ? (t.dark ? '#3a3a3a' : '#e6ecf0') : 'transparent' }}>{e}</button>
          ))}
          <button type="button" aria-label="More emoji" onClick={() => { const v = ask('Any emoji'); if (v) react(v) }} className="flex h-[40px] w-[40px] items-center justify-center rounded-full" style={{ background: t.dark ? '#2f3336' : '#eff3f4' }}><X.plus c={t.text} s={20} /></button>
        </div>
        <div className="my-[10px] max-w-[78%] rounded-[20px] px-[14px] py-[9px] text-[16px] leading-[21px]" style={mine ? { background: t.blue, color: '#fff' } : { background: t.dark ? '#2f3336' : '#eff3f4', color: t.text }}>
          {summary(m)}
        </div>
        <div className="w-[230px] overflow-hidden rounded-[16px]" style={{ background: card }}>
          {items.map(([label, f, danger], i) => (
            <button key={label} type="button" onClick={f} className="flex h-[44px] w-full items-center px-[16px] text-[16px]"
              style={{ color: danger ? '#f4212e' : t.text, borderTop: i ? `0.5px solid ${t.line}` : undefined }}>{label}</button>
          ))}
        </div>
      </div>
    </div>
  )
}

function summary(m: Message) {
  switch (m.kind) {
    case 'photo': return 'Photo'
    case 'voice': return 'Voice message'
    case 'video': return 'Video'
    case 'typing': return 'Typing…'
    case 'unsent': return 'Unsent message'
    default: return m.text ?? ''
  }
}

function DmPreview({ chat, filename, onClose }: { chat: Chat; filename: string; onClose: () => void }) {
  const { t } = useLive()
  const scroll = useChatScroll(chat)
  return (
    <PhonePreview {...xSize(chat.screen)} filename={filename} onClose={onClose} footer={<ScrollBar {...scroll} />}>
      <ChatScrollProvider value={scroll.ctx}>
        <XPhone s={chat.screen} t={t}>
          <div className="pointer-events-none absolute inset-0"><LiveDM id={chat.id} preview /></div>
        </XPhone>
      </ChatScrollProvider>
    </PhonePreview>
  )
}

// Position the messages explicitly so the exported PNG captures the selected offset.
function MessageColumn({ chat, preview, children }: { chat: Chat; preview: boolean; children: React.ReactNode }) {
  return preview ? <PreviewColumn chat={chat}>{children}</PreviewColumn> : <>{children}</>
}

function PreviewColumn({ chat, children }: { chat: Chat; children: React.ReactNode }) {
  const viewport = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)
  const { inner, top, handlers, dragStyle } = useChatColumn(chat, 0, height)
  useLayoutEffect(() => {
    const el = viewport.current!
    const measure = () => setHeight(el.clientHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={viewport} data-clip className="pointer-events-auto relative h-full select-none overflow-hidden" {...handlers} style={dragStyle}>
      <div ref={inner} className="pointer-events-none absolute inset-x-0 px-[12px]" style={{ top }}>{children}</div>
    </div>
  )
}

export function LiveDM({ id, preview = false }: { id: string; preview?: boolean }) {
  const L = useLive()
  const { t } = L
  const chat = useLiveQuery(() => db.chats.get(id), [id])
  const msgs = useLiveQuery(() => chatMessages(id), [id]) ?? []
  const [text, setText] = useState('')
  const [replyTo, setReplyTo] = useState<Message | null>(null)
  const [menu, setMenu] = useState<Message | null>(null)
  const [panel, setPanel] = useState<'preview' | 'arrange' | 'settings' | null>(null)
  const [insertOpen, setInsertOpen] = useState(false)
  const [dialogue, setDialogue] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const press = useRef<number | undefined>(undefined)
  const kb = useKeyboardInset()
  const [selectedSender, setSelectedSender] = useState<string>()
  useEffect(() => setSelectedSender(undefined), [id, L.me])
  const others = chat ? othersOf(chat, L.me) : []
  const senderId = selectedSender && others.includes(selectedSender) ? selectedSender : L.me
  const typingId = senderId === L.me ? others[0] : senderId
  const other = L.people.user(others[0] ?? L.me)
  const recvBg = t.dark ? '#2f3336' : '#eff3f4'

  // opening the chat marks the other person's messages as seen
  useEffect(() => {
    if (preview) return
    const unseen = msgs.filter((m) => m.senderId !== L.me && m.status !== 'read')
    if (unseen.length) Promise.all(unseen.map((m) => updateMessage(m.id, { status: 'read' })))
  }, [msgs, L.me, preview])
  const n = msgs.length
  useLayoutEffect(() => { scroller.current?.scrollTo({ top: 1e9 }) }, [n, kb])

  if (!chat) return null
  const options = () => L.sheet(undefined, [
    { compactIcon: 'preview', label: 'Preview', onClick: () => setPanel('preview') },
    { compactIcon: 'arrange', label: 'Arrange', onClick: () => setPanel('arrange') },
    { compactIcon: 'dialogue', label: 'Story dialogue', onClick: () => setDialogue(true) },
    { compactIcon: 'settings', label: 'Settings', onClick: () => setPanel('settings') },
  ])
  const voice = () => {
    const value = ask('Voice message length (m:ss)', '0:07')
    if (!value) return
    if (!/^(?:\d{1,3}:[0-5]\d|\d{1,4})$/.test(value)) return alert('Enter seconds or a duration like 0:07.')
    const seconds = value.split(':').reduce((total, n) => total * 60 + Number(n), 0)
    if (!seconds) return alert('Enter a duration greater than zero.')
    return addMessage(id, { kind: 'voice', senderId, voiceDuration: seconds, at: Date.now() })
  }
  const send = async (extra: Partial<Message> = {}) => {
    const body = text.trim()
    if (!body && !extra.assetIds) return
    await addMessage(id, { kind: extra.assetIds ? 'photo' : 'text', senderId, text: extra.assetIds ? undefined : body, replyToId: replyTo?.id, at: Date.now(), ...extra })
    if (!extra.assetIds) setText('')
    setReplyTo(null)
  }
  const photos = async () => {
    const files = await pickFiles('image/*')
    if (!files.length) return
    const ids = await Promise.all(files.map((f) => saveImage(f, undefined, 1600)))
    await send({ assetIds: ids })
  }
  const lastMine = [...msgs].reverse().find((m) => m.senderId === L.me)
  const lastMsg = msgs.at(-1)
  const name = (who: string) => !who ? 'Time divider' : (who === L.me ? 'You' : L.people.user(who).name || L.people.user(who).handle)
  const hold = (m: Message) => ({
    onPointerDown: () => { press.current = window.setTimeout(() => { navigator.vibrate?.(10); setMenu(m) }, 450) },
    onPointerUp: () => clearTimeout(press.current), onPointerLeave: () => clearTimeout(press.current), onPointerMove: () => undefined,
    onContextMenu: (e: React.MouseEvent) => { e.preventDefault(); setMenu(m) },
  })
  const chars = new Map(L.people.accounts.map((c) => [c.id, c]))

  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: t.bg }}>
      {/* header */}
      <div className="relative z-10 flex h-[48px] shrink-0 items-center gap-[10px] px-[10px]" style={{ marginTop: preview ? 50 : SAFE_TOP, borderBottom: `0.5px solid ${t.line}` }}>
        <button type="button" aria-label="Back" onClick={L.pop} className="p-[4px]"><X.back c={t.text} s={22} /></button>
        <button type="button" onClick={() => others[0] && L.push({ k: 'profile', id: others[0] })} className="flex min-w-0 items-center gap-[8px]">
          <XAvatar u={other} size={30} /><span className="truncate text-[16px] font-bold">{chat.isGroup ? chat.groupName || 'Group' : <NameLine u={other} t={t} size={16} />}</span>
        </button>
        <span className="ml-auto flex items-center gap-[20px] pr-[6px]"><X.video c={t.text} s={24} /><X.phone c={t.text} s={21} />
          {!preview && <button type="button" aria-label="Chat options" className="-mx-2 p-2" onClick={options}><X.dots c={t.text} s={20} /></button>}
        </span>
      </div>

      <div ref={preview ? undefined : scroller} className={preview ? 'min-h-0 flex-1 overflow-hidden' : 'min-h-0 flex-1 overflow-y-auto overscroll-contain px-[12px]'}>
        <MessageColumn chat={chat} preview={preview}>
        {/* intro */}
        {!chat.isGroup && (
          <div className="flex flex-col items-center pb-[18px] pt-[22px] text-center">
            <XAvatar u={other} size={64} />
            <div className="mt-[8px] text-[17px] font-bold"><NameLine u={other} t={t} size={17} /></div>
            <div className="text-[15px]" style={{ color: t.sub }}>@{other.handle}</div>
            <div className="mt-[6px] text-[14px]" style={{ color: t.sub }}>{other.profile?.joined && `Joined ${other.profile.joined} · `}{count(other.profile?.followers, 0) || '0'} Followers</div>
            <button type="button" onClick={() => others[0] && L.push({ k: 'profile', id: others[0] })} className="mt-[12px] h-[32px] rounded-full px-[16px] text-[14px] font-bold" style={{ border: `1px solid ${t.btnBorder}` }}>View profile</button>
          </div>
        )}
        {msgs.map((m, i) => {
          const prev = msgs[i - 1]
          const next = msgs[i + 1]
          const mine = m.senderId === L.me
          const showDate = m.at && (!prev?.at || m.at - prev.at > 3600_000)
          const groupedNext = next && next.senderId === m.senderId && !(next.at && m.at && next.at - m.at > 3600_000)
          const quoted = m.replyToId ? msgs.find((x) => x.id === m.replyToId) : undefined
          if (m.kind === 'unsent') return <div key={m.id} {...hold(m)} className="py-2 text-center text-[13px]" style={{ color: t.sub }}>{name(m.senderId)} unsent a message</div>
          if (m.kind === 'system' || m.kind === 'timestamp') {
            return <div key={m.id} {...hold(m)} className="py-[10px] text-center text-[13px]" style={{ color: t.sub }}>{m.text}</div>
          }
          const r = 20
          const radius = mine ? `${r}px ${r}px ${groupedNext ? 6 : r}px ${r}px` : `${r}px ${r}px ${r}px ${groupedNext ? 6 : r}px`
          return (
            <div key={m.id}>
              {showDate && <div className="pb-[8px] pt-[14px] text-center text-[13px]" style={{ color: t.sub }}>{divider(m.at!)}</div>}
              <div className={`flex ${mine ? 'justify-end' : 'justify-start'} ${groupedNext ? 'mb-[2px]' : 'mb-[8px]'}`}>
                {!mine && chat.isGroup && <span className="mr-[6px] mt-auto">{!groupedNext ? <XAvatar u={L.people.user(m.senderId)} size={28} /> : <span className="block w-[28px]" />}</span>}
                <div className={`flex max-w-[78%] flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  {quoted && (
                    <>
                      <div className="mb-[3px] flex items-center gap-[4px] px-[4px] text-[12.5px]" style={{ color: t.sub }}><X.reply c={t.sub} s={12} />Replied to {name(quoted.senderId)}</div>
                      <div className="mb-[-10px] max-w-full truncate rounded-[16px] px-[12px] pb-[14px] pt-[6px] text-[14px]" style={{ border: `1px solid ${t.line}`, color: t.sub }}>{summary(quoted)}</div>
                    </>
                  )}
                  <div className="relative select-none [-webkit-touch-callout:none]" {...hold(m)}>
                    {m.assetIds?.length ? (
                      <div className="flex flex-col gap-[3px]">{m.assetIds.map((a) => <Photo key={a} id={a} mine={mine} />)}</div>
                    ) : (
                      <div className="whitespace-pre-wrap px-[14px] py-[8px] text-[16px] leading-[21px] [overflow-wrap:anywhere]" style={mine ? { background: t.blue, color: '#fff', borderRadius: radius } : { background: recvBg, color: t.text, borderRadius: radius }}>
                        {m.kind === 'voice' ? <VoiceContent m={m} mine={mine} t={{ ...theme(t.dark), sent: t.blue }} />
                          : m.kind === 'typing' ? <span aria-label="Typing" className="tracking-[3px] opacity-60">•••</span>
                          : m.kind === 'video' ? <span className="flex items-center gap-2"><X.video c={mine ? '#fff' : t.text} s={18} />Video</span>
                          : m.text}
                      </div>
                    )}
                  </div>
                  {m.reactions.length > 0 && (
                    <div className="relative z-[1] -mt-[6px] flex items-center gap-[2px] rounded-full px-[6px] py-[1px] text-[14px]" style={{ background: t.bg, border: `1px solid ${t.line}` }}>
                      {[...new Set(m.reactions.map((x) => x.emoji))].map((e) => <span key={e}>{e}</span>)}
                      {m.reactions.length > 1 && <span className="text-[12px]" style={{ color: t.sub }}>{m.reactions.length}</span>}
                    </div>
                  )}
                  {m.edited && <div className="px-[4px] text-[12px]" style={{ color: t.sub }}>Edited</div>}
                  {m === lastMine && m === lastMsg && <div className="px-[4px] pt-[2px] text-[12.5px]" style={{ color: t.sub }}>{m.status === 'read' ? 'Seen' : 'Sent'}</div>}
                </div>
              </div>
            </div>
          )
        })}
        <div className="h-[8px]" />
        </MessageColumn>
      </div>

      {/* composer */}
      <div className="shrink-0" style={{ paddingBottom: preview ? 28 : kb ? kb + 6 : 'max(env(safe-area-inset-bottom), 10px)', transition: 'padding .25s' }}>
        {!preview && (
          <div role="group" aria-label="Message sender" className="flex gap-1.5 overflow-x-auto px-3 py-1">
            {[L.me, ...others].map(person => {
              const user = L.people.user(person)
              const label = person === L.me ? 'Me' : user.name || user.handle
              const active = person === senderId
              return (
                <button key={person} type="button" aria-label={`Send as ${label}`} aria-pressed={active}
                  onPointerDown={e => e.preventDefault()} onClick={() => setSelectedSender(person)}
                  className="flex max-w-[75%] shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[13px] font-medium"
                  style={{ background: active ? t.blue : t.field, color: active ? '#fff' : t.sub }}>
                  <XAvatar u={user} size={24} />
                  <span className="truncate">{label}</span>
                </button>
              )
            })}
          </div>
        )}
        {replyTo && (
          <div className="mx-[12px] mb-[6px] flex items-start gap-[10px] rounded-[16px] px-[12px] py-[8px]" style={{ background: t.dark ? '#16181c' : '#f7f9f9', border: `0.5px solid ${t.line}` }}>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-bold">Replying to {replyTo.senderId === senderId ? 'yourself' : name(replyTo.senderId)}</div>
              <div className="truncate text-[14px]" style={{ color: t.sub }}>{summary(replyTo)}</div>
            </div>
            <button type="button" aria-label="Cancel reply" onClick={() => setReplyTo(null)} className="pt-[2px]"><X.close c={t.sub} s={16} /></button>
          </div>
        )}
        <div className="flex items-end gap-[8px] px-[12px] pt-[6px]">
          <button type="button" aria-label="Add" onClick={() => setInsertOpen(true)} className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full" style={{ background: t.field }}><X.plus c={t.text} s={20} /></button>
          <div className="flex min-h-[38px] flex-1 items-center rounded-[20px] pl-[14px] pr-[6px]" style={{ background: t.field }}>
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Message" rows={1}
              className="block max-h-[120px] w-full resize-none bg-transparent py-[8px] text-[16px] leading-[21px] outline-none [field-sizing:content]" style={{ color: t.text, caretColor: t.blue }} />
            {text.trim()
              ? <button type="button" aria-label="Send" onClick={() => send()} className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full" style={{ background: t.blue }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" /></svg></button>
              : <span className="pr-[6px]"><X.mic c={t.sub} s={21} /></span>}
          </div>
        </div>
      </div>

      {menu && <MessageMenu m={menu} mine={menu.senderId === L.me} onClose={() => setMenu(null)} onReply={() => setReplyTo(menu)} />}
      <InsertSheet open={insertOpen} onClose={() => setInsertOpen(false)} actions={[
        { group: 'Media', label: 'Photos', onClick: photos },
        { group: 'Media', label: 'Voice message', onClick: voice },
        { group: 'Media', label: 'Video', onClick: () => addMessage(id, { kind: 'video', senderId, at: Date.now() }) },
        { group: 'Conversation', label: 'Time divider', onClick: () => {
          const value = ask('Time divider', divider(Date.now()))
          if (value) addMessage(id, { kind: 'timestamp', senderId: '', text: value })
        } },
        { group: 'Conversation', label: 'Typing', detail: name(typingId), onClick: () => addMessage(id, { kind: 'typing', senderId: typingId }) },
        { group: 'Conversation', label: 'Unsent message', onClick: () => addMessage(id, { kind: 'unsent', senderId }) },
        { group: 'Conversation', label: 'Story dialogue', onClick: () => setDialogue(true) },
      ]} />
      {panel === 'preview' && (
        <DmPreview chat={chat} filename={`${chat.groupName || other.handle} DM.png`} onClose={() => setPanel(null)} />
      )}
      <Sheet open={panel === 'arrange' || panel === 'settings'} onClose={() => setPanel(null)} title={panel === 'arrange' ? 'Arrange messages' : 'Chat settings'}>
        {panel === 'arrange' ? (
          <div className="rounded-2xl bg-white px-3">
            {!msgs.length && <p className="py-4 text-center text-sm">No messages to arrange yet.</p>}
            <SortableList items={msgs} onReorder={reorderMessages} render={(m, handle) => (
              <div className="flex min-h-[48px] items-center gap-2 py-1">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs text-black/60">{m.senderId ? name(m.senderId) : 'Time divider'}</div>
                  <div className="truncate text-[15px]">{summary(m)}</div>
                </div>
                <DragHandle {...handle} />
              </div>
            )} />
          </div>
        ) : <ScreenSection s={chat.screen} noDark onChange={changes => db.chats.update(id, c => { Object.assign(c.screen, changes) })} />}
        <button type="button" className="mt-2 min-h-[44px] w-full rounded-2xl bg-white font-medium" onClick={() => setPanel(null)}>Done</button>
      </Sheet>
      <DialogueImport chat={chat} chars={chars} messages={msgs} open={dialogue} onClose={() => setDialogue(false)}
        speakerId={cid => [senderId, L.me, ...others].find(id => L.people.user(id).character?.id === cid) ?? cid}
        commit={(fn) => fn()} who={(cid) => { const u = L.people.user(cid); return { name: u.handle, avatarAssetId: u.avatarAssetId } }} />
    </div>
  )
}

/* ---------- Chat list ---------- */

function lastLine(m: Message | undefined, me: string, nameOf: (id: string) => string) {
  if (!m) return ''
  const you = m.senderId === me
  const mine = m.reactions.find((r) => r.characterId === me)
  if (mine && !you) return `You reacted ${mine.emoji} to “${summary(m)}”`
  const r = m.reactions.find((x) => x.characterId !== me)
  if (r && you) return `Reacted ${r.emoji} to “${summary(m)}”`
  const body = m.kind === 'photo' ? 'Sent a photo' : summary(m)
  return you ? `You: ${body}` : body
}

const agoShort = (t?: number) => {
  if (!t) return ''
  const s = (Date.now() - t) / 1000
  return s < 60 ? 'now' : s < 3600 ? `${Math.floor(s / 60)}m` : s < 86400 ? `${Math.floor(s / 3600)}h` : s < 604800 ? `${Math.floor(s / 86400)}d` : `${Math.floor(s / 604800)}w`
}

export function ChatList() {
  const L = useLive()
  const { t } = L
  const list = useXChats()
  const [filter, setFilter] = useState<'all' | 'unread' | 'direct' | 'groups'>('all')
  const [menu, setMenu] = useState(false)
  const [q, setQ] = useState('')
  const nameOf = (cid: string) => L.people.user(cid).name || L.people.user(cid).handle
  const rows = list.filter(({ c, msgs }) => {
    if (filter === 'direct' && c.isGroup) return false
    if (filter === 'groups' && !c.isGroup) return false
    if (filter === 'unread' && !msgs.some((m) => m.senderId !== L.me && m.status !== 'read')) return false
    const title = c.isGroup ? c.groupName ?? '' : othersOf(c, L.me).map(nameOf).join(' ')
    return !q.trim() || title.toLowerCase().includes(q.trim().toLowerCase())
  })
  const newChat = () => L.sheet('New chat', L.people.accounts.filter((c) => c.id !== L.me).map((c) => ({
    label: `@${L.people.user(c.id).handle}`, icon: <XAvatar u={L.people.user(c.id)} size={28} />,
    onClick: async () => L.push({ k: 'dm', id: await openChatWith(L.projectId, L.me, c.id) }),
  })))
  const markAll = async () => { for (const { msgs } of list) for (const m of msgs) if (m.senderId !== L.me && m.status !== 'read') await updateMessage(m.id, { status: 'read' }) }
  const menuItems: [string, () => void][] = [
    ['All', () => setFilter('all')], ['Unread', () => setFilter('unread')], ['Direct', () => setFilter('direct')], ['Groups', () => setFilter('groups')],
    ['Requests', () => undefined], ['Settings', () => undefined], ['Mark All Read', markAll],
  ]
  return (
    <>
      <div className="sticky top-0 z-10" style={{ background: t.bg, paddingTop: SAFE_TOP }}>
        <div className="relative flex h-[44px] items-center justify-center">
          <button type="button" aria-label="Menu" onClick={L.openDrawer} className="absolute left-[14px]"><XAvatar u={L.people.user(L.me)} size={30} /></button>
          <span className="text-[17px] font-bold">Chat</span>
          <button type="button" onClick={() => setMenu(!menu)} className="absolute right-[14px] flex items-center gap-[4px] text-[15px] font-bold">{filter === 'all' ? 'All' : filter[0].toUpperCase() + filter.slice(1)} <X.chevronDown c={t.text} s={12} /></button>
        </div>
        <div className="mx-[12px] mb-[8px] mt-[4px] flex h-[36px] items-center gap-[8px] rounded-full px-[12px]" style={{ background: t.field }}>
          <X.search c={t.sub} s={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" style={{ color: t.text }} />
        </div>
        {menu && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setMenu(false)} />
            <div className="absolute right-[12px] z-30 w-[200px] overflow-hidden rounded-[14px] shadow-xl" style={{ top: `calc(${SAFE_TOP} + 40px)`, background: t.dark ? '#1f1f1f' : '#ffffff', border: `0.5px solid ${t.line}` }}>
              {menuItems.map(([label, f], i) => (
                <button key={label} type="button" onClick={() => { f(); setMenu(false) }} className="flex h-[42px] w-full items-center justify-between px-[14px] text-[15px]"
                  style={{ borderTop: i === 4 || i === 6 ? `0.5px solid ${t.line}` : undefined }}>
                  {label}{label.toLowerCase() === filter && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={t.text} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      {rows.map(({ c, msgs }) => {
        const ids = othersOf(c, L.me)
        const u = L.people.user(ids[0] ?? L.me)
        const last = msgs.at(-1)
        const unread = msgs.some((m) => m.senderId !== L.me && m.status !== 'read')
        return (
          <button key={c.id} type="button" onClick={() => L.push({ k: 'dm', id: c.id })} className="flex w-full items-center gap-[12px] px-[12px] py-[9px] text-left">
            <XAvatar u={c.isGroup ? { ...u, avatarAssetId: c.groupAvatarAssetId ?? u.avatarAssetId } : u} size={48} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-[6px]"><span className="truncate text-[15.5px] font-bold">{c.isGroup ? c.groupName || ids.map(nameOf).join(', ') : <NameLine u={u} t={t} />}</span>
                <span className="ml-auto shrink-0 text-[14px]" style={{ color: t.sub }}>{agoShort(last?.at ?? c.updatedAt)}</span></div>
              <div className="flex items-center gap-[6px]"><span className={`truncate text-[14.5px] ${unread ? 'font-bold' : ''}`} style={{ color: unread ? t.text : t.sub }}>{lastLine(last, L.me, nameOf)}</span>
                {unread && <span className="ml-auto h-[9px] w-[9px] shrink-0 rounded-full" style={{ background: t.blue }} />}</div>
            </div>
          </button>
        )
      })}
      {!rows.length && (
        <div className="px-[30px] pt-[50px]">
          <div className="text-[28px] font-extrabold leading-[32px]">Welcome to your inbox!</div>
          <div className="mt-[8px] text-[15px] leading-[20px]" style={{ color: t.sub }}>Tap the new chat button to message another character. Switch accounts from the menu to reply as them.</div>
        </div>
      )}
      <button type="button" aria-label="New chat" onClick={newChat} className="fixed z-20 flex h-[56px] w-[56px] items-center justify-center rounded-full"
        style={{ right: 'max(14px, calc((100vw - 500px) / 2 + 14px))', bottom: 'calc(max(env(safe-area-inset-bottom), 8px) + 66px)', background: t.blue, boxShadow: '0 4px 14px rgb(0 0 0 / 0.3)' }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4.5c4.5 0 8 3 8 7s-3.5 7-8 7c-.9 0-1.7-.1-2.5-.3L5 19.5l1-3.4C4.7 14.8 4 13.2 4 11.5c0-4 3.5-7 8-7z" /><path d="M12 8.5v6M9 11.5h6" /></svg>
      </button>
    </>
  )
}
