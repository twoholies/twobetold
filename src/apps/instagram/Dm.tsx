import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Chat, type Message } from '../../db/schema'
import { useAsset } from '../../lib/useAssetUrl'
import { formatDuration, seeded } from '../messages/Media'
import { DEVICES } from '../messages/PhoneScreen'
import StatusBar from '../messages/StatusBar'
import { Ig } from './icons'
import { IgAvatar, formatCount, type People } from './common'
import type { IgTheme } from './theme'

/** iMessage tapback kinds shown as Instagram emoji reactions. */
const EMOJI: Record<string, string> = { love: '❤️', like: '👍', dislike: '👎', laugh: '😂', emphasize: '‼️', question: '❓' }
export const reactionEmoji = (k: string) => EMOJI[k] ?? k

export const BUBBLE = new Set<Message['kind']>(['text', 'photo', 'sticker', 'voice', 'link', 'typing', 'file', 'music', 'location', 'video'])
export const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*\s*){1,3}$/u

export type DmCtx = {
  t: IgTheme
  chat: Chat
  people: People
  onTap?: (m: Message) => void
  selectedId?: string | null
}

/** Received bubble colors: dark (as in the reference screenshots) or the classic light gray. */
export const recvColors = (t: IgTheme, chat: Chat) =>
  chat.ig?.recv === 'gray' ? { bg: t.recvGray, fg: t.recvGrayText } : { bg: t.recvDark, fg: '#ffffff' }

export function DmPhoto({ id, radius }: { id?: string; radius: string }) {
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

export function Voice({ m, fg }: { m: Message; fg: string }) {
  const rnd = seeded(m.id)
  const bars = Array.from({ length: 26 }, () => Math.max(3, Math.round((0.2 + rnd() * 0.8) * 20)))
  return (
    <span className="flex h-[22px] items-center gap-[10px]">
      <Ig.play c={fg} s={13} />
      <span className="flex items-center gap-[2px]">
        {bars.map((b, i) => <span key={i} className="w-[2.5px] rounded-full" style={{ height: b, background: fg }} />)}
      </span>
      <span className="text-[13px] tabular-nums" style={{ color: fg }}>{formatDuration(m.voiceDuration)}</span>
    </span>
  )
}

export function Typing({ fg }: { fg: string }) {
  return (
    <span className="flex h-[21px] items-center gap-[4px]">
      {[0, 1, 2].map((i) => <span key={i} className="typing-dot h-[7px] w-[7px] rounded-full" style={{ background: fg, opacity: 0.6, animationDelay: `${i * 0.18}s` }} />)}
    </span>
  )
}

export const fallback = (m: Message) =>
  m.kind === 'file' ? `📎 ${m.file?.name ?? 'File'}` : m.kind === 'music' ? `🎵 ${m.music?.title ?? 'Song'}${m.music?.artist ? ` · ${m.music.artist}` : ''}` : m.kind === 'location' ? '📍 Location' : m.kind === 'link' ? m.link?.title ?? m.text ?? '' : m.text ?? ''

export function describe(m: Message) {
  if (m.kind === 'photo') return 'Photo'
  if (m.kind === 'voice') return 'Voice message'
  if (m.kind === 'video') return 'Video'
  if (m.kind === 'story') return 'Story'
  return fallback(m)
}

/** Name in the thread: display name, else username. */
const shown = (people: People, id: string) => people.user(id).name || people.user(id).username

/** Header avatar: story ring, green "active" dot, or plain. */
export function DmAvatar({ ctx, size }: { ctx: DmCtx; size: number }) {
  const { t, chat, people } = ctx
  const other = people.user(chat.participantIds[0])
  const ring = chat.ig?.ring ?? 'none'
  if (ring === 'story') return <IgAvatar user={other} size={size - 6} ring="story" t={t} />
  return (
    <span className="relative inline-flex">
      <IgAvatar user={other} size={size} />
      {ring === 'active' && <span className="absolute bottom-[-1px] right-[-1px] h-[12px] w-[12px] rounded-full bg-[#1cd14f]" style={{ boxShadow: `0 0 0 2.5px ${t.bg}` }} />}
    </span>
  )
}

/** The profile card at the top of a conversation. */
function Intro({ ctx }: { ctx: DmCtx }) {
  const { t, chat, people } = ctx
  const other = people.user(chat.participantIds[0])
  const posts = useLiveQuery(() => db.igPosts.where({ authorId: other.id }).count(), [other.id]) ?? 0
  const postsCount = other.profile?.postsCount?.trim() || String(posts + (other.profile?.gridAssetIds.length ?? 0))
  const name = chat.isGroup ? chat.groupName || chat.participantIds.map((id) => shown(people, id)).join(', ') : other.name || other.username
  const note = chat.ig?.note ?? "You don't follow each other on Instagram"
  return (
    <div className="flex flex-col items-center pb-[34px] pt-[2px] text-center">
      <IgAvatar user={other} size={100} />
      <div className="mt-[10px] flex items-center gap-[5px] text-[20px] font-bold leading-[26px]">
        {name}
        {!chat.isGroup && other.verified && <Ig.verified s={16} />}
      </div>
      {!chat.isGroup && (
        <div className="text-[16.5px] leading-[24px]" style={{ color: t.sub }}>
          <div>{other.username}</div>
          <div>{formatCount(other.profile?.followers ?? '0')} followers · {formatCount(postsCount)} posts</div>
          {note && <div>{note}</div>}
        </div>
      )}
      <span
        className="mt-[8px] rounded-[6px] px-[12px] py-[4px] text-[15px] font-semibold"
        style={t.dark ? { background: '#1f2429', color: t.text, boxShadow: `inset 0 0 0 1px ${t.outline}` } : { background: '#fff', color: '#000', boxShadow: 'inset 0 0 0 1.5px #000' }}
      >
        {chat.isGroup ? 'View members' : 'View profile'}
      </span>
    </div>
  )
}

function StoryThumb({ id, big, mine, emoji, t, showAdd }: { id?: string; big?: boolean; mine: boolean; emoji?: string; t: IgTheme; showAdd?: boolean }) {
  const a = useAsset(id)
  const [w, h] = big ? [175, 312] : [90, 160]
  return (
    <div className="relative" style={{ width: w, height: h }}>
      <div className="h-full w-full overflow-hidden" style={{ borderRadius: big ? 16 : 14, background: a ? undefined : 'repeating-conic-gradient(#e5e5e5 0 25%, #f7f7f7 0 50%) 0 0 / 18px 18px' }}>
        {a && <img src={a.url} alt="" draggable={false} className="h-full w-full object-cover" />}
      </div>
      {emoji && <span className={`absolute bottom-[-8px] text-[30px] leading-none ${mine ? 'right-[-8px]' : 'left-[-8px]'}`}>{emoji}</span>}
      {showAdd && (
        <span className="absolute inset-x-[12px] bottom-[10px] rounded-[8px] py-[5px] text-center text-[14.5px] font-semibold text-white" style={{ background: t.recvDark }}>
          Add to your story
        </span>
      )}
    </div>
  )
}

const STORY_LABEL = {
  reacted: ['You reacted to their story', 'Reacted to your story'],
  replied: ['You replied to their story', 'Replied to your story'],
  mention: ['You mentioned them in your story', 'Mentioned you in their story'],
} as const

/** All rows of an Instagram DM thread (no scrolling container). */
export function DmList({ messages, ctx }: { messages: Message[]; ctx: DmCtx }) {
  const { t, chat, people } = ctx
  const pov = chat.povCharacterId
  const recv = recvColors(t, chat)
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
      const text = m.kind === 'unsent'
        ? `${mine ? 'You' : shown(people, m.senderId)} unsent a message`
        : (m.text ?? '').split(/\s*(?:\n|\|)\s*/).filter((l) => !/^(encrypted|imessage)$/i.test(l)).join(' ')
      rows.push(
        <div key={m.id} {...tap} className={`py-[16px] text-center text-[12.5px] font-medium ${m.kind === 'timestamp' ? 'uppercase' : ''} ${ctx.onTap ? 'cursor-pointer' : ''}`} style={{ color: t.sub }}>
          {text || m.text}
        </div>,
      )
      return
    }
    const orig = m.replyToId ? byId.get(m.replyToId) : undefined
    const isStory = m.kind === 'story'
    const same = (a?: Message) => !!a && BUBBLE.has(a.kind) && a.senderId === m.senderId
    const joinPrev = !orig && !isStory && same(prev) && !prev!.reactions.length
    const joinNext = !isStory && !next?.replyToId && same(next) && !m.reactions.length
    const sender = people.user(m.senderId)
    const big = 20
    const small = 5
    const r = mine
      ? `${big}px ${joinPrev ? small : big}px ${joinNext ? small : big}px ${big}px`
      : `${joinPrev ? small : big}px ${big}px ${big}px ${joinNext ? small : big}px`
    const bg = mine ? t.sent : recv.bg
    const fg = mine ? t.sentText : recv.fg
    const emojiOnly = m.kind === 'text' && !!m.text && EMOJI_ONLY.test(m.text.trim())
    const textBubble = (text: ReactNode, radius = r) => (
      <div className="px-[14px] py-[8.5px] text-[16px] leading-[21px]" style={{ background: bg, color: fg, borderRadius: radius }}>{text}</div>
    )

    let bubble: ReactNode
    if (m.kind === 'photo') bubble = <DmPhoto id={m.assetIds?.[0]} radius={r} />
    else if (emojiOnly) bubble = <span className="text-[44px] leading-[52px]">{m.text}</span>
    else if (m.kind === 'video') {
      bubble = (
        <div className="flex items-center gap-[6px] px-[14px] py-[8.5px] text-[16.5px] leading-[21px]" style={{ background: t.sent, color: 'rgb(255 255 255 / 0.6)', borderRadius: r, opacity: 0.75 }}>
          <Ig.play c="rgb(255 255 255 / 0.6)" s={14} /> {m.text || 'Video'}
        </div>
      )
    } else if (isStory) {
      const mode = m.story?.mode ?? 'reacted'
      const reacted = mode === 'reacted'
      bubble = (
        <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
          <div className={`mb-[6px] text-[12.5px] ${mine ? 'pr-[2px]' : 'pl-[2px]'}`} style={{ color: t.text }}>{STORY_LABEL[mode][mine ? 0 : 1]}</div>
          <div className={`flex items-stretch gap-[12px] ${mine ? 'flex-row-reverse' : ''}`}>
            <span className="w-[3px] shrink-0 rounded-full" style={{ background: t.dark ? '#3a4046' : '#d5d8dc' }} />
            <StoryThumb id={m.assetIds?.[0]} big={mode === 'mention'} mine={mine} emoji={reacted ? m.text : undefined} t={t} showAdd={mode === 'mention' && !mine} />
          </div>
          {mode === 'replied' && m.text && <div className="mt-[6px]">{textBubble(<span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.text}</span>, `${big}px`)}</div>}
        </div>
      )
    } else {
      bubble = textBubble(
        m.kind === 'voice' ? <Voice m={m} fg={fg} /> : m.kind === 'typing' ? <Typing fg={fg} /> : <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{fallback(m)}</span>,
      )
    }

    const reactions = m.reactions.length > 0 && (
      <span
        className={`relative z-[1] -mt-[6px] flex items-center gap-[1px] rounded-full px-[6px] py-[2px] text-[13px] ${mine ? 'mr-[8px] self-end' : 'ml-[8px] self-start'}`}
        style={{ background: t.dark ? '#23282f' : '#efefef', boxShadow: `0 0 0 2px ${t.bg}` }}
      >
        {[...new Set(m.reactions.map((x) => reactionEmoji(x.emoji)))].slice(0, 3).map((e) => <span key={e}>{e}</span>)}
        {m.reactions.length > 1 && <span className="pl-[2px] text-[12px]" style={{ color: t.sub }}>{m.reactions.length}</span>}
      </span>
    )

    const quote = orig && (
      <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
        <div className="mb-[4px] text-[12.5px]" style={{ color: t.text }}>
          {mine
            ? `You replied to ${orig.senderId === pov ? 'yourself' : shown(people, orig.senderId)}`
            : `${shown(people, m.senderId)} replied to ${orig.senderId === pov ? 'you' : orig.senderId === m.senderId ? 'themself' : shown(people, orig.senderId)}`}
        </div>
        <div className={`flex items-stretch gap-[10px] ${mine ? 'flex-row-reverse' : ''}`}>
          <span className="w-[3px] shrink-0 rounded-full" style={{ background: t.dark ? '#3a4046' : '#d5d8dc' }} />
          {orig.kind === 'photo' || orig.kind === 'story' ? (
            <div className="opacity-70"><StoryThumb id={orig.assetIds?.[0]} mine={mine} t={t} /></div>
          ) : (
            <div className="line-clamp-3 max-w-[230px] rounded-[18px] px-[13px] py-[7px] text-[15px] leading-[19px]" style={{ background: t.dark ? '#171c21' : '#f1f2f4', color: t.sub }}>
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
      <div key={m.id} className={orig || isStory ? 'pt-[14px]' : joinPrev ? 'pt-[2px]' : 'pt-[10px]'}>
        {showName && <div className="mb-[3px] ml-[52px] text-[12.5px]" style={{ color: t.sub }}>{sender.name || sender.username}</div>}
        <div className={`flex items-end gap-[11px] ${mine ? 'justify-end' : ''}`}>
          {!mine && <span className="w-[30px] shrink-0">{showAvatar && <IgAvatar user={sender} size={30} />}</span>}
          <div className={`flex ${isStory ? '' : 'max-w-[80%]'} flex-col ${mine ? 'items-end' : 'items-start'}`}>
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
        {m.edited && <div className={`mt-[3px] text-[12px] ${mine ? 'pr-[6px] text-right' : 'pl-[46px]'}`} style={{ color: t.sub }}>Edited</div>}
        {seen && (
          <div className="mt-[4px] pr-[6px] text-right text-[12.5px]" style={{ color: t.sub }}>
            {lastSeen!.status === 'delivered' ? 'Sent' : `Seen${lastSeen!.statusTime ? ` ${lastSeen!.statusTime}` : ''}`}
          </div>
        )}
      </div>,
    )
  })
  return <>{rows}</>
}

/** Top bar of a DM thread. */
export function DmHeader({ ctx, left, right, onTitle }: { ctx: DmCtx; left?: ReactNode; right?: ReactNode; onTitle?: () => void }) {
  const { t, chat, people } = ctx
  const other = people.user(chat.participantIds[0])
  const title = chat.isGroup ? chat.groupName || chat.participantIds.map((id) => shown(people, id)).join(', ') : other.name || other.username
  const active = chat.ig?.active ?? 'Active now'
  return (
    <div className="flex h-[56px] items-center gap-[14px] pl-[22px] pr-[18px]" style={{ background: t.bg }}>
      {left ?? <Ig.back c={t.text} s={24} />}
      <button type="button" disabled={!onTitle} onClick={onTitle} className="-ml-[2px] flex min-w-0 flex-1 items-center gap-[8px] text-left">
        <DmAvatar ctx={ctx} size={38} />
        <span className="min-w-0 leading-[19px]">
          <span className="flex items-center gap-[4px] text-[17.5px] font-semibold">
            <span className="truncate">{title}</span>
            {!chat.isGroup && other.verified && <Ig.verified s={13} />}
          </span>
          {active && <span className="block truncate text-[12.5px] leading-[16px]">{active}</span>}
        </span>
      </button>
      {right ?? (
        <span className="flex items-center gap-[22px]">
          <Ig.phone c={t.text} s={26} />
          <Ig.video c={t.text} s={29} />
        </span>
      )}
    </div>
  )
}

/** Static composer, as in a screenshot. */
export function DmComposer({ t }: { t: IgTheme }) {
  return (
    <div className="flex h-[44px] items-center gap-[13px] rounded-full pl-[4px] pr-[10px]" style={{ background: t.field }}>
      <span className="flex h-[36px] w-[36px] items-center justify-center rounded-full" style={{ background: t.camera }}>
        <Ig.camera c="#fff" s={21} />
      </span>
      <span className="flex-1 text-[17px]" style={{ color: t.sub }}>Message</span>
      <Ig.mic c={t.text} s={25} />
      <Ig.image c={t.text} s={25} />
      <Ig.sticker c={t.text} s={25} />
      <Ig.plusCircle c={t.text} s={25} />
    </div>
  )
}

const HEADER = 50 + 56
const COMPOSER = 44 + 8 + 34

/** A complete DM screen for preview / export. */
export function DmFrame({ ctx, children }: { ctx: DmCtx; children: ReactNode }) {
  const { t, chat } = ctx
  const { w, h } = DEVICES[chat.screen.device ?? 'pro']
  const inner = useRef<HTMLDivElement>(null)
  const [top, setTop] = useState(HEADER)
  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    const fit = () => setTop(Math.min(HEADER, h - COMPOSER - 12 - el.offsetHeight))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [h])
  return (
    <div className="relative overflow-hidden" style={{ width: w, height: h, background: t.bg, color: t.text, fontFamily: 'var(--font-sans)' }}>
      <div ref={inner} className="absolute inset-x-0 px-[8px]" style={{ top }}>{children}</div>
      <div className="absolute inset-x-0 top-0 z-10" style={{ background: t.bg }}>
        <StatusBar s={chat.screen} color={t.dark ? '#ffffff' : '#000000'} />
        <DmHeader ctx={ctx} />
      </div>
      <div className="absolute inset-x-0 bottom-0 z-10 px-[8px] pb-[34px] pt-[8px]" style={{ background: t.bg }}>
        <DmComposer t={t} />
      </div>
      <div className="absolute bottom-[8px] left-1/2 z-20 h-[5px] w-[139px] -translate-x-1/2 rounded-full" style={{ background: t.text }} />
    </div>
  )
}
