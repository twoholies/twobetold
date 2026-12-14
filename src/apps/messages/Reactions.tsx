import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Message } from '../../db/schema'
import { useAsset } from '../../lib/useAssetUrl'
import type { Theme } from './theme'

/* ---------- tapbacks ---------- */

/** The classic tapbacks; anything else stored in `emoji` is shown as the emoji itself. */
export const TAPBACKS = ['love', 'like', 'dislike', 'laugh', 'emphasize', 'question'] as const
export type Tapback = (typeof TAPBACKS)[number]
export const isTapback = (e: string): e is Tapback => (TAPBACKS as readonly string[]).includes(e)

const THUMB = 'M4.6 8.2h-2c-.6 0-1 .4-1 1v6.3c0 .6.4 1 1 1h2zm1.4 8.1 1.6.6c.6.2 1.2.3 1.8.3h4.4c1 0 1.8-.6 2-1.6l1.1-5.1c.3-1.2-.7-2.3-1.9-2.3h-3.6l.6-3c.2-1.1-.5-2.2-1.6-2.4-.4-.1-.8.2-.9.6L7.3 7.9 6 9.2z'

export function TapbackGlyph({ kind, color, size = 16 }: { kind: string; color: string; size?: number }) {
  switch (kind) {
    case 'love':
      return <svg width={size} height={size} viewBox="0 0 18 18" fill={color}><path d="M9 16.3S1.3 11.6 1.3 6.2A4.1 4.1 0 0 1 9 4.1a4.1 4.1 0 0 1 7.7 2.1c0 5.4-7.7 10.1-7.7 10.1z" /></svg>
    case 'like':
      return <svg width={size} height={size} viewBox="0 0 18 18" fill={color}><path d={THUMB} /></svg>
    case 'dislike':
      return <svg width={size} height={size} viewBox="0 0 18 18" fill={color} style={{ transform: 'rotate(180deg) scaleX(-1)' }}><path d={THUMB} /></svg>
    case 'laugh':
      return (
        <span className="flex flex-col items-center font-black leading-[7px] tracking-[-0.02em]" style={{ color, fontSize: size * 0.48 }}>
          <span>HA</span><span>HA</span>
        </span>
      )
    case 'emphasize':
      return <span className="font-black leading-none tracking-[-0.12em]" style={{ color, fontSize: size * 1.05 }}>!!</span>
    case 'question':
      return <span className="font-black leading-none" style={{ color, fontSize: size * 1.1 }}>?</span>
    default:
      return <span className="leading-none" style={{ fontSize: size * 1.05 }}>{kind}</span>
  }
}

/** The little reaction bubbles on the top corner of a message. */
export function TapbackBadges({ m, povId, mine, t }: { m: Message; povId: string; mine: boolean; t: Theme }) {
  const list = m.reactions.slice(-3)
  if (!list.length) return null
  // a message I sent gets its badges on the top-left; a received one on the top-right
  const side = mine ? 'left' : 'right'
  return (
    <div className="pointer-events-none absolute top-[-26px] z-[1] flex" style={{ [side]: -17, flexDirection: mine ? 'row' : 'row-reverse' }}>
      {list.map((r, i) => {
        const byMe = r.characterId === povId
        const bg = byMe ? t.sent : t.recvGlass ?? (t.dark ? '#3a3a3c' : '#e9e9eb')
        const glyph = byMe ? '#ffffff' : r.emoji === 'love' ? '#ff2d55' : t.dark ? 'rgb(235 235 245 / 0.65)' : '#8e8e93'
        const last = i === list.length - 1
        const ring = t.wallpaper ? 'none' : `0 0 0 2px ${t.bg}`
        const dotSide = mine ? { right: -2 } : { left: -2 }
        const dotSide2 = mine ? { right: -6 } : { left: -6 }
        return (
          <span
            key={i}
            className="relative flex h-[30px] w-[30px] items-center justify-center rounded-full"
            style={{
              background: bg, boxShadow: ring,
              marginLeft: mine && i ? -12 : 0, marginRight: !mine && i ? -12 : 0,
              backdropFilter: t.recvGlass && !byMe ? 'blur(14px)' : undefined, WebkitBackdropFilter: t.recvGlass && !byMe ? 'blur(14px)' : undefined,
            }}
          >
            <TapbackGlyph kind={r.emoji} color={glyph} />
            {last && (
              <>
                <span className="absolute bottom-[-2px] h-[9px] w-[9px] rounded-full" style={{ ...dotSide, background: bg, boxShadow: ring }} />
                <span className="absolute bottom-[-7px] h-[4px] w-[4px] rounded-full" style={{ ...dotSide2, background: bg }} />
              </>
            )}
          </span>
        )
      })}
    </div>
  )
}

/* ---------- replies ---------- */

/** One-line description of a message, for reply quotes and banners. */
export function describe(m: Message) {
  switch (m.kind) {
    case 'text': return m.text ?? ''
    case 'photo': return (m.assetIds?.length ?? 0) > 1 ? `${m.assetIds!.length} Photos` : 'Photo'
    case 'voice': return 'Audio Message'
    case 'file': return m.file?.name || 'Attachment'
    case 'music': return [m.music?.title, m.music?.artist].filter(Boolean).join(' · ') || 'Music'
    case 'location': return 'Location'
    default: return m.text ?? m.kind
  }
}

function QuoteThumb({ assetId }: { assetId?: string }) {
  const a = useAsset(assetId)
  return <span className="block h-[64px] w-[64px] overflow-hidden rounded-[14px] bg-black/10">{a && <img src={a.url} alt="" className="h-full w-full object-cover opacity-80" />}</span>
}

/** The faded copy of the original message shown above a reply. */
export function ReplyQuote({ orig, t }: { orig: Message; t: Theme }) {
  if (orig.kind === 'photo') return <QuoteThumb assetId={orig.assetIds?.[0]} />
  return (
    <span
      className="line-clamp-3 block rounded-[17px] px-[12px] py-[6px] text-left text-[15px] leading-[19px] [overflow-wrap:anywhere]"
      style={{
        color: t.sub,
        border: `1px solid ${t.dark || t.wallpaper ? 'rgb(255 255 255 / 0.22)' : 'rgb(0 0 0 / 0.14)'}`,
        background: t.wallpaper ? (t.dark ? 'rgb(0 0 0 / 0.18)' : 'rgb(255 255 255 / 0.3)') : undefined,
      }}
    >
      {describe(orig)}
    </span>
  )
}

/**
 * A reply: the quote on the original sender's side, the reply below, and the thin
 * thread line between them.
 */
export function Threaded({ quote, quoteRight, replyRight, indent = 0, t, children }: {
  quote: ReactNode; quoteRight: boolean; replyRight: boolean; indent?: number; t: Theme; children: (ref: React.RefObject<HTMLDivElement | null>) => ReactNode
}) {
  const box = useRef<HTMLDivElement>(null)
  const q = useRef<HTMLDivElement>(null)
  const r = useRef<HTMLDivElement>(null)
  const [d, setD] = useState('')
  useLayoutEffect(() => {
    const calc = () => {
      const qa = q.current, ra = r.current
      if (!qa || !ra) return
      // offset* values ignore the preview's scale transform
      const sx = quoteRight ? qa.offsetLeft + qa.offsetWidth - 20 : qa.offsetLeft + 20
      const sy = qa.offsetTop + qa.offsetHeight
      const tx = quoteRight === replyRight ? sx : replyRight ? ra.offsetLeft + 20 : ra.offsetLeft + ra.offsetWidth - 20
      const ty = ra.offsetTop
      if (Math.abs(sx - tx) < 1) return setD(`M${sx} ${sy}V${ty}`)
      const my = (sy + ty) / 2
      const k = Math.min(7, Math.abs(tx - sx) / 2, (ty - sy) / 2)
      const dir = tx > sx ? 1 : -1
      setD(`M${sx} ${sy}V${my - k}Q${sx} ${my} ${sx + dir * k} ${my}H${tx - dir * k}Q${tx} ${my} ${tx} ${my + k}V${ty}`)
    }
    calc()
    const ro = new ResizeObserver(calc)
    if (box.current) ro.observe(box.current)
    return () => ro.disconnect()
  }, [quoteRight, replyRight])
  return (
    <div ref={box} className="relative">
      <svg aria-hidden className="pointer-events-none absolute left-0 top-0 h-full w-full overflow-visible">
        {d && <path d={d} fill="none" stroke={t.dark || t.wallpaper ? 'rgb(255 255 255 / 0.3)' : 'rgb(0 0 0 / 0.18)'} strokeWidth="1.5" />}
      </svg>
      <div className={`flex ${quoteRight ? 'justify-end' : 'justify-start'} pb-[14px]`} style={{ paddingLeft: quoteRight ? 0 : indent }}>
        <div ref={q} className="max-w-[70%]">{quote}</div>
      </div>
      {children(r)}
    </div>
  )
}
