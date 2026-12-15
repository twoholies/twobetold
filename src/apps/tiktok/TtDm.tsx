import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Message } from '../../db/schema'
import { DEVICES } from '../messages/PhoneScreen'
import StatusBar from '../messages/StatusBar'
import { BUBBLE, DmPhoto, EMOJI_ONLY, Typing, Voice, describe, fallback, reactionEmoji, type DmCtx } from '../instagram/Dm'
import { IgAvatar } from '../instagram/common'
import type { IgTheme } from '../instagram/theme'
import { Tt } from './icons'

const shown = (ctx: DmCtx, id: string) => ctx.people.user(id).name || ctx.people.user(id).username

/** Sent bubbles: blue (default) or gray, as TikTok lets you pick a bubble style. */
const sentColors = (ctx: DmCtx) => (ctx.chat.tt?.sent === 'gray' ? { bg: ctx.t.recvGray, fg: ctx.t.recvGrayText } : { bg: ctx.t.sent, fg: '#ffffff' })

function Intro({ ctx }: { ctx: DmCtx }) {
  const { chat, people, t } = ctx
  if (chat.isGroup) return null
  const u = people.user(chat.participantIds[0])
  const note = chat.tt?.note ?? 'You are friends on TikTok'
  return (
    <div className="flex flex-col items-center pb-[18px] pt-[22px]">
      <IgAvatar user={u} size={84} />
      <div className="mt-[10px] flex items-center gap-[4px] text-[17px] font-semibold">{u.name || u.username}{u.verified && <Tt.verified s={14} />}</div>
      <div className="text-[14px]" style={{ color: t.sub }}>@{u.username}</div>
      {note && <div className="mt-[6px] text-[13.5px]" style={{ color: t.sub }}>{note}</div>}
    </div>
  )
}

/** All rows of a TikTok chat (no scrolling container). Avatars sit next to the last message of each run, on both sides. */
export function TtDmList({ messages, ctx }: { messages: Message[]; ctx: DmCtx }) {
  const { t, chat, people } = ctx
  const pov = chat.povCharacterId
  const sent = sentColors(ctx)
  const byId = new Map(messages.map((m) => [m.id, m]))
  const lastSeen = [...messages].reverse().find((m) => m.senderId === pov && m.status)
  const rows: ReactNode[] = [<Intro key="intro" ctx={ctx} />]
  messages.forEach((m, i) => {
    const prev = messages[i - 1]
    const next = messages[i + 1]
    const mine = m.senderId === pov && m.kind !== 'typing'
    const tap = ctx.onTap ? { role: 'button', tabIndex: 0, onClick: () => ctx.onTap?.(m), 'data-kind': m.kind } : { 'data-kind': m.kind }
    if (m.kind === 'timestamp' || m.kind === 'system' || m.kind === 'unsent' || m.kind === 'story') {
      const text = m.kind === 'unsent'
        ? `${mine ? 'You' : shown(ctx, m.senderId)} unsent a message`
        : (m.text ?? '').split(/\s*(?:\n|\|)\s*/).filter((l) => !/^(encrypted|imessage)$/i.test(l)).join(' ')
      rows.push(<div key={m.id} {...tap} className={`py-[14px] text-center text-[12.5px] ${ctx.onTap ? 'cursor-pointer' : ''}`} style={{ color: t.sub }}>{text || describe(m)}</div>)
      return
    }
    const orig = m.replyToId ? byId.get(m.replyToId) : undefined
    const same = (a?: Message) => !!a && BUBBLE.has(a.kind) && a.senderId === m.senderId
    const joinPrev = !orig && same(prev)
    const joinNext = !next?.replyToId && same(next)
    const bg = mine ? sent.bg : t.recvGray
    const fg = mine ? sent.fg : t.recvGrayText
    const r = 12
    const emojiOnly = m.kind === 'text' && !!m.text && EMOJI_ONLY.test(m.text.trim())
    let bubble: ReactNode
    if (m.kind === 'photo') bubble = <DmPhoto id={m.assetIds?.[0]} radius={`${r}px`} />
    else if (emojiOnly) bubble = <span className="text-[42px] leading-[50px]">{m.text}</span>
    else {
      bubble = (
        <div className="px-[12px] py-[9px] text-[16px] leading-[21px]" style={{ background: bg, color: fg, borderRadius: r }}>
          {m.kind === 'voice' ? <Voice m={m} fg={fg} /> : m.kind === 'typing' ? <Typing fg={fg} /> : m.kind === 'video' ? `▶︎ ${m.text || 'Video'}` : <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{fallback(m)}</span>}
        </div>
      )
    }
    const quote = orig && (
      <div className="mb-[4px] max-w-[240px] rounded-[10px] px-[10px] py-[6px] text-[13.5px] leading-[18px]" style={{ background: t.dark ? '#1c1c1e' : '#f8f8f8', color: t.sub, borderLeft: `3px solid ${t.line}` }}>
        <div className="font-semibold">{orig.senderId === pov ? 'You' : shown(ctx, orig.senderId)}</div>
        <div className="line-clamp-2">{describe(orig)}</div>
      </div>
    )
    const reactions = m.reactions.length > 0 && (
      <span className={`-mt-[5px] flex items-center rounded-full px-[5px] py-[1px] text-[13px] ${mine ? 'mr-[6px] self-end' : 'ml-[6px] self-start'}`} style={{ background: t.dark ? '#2a2a2c' : '#ffffff', boxShadow: `0 1px 3px rgb(0 0 0 / 0.15)` }}>
        {[...new Set(m.reactions.map((x) => reactionEmoji(x.emoji)))].slice(0, 3).map((e) => <span key={e}>{e}</span>)}
        {m.reactions.length > 1 && <span className="pl-[2px] text-[12px]" style={{ color: t.sub }}>{m.reactions.length}</span>}
      </span>
    )
    const avatar = <span className="w-[34px] shrink-0">{!joinNext && <IgAvatar user={people.user(m.senderId)} size={34} />}</span>
    rows.push(
      <div key={m.id} className={joinPrev ? 'pt-[4px]' : 'pt-[12px]'}>
        {chat.isGroup && !mine && !joinPrev && <div className="mb-[3px] ml-[46px] text-[12.5px]" style={{ color: t.sub }}>{shown(ctx, m.senderId)}</div>}
        <div className={`flex items-end gap-[10px] ${mine ? 'justify-end' : ''}`}>
          {!mine && avatar}
          <div {...tap} className={`flex max-w-[72%] flex-col ${mine ? 'items-end' : 'items-start'} ${ctx.onTap ? 'cursor-pointer' : ''}`}>
            {quote}
            {bubble}
            {reactions}
          </div>
          {mine && avatar}
        </div>
        {lastSeen?.id === m.id && (
          <div className="mt-[4px] pr-[46px] text-right text-[12px]" style={{ color: t.sub }}>
            {lastSeen.status === 'delivered' ? 'Sent' : `Seen${lastSeen.statusTime ? ` · ${lastSeen.statusTime}` : ''}`}
          </div>
        )}
      </div>,
    )
  })
  return <>{rows}</>
}

/** Top bar of a TikTok chat. */
export function TtDmHeader({ ctx, left, right, onTitle }: { ctx: DmCtx; left?: ReactNode; right?: ReactNode; onTitle?: () => void }) {
  const { t, chat, people } = ctx
  const other = people.user(chat.participantIds[0])
  const title = chat.isGroup ? chat.groupName || chat.participantIds.map((id) => shown(ctx, id)).join(', ') : other.name || other.username
  const status = chat.tt?.active ?? (chat.isGroup ? `${chat.participantIds.length + 1} members` : `@${other.username}`)
  return (
    <div className="flex h-[56px] items-center gap-[10px] border-b pl-[12px] pr-[14px]" style={{ background: t.bg, borderColor: t.line }}>
      {left ?? <Tt.back c={t.text} s={26} />}
      <button type="button" disabled={!onTitle} onClick={onTitle} className="flex min-w-0 flex-1 items-center gap-[10px] text-left">
        <span className="relative shrink-0">
          <IgAvatar user={other} size={38} />
          {chat.tt?.online && <span className="absolute bottom-0 right-0 h-[11px] w-[11px] rounded-full bg-[#1fc94e]" style={{ boxShadow: `0 0 0 2px ${t.bg}` }} />}
        </span>
        <span className="min-w-0 leading-[19px]">
          <span className="flex items-center gap-[4px] text-[16.5px] font-semibold"><span className="truncate">{title}</span>{!chat.isGroup && other.verified && <Tt.verified s={13} />}</span>
          {status && <span className="block truncate text-[12.5px] leading-[16px]" style={{ color: t.sub }}>{status}</span>}
        </span>
      </button>
      {right ?? (
        <Tt.more c={t.text} s={24} />
      )}
    </div>
  )
}

export function TtComposer({ t }: { t: IgTheme }) {
  return (
    <div className="flex items-center gap-[10px]">
      <span className="flex h-[44px] flex-1 items-center gap-[14px] rounded-full pl-[16px] pr-[12px]" style={{ background: t.field }}>
        <span className="flex-1 text-[16px]" style={{ color: t.sub }}>Send a message...</span>
        <Tt.smile c={t.text} s={24} />
        <Tt.image c={t.text} s={24} />
      </span>
    </div>
  )
}

const HEADER = 50 + 56
const COMPOSER = 44 + 8 + 34

/** A complete TikTok chat screen for preview / export. */
export function TtDmFrame({ ctx, children }: { ctx: DmCtx; children: ReactNode }) {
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
      <div ref={inner} className="absolute inset-x-0 px-[12px]" style={{ top }}>{children}</div>
      <div className="absolute inset-x-0 top-0 z-10" style={{ background: t.bg }}>
        <StatusBar s={chat.screen} color={t.dark ? '#ffffff' : '#000000'} />
        <TtDmHeader ctx={ctx} />
      </div>
      <div className="absolute inset-x-0 bottom-0 z-10 px-[12px] pb-[34px] pt-[8px]" style={{ background: t.bg }}>
        <TtComposer t={t} />
      </div>
      <div className="absolute bottom-[8px] left-1/2 z-20 h-[5px] w-[139px] -translate-x-1/2 rounded-full" style={{ background: t.text }} />
    </div>
  )
}
