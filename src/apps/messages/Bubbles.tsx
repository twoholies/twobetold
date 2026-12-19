import { useId, type ReactNode } from 'react'
import { bubblePath, textBubblePath, TAIL_DROP, useSize } from './shape'
import type { Character, Message } from '../../db/schema'
import Avatar from '../../ui/Avatar'
import type { Theme } from './theme'
import { contactName } from './names'
import { ReplyQuote, TapbackBadges, Threaded } from './Reactions'
import { FileContent, LocationCard, MusicCard, PhotoDeck, PhotoStack, SaveButton, SinglePhoto, SystemIcons, VoiceContent } from './Media'

export type BubbleCtx = {
  t: Theme
  povId: string
  isGroup: boolean
  chars: Map<string, Character>
  onTap?: (m: Message) => void
  selectedId?: string | null
  /** swiping a deck of 4+ photos */
  onPhotoIndex?: (m: Message, index: number) => void
}

const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*\s*){1,3}$/u

/** "Today 23.47" → "<b>Today</b> 23.47" (iOS bolds the day part). Each line of the text is one line. */
function Divider({ text, t }: { text: string; t: Theme }) {
  return (
    <div className="py-[8px] text-center text-[12px] leading-[15px]" style={{ color: t.sub }}>
      {text.split(/\s*(?:\n|\|)\s*/).map((line, i) => {
        if (/^encrypted$/i.test(line)) {
          return (
            <div key={i} className="flex items-center justify-center gap-[3px]">
              <svg width="8" height="10" viewBox="0 0 8 10" fill="currentColor"><path d="M1.6 4V2.9a2.4 2.4 0 0 1 4.8 0V4h.3c.5 0 .8.4.8.8v4.1c0 .5-.3.8-.8.8H1.3C.8 9.7.5 9.4.5 8.9V4.8c0-.4.3-.8.8-.8zm1 0h2.8V2.9a1.4 1.4 0 0 0-2.8 0z" /></svg>
              {line}
            </div>
          )
        }
        const m = line.match(/^(.*?)\s*(\d{1,2}[.:]\d{2}(?:\s?[AP]M)?)$/i)
        return (
          <div key={i}>{m && m[1] ? (<><b className="font-semibold">{m[1]}</b> {m[2]}</>) : line}</div>
        )
      })}
    </div>
  )
}

function SystemLine({ m, t }: { m: Message; t: Theme }) {
  const icon = m.systemIcon === 'moon' ? SystemIcons.moon : m.systemIcon === 'none' ? null : SystemIcons.location
  return (
    <div className="flex items-center justify-center gap-[5px] px-6 py-[5px] text-center text-[11.5px] leading-[15px]" style={{ color: t.sub }}>
      {icon?.(t.sub)}
      <span>{m.text}</span>
    </div>
  )
}

function TypingDots({ t }: { t: Theme }) {
  return (
    <span className="flex h-[22px] items-center gap-[4px] px-[2px]">
      {[0, 1, 2].map((i) => (
        <span key={i} className="typing-dot h-[8px] w-[8px] shrink-0 rounded-full" style={{ background: t.sub, animationDelay: `${i * 0.18}s` }} />
      ))}
    </span>
  )
}

/** A bubble in the iOS 26 shape, with the drop-shaped tail on the last bubble of a run. */
function Bubble({ mine, tail, t, color, textColor, pad = 'px-[16px] py-[10.5px]', textBubble = false, children }: {
  mine: boolean; tail: boolean; t: Theme; color?: string; textColor?: string; pad?: string; textBubble?: boolean; children: ReactNode
}) {
  const [ref, { w, h }] = useSize<HTMLDivElement>()
  const gid = 'g' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const sent = mine && !color
  const glass = !mine && !color ? t.recvGlass : null
  const d = !w ? '' : textBubble ? textBubblePath(w, h, mine, tail) : bubblePath(w, h, { tail, mine })
  const fill = color ?? (sent ? `url(#${gid})` : glass ?? t.recv)
  return (
    <div
      ref={ref}
      className={`relative text-left text-[17px] leading-[21px] ${pad}`}
      style={{ color: textColor ?? (mine ? t.sentText : t.recvText), marginBottom: tail ? TAIL_DROP - 2 : 0 }}
    >
      {d && (
        <svg aria-hidden width={w} height={h} className="absolute left-0 top-0 overflow-visible">
          {sent && (
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor={t.sentFill[0]} />
                <stop offset="0.5" stopColor={t.sentFill[1]} />
                <stop offset="1" stopColor={t.sentFill[2]} />
              </linearGradient>
            </defs>
          )}
          {glass && textBubble && (
            <defs>
              <linearGradient id={gid + 'shine'} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="white" stopOpacity={t.dark ? .28 : .64} />
                <stop offset=".22" stopColor="white" stopOpacity=".08" />
                <stop offset=".58" stopColor="white" stopOpacity="0" />
                <stop offset=".87" stopColor="#152039" stopOpacity=".1" />
                <stop offset="1" stopColor="white" stopOpacity=".42" />
              </linearGradient>
              <linearGradient id={gid + 'rim'} x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="white" />
                <stop offset=".45" stopColor="white" stopOpacity=".25" />
                <stop offset="1" stopColor="white" stopOpacity=".94" />
              </linearGradient>
            </defs>
          )}
          <path d={d} fill={fill} stroke={glass && !textBubble && t.recvRim ? t.recvRim : 'none'} strokeWidth={0.8} />
          {glass && textBubble && (
            <path d={d} fill={`url(#${gid}shine)`} stroke={`url(#${gid}rim)`} strokeWidth={1.15} />
          )}
        </svg>
      )}
      <div className="relative">{children}</div>
    </div>
  )
}

const BUBBLE_KINDS = new Set<Message['kind']>(['text', 'photo', 'sticker', 'voice', 'link', 'typing', 'file', 'music', 'location'])

/** Renders the whole conversation (no scrolling container). */
export function MessageList({ messages, ctx }: { messages: Message[]; ctx: BubbleCtx }) {
  return <>{buildRows(messages, ctx).map(({ m, node }) => <div key={m.id} data-row>{node}</div>)}</>
}

function content(m: Message, mine: boolean, tail: boolean, ctx: BubbleCtx): ReactNode {
  const { t } = ctx
  switch (m.kind) {
    case 'photo': {
      const ids = m.assetIds ?? []
      if (ids.length > 3) return <PhotoDeck assetIds={ids} mine={mine} t={t} index={m.photoIndex ?? 0} onIndex={ctx.onPhotoIndex ? (i) => ctx.onPhotoIndex?.(m, i) : undefined} />
      return ids.length > 1 ? <PhotoStack assetIds={ids} mine={mine} /> : <SinglePhoto assetId={ids[0]} mine={mine} tail={tail} />
    }
    case 'voice':
      return <Bubble mine={mine} tail={tail} t={t} pad="px-[10px] py-[4px] min-w-[250px]"><VoiceContent m={m} mine={mine} t={t} /></Bubble>
    case 'file':
      return <Bubble mine={mine} tail={tail} t={t} pad="px-[12px] py-[6px]"><FileContent m={m} mine={mine} t={t} /></Bubble>
    case 'music':
      return <Bubble mine={mine} tail={tail} t={t} color={t.card} textColor={t.cardText} pad="p-0"><MusicCard m={m} t={t} /></Bubble>
    case 'location':
      return <LocationCard m={m} sender={ctx.chars.get(m.senderId)} mine={mine} tail={tail} t={t} />
    case 'typing':
      return <Bubble mine={false} tail={tail} t={t} pad="px-[13px] py-[7px]"><TypingDots t={t} /></Bubble>
    default: {
      const emojiOnly = !!m.text && EMOJI_ONLY.test(m.text.trim())
      if (emojiOnly) return <span className="px-1 text-[46px] leading-[54px]">{m.text}</span>
      return (
        <Bubble textBubble mine={mine} tail={tail} t={t}>
          <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.text}</span>
        </Bubble>
      )
    }
  }
}

/** One rendered row per message, with grouping (tails, names, avatars) worked out. */
export function buildRows(messages: Message[], ctx: BubbleCtx) {
  const { t, povId, isGroup, chars } = ctx
  const isBubble = (m?: Message) => !!m && BUBBLE_KINDS.has(m.kind)
  const byId = new Map(messages.map((m) => [m.id, m]))
  const replyCount = new Map<string, number>()
  for (const m of messages) if (m.replyToId && byId.has(m.replyToId)) replyCount.set(m.replyToId, (replyCount.get(m.replyToId) ?? 0) + 1)
  return messages.map((m, i) => {
    const prev = messages[i - 1]
    const next = messages[i + 1]
    const mine = m.senderId === povId && m.kind !== 'typing'
    const orig = m.replyToId ? byId.get(m.replyToId) : undefined
    // a reply starts its own run, so the bubbles around it keep their tails
    const sameAsPrev = !orig && isBubble(prev) && isBubble(m) && prev!.senderId === m.senderId
    const sameAsNext = !next?.replyToId && isBubble(next) && isBubble(m) && next!.senderId === m.senderId
    const sender = chars.get(m.senderId)
    let row: ReactNode

    if (m.kind === 'timestamp') {
      row = <Divider text={m.text ?? ''} t={t} />
    } else if (m.kind === 'system') {
      row = <SystemLine m={m} t={t} />
    } else if (m.kind === 'unsent') {
      row = (
        <div className="py-1.5 text-center text-[11.5px]" style={{ color: t.sub }}>
          {mine ? 'You' : contactName(sender)} unsent a message
        </div>
      )
    } else {
      const isPhoto = m.kind === 'photo'
      const stack = isPhoto && (m.assetIds?.length ?? 0) > 1
      const showName = isGroup && !mine && !sameAsPrev
      const showAvatar = isGroup && !mine && !sameAsNext
      const gap = m.reactions.length ? 'pt-[28px]' : stack ? 'pt-[14px]' : sameAsPrev ? 'pt-[3px]' : 'pt-[9px]'
      const replies = replyCount.get(m.id) ?? 0
      const body = (bubbleRef?: React.Ref<HTMLDivElement>) => (<>
          {showName && (
            <div className="mb-[2px] ml-[50px] text-[11.5px]" style={{ color: t.sub }}>
              {contactName(sender)}
            </div>
          )}
          <div className={`flex items-end ${mine ? 'justify-end' : 'justify-start'}`}>
            {isGroup && !mine && (
              <span className="mr-[8px] w-[28px] shrink-0">
                {showAvatar && <Avatar assetId={sender?.avatarAssetId} name={contactName(sender)} size={28} />}
              </span>
            )}
            <div
              ref={bubbleRef}
              role={ctx.onTap ? 'button' : undefined}
              tabIndex={ctx.onTap ? 0 : undefined}
              onClick={() => ctx.onTap?.(m)}
              data-kind={m.kind}
              className={`relative flex ${isPhoto || m.kind === 'location' ? '' : 'max-w-[77%]'} flex-col ${mine ? 'items-end' : 'items-start'} ${ctx.onTap ? 'cursor-pointer' : ''} ${
                ctx.selectedId === m.id ? 'scale-[1.03] transition-transform' : ''
              }`}
              style={{ WebkitTouchCallout: 'none' }}
            >
              {content(m, mine, !sameAsNext, ctx)}
              <TapbackBadges m={m} povId={povId} mine={mine} t={t} />
            </div>
            {isPhoto && !mine && (
              <span className="ml-[12px] self-center"><SaveButton t={t} /></span>
            )}
          </div>
          {m.kind === 'music' && (
            <div className={`mt-[4px] text-[11.5px] ${mine ? 'pr-[4px] text-right' : isGroup ? 'pl-[40px]' : 'pl-[4px]'}`}>
              <span style={{ color: '#0a84ff' }}>Subscribe to </span>
              <span style={{ color: '#fa2d48' }}>Apple Music</span>
            </div>
          )}
          {(m.edited || m.status) && (
            <div className={`mt-[3px] text-[11.5px] ${mine ? 'pr-[4px] text-right' : isGroup ? 'pl-[40px] text-left' : 'pl-[4px] text-left'}`} style={{ color: t.sub }}>
              {m.edited && !m.status && <span style={{ color: '#0a84ff' }}>Edited</span>}
              {m.status === 'delivered' && 'Delivered'}
              {m.status === 'read' && (<><span className="font-semibold">Read</span>{m.statusTime ? ` ${m.statusTime}` : ''}</>)}
            </div>
          )}
          {replies > 0 && (
            <div className={`mt-[3px] text-[11.5px] font-medium ${mine ? 'pr-[4px] text-right' : isGroup ? 'pl-[40px]' : 'pl-[4px]'}`} style={{ color: t.wallpaper ? t.sub : '#0a84ff' }}>
              {replies} {replies === 1 ? 'Reply' : 'Replies'}
            </div>
          )}
      </>)
      row = (
        <div className={gap}>
          {orig ? (
            <Threaded
              t={t}
              quote={<ReplyQuote orig={orig} t={t} />}
              quoteRight={orig.senderId === povId}
              replyRight={mine}
              indent={isGroup ? 36 : 0}
            >
              {(ref) => body(ref)}
            </Threaded>
          ) : (
            body()
          )}
        </div>
      )
    }
    return { m, node: row }
  })
}
