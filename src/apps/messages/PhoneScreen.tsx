import { useShaped, useSnapping } from '../../ui/shape'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Character, Chat } from '../../db/schema'
import Avatar from '../../ui/Avatar'
import { useAssetUrl } from '../../lib/useAssetUrl'
import StatusBar from './StatusBar'
import type { Theme } from './theme'
import { glassStyle } from './glass'
import { useChatColumn } from './chatScroll'
import { chatTitle } from './names'

export { glassStyle }

export const Icons = {
  back: (c: string) => (
    <svg width="12" height="20" viewBox="0 0 12 20"><path d="M10 2 2 10l8 8" fill="none" stroke={c} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
  video: (c: string) => (
    <svg width="28" height="19" viewBox="0 0 28 19" fill="none" stroke={c} strokeWidth="1.9" strokeLinejoin="round"><rect x="1" y="1.5" width="18" height="16" rx="4.5" /><path d="M19.5 7.2 26.5 3.5v12l-7-3.7z" /></svg>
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

function GroupAvatar({ chat, chars, size, ring }: { chat: Chat; chars: Map<string, Character>; size: number; ring?: string }) {
  const url = useAssetUrl(chat.groupAvatarAssetId)
  if (url) return <img src={url} alt="" className="rounded-full object-cover" style={{ width: size, height: size, borderRadius: '50%' }} />
  const people = chat.participantIds.slice(0, 3).map((id) => chars.get(id))
  const s = size * 0.58
  // the separating ring is a plain filled circle (box-shadow rings come out as white shards in Safari exports)
  const pad = ring ? 2 : 0
  return (
    <span className="relative inline-block" style={{ width: size, height: size }}>
      {people.map((c, i) => {
        const pos = [{ left: -pad, top: size * 0.08 - pad }, { right: -pad, top: -pad }, { left: size * 0.22 - pad, bottom: -pad }][i]
        return (
          <span key={i} className="absolute flex rounded-full" style={{ ...pos, width: s + pad * 2, height: s + pad * 2, padding: pad, background: ring, borderRadius: '50%' }}>
            <Avatar assetId={c?.avatarAssetId} name={c?.name || '?'} size={s} />
          </span>
        )
      })}
    </span>
  )
}

export function ChatAvatar({ chat, chars, size, ring }: { chat: Chat; chars: Map<string, Character>; size: number; ring?: string }) {
  if (chat.isGroup) return <GroupAvatar chat={chat} chars={chars} size={size} ring={ring} />
  const other = chars.get(chat.participantIds[0])
  return <Avatar assetId={other?.avatarAssetId} name={other?.contactName || other?.name || '?'} size={size} />
}

/** The back button: a glass pill with a chevron and the unread badge. */
export function BackPill({ t, count }: { t: Theme; count?: number }) {
  return (
    <span
      className={`flex h-[44px] items-center gap-[7px] rounded-full ${count ? 'pl-[15px] pr-[8px]' : 'w-[44px] justify-center pr-[2px]'}`}
      style={glassStyle(t)}
    >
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

/** Backdrop blur only (no tint), fading out towards the content — for chats with a wallpaper. */
export function EdgeBlur({ side, height }: { side: 'top' | 'bottom'; height: number | string }) {
  const dir = side === 'top' ? 'to bottom' : 'to top'
  const layer = (blur: number, stop: string) => (
    <div
      className="absolute inset-0"
      style={{
        backdropFilter: `blur(${blur}px)`, WebkitBackdropFilter: `blur(${blur}px)`,
        maskImage: `linear-gradient(${dir}, black ${stop}, transparent)`, WebkitMaskImage: `linear-gradient(${dir}, black ${stop}, transparent)`,
      }}
    />
  )
  return (
    <div className={`pointer-events-none absolute inset-x-0 ${side === 'top' ? 'top-0' : 'bottom-0'}`} style={{ height }}>
      {layer(3, '75%')}
      {layer(8, '45%')}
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
  const title = chatTitle(chat, chars)
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10">
      {t.wallpaper ? <EdgeBlur side="top" height="100%" /> : <EdgeFade t={t} side="top" height="100%" />}
      <div className="relative">
        {topInset}
        <div className="relative flex items-start justify-between px-[18px] pb-[18px]">
          <div className="pointer-events-auto">
            {left ?? <BackPill t={t} count={chat.screen.unreadCount} />}
          </div>
          <button type="button" onClick={onTitle} className="pointer-events-auto absolute left-1/2 top-0 flex -translate-x-1/2 flex-col items-center" disabled={!onTitle}>
            <ChatAvatar chat={chat} chars={chars} size={60} ring={t.wallpaper ? undefined : t.bg} />
            <span className="-mt-[6px] flex h-[31px] max-w-[260px] items-center gap-[5px] rounded-full pl-[13px] pr-[11px] text-[16px] font-semibold" style={{ ...glassStyle(t), color: t.text }}>
              {/* the image export freezes text widths, so only shorten names that really are too long */}
              <span className={title.length > 24 ? 'truncate' : 'whitespace-nowrap'}>{title}</span>
              <svg width="7" height="11" viewBox="0 0 7 11" className="shrink-0 opacity-40"><path d="m1.2 1.2 4.3 4.3-4.3 4.3" fill="none" stroke={t.text} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
          </button>
          <div className="pointer-events-auto">
            {right ?? <CircleButton t={t}>{Icons.video(t.icon)}</CircleButton>}
          </div>
        </div>
        <div className="h-[24px]" />
      </div>
    </div>
  )
}

/** Static composer, as it looks in a screenshot. */
export function StaticComposer({ t, bottomInset = 30 }: { t: Theme; bottomInset?: number }) {
  const g = glassStyle(t)
  return (
    <div className="absolute inset-x-0 bottom-0 z-10" style={{ paddingBottom: bottomInset }}>
      {t.wallpaper ? <EdgeBlur side="bottom" height="100%" /> : <EdgeFade t={t} side="bottom" height="100%" />}
      <div className="relative flex items-center gap-[10px] px-[18px] pt-[14px]">
        <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full" style={g}>{Icons.plus(t.icon)}</span>
        <span className="flex h-[40px] flex-1 items-center justify-between rounded-full pl-[15px] pr-[3px] text-[17px]" style={{ ...g, color: t.dark || t.wallpaper ? 'rgb(235 235 245 / 0.6)' : t.sub }}>
          iMessage
          <WaveButton />
        </span>
      </div>
    </div>
  )
}

/** The blue round audio-message button at the end of the text field. */
export const WaveButton = () => (
  <span className="flex h-[34px] w-[34px] items-center justify-center rounded-full" style={{ background: 'linear-gradient(160deg,#3aa8ff,#0a7cf0)', boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.35)' }}>
    <svg width="18" height="16" viewBox="0 0 18 16" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round"><path d="M1.5 6.5v3M5 4v8M9 1.5v13M12.5 4.5v7M16 6.5v3" /></svg>
  </span>
)

/** The chat background: the phone owner's wallpaper, if any. */
export function Wallpaper({ url }: { url?: string }) {
  if (!url) return null
  return <div aria-hidden className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${url})` }} />
}

export const DEVICES = { pro: { w: 393, h: 852 }, max: { w: 430, h: 932 } }

const HEADER_SPACE = 142
const COMPOSER_SPACE = 88

/**
 * Messages that pass under the header or the composer go blurry, more the further in they are.
 * On screen the header and composer do that with backdrop-filter. Snapshots can't draw backdrop-filter,
 * so only while one is taken the column is drawn again in thin clipped bands, each with a stronger CSS blur
 * (drawing those copies all the time made long chats with photos slow on iPhone).
 */
const TOP_BANDS = [[0, 72, 9], [72, 100, 6], [100, 120, 3.5], [120, 134, 1.5]] as const
const BOTTOM_BANDS = [[96, 84, 1.5], [84, 70, 3.5], [70, 50, 6], [50, 0, 9]] as const // distances from the bottom
function BlurredColumn({ top, h, inner, children }: { top: number; h: number; inner: React.RefObject<HTMLDivElement | null>; children: ReactNode }) {
  const snap = useSnapping()
  const sharpTop = snap ? TOP_BANDS[TOP_BANDS.length - 1][1] : 0
  const sharpBottom = snap ? h - BOTTOM_BANDS[0][0] : h
  const band = (y0: number, y1: number, blur: number) => (
    <div key={`${y0}-${blur}`} aria-hidden data-clip className="pointer-events-none absolute inset-x-0 overflow-hidden" style={{ top: y0, height: y1 - y0 }}>
      <div className="absolute inset-x-0 px-[18px]" style={{ top: top - y0, filter: `blur(${blur}px)` }}>{children}</div>
    </div>
  )
  return (
    <>
      <div data-clip className="absolute inset-x-0 overflow-hidden" style={{ top: sharpTop, height: sharpBottom - sharpTop }}>
        <div ref={inner} className="absolute inset-x-0 px-[18px]" style={{ top: top - sharpTop }}>{children}</div>
      </div>
      {snap && TOP_BANDS.map(([a, b, blur]) => band(a, b, blur))}
      {snap && BOTTOM_BANDS.map(([a, b, blur]) => band(h - a, h - b, blur))}
    </>
  )
}

/** A complete phone screen (393×852, or 430×932 for Pro Max), for preview / export. */
export function PhoneFrame({ chat, chars, t, wallpaperUrl, children }: {
  chat: Chat; chars: Map<string, Character>; t: Theme; wallpaperUrl?: string; children: ReactNode
}) {
  const { w: W, h: H } = useShaped(DEVICES[chat.screen.device ?? 'pro'])
  // A short chat starts under the header; a long one shows its newest messages (or the part scrolled to) and runs under the header.
  const snapping = useSnapping()
  const { inner, top, handlers, dragStyle } = useChatColumn(chat, HEADER_SPACE, H - COMPOSER_SPACE)
  return (
    <div data-imessage-export={snapping || undefined} className="relative overflow-hidden" {...handlers} style={{ width: W, height: H, background: t.bg, fontFamily: 'var(--font-sans)', color: t.text, ...dragStyle }}>
      <Wallpaper url={wallpaperUrl} />
      <BlurredColumn top={top} h={H} inner={inner}>{children}</BlurredColumn>
      <ChatHeader chat={chat} chars={chars} t={t} topInset={<StatusBar s={chat.screen} color={t.text} />} />
      <StaticComposer t={t} />
      {/* home indicator */}
      <div className="absolute bottom-[8px] left-1/2 z-20 h-[5px] w-[139px] -translate-x-1/2 rounded-full" style={{ background: t.text }} />
    </div>
  )
}
