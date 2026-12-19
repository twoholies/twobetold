import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Character, type Message } from '../../db/schema'
import Avatar from '../../ui/Avatar'
import { useAsset, useAssetUrl } from '../../lib/useAssetUrl'
import type { Theme } from './theme'
import { glassStyle } from './glass'
import { bubblePath, TAIL_DROP } from './shape'

/* ---------- helpers ---------- */

/** Small deterministic PRNG so a message always draws the same waveform / map. */
export function seeded(key: string) {
  let a = [...key].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function formatDuration(sec = 0) {
  const s = Math.max(0, Math.round(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const PlayTriangle = ({ color, size = 10 }: { color: string; size?: number }) => (
  <svg width={size} height={size * 1.15} viewBox="0 0 10 11.5"><path d="M1 1.2v9.1c0 .8.9 1.3 1.6.9l7.2-4.5c.6-.4.6-1.4 0-1.8L2.6.3C1.9-.1 1 .4 1 1.2z" fill={color} /></svg>
)

/* ---------- photos ---------- */

function fitPhoto(ratio: number, maxW: number, maxH: number, minW = 110) {
  let w = maxW
  let h = w / ratio
  if (h > maxH) { h = maxH; w = h * ratio }
  if (w < minW) w = minW
  return { w: Math.round(w), h: Math.round(h) }
}

const ExpandIcon = (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 1h4v4M11 1 7 5M5 11H1V7M1 11l4-4" />
  </svg>
)

/** One photo, cut to the bubble shape (tail included). */
export function SinglePhoto({ assetId, mine, tail }: { assetId: string; mine: boolean; tail: boolean }) {
  const a = useAsset(assetId)
  const { w, h } = fitPhoto(a ? a.width / a.height : 0.8, 236, 300)
  const d = bubblePath(w, h, { tail, mine })
  return (
    <div className="relative" style={{ width: w, height: h, marginBottom: tail ? TAIL_DROP - 2 : 0 }}>
      <div data-photo-pending={!a || undefined} className="absolute left-0 top-0 bg-black/10" style={{ width: w, height: h + TAIL_DROP, clipPath: `path('${d}')` }}>
        {a && <img src={a.url} alt="" draggable={false} className="h-full w-full object-cover" />}
      </div>
      <span
        className="absolute bottom-[9px] flex h-[26px] w-[26px] -translate-x-1/2 items-center justify-center rounded-full"
        style={{ left: '62%', background: 'rgb(60 60 60 / 0.45)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
      >
        {ExpandIcon}
      </span>
    </div>
  )
}

function StackCard({ assetId, top, left, w, h }: { assetId: string; top: number; left: number; w: number; h: number }) {
  const a = useAsset(assetId)
  return (
    <div
      className="absolute overflow-hidden rounded-[16px] bg-black/10"
      data-stack-card
      data-photo-pending={!a || undefined}
      style={{ top, left, width: w, height: h, boxShadow: '0 3px 14px rgb(0 0 0 / 0.22)' }}
    >
      {a && <img src={a.url} alt="" draggable={false} className="h-full w-full object-cover" />}
    </div>
  )
}

/** Several photos sent together: a zig-zag stack, like iOS 18+. */
export function PhotoStack({ assetIds, mine }: { assetIds: string[]; mine: boolean }) {
  const assets = useLiveQuery(() => db.assets.bulkGet(assetIds), [assetIds.join()])
  const ratios = assetIds.map((_, i) => { const a = assets?.[i]; return a ? a.width / a.height : 0.78 })
  const W = 172
  const SHIFT = 56
  let y = 0
  const cards = assetIds.map((id, i) => {
    const h = Math.max(W, Math.min(232, W / (ratios[i] || 0.78)))
    const awayFromEdge = i % 2 === 0
    const left = mine ? (awayFromEdge ? 0 : SHIFT) : awayFromEdge ? SHIFT : 0
    const card = { id, top: y, left, h }
    y += h * 0.8
    return card
  })
  const last = cards.at(-1)
  const height = last ? last.top + last.h : 0
  return (
    <div data-photo-pending={!assets || undefined} className="relative" style={{ width: W + SHIFT, height }}>
      {cards.map((c) => <StackCard key={c.id + c.top} assetId={c.id} top={c.top} left={c.left} w={W} h={c.h} />)}
    </div>
  )
}

function DeckCard({ assetId, style, dim }: { assetId: string; style: React.CSSProperties; dim?: number }) {
  const a = useAsset(assetId)
  return (
    <div data-photo-pending={!a || undefined} className="absolute overflow-hidden rounded-[18px] bg-[#2a2a2a]" style={style}>
      {a && <img src={a.url} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" style={{ maxWidth: 'none' }} />}
      {!!dim && <div className="absolute inset-0 bg-black" style={{ opacity: dim }} />}
    </div>
  )
}

const DECK_W = 214
const PEEK = 6 // how much each card behind shows
const DEPTH = 3 // cards visible behind, each side

/** 4+ photos sent together: a deck you swipe through, with "N Photos" above it (iOS 18+). */
export function PhotoDeck({ assetIds, mine, t, index, onIndex }: { assetIds: string[]; mine: boolean; t: Theme; index: number; onIndex?: (i: number) => void }) {
  const n = assetIds.length
  const [local, setLocal] = useState(Math.min(Math.max(0, index), n - 1))
  useEffect(() => { setLocal(Math.min(Math.max(0, index), n - 1)) }, [index, n])
  const [dx, setDx] = useState(0)
  const drag = useRef<{ x: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const top = useAsset(assetIds[local])
  const { w, h } = fitPhoto(top ? top.width / top.height : 0.78, DECK_W, 280, DECK_W)
  const before = Math.min(DEPTH, local)
  const after = Math.min(DEPTH, n - 1 - local)
  const left = before * PEEK
  const go = (i: number) => {
    const v = Math.min(Math.max(0, i), n - 1)
    setLocal(v)
    if (v !== local) onIndex?.(v)
  }
  const handlers = onIndex
    ? {
        onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
          e.stopPropagation()
          drag.current = { x: e.clientX, moved: false }
          e.currentTarget.setPointerCapture(e.pointerId)
        },
        onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
          const d = drag.current
          if (!d) return
          const k = e.currentTarget.getBoundingClientRect().width / e.currentTarget.offsetWidth || 1
          const v = (e.clientX - d.x) / k
          if (Math.abs(v) > 6) d.moved = true
          setDx(v)
        },
        onPointerUp: () => {
          const d = drag.current
          drag.current = null
          if (d?.moved) {
            suppressClick.current = true
            if (dx < -40) go(local + 1)
            else if (dx > 40) go(local - 1)
          }
          setDx(0)
        },
        onPointerCancel: () => { drag.current = null; setDx(0) },
        onClickCapture: (e: React.MouseEvent) => {
          if (suppressClick.current) { e.stopPropagation(); suppressClick.current = false }
        },
      }
    : {}
  const behind = (k: number, side: -1 | 1) => {
    const inset = k * 6
    return {
      left: left + side * k * PEEK, top: inset, width: w, height: h - inset * 2,
      zIndex: DEPTH - k,
    }
  }
  return (
    <div className={mine ? 'flex flex-col items-end' : 'flex flex-col items-start'}>
      <div className="mb-[6px] flex items-center gap-[4px] px-[4px] text-[11.5px] font-semibold" style={{ color: t.wallpaper ? '#fff' : t.sub }}>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor"><rect width="4.3" height="4.3" rx="1" /><rect x="5.7" width="4.3" height="4.3" rx="1" /><rect y="5.7" width="4.3" height="4.3" rx="1" /><rect x="5.7" y="5.7" width="4.3" height="4.3" rx="1" /></svg>
        {n} Photos
      </div>
      <div className="relative select-none" style={{ width: w + (before + after) * PEEK, height: h, touchAction: onIndex ? 'pan-y' : undefined }} {...handlers}>
        {Array.from({ length: before }, (_, j) => before - j).map((k) => (
          <DeckCard key={`b${k}`} assetId={assetIds[local - k]} dim={0.15 + k * 0.08} style={behind(k, -1)} />
        ))}
        {Array.from({ length: after }, (_, j) => after - j).map((k) => (
          <DeckCard key={`a${k}`} assetId={assetIds[local + k]} dim={0.15 + k * 0.08} style={behind(k, 1)} />
        ))}
        <DeckCard
          key={`top${local}`}
          assetId={assetIds[local]}
          style={{
            left, top: 0, width: w, height: h, zIndex: DEPTH + 1,
            transform: dx ? `translateX(${dx}px) rotate(${dx / 40}deg)` : undefined,
            transition: drag.current ? 'none' : 'transform 0.25s ease-out',
          }}
        />
      </div>
    </div>
  )
}

/** The round "save" button iOS shows next to received photos. */
export function SaveButton({ t }: { t: Theme }) {
  return (
    <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full" style={glassStyle(t)}>
      <svg width="14" height="15" viewBox="0 0 14 15" fill="none" stroke={t.dark ? '#64a8ff' : '#0a84ff'} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 1.5v8M3.8 6.6 7 9.8l3.2-3.2M1.5 10.5v1.6c0 .8.6 1.4 1.4 1.4h8.2c.8 0 1.4-.6 1.4-1.4v-1.6" />
      </svg>
    </span>
  )
}

/* ---------- voice / file / music ---------- */

export function VoiceContent({ m, mine, t }: { m: Message; mine: boolean; t: Theme }) {
  const rnd = seeded(m.id)
  const bars = Array.from({ length: 30 }, (_, i) => {
    const env = Math.sin((i / 29) * Math.PI) * 0.75 + 0.25
    return Math.max(3, Math.round((0.25 + rnd() * 0.75) * env * 24))
  })
  const fg = mine ? '#ffffff' : t.dark ? '#ffffff' : '#000000'
  return (
    <span className="flex h-[36px] items-center gap-[10px] pr-[2px]">
      <span className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full" style={{ background: mine ? '#ffffff' : t.dark ? '#6c6c70' : '#8e8e93' }}>
        <span className="ml-[2px]"><PlayTriangle color={mine ? t.sent : '#ffffff'} /></span>
      </span>
      <span className="flex items-center gap-[2px]">
        {bars.map((b, i) => (
          <span key={i} className="w-[2.5px] rounded-full" style={{ height: b, background: fg, opacity: mine ? 0.95 : 0.55 }} />
        ))}
      </span>
      <span className="ml-auto pl-[14px] text-[13px] tabular-nums" style={{ color: mine ? t.sentSub : t.recvSub }}>
        {formatDuration(m.voiceDuration)}
      </span>
    </span>
  )
}

export function FileContent({ m, mine, t }: { m: Message; mine: boolean; t: Theme }) {
  const audio = /\.(caf|m4a|mp3|wav|aac)$/i.test(m.file?.name ?? '')
  return (
    <span className="flex min-w-[200px] items-center gap-[12px] py-[6px] pr-[18px]">
      <svg width="38" height="48" viewBox="0 0 38 48" className="shrink-0">
        <path d="M3 1h22l12 12v31a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3z" transform="translate(.5 .5)" fill="#fff" stroke="rgb(0 0 0 / 0.14)" />
        <path d="M25.5 1.5v9a3 3 0 0 0 3 3h9" fill="#f2f2f4" stroke="rgb(0 0 0 / 0.14)" />
        {audio ? (
          <path d="M13 23h4l5-4.5v13L17 27h-4zM24.5 21.5a5 5 0 0 1 0 7" fill="none" stroke="#a6a6ab" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
        ) : (
          <path d="M11 22h16M11 27h16M11 32h10" stroke="#c4c4c8" strokeWidth="1.6" strokeLinecap="round" />
        )}
      </svg>
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-semibold leading-[19px]">{m.file?.name || 'File'}</span>
        <span className="block truncate text-[13px] leading-[17px]" style={{ color: mine ? t.sentSub : t.recvSub }}>{m.file?.detail}</span>
      </span>
    </span>
  )
}

export function MusicCard({ m, t }: { m: Message; t: Theme }) {
  const art = useAssetUrl(m.music?.artAssetId)
  return (
    <span className="flex w-[228px] items-center gap-[10px] p-[8px] pr-[10px]" style={{ color: t.cardText }}>
      <span className="h-[58px] w-[58px] shrink-0 overflow-hidden rounded-[7px]" style={{ background: 'linear-gradient(135deg,#fa5c74,#b538e8)' }}>
        {art && <img src={art} alt="" draggable={false} className="h-full w-full object-cover" />}
      </span>
      <span className="min-w-0 flex-1 leading-[17px]">
        <span className="block truncate text-[14.5px] font-semibold">{m.music?.title || 'Song'}</span>
        <span className="block truncate text-[13px]" style={{ color: t.cardSub }}>{m.music?.artist}</span>
        <span className="mt-[2px] flex items-center gap-[3px] text-[11.5px]" style={{ color: t.cardSub }}>
          <svg width="9" height="10" viewBox="0 0 9 10" fill="currentColor"><path d="M8.5.3v6.8a1.7 1.7 0 1 1-1-1.5V2.4L3.5 3.3v4.6a1.7 1.7 0 1 1-1-1.5V1.4z" /></svg>
          Music
        </span>
      </span>
      <span className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full bg-[#fa2d48]">
        <span className="ml-[2px]"><PlayTriangle color="#fff" size={11} /></span>
      </span>
    </span>
  )
}

/* ---------- location ---------- */

const STREETS = ['MAIN ST', 'OAK AVE', 'PARK RD', 'HILL ST', 'RIVER RD', 'ELM ST', '5TH AVE', 'LAKE DR']

/** A made-up street map (no map service), the same for a given message every time. */
export function FakeMap({ seed, w, h, t }: { seed: string; w: number; h: number; t: Theme }) {
  const rnd = seeded(seed)
  const c = t.map
  const lines: ReactNode[] = []
  const majors: ReactNode[] = []
  let k = 0
  for (const axis of ['x', 'y'] as const) {
    const len = axis === 'x' ? w : h
    const other = axis === 'x' ? h : w
    let p = rnd() * 16
    let n = 0
    while (p < len + 10) {
      const a = p + (rnd() - 0.5) * 10
      const b = p + (rnd() - 0.5) * 10
      const major = n % 4 === 2
      const d = axis === 'x' ? `M${a} -4L${b} ${other + 4}` : `M-4 ${a}L${other + 4} ${b}`
      if (major) {
        majors.push(<path key={k++} d={d} stroke={t.dark ? '#2a374a' : '#e2ddd3'} strokeWidth={5.5} />)
        majors.push(<path key={k++} d={d} stroke={c.road} strokeWidth={3.6} />)
      } else {
        lines.push(<path key={k++} d={d} stroke={c.minor} strokeWidth={rnd() > 0.5 ? 1.6 : 1.1} />)
      }
      p += 10 + rnd() * 18
      n++
    }
  }
  const wy = h * (0.2 + rnd() * 0.6)
  const water = `M${-10} ${wy} C ${w * 0.3} ${wy + (rnd() - 0.5) * 80}, ${w * 0.6} ${wy + (rnd() - 0.5) * 80}, ${w + 10} ${wy + (rnd() - 0.5) * 60}`
  const label = (i: number) => STREETS[Math.floor(rnd() * STREETS.length + i) % STREETS.length]
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="block" aria-hidden>
      <rect width={w} height={h} fill={c.bg} />
      <g fill="none" strokeLinecap="round">
        {lines}
        <path d={water} stroke={c.water} strokeWidth={4} />
        {majors}
      </g>
      <g fill={c.label} fontSize="6.5" fontWeight="600" fontFamily="var(--font-sans)" letterSpacing="0.3">
        <text x={w * 0.62} y={h * 0.62}>{label(0)}</text>
        <text x={w * 0.08} y={h * 0.86} transform={`rotate(-8 ${w * 0.08} ${h * 0.86})`}>{label(3)}</text>
      </g>
    </svg>
  )
}

export function LocationCard({ m, sender, mine, tail, t }: { m: Message; sender?: Character; mine: boolean; tail: boolean; t: Theme }) {
  const live = m.location?.mode !== 'pin'
  const W = 240
  const H = live ? 196 : 228
  return (
    <div className="relative" style={{ width: W, height: H, marginBottom: tail ? TAIL_DROP - 2 : 0 }}>
      <div className="absolute left-0 top-0" style={{ width: W, height: H + TAIL_DROP, clipPath: `path('${bubblePath(W, H, { tail, mine })}')` }}>
        <FakeMap seed={m.id} w={W} h={H + TAIL_DROP} t={t} />
        {live ? (
          <>
            <span className="absolute left-[10px] top-[10px] flex items-center gap-[4px] rounded-full bg-[#ff9f0a] px-[8px] py-[3px] text-[12.5px] font-semibold text-white">
              <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round"><circle cx="5.5" cy="5.5" r="4.6" /><path d="M5.5 3v2.6l1.7 1" /></svg>
              {m.location?.badge || '1 hr'}
            </span>
            <span className="absolute left-1/2 top-1/2 h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#0a84ff] shadow-[0_1px_6px_rgb(0_0_0/0.35)]" />
          </>
        ) : (
          <>
            <span className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_2px_8px_rgb(0_0_0/0.35)]">
              <Avatar assetId={sender?.avatarAssetId} name={sender?.contactName || sender?.name || '?'} size={34} />
            </span>
            <span className="absolute inset-x-[10px] bottom-[10px] flex h-[40px] items-center justify-center gap-[6px] rounded-full bg-[#0a84ff] text-[15px] font-semibold text-white shadow-[0_2px_10px_rgb(0_0_0/0.2)]">
              <svg width="11" height="16" viewBox="0 0 11 16" fill="#fff"><circle cx="6.4" cy="1.9" r="1.7" /><path d="M5 4.3c.8-.3 1.7-.2 2.3.4l1.5 1.7 1.6.6a.8.8 0 0 1-.5 1.5l-1.9-.7-.9-1-.6 2.7 1.8 1.9.8 3.6a.85.85 0 0 1-1.7.4l-.7-3.2-1.7-1.6-.8 2.7-2.4 2.2a.85.85 0 0 1-1.2-1.2l2.1-2 1.2-5.2-1 .5-.6 2a.8.8 0 0 1-1.6-.5l.8-2.4z" /></svg>
              {m.location?.badge || '5 min'}
            </span>
          </>
        )}
      </div>
    </div>
  )
}

/* ---------- system notices ---------- */

export const SystemIcons = {
  location: (c: string) => (
    <svg width="10" height="10" viewBox="0 0 10 10" fill={c}><path d="M9.6.4.9 4.2c-.5.2-.4.9.1 1l3.6.6.6 3.6c.1.5.8.6 1 .1L9.6.4z" /></svg>
  ),
  moon: (c: string) => (
    <svg width="10" height="10" viewBox="0 0 10 10" fill={c}><path d="M6.2.3A4.9 4.9 0 1 0 9.7 7 4.2 4.2 0 0 1 6.2.3z" /></svg>
  ),
}
