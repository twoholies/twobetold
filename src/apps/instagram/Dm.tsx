import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Chat, type Message } from '../../db/schema'
import { useAsset } from '../../lib/useAssetUrl'
import { formatDuration, seeded } from '../messages/Media'
import { DEVICES } from '../messages/PhoneScreen'
import StatusBar from '../messages/StatusBar'
import { Ig } from './icons'
import { IgAvatar, Username, formatCount, type People } from './common'
import type { IgTheme } from './theme'

/** iMessage tapback kinds shown as Instagram emoji reactions. */
const EMOJI: Record<string, string> = { love: '❤️', like: '👍', dislike: '👎', laugh: '😂', emphasize: '‼️', question: '❓' }
export const reactionEmoji = (k: string) => EMOJI[k] ?? k

const BUBBLE = new Set<Message['kind']>(['text', 'photo', 'sticker', 'voice', 'link', 'typing', 'file', 'music', 'location'])
const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*\s*){1,3}$/u

/** Sent bubbles shift from purple (top of the thread) to blue (bottom), like the app's scrolling gradient. */
function sentColor(f: number) {
  const a = [138, 58, 245]
  const b = [54, 116, 247]
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, Math.max(0, f))))
  return `rgb(${c.join(' ')})`
}

export type DmCtx = {
  t: IgTheme
  chat: Chat
  people: People
  onTap?: (m: Message) => void
  selectedId?: string | null
}

function DmPhoto({ id, radius }: { id?: string; radius: string }) {
  const a = useAsset(id)
  const ratio = a ? a.width / a.height : 0.8
  let w = 236
  let h = w / ratio
  if (h > 320) { h = 320; w = Math.max(120, h * ratio) }
  return (
    <div className="overflow-hidden" style={{ width: w, height: h, borderRadius: radius, background: '#8884' }}>
      {a && <img src={a.url} alt="" draggable={false} className="h-full w-full object-cover" />}
    </div>
  )
}

function Voice({ m, fg }: { m: Message; fg: string }) {
  const rnd = seeded(m.id)
  const bars = Array.from({ length: 26 }, () => Math.max(3, Math.round((0.2 + rnd() * 0.8) * 20)))
  return (
    <span className="flex h-[24px] items-center gap-[10px]">
      <svg width="13" height="15" viewBox="0 0 10 11.5"><path d="M1 1.2v9.1c0 .8.9 1.3 1.6.9l7.2-4.5c.6-.4.6-1.4 0-1.8L2.6.3C1.9-.1 1 .4 1 1.2z" fill={fg} /></svg>
      <span className="flex items-center gap-[2px]">
        {bars.map((b, i) => <span key={i} className="w-[2.5px] rounded-full" style={{ height: b, background: fg }} />)}
      </span>
      <span className="text-[13px] tabular-nums" style={{ color: fg }}>{formatDuration(m.voiceDuration)}</span>
    </span>
  )
}

function Typing({ t }: { t: IgTheme }) {
  return (
    <span className="flex h-[20px] items-center gap-[4px]">
      {[0, 1, 2].map((i) => <span key={i} className="typing-dot h-[7px] w-[7px] rounded-full" style={{ background: t.sub, animationDelay: `${i * 0.18}s` }} />)}
    </span>
  )
}

const fallback = (m: Message) =>
  m.kind === 'file' ? `📎 ${m.file?.name ?? 'File'}` : m.kind === 'music' ? `🎵 ${m.music?.title ?? 'Song'}${m.music?.artist ? ` · ${m.music.artist}` : ''}` : m.kind === 'location' ? '📍 Location' : m.kind === 'link' ? m.link?.title ?? m.text ?? '' : m.text ?? ''

function describe(m: Message) {
  if (m.kind === 'photo') return 'Photo'
  if (m.kind === 'voice') return 'Voice message'
  return fallback(m)
}

/** The profile card at the top of a conversation. */
function Intro({ ctx }: { ctx: DmCtx }) {
  const { t, chat, people } = ctx
  const other = people.user(chat.participantIds[0])
  const posts = useLiveQuery(() => db.igPosts.where({ authorId: other.id }).count(), [other.id]) ?? 0
  const postsCount = other.profile?.postsCount?.trim() || String(posts + (other.profile?.gridAssetIds.length ?? 0))
  const name = chat.isGroup ? chat.groupName || chat.participantIds.map((id) => people.user(id).name).join(', ') : other.name || other.username
  return (
    <div className="flex flex-col items-center pb-[26px] pt-[18px] text-center">
      <IgAvatar user={other} size={92} />
      <div className="mt-[10px] flex items-center gap-[5px] text-[20px] font-bold">
        {name}
        {!chat.isGroup && other.verified && <Ig.verified s={16} />}
      </div>
      {!chat.isGroup && (
        <>
          <div className="text-[14px]" style={{ color: t.sub }}>{other.username} · Instagram</div>
          <div className="text-[14px]" style={{ color: t.sub }}>
            {formatCount(other.profile?.followers ?? '0')} followers · {formatCount(postsCount)} posts
          </div>
        </>
      )}
      <span className="mt-[12px] rounded-[9px] px-[14px] py-[7px] text-[14px] font-semibold" style={{ background: t.button, color: t.buttonText }}>
        {chat.isGroup ? 'View members' : 'View profile'}
      </span>
    </div>
  )
}

/** All rows of an Instagram DM thread (no scrolling container). */
export function DmList({ messages, ctx }: { messages: Message[]; ctx: DmCtx }) {
  const { t, chat, people } = ctx
  const pov = chat.povCharacterId
  const byId = new Map(messages.map((m) => [m.id, m]))
  const lastSeen = [...messages].reverse().find((m) => m.senderId === pov && m.status)
  const rows: ReactNode[] = [<Intro key="intro" ctx={ctx} />]
  messages.forEach((m, i) => {
    const prev = messages[i - 1]
    const next = messages[i + 1]
    const mine = m.senderId === pov && m.kind !== 'typing'
    const sel = ctx.selectedId === m.id
    const tap = ctx.onTap ? { role: 'button', tabIndex: 0, onClick: () => ctx.onTap?.(m), 'data-kind': m.kind } : { 'data-kind': m.kind }
    if (m.kind === 'timestamp' || m.kind === 'system' || m.kind === 'unsent') {
      const text = m.kind === 'unsent' ? `${mine ? 'You' : people.user(m.senderId).name || people.user(m.senderId).username} unsent a message` : (m.text ?? '').split(/\s*(?:\n|\|)\s*/).filter((l) => !/^(encrypted|imessage)$/i.test(l)).join(' ')
      rows.push(
        <div key={m.id} {...tap} className={`py-[14px] text-center text-[12px] font-medium ${ctx.onTap ? 'cursor-pointer' : ''}`} style={{ color: t.sub }}>
          {text || m.text}
        </div>,
      )
      return
    }
    const orig = m.replyToId ? byId.get(m.replyToId) : undefined
    const same = (a?: Message) => !!a && BUBBLE.has(a.kind) && a.senderId === m.senderId && !a.reactions.length
    const joinPrev = !orig && same(prev) && !prev!.reactions.length
    const joinNext = !next?.replyToId && same(next) && !m.reactions.length
    const sender = people.user(m.senderId)
    const big = 22
    const small = 6
    const r = mine
      ? `${big}px ${joinPrev ? small : big}px ${joinNext ? small : big}px ${big}px`
      : `${joinPrev ? small : big}px ${big}px ${big}px ${joinNext ? small : big}px`
    const bg = mine ? sentColor(messages.length > 1 ? i / (messages.length - 1) : 1) : t.recv
    const fg = mine ? '#ffffff' : t.recvText
    const emojiOnly = m.kind === 'text' && !!m.text && EMOJI_ONLY.test(m.text.trim())

    let bubble: ReactNode
    if (m.kind === 'photo') bubble = <DmPhoto id={m.assetIds?.[0]} radius={r} />
    else if (emojiOnly) bubble = <span className="text-[44px] leading-[52px]">{m.text}</span>
    else {
      bubble = (
        <div className="px-[13px] py-[8px] text-[15.5px] leading-[20px]" style={{ background: bg, color: fg, borderRadius: r }}>
          {m.kind === 'voice' ? <Voice m={m} fg={fg} /> : m.kind === 'typing' ? <Typing t={t} /> : <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{fallback(m)}</span>}
        </div>
      )
    }

    const reactions = m.reactions.length > 0 && (
      <span
        className={`relative z-[1] -mt-[7px] flex items-center gap-[1px] rounded-full px-[5px] py-[2px] text-[13px] ${mine ? 'mr-[8px] self-end' : 'ml-[8px] self-start'}`}
        style={{ background: t.dark ? '#262626' : '#efefef', boxShadow: `0 0 0 2px ${t.bg}` }}
      >
        {[...new Set(m.reactions.map((x) => reactionEmoji(x.emoji)))].slice(0, 3).map((e) => <span key={e}>{e}</span>)}
        {m.reactions.length > 1 && <span className="pl-[2px] text-[12px]" style={{ color: t.sub }}>{m.reactions.length}</span>}
      </span>
    )

    const quote = orig && (
      <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
        <div className="mb-[4px] flex items-center gap-[4px] text-[12px]" style={{ color: t.sub }}>
          <svg width="12" height="10" viewBox="0 0 12 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 1 1 4.5 4.5 8M1 4.5h6.5A3.5 3.5 0 0 1 11 8v1" /></svg>
          {mine
            ? `You replied to ${orig.senderId === pov ? 'yourself' : people.user(orig.senderId).name || people.user(orig.senderId).username}`
            : `${sender.name || sender.username} replied to ${orig.senderId === pov ? 'you' : orig.senderId === m.senderId ? 'themself' : people.user(orig.senderId).name}`}
        </div>
        <div className={`flex items-stretch gap-[8px] ${mine ? 'flex-row-reverse' : ''}`}>
          <span className="w-[3px] shrink-0 rounded-full" style={{ background: t.line }} />
          {orig.kind === 'photo' ? (
            <div className="opacity-70"><DmPhotoThumb id={orig.assetIds?.[0]} /></div>
          ) : (
            <div className="line-clamp-3 max-w-[230px] rounded-[18px] px-[12px] py-[7px] text-[14px] leading-[18px]" style={{ background: t.dark ? '#1c1c1c' : '#f3f3f3', color: t.sub }}>
              {describe(orig)}
            </div>
          )}
        </div>
      </div>
    )

    const showName = chat.isGroup && !mine && !joinPrev
    const showAvatar = !mine && !joinNext
    const seen = lastSeen?.id === m.id
    rows.push(
      <div key={m.id} className={orig ? 'pt-[12px]' : joinPrev ? 'pt-[2px]' : 'pt-[8px]'}>
        {showName && <div className="mb-[3px] ml-[48px] text-[12px]" style={{ color: t.sub }}>{sender.name || sender.username}</div>}
        <div className={`flex items-end gap-[8px] ${mine ? 'justify-end' : ''}`}>
          {!mine && <span className="w-[28px] shrink-0">{showAvatar && <IgAvatar user={sender} size={28} />}</span>}
          <div className={`flex max-w-[75%] flex-col ${mine ? 'items-end' : 'items-start'}`}>
            {quote}
            <div
              {...tap}
              className={`flex flex-col ${mine ? 'items-end' : 'items-start'} ${orig ? 'mt-[4px]' : ''} ${ctx.onTap ? 'cursor-pointer' : ''} ${sel ? 'scale-[1.03] transition-transform' : ''}`}
              style={{ WebkitTouchCallout: 'none' }}
            >
              {bubble}
              {reactions}
            </div>
          </div>
        </div>
        {m.edited && <div className={`mt-[3px] text-[12px] ${mine ? 'pr-[6px] text-right' : 'pl-[42px]'}`} style={{ color: t.sub }}>Edited</div>}
        {seen && (
          <div className="mt-[4px] pr-[6px] text-right text-[12px]" style={{ color: t.sub }}>
            {lastSeen!.status === 'delivered' ? 'Sent' : `Seen${lastSeen!.statusTime ? ` ${lastSeen!.statusTime}` : ''}`}
          </div>
        )}
      </div>,
    )
  })
  return <>{rows}</>
}

function DmPhotoThumb({ id }: { id?: string }) {
  const a = useAsset(id)
  return <div className="h-[90px] w-[70px] overflow-hidden rounded-[12px] bg-black/10">{a && <img src={a.url} alt="" className="h-full w-full object-cover" />}</div>
}

/** Top bar of a DM thread. */
export function DmHeader({ ctx, left, right, onTitle }: { ctx: DmCtx; left?: ReactNode; right?: ReactNode; onTitle?: () => void }) {
  const { t, chat, people } = ctx
  const other = people.user(chat.participantIds[0])
  const title = chat.isGroup ? chat.groupName || chat.participantIds.map((id) => people.user(id).name).join(', ') : other.name || other.username
  return (
    <div className="flex h-[56px] items-center gap-[12px] border-b px-[12px]" style={{ background: t.bg, borderColor: t.dark ? '#1f1f1f' : '#efefef' }}>
      {left ?? <Ig.back c={t.text} s={26} />}
      <button type="button" disabled={!onTitle} onClick={onTitle} className="flex min-w-0 flex-1 items-center gap-[10px] text-left">
        <IgAvatar user={other} size={32} />
        <span className="min-w-0 leading-[18px]">
          <span className="flex items-center gap-[4px] text-[16px] font-bold">
            <span className="truncate">{title}</span>
            {!chat.isGroup && other.verified && <Ig.verified s={13} />}
          </span>
          {!chat.isGroup && <Username user={{ ...other, verified: false }} className="text-[12px]" />}
        </span>
      </button>
      {right ?? (
        <>
          <Ig.phone c={t.text} s={25} />
          <Ig.video c={t.text} s={28} />
        </>
      )}
    </div>
  )
}

/** Static composer, as in a screenshot. */
export function DmComposer({ t }: { t: IgTheme }) {
  return (
    <div className="flex h-[46px] items-center gap-[10px] rounded-full pl-[6px] pr-[14px]" style={{ background: t.field }}>
      <span className="flex h-[34px] w-[34px] items-center justify-center rounded-full" style={{ background: t.blue }}>
        <Ig.camera c="#fff" s={20} />
      </span>
      <span className="flex-1 text-[15.5px]" style={{ color: t.sub }}>Message...</span>
      <Ig.mic c={t.text} s={24} />
      <Ig.image c={t.text} s={24} />
      <Ig.sticker c={t.text} s={24} />
    </div>
  )
}

const HEADER = 50 + 56
const COMPOSER = 46 + 10 + 34

/** A complete DM screen for preview / export. */
export function DmFrame({ ctx, children }: { ctx: DmCtx; children: ReactNode }) {
  const { t, chat } = ctx
  const { w, h } = DEVICES[chat.screen.device ?? 'pro']
  const inner = useRef<HTMLDivElement>(null)
  const [top, setTop] = useState(HEADER)
  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    const fit = () => setTop(Math.min(HEADER, h - COMPOSER - 10 - el.offsetHeight))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [h])
  return (
    <div className="relative overflow-hidden" style={{ width: w, height: h, background: t.bg, color: t.text, fontFamily: 'var(--font-sans)' }}>
      <div ref={inner} className="absolute inset-x-0 px-[12px]" style={{ top }}>{children}</div>
      <div className="absolute inset-x-0 top-0 z-10" style={{ background: t.bg }}>
        <StatusBar s={chat.screen} color={t.dark ? '#ffffff' : '#000000'} />
        <DmHeader ctx={ctx} />
      </div>
      <div className="absolute inset-x-0 bottom-0 z-10 px-[12px] pb-[34px] pt-[10px]" style={{ background: t.bg }}>
        <DmComposer t={t} />
      </div>
      <div className="absolute bottom-[8px] left-1/2 z-20 h-[5px] w-[139px] -translate-x-1/2 rounded-full" style={{ background: t.text }} />
    </div>
  )
}
