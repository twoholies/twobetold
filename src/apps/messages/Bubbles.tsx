import type { ReactNode } from 'react'
import type { Character, Message } from '../../db/schema'
import Avatar from '../../ui/Avatar'
import type { Theme } from './theme'
import { contactName } from './names'

export type BubbleCtx = {
  t: Theme
  povId: string
  isGroup: boolean
  chars: Map<string, Character>
  onTap?: (m: Message) => void
  selectedId?: string | null
}

const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*\s*){1,3}$/u

/** "Today 23.47" → "<b>Today</b> 23.47" (iOS bolds the day part). */
function Divider({ text, t }: { text: string; t: Theme }) {
  const m = text.match(/^(.*?)\s*(\d{1,2}[.:]\d{2}(?:\s?[AP]M)?)$/i)
  return (
    <div className="py-2 text-center text-[11.5px]" style={{ color: t.sub }}>
      {m && m[1] ? (<><b className="font-semibold">{m[1]}</b> {m[2]}</>) : text}
    </div>
  )
}

function TypingDots({ t }: { t: Theme }) {
  return (
    <span className="flex h-[19px] items-center gap-[4px] px-[2px]">
      {[0, 1, 2].map((i) => (
        <span key={i} className="typing-dot h-[8px] w-[8px] shrink-0 rounded-full" style={{ background: t.sub, animationDelay: `${i * 0.18}s` }} />
      ))}
    </span>
  )
}

/** The iMessage tail, drawn as a shape so it works on any background. */
function Tail({ mine, color }: { mine: boolean; color: string }) {
  return (
    <svg
      width="20" height="22" viewBox="0 0 20 22" aria-hidden
      className="absolute bottom-0"
      style={mine ? { right: -6 } : { left: -6, transform: 'scaleX(-1)' }}
    >
      <path d="M6 0C6 10 9 17 20 22C13 22 8 21 2 18L0 0Z" fill={color} />
    </svg>
  )
}

/** A chat bubble with the iMessage tail on the last bubble of a run. */
function Bubble({ m, mine, tail, t, children }: { m: Message; mine: boolean; tail: boolean; t: Theme; children: ReactNode }) {
  const bg = mine ? t.sent : t.recv
  return (
    <div
      className="relative rounded-[19px] px-[13px] py-[7px] text-left text-[17px] leading-[22px]"
      style={{ background: bg, color: mine ? t.sentText : t.recvText }}
      data-kind={m.kind}
    >
      {tail && <Tail mine={mine} color={bg} />}
      <span className="relative">{children}</span>
    </div>
  )
}

/** Renders the whole conversation (no scrolling container). */
export function MessageList({ messages, ctx }: { messages: Message[]; ctx: BubbleCtx }) {
  return <>{buildRows(messages, ctx).map(({ m, node }) => <div key={m.id}>{node}</div>)}</>
}

/** One rendered row per message, with grouping (tails, names, avatars) worked out. */
export function buildRows(messages: Message[], ctx: BubbleCtx) {
  const { t, povId, isGroup, chars } = ctx
  const isBubble = (m?: Message) => !!m && m.kind !== 'timestamp' && m.kind !== 'unsent'
  return messages.map((m, i) => {
        const prev = messages[i - 1]
        const next = messages[i + 1]
        const mine = m.senderId === povId
        const sameAsPrev = isBubble(prev) && isBubble(m) && prev!.senderId === m.senderId
        const sameAsNext = isBubble(next) && isBubble(m) && next!.senderId === m.senderId
        const sender = chars.get(m.senderId)
        let row: ReactNode

        if (m.kind === 'timestamp') {
          row = <Divider text={m.text ?? ''} t={t} />
        } else if (m.kind === 'unsent') {
          row = (
            <div className="py-1.5 text-center text-[12px]" style={{ color: t.sub }}>
              {mine ? 'You' : sender?.name || contactName(sender)} unsent a message
            </div>
          )
        } else {
          const emojiOnly = m.kind === 'text' && !!m.text && EMOJI_ONLY.test(m.text.trim())
          const showName = isGroup && !mine && !sameAsPrev
          const showAvatar = isGroup && !mine && !sameAsNext
          row = (
            <div className={sameAsPrev ? 'pt-[2px]' : 'pt-[8px]'}>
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
                  role={ctx.onTap ? 'button' : undefined}
                  tabIndex={ctx.onTap ? 0 : undefined}
                  onClick={() => ctx.onTap?.(m)}
                  className={`flex max-w-[75%] flex-col ${mine ? 'items-end' : 'items-start'} ${ctx.onTap ? 'cursor-pointer' : ''} ${
                    ctx.selectedId === m.id ? 'scale-[1.03] transition-transform' : ''
                  }`}
                  style={{ WebkitTouchCallout: 'none' }}
                >
                  {emojiOnly ? (
                    <span className="px-1 text-[46px] leading-[54px]">{m.text}</span>
                  ) : (
                    <Bubble m={m} mine={mine} tail={!sameAsNext} t={t}>
                      {m.kind === 'typing' ? <TypingDots t={t} /> : <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.text}</span>}
                    </Bubble>
                  )}
                </div>
              </div>
              {(m.edited || m.status) && (
                <div className={`mt-[3px] text-[11.5px] ${mine ? 'pr-[4px] text-right' : 'pl-[40px] text-left'}`} style={{ color: t.sub }}>
                  {m.edited && !m.status && <span className="text-[#0b84fe]">Edited</span>}
                  {m.status === 'delivered' && 'Delivered'}
                  {m.status === 'read' && (<><span className="font-semibold">Read</span>{m.statusTime ? ` ${m.statusTime}` : ''}</>)}
                </div>
              )}
            </div>
          )
        }
        return { m, node: row }
  })
}
