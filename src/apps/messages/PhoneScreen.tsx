import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Character, Chat } from '../../db/schema'
import Avatar from '../../ui/Avatar'
import { useAssetUrl } from '../../lib/useAssetUrl'
import StatusBar from './StatusBar'
import type { Theme } from './theme'
import { glassStyle } from './glass'
import { chatTitle } from './names'

export { glassStyle }

export const Icons = {
  back: (c: string) => (
    <svg width="12" height="20" viewBox="0 0 12 20"><path d="M10 2 2 10l8 8" fill="none" stroke={c} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
  video: (c: string) => (
    <svg width="26" height="18" viewBox="0 0 26 18" fill={c}><rect x="0" y="1" width="17" height="16" rx="4" /><path d="M19 6.5 25 3v12l-6-3.5z" /></svg>
  ),
  plus: (c: string) => (
    <svg width="18" height="18" viewBox="0 0 18 18"><path d="M9 2v14M2 9h14" stroke={c} strokeWidth="2.2" strokeLinecap="round" /></svg>
  ),
  mic: (c: string) => (
    <svg width="14" height="20" viewBox="0 0 14 20" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round"><rect x="4" y="1" width="6" height="11" rx="3" fill={c} stroke="none" /><path d="M1 9a6 6 0 0 0 12 0M7 15v4" /></svg>
  ),
  wave: (c: string) => (
    <svg width="20" height="18" viewBox="0 0 20 18" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round"><path d="M2 7v4M6 4v10M10 1v16M14 5v8M18 7.5v3" /></svg>
  ),
  send: (
    <svg width="14" height="16" viewBox="0 0 14 16"><path d="M7 14V2M1.5 7.5 7 2l5.5 5.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
  more: (c: string) => (
    <svg width="20" height="4" viewBox="0 0 20 4" fill={c}><circle cx="2" cy="2" r="2" /><circle cx="10" cy="2" r="2" /><circle cx="18" cy="2" r="2" /></svg>
  ),
}

function GroupAvatar({ chat, chars, size }: { chat: Chat; chars: Map<string, Character>; size: number }) {
  const url = useAssetUrl(chat.groupAvatarAssetId)
  if (url) return <img src={url} alt="" className="rounded-full object-cover" style={{ width: size, height: size }} />
  const people = chat.participantIds.slice(0, 3).map((id) => chars.get(id))
  return (
    <span className="relative inline-block" style={{ width: size, height: size }}>
      {people.map((c, i) => {
        const s = size * 0.58
        const pos = [{ left: 0, top: size * 0.08 }, { right: 0, top: 0 }, { left: size * 0.22, bottom: 0 }][i]
        return (
          <span key={i} className="absolute rounded-full" style={{ ...pos, boxShadow: '0 0 0 2px white', borderRadius: '50%' }}>
            <Avatar assetId={c?.avatarAssetId} name={c?.name || '?'} size={s} />
          </span>
        )
      })}
    </span>
  )
}

export function ChatAvatar({ chat, chars, size }: { chat: Chat; chars: Map<string, Character>; size: number }) {
  if (chat.isGroup) return <GroupAvatar chat={chat} chars={chars} size={size} />
  const other = chars.get(chat.participantIds[0])
  return <Avatar assetId={other?.avatarAssetId} name={other?.contactName || other?.name || '?'} size={size} />
}

/** The back button: a glass pill with a chevron and the unread badge. */
export function BackPill({ t, count }: { t: Theme; count?: number }) {
  return (
    <span className="flex h-[44px] items-center gap-[7px] rounded-full pl-[15px] pr-[8px]" style={{ ...glassStyle(t), minWidth: 44, paddingRight: count ? 8 : 15 }}>
      {Icons.back(t.icon)}
      {!!count && (
        <span className="flex h-[24px] min-w-[24px] items-center justify-center rounded-full px-[7px] text-[13px] font-semibold tabular-nums" style={{ background: t.badgeBg, color: t.badgeText }}>
          {count}
        </span>
      )}
    </span>
  )
}

export const CircleButton = ({ t, children }: { t: Theme; children: ReactNode }) => (
  <span className="flex h-[44px] w-[44px] items-center justify-center rounded-full" style={glassStyle(t)}>{children}</span>
)

/** Progressive blur + fade behind floating glass bars (top or bottom). */
export function EdgeFade({ t, side, height, solid }: { t: Theme; side: 'top' | 'bottom'; height: number | string; solid?: boolean }) {
  const dir = side === 'top' ? 'to bottom' : 'to top'
  return (
    <div className={`pointer-events-none absolute inset-x-0 ${side === 'top' ? 'top-0' : 'bottom-0'}`} style={{ height }}>
      <div
        className="absolute inset-0"
        style={{
          backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
          maskImage: `linear-gradient(${dir}, black 40%, transparent)`, WebkitMaskImage: `linear-gradient(${dir}, black 40%, transparent)`,
        }}
      />
      <div className="absolute inset-0" style={{ background: solid ? `linear-gradient(${dir}, ${t.fade} 70%, ${t.fadeClear})` : `linear-gradient(${dir}, ${t.fade} 10%, ${t.dark ? 'rgb(0 0 0 / 0.7)' : 'rgb(255 255 255 / 0.75)'} 45%, ${t.fadeClear})` }} />
    </div>
  )
}

/** iOS 26 Messages header: glass back pill, avatar + name pill, glass video button. */
export function ChatHeader({ chat, chars, t, topInset, left, right, onTitle }: {
  chat: Chat
  chars: Map<string, Character>
  t: Theme
  topInset: ReactNode
  left?: ReactNode
  right?: ReactNode
  onTitle?: () => void
}) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10">
      <EdgeFade t={t} side="top" height="100%" />
      <div className="relative">
        {topInset}
        <div className="relative flex items-start justify-between px-[16px] pb-[18px]">
          <div className="pointer-events-auto mt-[6px]">
            {left ?? <BackPill t={t} count={chat.screen.unreadCount} />}
          </div>
          <button type="button" onClick={onTitle} className="pointer-events-auto absolute left-1/2 top-0 flex -translate-x-1/2 flex-col items-center" disabled={!onTitle}>
            <ChatAvatar chat={chat} chars={chars} size={58} />
            <span className="-mt-[7px] flex max-w-[200px] items-center gap-[4px] rounded-full px-[11px] py-[4px] text-[13px] font-semibold" style={{ ...glassStyle(t), color: t.text }}>
              <span className="truncate">{chatTitle(chat, chars)}</span>
              <svg width="6" height="10" viewBox="0 0 6 10" className="shrink-0 opacity-45"><path d="m1 1 4 4-4 4" fill="none" stroke={t.text} strokeWidth="1.6" strokeLinecap="round" /></svg>
            </span>
          </button>
          <div className="pointer-events-auto mt-[6px]">
            {right ?? <CircleButton t={t}>{Icons.video(t.icon)}</CircleButton>}
          </div>
        </div>
        <div className="h-[30px]" />
      </div>
    </div>
  )
}

/** Static composer, as it looks in a screenshot. */
export function StaticComposer({ t, bottomInset = 34 }: { t: Theme; bottomInset?: number }) {
  const g = glassStyle(t)
  return (
    <div className="absolute inset-x-0 bottom-0 z-10" style={{ paddingBottom: bottomInset }}>
      <EdgeFade t={t} side="bottom" height="100%" />
      <div className="relative flex items-center gap-[8px] px-[14px] pt-[14px]">
        <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={g}>{Icons.plus(t.icon)}</span>
        <span className="flex h-[40px] flex-1 items-center justify-between rounded-full pl-[16px] pr-[12px] text-[17px]" style={{ ...g, color: t.sub }}>
          Message {Icons.wave(t.sub)}
        </span>
      </div>
    </div>
  )
}

const HEADER_SPACE = 150
const COMPOSER_SPACE = 96

/** A complete phone screen, 393×852, for preview / export. */
export function PhoneFrame({ chat, chars, t, children }: { chat: Chat; chars: Map<string, Character>; t: Theme; children: ReactNode }) {
  // A short chat starts under the header; a long one shows its newest messages and runs under the header.
  const inner = useRef<HTMLDivElement>(null)
  const [top, setTop] = useState(HEADER_SPACE)
  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    const fit = () => setTop(Math.min(HEADER_SPACE, 852 - COMPOSER_SPACE - el.offsetHeight))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div className="relative h-[852px] w-[393px] overflow-hidden" style={{ background: t.bg, fontFamily: 'var(--font-sans)', color: t.text }}>
      <div ref={inner} className="absolute inset-x-0 px-[16px]" style={{ top }}>{children}</div>
      <ChatHeader chat={chat} chars={chars} t={t} topInset={<StatusBar s={chat.screen} color={t.text} />} />
      <StaticComposer t={t} />
      {/* home indicator */}
      <div className="absolute bottom-[8px] left-1/2 z-20 h-[5px] w-[139px] -translate-x-1/2 rounded-full" style={{ background: t.text }} />
    </div>
  )
}
