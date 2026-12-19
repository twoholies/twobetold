import StatusBar from './StatusBar'
import { glassControl } from './glass'
import { InsertSheet, type InsertAction } from './InsertSheet'
import { DialogueImport } from './DialogueImport'
import { asApp } from '../../lib/appIdentity'
import { shownTime } from '../../lib/datetime'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChatScrollProvider, ScrollBar, useChatScroll } from './chatScroll'
import { Link, useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Character, type Chat, type Message } from '../../db/schema'
import { addMessage, chatMessages, deleteMessage, reorderMessages, updateMessage, type NewMessage } from '../../db/messages'
import { useKeyboardInset } from '../../ui/RichText'
import { ActionSheet, Sheet, type SheetAction } from '../../ui/sheets'
import { describe, TAPBACKS, TapbackGlyph } from './Reactions'
import { DeleteButton, DragHandle, SortableList } from '../../ui/Sortable'
import Avatar from '../../ui/Avatar'
import { Missing } from '../drafting/common'
import { buildRows, MessageList, type BubbleCtx } from './Bubbles'
import { BackPill, ChatHeader, CircleButton, DEVICES, EdgeFade, glassStyle, Icons, PhoneFrame, Wallpaper, WaveButton } from './PhoneScreen'
import { useAssetUrl } from '../../lib/useAssetUrl'
import { saveImage } from '../../db/drafting'
import { pickFile, pickFiles } from '../../lib/files'
import { formatDuration } from './Media'
import { PhonePreview } from '../../ui/PhonePreview'
import { theme } from './theme'
import { chatTitle, contactName } from './names'
import { useHistory } from './useHistory'
import { usePeople } from '../instagram/common'
import { igTheme } from '../instagram/theme'
import { DmFrame, DmHeader, DmList, type DmCtx } from '../instagram/Dm'
import { useTtPeople } from '../tiktok/common'
import { ttTheme } from '../tiktok/theme'
import { TtDmFrame, TtDmHeader, TtDmList } from '../tiktok/TtDm'

export default function ChatScreen() {
  const { chatId = '' } = useParams()
  const chat = useLiveQuery(() => db.chats.get(chatId).then((c) => c ?? null), [chatId])
  const messages = useLiveQuery(() => chatMessages(chatId), [chatId])
  const characters = useLiveQuery(() => (chat ? db.characters.where({ projectId: chat.projectId }).toArray() : []), [chat?.projectId])
  if (chat === null) return <Missing what="Chat" />
  if (!chat || !messages || !characters) return null
  return <ChatEditor chat={chat} messages={messages} characters={characters} />
}

const UndoIcon = ({ flip }: { flip?: boolean }) => (
  <svg width="18" height="16" viewBox="0 0 18 16" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M6 1 1.5 5.5 6 10M2 5.5h9a5.5 5.5 0 0 1 0 11H8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

function ChatEditor({ chat, messages, characters }: { chat: Chat; messages: Message[]; characters: Character[] }) {
  const navigate = useNavigate()
  const chars = useMemo(() => new Map(characters.map((c) => [c.id, asApp(c, 'messages')])), [characters])
  // the background follows whose phone this is
  // Instagram and TikTok chats share the DM editor; `ig` means "a DM app, not iMessage"
  const tt = chat.app === 'tiktok'
  const ig = chat.app === 'instagram' || tt
  const home = tt ? '/tiktok' : '/instagram'
  const base = ig ? `${home}/dm` : '/messages'
  const igPeople = usePeople(chat.projectId)
  const ttPeople = useTtPeople(chat.projectId)
  const people = tt ? ttPeople : igPeople
  const it = tt ? ttTheme(chat.screen.darkMode) : igTheme(chat.screen.darkMode)
  const Skin = tt ? { List: TtDmList, Header: TtDmHeader } : { List: DmList, Header: DmHeader }
  const povWallpaper = useAssetUrl(chars.get(chat.povCharacterId)?.chatWallpaperAssetId)
  const wallpaperUrl = ig ? undefined : povWallpaper
  const t = theme(chat.screen.darkMode, !!wallpaperUrl)
  const g = glassStyle(t)
  const composerGlass = glassControl(t)
  const cast = [chat.povCharacterId, ...chat.participantIds]
  const history = useHistory(chat.id)

  const [text, setText] = useState('')
  const [senderId, setSenderId] = useState(chat.povCharacterId)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [insertAfterId, setInsertAfterId] = useState<string | null>(null)
  const [menuFor, setMenuFor] = useState<Message | null>(null)
  const [tapbackFor, setTapbackFor] = useState<Message | null>(null)
  const [replyToId, setReplyToId] = useState<string | null>(null)
  const [senderMenuFor, setSenderMenuFor] = useState<Message | null>(null)
  const [statusMenuFor, setStatusMenuFor] = useState<Message | null>(null)
  const [plusSheet, setPlusSheet] = useState(false)
  const [dialogueSheet, setDialogueSheet] = useState(false)
  const [moreSheet, setMoreSheet] = useState(false)
  const [arrange, setArrange] = useState(false)
  const [preview, setPreview] = useState(false)

  const input = useRef<HTMLTextAreaElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const [bottomH, setBottomH] = useState(150)
  const inset = useKeyboardInset()

  // keep the editor's height in sync for the list padding
  useLayoutEffect(() => {
    const el = bottom.current
    if (!el) return
    const ro = new ResizeObserver(() => setBottomH(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // scroll to the end when a message is appended
  const lastCount = useRef(messages.length)
  useEffect(() => {
    if (messages.length > lastCount.current && !insertAfterId) {
      scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' })
    }
    lastCount.current = messages.length
  }, [messages.length, insertAfterId])
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight })
  }, [inset])

  const add = (msg: NewMessage) =>
    history.commit(async () => {
      const id = await addMessage(chat.id, replyToId && !msg.replyToId ? { ...msg, replyToId } : msg, insertAfterId)
      if (insertAfterId) setInsertAfterId(id) // keep inserting in sequence
      if (replyToId) setReplyToId(null)
      return id
    })

  const send = async () => {
    const value = text.trim()
    if (!value) return
    if (editingId) {
      // the “Edited” label is a story choice, so it's toggled from the bubble menu, not set here
      await history.commit(() => updateMessage(editingId, { text: value }))
      setEditingId(null)
    } else {
      await add({ kind: 'text', senderId, text: value })
    }
    setText('')
  }

  const startEdit = (m: Message) => {
    setEditingId(m.id)
    setText(m.text ?? '')
    setTimeout(() => input.current?.focus(), 50)
  }

  const askTime = (label: string, initial: string) => {
    const v = prompt(label, initial)
    return v === null ? null : v.trim()
  }

  const ask = (label: string, initial = '') => {
    const v = prompt(label, initial)
    return v === null ? null : v.trim()
  }
  const parseDuration = (v: string) => {
    const [a, b] = v.split(/[:.]/)
    return b === undefined ? Number(a) || 0 : (Number(a) || 0) * 60 + (Number(b) || 0)
  }
  const savePhotos = async (files: File[]) => Promise.all(files.map((f) => saveImage(f, undefined, 1600)))
  const other = chars.get(chat.participantIds[0])
  const otherName = chat.isGroup ? chat.groupName || 'the group' : contactName(other)

  const messageActions = (m: Message): SheetAction[] => {
    const base: SheetAction[] = []
    const reactable = !['timestamp', 'system', 'unsent', 'typing'].includes(m.kind)
    if (reactable) {
      base.push(
        { label: `${ig ? 'React' : 'Tapback'}…${m.reactions.length ? ` (${m.reactions.length})` : ''}`, onClick: () => setTapbackFor(m) },
        { label: 'Reply', onClick: () => { setReplyToId(m.id); setEditingId(null) } },
      )
    }
    if (m.replyToId) base.push({ label: 'Remove Reply Link', onClick: () => history.commit(() => updateMessage(m.id, { replyToId: undefined })) })
    if (m.kind === 'text') base.push({ label: 'Edit Text', onClick: () => startEdit(m) })
    if (m.kind === 'video') base.push({ label: 'Label…', onClick: () => { const v = ask('Label', m.text || 'Video'); if (v !== null) history.commit(() => updateMessage(m.id, { text: v || undefined })) } })
    if (m.kind === 'story') {
      const mode = m.story?.mode ?? 'reacted'
      base.push(
        { label: 'Story Image…', onClick: async () => { const f = await pickFile('image/*'); if (f) { const id = await saveImage(f, m.assetIds?.[0], 900); history.commit(() => updateMessage(m.id, { assetIds: [id] })) } } },
        ...(mode === 'mention' ? [] : [{ label: mode === 'reacted' ? 'Reaction Emoji…' : 'Reply Text…', onClick: () => { const v = ask(mode === 'reacted' ? 'Emoji (leave empty for none)' : 'Reply', m.text); if (v !== null) history.commit(() => updateMessage(m.id, { text: v || undefined })) } }]),
        {
          label: `Type: ${mode === 'reacted' ? 'Reaction' : mode === 'replied' ? 'Reply' : 'Mention'} (tap to switch)`,
          onClick: () => history.commit(() => updateMessage(m.id, { story: { mode: mode === 'reacted' ? 'replied' : mode === 'replied' ? 'mention' : 'reacted' } })),
        },
      )
    }
    if (m.kind === 'system') {
      base.push(
        { label: 'Edit Text', onClick: () => { const v = ask('Notice text', m.text); if (v) history.commit(() => updateMessage(m.id, { text: v })) } },
        {
          label: `Icon: ${m.systemIcon === 'moon' ? 'Moon' : m.systemIcon === 'none' ? 'None' : 'Location'} (tap to switch)`,
          onClick: () => history.commit(() => updateMessage(m.id, { systemIcon: m.systemIcon === 'moon' ? 'none' : m.systemIcon === 'none' ? 'location' : 'moon' })),
        },
      )
    }
    if (m.kind === 'photo') {
      base.push(
        { label: 'Add More Photos…', onClick: async () => { const f = await pickFiles('image/*'); if (f.length) { const ids = await savePhotos(f); history.commit(() => updateMessage(m.id, { assetIds: [...(m.assetIds ?? []), ...ids] })) } } },
        { label: 'Replace Photos…', onClick: async () => { const f = await pickFiles('image/*'); if (f.length) { const ids = await savePhotos(f); history.commit(() => updateMessage(m.id, { assetIds: ids })) } } },
      )
    }
    if (m.kind === 'voice') {
      base.push({ label: `Length (${formatDuration(m.voiceDuration)})…`, onClick: () => { const v = ask('Length, e.g. 0:07', formatDuration(m.voiceDuration)); if (v) history.commit(() => updateMessage(m.id, { voiceDuration: parseDuration(v) })) } })
    }
    if (m.kind === 'file') {
      base.push(
        { label: 'File Name…', onClick: () => { const v = ask('File name', m.file?.name); if (v) history.commit(() => updateMessage(m.id, { file: { name: v, detail: m.file?.detail ?? '' } })) } },
        { label: 'File Details…', onClick: () => { const v = ask('Details line', m.file?.detail); if (v !== null) history.commit(() => updateMessage(m.id, { file: { name: m.file?.name ?? 'File', detail: v } })) } },
      )
    }
    if (m.kind === 'music') {
      base.push(
        { label: 'Song Title…', onClick: () => { const v = ask('Song title', m.music?.title); if (v) history.commit(() => updateMessage(m.id, { music: { ...m.music!, title: v } })) } },
        { label: 'Artist…', onClick: () => { const v = ask('Artist', m.music?.artist); if (v !== null) history.commit(() => updateMessage(m.id, { music: { ...m.music!, artist: v } })) } },
        { label: 'Change Artwork…', onClick: async () => { const f = await pickFile('image/*'); if (f) { const id = await saveImage(f, undefined, 400); history.commit(() => updateMessage(m.id, { music: { ...m.music!, artAssetId: id } })) } } },
      )
    }
    if (m.kind === 'location') {
      const live = m.location?.mode !== 'pin'
      base.push(
        { label: live ? 'Time Left…' : 'Directions Time…', onClick: () => { const v = ask(live ? 'Sharing time left, e.g. 57 min' : 'Travel time, e.g. 3 min', m.location?.badge); if (v) history.commit(() => updateMessage(m.id, { location: { mode: live ? 'live' : 'pin', badge: v } })) } },
        { label: live ? 'Show as Pin + Directions' : 'Show as Live Sharing', onClick: () => history.commit(() => updateMessage(m.id, { location: { mode: live ? 'pin' : 'live', badge: live ? '5 min' : '1 hr' } })) },
      )
    }
    if (m.kind === 'timestamp') {
      base.push({
        label: 'Edit Time Divider',
        onClick: () => {
          const v = askTime('Time divider (use | for a second line)', m.text ?? '')
          if (v) history.commit(() => updateMessage(m.id, { text: v }))
        },
      })
    }
    if (m.kind !== 'timestamp' && m.kind !== 'system') {
      base.push({ label: 'Change Sender…', onClick: () => setSenderMenuFor(m) })
    }
    if (!['timestamp', 'system', 'unsent', 'typing'].includes(m.kind)) {
      base.push({ label: ig ? 'Sent / Seen…' : 'Delivered / Read…', onClick: () => setStatusMenuFor(m) })
    }
    if (m.kind === 'text') {
      base.push({
        label: m.edited ? 'Remove “Edited” Label' : 'Mark as Edited',
        onClick: () => history.commit(() => updateMessage(m.id, { edited: !m.edited })),
      })
    }
    base.push(
      { label: 'Insert Below This', onClick: () => setInsertAfterId(m.id) },
      {
        label: 'Duplicate',
        onClick: () =>
          history.commit(() => {
            const { id: _id, chatId: _c, order: _o, ...rest } = m
            return addMessage(chat.id, rest, m.id)
          }),
      },
      { label: 'Delete', tone: 'danger', onClick: () => history.commit(() => deleteMessage(m.id)) },
    )
    return base
  }

  const ctx: BubbleCtx = {
    t, povId: chat.povCharacterId, isGroup: chat.isGroup, chars,
    onTap: arrange ? undefined : (m) => setMenuFor(m),
    selectedId: menuFor?.id ?? editingId,
    onPhotoIndex: (m, i) => updateMessage(m.id, { photoIndex: i }),
  }
  const dmCtx: DmCtx | undefined = people && { t: it, chat, people, onTap: ctx.onTap, selectedId: ctx.selectedId }
  const rows = arrange ? buildRows(messages, { ...ctx, onTap: undefined }) : []
  const insertAfter = insertAfterId ? messages.find((m) => m.id === insertAfterId) : undefined
  const replyTo = replyToId ? messages.find((m) => m.id === replyToId) : undefined
  const sender = chars.get(senderId)

  return (
    <div data-imessage-editor={!ig || undefined} className="ui-light relative h-full overflow-hidden" style={{ background: ig ? it.bg : t.bg, color: t.text }}>
      <Wallpaper url={wallpaperUrl} />
      {/* conversation */}
      <div
        ref={scroller}
        className={`absolute inset-0 overflow-y-auto ${ig ? 'px-[8px]' : 'px-[18px]'}`}
        style={{
          // Keep scrolling messages below the simulated status bar.
          top: ig ? 0 : 'calc(env(safe-area-inset-top) + 50px)',
          paddingTop: ig ? 'calc(env(safe-area-inset-top) + 60px)' : 112,
          paddingBottom: bottomH + inset + 12,
        }}
      >
        {messages.length === 0 && (
          <p className="py-10 text-center text-[14px]" style={{ color: t.sub }}>
            Pick who's sending below, then type the first message.
          </p>
        )}
        {arrange ? (
          <SortableList
            items={messages}
            onReorder={(ids) => history.commit(() => reorderMessages(ids))}
            render={(m, handle, dragging) => (
              <div className={`flex items-center gap-1 ${dragging ? 'opacity-80' : ''}`}>
                <DeleteButton onClick={() => history.commit(() => deleteMessage(m.id))} />
                <div className="min-w-0 flex-1">{rows.find((r) => r.m.id === m.id)?.node}</div>
                <span style={{ color: t.sub }}><DragHandle {...handle} /></span>
              </div>
            )}
          />
        ) : (
          ig ? dmCtx && <Skin.List messages={messages} ctx={dmCtx} /> : <MessageList messages={messages} ctx={ctx} />
        )}
      </div>

      {ig ? (
        dmCtx && (
          <div className="absolute inset-x-0 top-0 z-10" style={{ paddingTop: 'env(safe-area-inset-top)', background: it.bg }}>
            <Skin.Header
              ctx={dmCtx}
              onTitle={() => navigate(`${base}/${chat.id}/info`)}
              left={<Link to={home} aria-label="Back to chats"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={it.text} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 4 7 12l8 8" /></svg></Link>}
              right={
                arrange ? (
                  <button onClick={() => setArrange(false)} className="text-[16px] font-semibold" style={{ color: it.blue }}>Done</button>
                ) : (
                  <button onClick={() => setMoreSheet(true)} aria-label="Chat options" className="flex h-[36px] w-[36px] items-center justify-center">{Icons.more(it.text)}</button>
                )
              }
            />
          </div>
        )
      ) : (
      <ChatHeader
        chat={chat}
        chars={chars}
        t={t}
        topInset={
          <div style={{ paddingTop: 'env(safe-area-inset-top)' }}>
            <StatusBar s={chat.screen} color={t.text} />
          </div>
        }
        onTitle={() => navigate(`${base}/${chat.id}/info`)}
        left={
          <Link to="/messages" aria-label="Back to chats" className="block">
            <BackPill t={t} count={chat.screen.unreadCount} />
          </Link>
        }
        right={
          arrange ? (
            <button onClick={() => setArrange(false)} className="flex h-[44px] items-center rounded-full px-4 text-[16px] font-semibold text-[#0b84fe]" style={g}>
              Done
            </button>
          ) : (
            <button onClick={() => setMoreSheet(true)} aria-label="Chat options" className="block">
              <CircleButton t={t}>{Icons.video(t.icon)}</CircleButton>
            </button>
          )
        }
      />
      )}

      {/* editor: sender picker + composer (sits above the keyboard) */}
      {!arrange && (
        <div
          ref={bottom}
          className="absolute inset-x-0 bottom-0 z-20"
          style={{
            transform: `translateY(-${inset}px)`,
            paddingBottom: inset ? 6 : 'calc(env(safe-area-inset-bottom) + 6px)',
          }}
        >
          {!t.wallpaper && <EdgeFade t={t} side="bottom" height="100%" solid />}
          {replyTo && !editingId && (
            <div className="relative mx-3 mb-1.5 flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px]" style={{ ...g, color: t.text }}>
              <span className="min-w-0 flex-1 truncate">
                Replying to {replyTo.senderId === chat.povCharacterId ? 'yourself' : contactName(chars.get(replyTo.senderId))}: <span style={{ color: t.sub }}>{describe(replyTo)}</span>
              </span>
              <button className="font-semibold text-[#0b84fe]" onClick={() => setReplyToId(null)}>Cancel</button>
            </div>
          )}
          {(insertAfter || editingId) && (
            <div className="relative mx-3 mb-1.5 flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px]" style={{ ...g, color: t.text }}>
              <span className="min-w-0 flex-1 truncate">
                {editingId ? 'Editing message' : <>Inserting after: <span style={{ color: t.sub }}>{insertAfter?.text || insertAfter?.kind}</span></>}
              </span>
              <button
                className="font-semibold text-[#0b84fe]"
                onClick={() => {
                  setEditingId(null)
                  setInsertAfterId(null)
                  if (editingId) setText('')
                }}
              >
                {editingId ? 'Cancel' : 'Done'}
              </button>
            </div>
          )}

          <div className="relative flex items-center gap-2 px-3 pb-2 pt-3">
            <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto">
              {cast.map((id) => {
                const c = chars.get(id)
                const on = id === senderId
                return (
                  <button
                    key={id}
                    type="button"
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => setSenderId(id)}
                    aria-label={`Send as ${id === chat.povCharacterId ? 'Me' : contactName(c)}`}
                    aria-pressed={on}
                    className="flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[13px] font-medium"
                    style={on ? { background: id === chat.povCharacterId ? t.sent : t.recv, color: id === chat.povCharacterId ? '#fff' : t.recvText } : { ...g, color: t.sub }}
                  >
                    <Avatar assetId={c?.avatarAssetId} name={contactName(c)} size={24} />
                    {id === chat.povCharacterId ? 'Me' : contactName(c)}
                  </button>
                )
              })}
            </div>
            <button type="button" aria-label="Undo" disabled={!history.canUndo} onPointerDown={(e) => e.preventDefault()} onClick={history.undo} className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full disabled:opacity-30" style={{ ...g, color: t.icon }}>
              <UndoIcon />
            </button>
            <button type="button" aria-label="Chat menu" onPointerDown={(e) => e.preventDefault()} onClick={() => setMoreSheet(true)} className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full" style={{ ...g, color: t.icon }}>
              {Icons.more(t.icon)}
            </button>
            <button type="button" aria-label="Redo" disabled={!history.canRedo} onPointerDown={(e) => e.preventDefault()} onClick={history.redo} className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full disabled:opacity-30" style={{ ...g, color: t.icon }}>
              <UndoIcon flip />
            </button>
          </div>

          <div className="relative flex items-end gap-2 px-3">
            <button type="button" aria-label="Insert" onClick={() => setPlusSheet(true)} className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={composerGlass}>
              {Icons.plus(t.icon)}
            </button>
            <div className="flex min-h-[40px] flex-1 items-end rounded-[20px] py-[3px] pl-4 pr-[3px]" style={composerGlass}>
              <textarea
                ref={input}
                rows={1}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    send()
                  }
                }}
                placeholder={sender && senderId !== chat.povCharacterId ? `${ig ? 'Message' : 'iMessage'} as ${contactName(sender)}` : tt ? 'Send a message...' : ig ? 'Message...' : 'iMessage'}
                className="max-h-[120px] min-w-0 flex-1 resize-none bg-transparent py-[7px] text-[17px] leading-[22px] outline-none [field-sizing:content]"
                style={{ color: t.text }}
              />
              {text.trim() ? (
                <button type="button" aria-label="Send" onPointerDown={(e) => e.preventDefault()} onClick={send} className="mb-[2px] flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full" style={{ background: t.sent }}>
                  {editingId ? <svg width="14" height="12" viewBox="0 0 14 12"><path d="M1 6.5 5 10.5 13 1.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg> : Icons.send}
                </button>
              ) : (
                <span className="mb-[0px]"><WaveButton /></span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* sheets */}
      <ActionSheet
        open={!!menuFor}
        onClose={() => setMenuFor(null)}
        title={menuFor?.kind === 'text' ? `“${(menuFor.text ?? '').slice(0, 60)}”` : menuFor?.kind === 'timestamp' ? 'Time divider' : menuFor?.kind}
        actions={menuFor ? messageActions(menuFor) : []}
      />
      {tapbackFor && (
        <TapbackSheet
          m={messages.find((x) => x.id === tapbackFor.id) ?? tapbackFor}
          chat={chat}
          chars={chars}
          onClose={() => setTapbackFor(null)}
          onChange={(reactions) => history.commit(() => updateMessage(tapbackFor.id, { reactions }))}
        />
      )}
      <ActionSheet
        open={!!senderMenuFor}
        onClose={() => setSenderMenuFor(null)}
        title="Sent by"
        actions={cast.map((id) => ({
          label: id === chat.povCharacterId ? `${contactName(chars.get(id))} (Me)` : contactName(chars.get(id)),
          icon: <Avatar assetId={chars.get(id)?.avatarAssetId} name={contactName(chars.get(id))} size={30} />,
          selected: senderMenuFor?.senderId === id,
          onClick: () => senderMenuFor && history.commit(() => updateMessage(senderMenuFor.id, { senderId: id })),
        }))}
      />
      <ActionSheet
        open={!!statusMenuFor}
        onClose={() => setStatusMenuFor(null)}
        title="Shown under this message"
        actions={[
          { label: ig ? 'Sent' : 'Delivered', selected: statusMenuFor?.status === 'delivered', onClick: () => statusMenuFor && history.commit(() => updateMessage(statusMenuFor.id, { status: 'delivered', statusTime: undefined })) },
          {
            label: ig ? 'Seen…' : 'Read…', selected: statusMenuFor?.status === 'read',
            onClick: () => {
              const m = statusMenuFor
              if (!m) return
              const v = askTime(ig ? 'Seen when, e.g. “just now” (leave empty for just “Seen”)' : 'Read at (leave empty for just “Read”)', m.statusTime ?? chat.screen.time)
              if (v !== null) history.commit(() => updateMessage(m.id, { status: 'read', statusTime: v || undefined }))
            },
          },
          { label: 'None', selected: !statusMenuFor?.status, onClick: () => statusMenuFor && history.commit(() => updateMessage(statusMenuFor.id, { status: undefined, statusTime: undefined })) },
        ]}
      />
      <DialogueImport
        chat={chat}
        chars={chars}
        messages={messages}
        open={dialogueSheet}
        onClose={() => setDialogueSheet(false)}
        afterId={insertAfterId}
        commit={history.commit}
        who={ig && people ? (id) => { const u = people.user(id); return { name: u.username, avatarAssetId: u.avatarAssetId } } : undefined}
        onAdded={(id) => { if (insertAfterId) setInsertAfterId(id) }}
      />
      <InsertSheet
        open={plusSheet}
        onClose={() => setPlusSheet(false)}
        title={`Insert${insertAfter ? ' after selected message' : ' at the end'}`}
        actions={([
          { group: 'Conversation', short: 'Story dialogue', label: 'Dialogue from Story…', onClick: () => setDialogueSheet(true) },
          {
            group: 'Media', short: 'Photos', label: 'Photos…',
            onClick: async () => {
              const files = await pickFiles('image/*')
              if (files.length) add({ kind: 'photo', senderId, assetIds: await savePhotos(files) })
            },
          },
          {
            group: 'Media', short: 'Voice message', label: 'Voice Message',
            onClick: () => { const v = ask('Length, e.g. 0:07', '0:07'); if (v) add({ kind: 'voice', senderId, voiceDuration: parseDuration(v) }) },
          },
          { group: 'Media', short: 'Audio file', label: 'Audio File', onClick: () => add({ kind: 'file', senderId, file: { name: 'Audio Message.caf', detail: 'Audio Recording · 17 KB' } }) },
          {
            group: 'Media', label: 'Music',
            onClick: () => {
              const title = ask('Song title', '')
              if (!title) return
              const artist = ask('Artist', '') ?? ''
              add({ kind: 'music', senderId, music: { title, artist } })
            },
          },
          { group: 'Location', short: 'Live location', label: 'Location (Live Sharing)', onClick: () => add({ kind: 'location', senderId, location: { mode: 'live', badge: '1 hr' } }) },
          { group: 'Location', short: 'Pin & directions', label: 'Location (Pin + Directions)', onClick: () => add({ kind: 'location', senderId, location: { mode: 'pin', badge: '5 min' } }) },
          {
            group: 'Notices', short: 'Location sharing', label: 'Notice: Sharing Location',
            onClick: () => add({
              kind: 'system', senderId, systemIcon: 'location',
              text: senderId === chat.povCharacterId ? `You started sharing location with ${otherName}.` : `${contactName(sender)} started sharing location with you.`,
            }),
          },
          {
            group: 'Notices', short: 'Alerts silenced', label: 'Notice: Notifications Silenced',
            onClick: () => add({ kind: 'system', senderId, systemIcon: 'moon', text: `${contactName(sender ?? other)} has notifications silenced` }),
          },
          { group: 'Conversation', short: 'Chat start', detail: 'iMessage · Encrypted', label: 'Chat Start (iMessage · Encrypted)', onClick: () => add({ kind: 'timestamp', senderId: '', text: 'iMessage | Encrypted' }) },
          {
            group: 'Conversation', short: 'Time divider', label: 'Time Divider',
            onClick: () => {
              const v = askTime('Time divider (use | for a second line, e.g. iMessage | Today 09.41)', `Today ${shownTime(chat.screen.time)}`)
              if (v) add({ kind: 'timestamp', senderId: '', text: v })
            },
          },
          { group: 'Conversation', short: 'Typing', detail: contactName(senderId === chat.povCharacterId ? other : sender), label: `Typing Indicator (${contactName(senderId === chat.povCharacterId ? other : sender)})`, onClick: () => add({ kind: 'typing', senderId: senderId === chat.povCharacterId ? chat.participantIds[0] : senderId }) },
          { group: 'Conversation', short: 'Unsent message', detail: contactName(sender), label: `Unsent Message (${contactName(sender)})`, onClick: () => add({ kind: 'unsent', senderId }) },
          ...(ig && !tt ? [
            {
              group: 'Stories' as const, short: 'Reaction', label: 'Story Reaction…',
              onClick: async () => {
                const f = await pickFile('image/*')
                const emoji = ask('Reaction emoji (leave empty for none)', '😍')
                if (emoji === null) return
                add({ kind: 'story', senderId, story: { mode: 'reacted' }, text: emoji || undefined, assetIds: f ? [await saveImage(f, undefined, 900)] : [] })
              },
            },
            {
              group: 'Stories' as const, short: 'Reply', label: 'Story Reply…',
              onClick: async () => {
                const f = await pickFile('image/*')
                const text = ask('Reply to the story', '')
                if (text === null) return
                add({ kind: 'story', senderId, story: { mode: 'replied' }, text: text || undefined, assetIds: f ? [await saveImage(f, undefined, 900)] : [] })
              },
            },
            {
              group: 'Stories' as const, short: 'Mention', label: 'Story Mention…',
              onClick: async () => {
                const f = await pickFile('image/*')
                add({ kind: 'story', senderId, story: { mode: 'mention' }, assetIds: f ? [await saveImage(f, undefined, 900)] : [] })
              },
            },
          ] : []),
          ...(ig ? [{ group: 'Media' as const, label: 'Video', onClick: () => add({ kind: 'video', senderId }) }] : []),
        ] satisfies InsertAction[]).filter((a) => !ig || /^(Photos|Voice|Time|Typing|Unsent|Story|Video)/.test(String(a.label)))}
      />
      <ActionSheet
        open={moreSheet}
        onClose={() => setMoreSheet(false)}
        actions={[
          { compactIcon: 'preview', label: 'Preview', onClick: () => setPreview(true) },
          { compactIcon: 'arrange', label: 'Arrange', onClick: () => setArrange(true) },
          { compactIcon: 'dialogue', label: 'Story dialogue', onClick: () => setDialogueSheet(true) },
          { compactIcon: 'settings', label: 'Settings', onClick: () => navigate(`${base}/${chat.id}/info`) },
        ]}
      />

      {preview && ig && dmCtx && <DmPreview chat={chat} messages={messages} tt={tt} ctx={{ ...dmCtx, onTap: undefined, selectedId: null }} onClose={() => setPreview(false)} />}
      {preview && !ig && <Preview chat={chat} messages={messages} wallpaperUrl={wallpaperUrl} ctx={{ ...ctx, onTap: undefined, selectedId: null }} onClose={() => setPreview(false)} />}
    </div>
  )
}

/** Full phone screen, scaled to fit, with the configured status bar. */
function Preview({ chat, messages, ctx, wallpaperUrl, onClose }: { chat: Chat; messages: Message[]; ctx: BubbleCtx; wallpaperUrl?: string; onClose: () => void }) {
  const { w, h } = DEVICES[chat.screen.device ?? 'pro']
  const sc = useChatScroll(chat)
  return (
    <PhonePreview w={w} h={h} filename={`${chatTitle(chat, ctx.chars)} ${shownTime(chat.screen.time).replace(/\W/g, '.')}.png`} onClose={onClose} footer={<ScrollBar {...sc} />}>
      <ChatScrollProvider value={sc.ctx}>
        <PhoneFrame chat={chat} chars={ctx.chars} t={ctx.t} wallpaperUrl={wallpaperUrl}>
          <MessageList messages={messages} ctx={ctx} />
        </PhoneFrame>
      </ChatScrollProvider>
    </PhonePreview>
  )
}

function DmPreview({ chat, messages, ctx, tt, onClose }: { chat: Chat; messages: Message[]; ctx: DmCtx; tt: boolean; onClose: () => void }) {
  const { w, h } = DEVICES[chat.screen.device ?? 'pro']
  const name = ctx.people.user(chat.participantIds[0]).username
  const sc = useChatScroll(chat)
  return (
    <PhonePreview w={w} h={h} filename={`DM ${chat.isGroup ? chat.groupName || 'group' : name} ${shownTime(chat.screen.time).replace(/\W/g, '.')}.png`} onClose={onClose} footer={<ScrollBar {...sc} />}>
      <ChatScrollProvider value={sc.ctx}>
        {tt ? <TtDmFrame ctx={ctx}><TtDmList messages={messages} ctx={ctx} /></TtDmFrame> : <DmFrame ctx={ctx}><DmList messages={messages} ctx={ctx} /></DmFrame>}
      </ChatScrollProvider>
    </PhonePreview>
  )
}

/** Pick who reacts and with what; a character has at most one tapback per message, like iOS. */
function TapbackSheet({ m, chat, chars, onClose, onChange }: {
  m: Message; chat: Chat; chars: Map<string, Character>; onClose: () => void; onChange: (r: Message['reactions']) => void
}) {
  const cast = [chat.povCharacterId, ...chat.participantIds]
  const [who, setWho] = useState(() => (m.senderId === chat.povCharacterId ? chat.participantIds[0] : chat.povCharacterId))
  const current = m.reactions.find((r) => r.characterId === who)?.emoji
  const name = (id: string) => (id === chat.povCharacterId ? 'Me' : contactName(chars.get(id)))
  const set = (emoji: string) => {
    const others = m.reactions.filter((r) => r.characterId !== who)
    onChange(current === emoji ? others : [...others, { characterId: who, emoji }])
  }
  return (
    <Sheet open onClose={onClose} title={`Tapback on “${describe(m).slice(0, 40)}”`}>
      <div className="mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {cast.map((id) => (
          <button
            key={id}
            onClick={() => setWho(id)}
            aria-label={`React as ${name(id)}`}
            aria-pressed={who === id}
            className={`flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[14px] font-medium ${who === id ? 'bg-[#0a84ff] text-white' : 'bg-white text-black'}`}
          >
            <Avatar assetId={chars.get(id)?.avatarAssetId} name={contactName(chars.get(id))} size={26} />
            {name(id)}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between rounded-full bg-white px-2 py-2">
        {TAPBACKS.map((k) => (
          <button
            key={k}
            aria-label={k}
            aria-pressed={current === k}
            onClick={() => set(k)}
            className={`flex h-[44px] w-[44px] items-center justify-center rounded-full ${current === k ? 'bg-[#0a84ff]' : ''}`}
          >
            <TapbackGlyph kind={k} color={current === k ? '#fff' : k === 'love' ? '#ff2d55' : '#8e8e93'} size={22} />
          </button>
        ))}
        <button
          aria-label="Emoji"
          onClick={() => {
            const v = prompt('React with an emoji', current && !TAPBACKS.includes(current as never) ? current : '🥹')?.trim()
            if (v) set(v)
          }}
          className={`flex h-[44px] w-[44px] items-center justify-center rounded-full text-[22px] ${current && !TAPBACKS.includes(current as never) ? 'bg-[#0a84ff]' : ''}`}
        >
          {current && !TAPBACKS.includes(current as never) ? current : '☺︎'}
        </button>
      </div>
      {m.reactions.length > 0 && (
        <div className="mt-3 overflow-hidden rounded-[18px] bg-white">
          {m.reactions.map((r, i) => (
            <div key={i} className="flex min-h-[48px] items-center gap-3 border-t border-black/[0.08] px-4 first:border-0">
              <Avatar assetId={chars.get(r.characterId)?.avatarAssetId} name={contactName(chars.get(r.characterId))} size={28} />
              <span className="flex-1 text-[16px]">{name(r.characterId)}</span>
              <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full" style={{ background: r.characterId === chat.povCharacterId ? '#0a84ff' : '#e9e9eb' }}>
                <TapbackGlyph kind={r.emoji} color={r.characterId === chat.povCharacterId ? '#fff' : r.emoji === 'love' ? '#ff2d55' : '#8e8e93'} />
              </span>
              <button aria-label={`Remove ${name(r.characterId)}'s tapback`} onClick={() => onChange(m.reactions.filter((_, j) => j !== i))} className="text-[15px] text-[#ff3b30]">
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
      <button onClick={onClose} className="mt-3 h-[54px] w-full rounded-[18px] bg-white text-[17px] font-semibold text-[#0a84ff]">Done</button>
    </Sheet>
  )
}
