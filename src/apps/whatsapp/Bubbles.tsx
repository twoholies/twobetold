import type { CSSProperties, ReactNode } from 'react'
import { useAsset, useAssetUrl } from '../../lib/useAssetUrl'
import type { Chat, Message } from '../../db/schema'
import { clock, dayLabel, doodleUrl, previewOf, sameDay, WaAvatar, type WaPeople } from './common'
import { Ticks, W } from './icons'
import { nameColor, waTheme, type WaTheme } from './theme'

/** The chat's own light / dark choice (Chat theme), else the app's. */
export const chatTheme = (chat: Chat | undefined, app: WaTheme) =>
  chat?.wa?.theme === 'light' ? waTheme(false) : chat?.wa?.theme === 'dark' ? waTheme(true) : app

export function useWallpaper(chat: Chat | undefined, t: WaTheme): CSSProperties {
  const w = chat?.wa?.wallpaper ?? 'doodle'
  const isAsset = w !== 'doodle' && w !== 'none' && !w.startsWith('#')
  const url = useAssetUrl(isAsset ? w : undefined)
  if (isAsset) return { backgroundColor: t.wall, backgroundImage: url ? `url(${url})` : undefined, backgroundSize: 'cover', backgroundPosition: 'center' }
  if (w === 'none') return { backgroundColor: t.dark ? '#000' : '#fff' }
  const color = w.startsWith('#') ? w : t.wall
  const doodle = w === 'doodle' || chat?.wa?.doodle
  return { backgroundColor: color, backgroundImage: doodle ? doodleUrl(t.doodle) : undefined, backgroundSize: '260px 260px' }
}

/** Each message's time: its own, else the one before it (dialogue imports have none). */
export function timesOf(msgs: Message[], start: number) {
  let cur = start
  return msgs.map((m) => (cur = m.at ?? cur))
}

function Photo({ id, w }: { id: string; w: number }) {
  const a = useAsset(id)
  const ratio = a ? a.width / a.height : 0.8
  return (
    <div className="overflow-hidden rounded-[13px] bg-black/10" style={{ width: w, height: Math.min(w * 1.3, w / Math.max(ratio, 0.55)) }}>
      {a && <img src={a.url} alt="" className="h-full w-full object-cover" style={{ maxWidth: 'none' }} draggable={false} />}
    </div>
  )
}

function Sticker({ id }: { id: string }) {
  const a = useAsset(id)
  return <div className="h-[150px] w-[150px]">{a && <img src={a.url} alt="" className="h-full w-full object-contain" draggable={false} />}</div>
}

const fmtDur = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
const rnd = (seed: string) => { let h = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 9); return () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296) }

/** Voice note waveform (made up from the message id, so it stays the same). */
function Wave({ seed, c }: { seed: string; c: string }) {
  const r = rnd(seed)
  return (
    <svg width="100%" height="24" viewBox="0 0 160 24" preserveAspectRatio="none">
      <circle cx="4" cy="12" r="4.5" fill={c} />
      {Array.from({ length: 36 }, (_, i) => { const hh = 3 + r() * 17; return <rect key={i} x={12 + i * 4.1} y={12 - hh / 2} width="2.2" height={hh} rx="1.1" fill={c} opacity={0.75} /> })}
    </svg>
  )
}

/** A drawn street map with a red pin (no map service needed, and it saves into images). */
function FakeMap({ seed, dark }: { seed: string; dark: boolean }) {
  const r = rnd(seed)
  const land = dark ? '#2b2f33' : '#f2efe6'
  const road = dark ? '#4a5056' : '#ffffff'
  const lines: React.ReactNode[] = []
  for (let i = 0; i < 9; i++) { const y = 10 + i * 18 + r() * 8; lines.push(<path key={'h' + i} d={`M-10 ${y} L310 ${y + (r() - 0.5) * 14}`} stroke={road} strokeWidth={i % 3 === 0 ? 7 : 4} />) }
  for (let i = 0; i < 9; i++) { const x = 15 + i * 34 + r() * 12; lines.push(<path key={'v' + i} d={`M${x} -10 L${x + (r() - 0.5) * 24} 190`} stroke={road} strokeWidth={i % 4 === 0 ? 7 : 4} />) }
  return (
    <svg viewBox="0 0 300 175" className="block h-auto w-full">
      <rect width="300" height="175" fill={land} />
      <path d={`M${60 + r() * 60} -5 C ${120 + r() * 40} 60, ${170 + r() * 30} 90, ${220 + r() * 40} 180`} stroke={dark ? '#3c5a73' : '#a9d3f2'} strokeWidth="4" fill="none" />
      {lines}
      <rect x={30 + r() * 200} y={20 + r() * 110} width="26" height="18" rx="3" fill={dark ? '#355240' : '#cfe8c9'} />
      <g transform="translate(150 70)"><ellipse cx="0" cy="26" rx="5" ry="2" fill="rgb(0 0 0 / 0.25)" /><path d="M0 26V8" stroke="#8a8a8a" strokeWidth="2" /><circle cx="0" cy="4" r="8" fill="#e53935" /><circle cx="-2.5" cy="1.5" r="2.5" fill="#ff8a80" /></g>
    </svg>
  )
}

/** The little curl at the bottom corner of the last bubble in a run (WhatsApp for iOS). */
function Tail({ mine, color }: { mine: boolean; color: string }) {
  return (
    <svg width="11" height="14" viewBox="0 0 11 14" className="absolute bottom-0" style={mine ? { right: -5 } : { left: -5, transform: 'scaleX(-1)' }}>
      <path d="M0 0v14h11C6 13 2 9 0 0z" fill={color} />
    </svg>
  )
}

export function DateChip({ t, children }: { t: WaTheme; children: ReactNode }) {
  return (
    <div className="flex justify-center py-[8px]">
      <span className="rounded-full px-[14px] py-[4px] text-[13px] font-semibold" style={{ background: t.pill, color: t.dark ? '#e9edef' : '#111b21', boxShadow: '0 1px 1px rgb(0 0 0 / 0.06)' }}>{children}</span>
    </div>
  )
}

export function E2ENote({ t }: { t: WaTheme }) {
  return (
    <div className="flex justify-center px-[28px] py-[6px]">
      <div className="rounded-[10px] px-[12px] py-[6px] text-center text-[12.5px] leading-[17px]" style={{ background: t.dark ? '#1d282f' : '#fff5c4', color: t.dark ? '#ffd279' : '#54656f' }}>
        <span className="mr-[3px] inline-block align-[-2px]"><W.lock c={t.dark ? '#ffd279' : '#54656f'} s={12} w={2.2} /></span>
        Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them. <b className="font-semibold">Learn more</b>
      </div>
    </div>
  )
}

type Props = {
  chat: Chat
  msgs: Message[]
  me: string
  people: WaPeople
  t: WaTheme
  width: number
  query?: string
  hold?: (m: Message) => object
  onQuote?: (id: string) => void
}

/** The message list of a WhatsApp chat (used live and in the saved image). */
export function MessageList({ chat, msgs, me, people, t, width, query, hold, onQuote }: Props) {
  const times = timesOf(msgs, chat.createdAt)
  const maxW = Math.round(width * 0.8)
  const q = query?.trim().toLowerCase()
  const mark = (text: string) => {
    if (!q) return text
    const i = text.toLowerCase().indexOf(q)
    if (i < 0) return text
    return <>{text.slice(0, i)}<mark className="rounded-[3px] bg-[#ffd279] text-black">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>
  }
  return (
    <>
      {msgs.map((m, i) => {
        const prev = msgs[i - 1]
        const next = msgs[i + 1]
        const at = times[i]
        const newDay = !prev || !sameDay(times[i - 1], at)
        const mine = m.senderId === me
        if (m.kind === 'system' || m.kind === 'timestamp') {
          return <div key={m.id}>{newDay && <DateChip t={t}>{dayLabel(at)}</DateChip>}<DateChip t={t}>{(m.text ?? '').replace('{who}', mine ? 'You' : people.user(m.senderId).name)}</DateChip></div>
        }
        const contNext = next && next.senderId === m.senderId && next.kind !== 'system' && next.kind !== 'timestamp' && sameDay(times[i + 1], at)
        const firstOfRun = !prev || prev.senderId !== m.senderId || newDay || prev.kind === 'system' || prev.kind === 'timestamp'
        const bg = mine ? t.outBg : t.inBg
        const quoted = m.replyToId ? msgs.find((x) => x.id === m.replyToId) : undefined
        const showName = chat.isGroup && !mine && firstOfRun
        const photo = m.kind === 'photo' && m.assetIds?.length
        const reacts = [...new Set(m.reactions.map((r) => r.emoji))]
        const meta = (
          <span className="flex items-center gap-[3px] whitespace-nowrap text-[11px]" style={{ color: photo && !m.text ? '#fff' : t.meta }}>
            {m.starred && <W.star c={photo && !m.text ? '#fff' : t.meta} s={10} fill />}
            {m.edited && <span>Edited</span>}
            {clock(at)}
            {mine && <Ticks status={m.status} c={photo && !m.text ? '#fff' : t.meta} blue={t.tick} s={15} />}
          </span>
        )
        const metaOn = (c: string) => (
          <span className="flex items-center gap-[3px] whitespace-nowrap text-[11px]" style={{ color: c }}>
            {m.starred && <W.star c={c} s={10} fill />}{clock(at)}{mine && <Ticks status={m.status} c={c} blue={t.tick} s={15} />}
          </span>
        )
        const dim = q && !(m.text ?? '').toLowerCase().includes(q)
        return (
          <div key={m.id} data-msg={m.id}>
            {newDay && <DateChip t={t}>{dayLabel(at)}</DateChip>}
            <div className={`flex items-end px-[10px] ${mine ? 'justify-end' : 'justify-start'}`} style={{ marginTop: firstOfRun && !newDay ? 8 : 2, marginBottom: reacts.length ? 14 : 0, opacity: dim ? 0.45 : 1 }}>
              {chat.isGroup && !mine && <span className="mr-[6px] w-[28px] shrink-0">{!contNext && <WaAvatar id={m.senderId} assetId={people.user(m.senderId).avatarAssetId} size={28} />}</span>}
              <div className="relative select-none [-webkit-touch-callout:none]" style={{ maxWidth: maxW }} {...(hold?.(m) ?? {})}>
                {m.kind === 'sticker' && m.assetIds?.length ? (
                  <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    <Sticker id={m.assetIds[0]} />
                    <span className="mt-[2px] rounded-full px-[7px] py-[2px]" style={{ background: t.pill }}>{meta}</span>
                  </div>
                ) : m.kind === 'typing' ? (
                  <div className="flex h-[36px] items-center gap-[4px] rounded-[18px] px-[14px]" style={{ background: bg }}>
                    {[0, 1, 2].map((d) => <span key={d} className="typing-dot h-[7px] w-[7px] rounded-full" style={{ background: t.meta, animationDelay: `${d * 0.18}s` }} />)}
                    {!contNext && <Tail mine={mine} color={bg} />}
                  </div>
                ) : (
                  <div className="relative rounded-[18px]" style={{ background: bg, padding: photo || m.kind === 'location' ? 3 : '6px 9px 7px 10px', color: t.text, boxShadow: t.dark ? undefined : '0 1px 0.5px rgb(11 20 26 / 0.13)' }}>
                    {!contNext && <Tail mine={mine} color={bg} />}
                    {showName && <div className="text-[13.5px] font-semibold" style={{ color: nameColor(m.senderId), padding: photo ? '3px 7px 4px' : '0 0 1px' }}>{people.user(m.senderId).name}</div>}
                    {quoted && (
                      <button type="button" onClick={() => onQuote?.(quoted.id)} className="mb-[4px] flex w-full min-w-[160px] overflow-hidden rounded-[8px] text-left" style={{ background: t.dark ? 'rgb(255 255 255 / 0.07)' : 'rgb(0 0 0 / 0.05)' }}>
                        <span className="w-[4px] shrink-0" style={{ background: quoted.senderId === me ? '#06cf9c' : nameColor(quoted.senderId) }} />
                        <span className="min-w-0 px-[8px] py-[5px]">
                          <span className="block text-[13px] font-semibold" style={{ color: quoted.senderId === me ? '#06cf9c' : nameColor(quoted.senderId) }}>{quoted.senderId === me ? 'You' : people.user(quoted.senderId).name}</span>
                          <span className="line-clamp-2 block text-[13.5px] leading-[17px]" style={{ color: t.dark ? '#c7cbcd' : '#667781' }}>{previewOf(quoted)}</span>
                        </span>
                      </button>
                    )}
                    {m.forwarded && <div className="flex items-center gap-[4px] pb-[1px] text-[13.5px] italic" style={{ color: t.meta, padding: photo ? '3px 7px 2px' : undefined }}><W.forward c={t.meta} s={13} />Forwarded</div>}
                    {photo ? (
                      <div className="relative">
                        <div className="flex flex-col gap-[3px]">{m.assetIds!.map((a) => <Photo key={a} id={a} w={Math.min(250, maxW - 6)} />)}</div>
                        {m.text
                          ? <div className="relative px-[7px] pb-[4px] pt-[5px] text-[16.5px] leading-[21px] [overflow-wrap:anywhere]">{mark(m.text)}<span className="inline-block w-[64px]" /><span className="absolute bottom-[3px] right-[6px]">{meta}</span></div>
                          : <span className="absolute bottom-[7px] right-[9px] rounded-full bg-black/25 px-[5px] py-[1px]">{meta}</span>}
                      </div>
                    ) : m.kind === 'location' ? (
                      <div className="relative overflow-hidden rounded-[15px]" style={{ width: Math.min(maxW - 6, 300) }}>
                        <FakeMap seed={m.id} dark={t.dark} />
                        {m.text && <div className="px-[8px] py-[6px] text-[15px] font-medium">{m.text}</div>}
                        <span className="absolute right-[8px] rounded-full bg-black/30 px-[6px] py-[1px]" style={{ bottom: m.text ? 40 : 6 }}>{metaOn('#fff')}</span>
                      </div>
                    ) : m.kind === 'poll' && m.poll ? (
                      <div style={{ width: Math.min(maxW - 20, 290) }}>
                        <div className="text-[16.5px] font-semibold leading-[21px]">{m.poll.question}</div>
                        <div className="mt-[3px] flex items-center gap-[5px] text-[14px]" style={{ color: t.meta }}><Ticks status="read" c={t.meta} blue={t.meta} s={15} />{m.poll.multi ? 'Select one or more' : 'Select one'}</div>
                        {m.poll.options.map((o, k) => {
                          const v = m.poll!.votes[k] ?? 0
                          const total = Math.max(1, ...m.poll!.votes)
                          return (
                            <div key={k} className="mt-[12px] flex items-start gap-[10px]">
                              <span className="mt-[1px] h-[24px] w-[24px] shrink-0 rounded-full border-[1.8px]" style={{ borderColor: t.meta }} />
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center text-[16.5px]"><span className="flex-1">{o}</span><span className="text-[14px]" style={{ color: t.meta }}>{v}</span></span>
                                <span className="mt-[8px] block h-[8px] overflow-hidden rounded-full" style={{ background: t.dark ? 'rgb(255 255 255 / 0.12)' : 'rgb(0 0 0 / 0.08)' }}><span className="block h-full rounded-full" style={{ width: `${(v / total) * 100}%`, background: t.greenText }} /></span>
                              </span>
                            </div>
                          )
                        })}
                        <div className="mt-[10px] flex justify-end">{meta}</div>
                        <div className="-mx-[9px] -mb-[7px] mt-[6px] border-t py-[10px] text-center text-[16px]" style={{ borderColor: t.line, color: t.meta }}>View votes</div>
                      </div>
                    ) : m.kind === 'contact' ? (
                      <div style={{ width: Math.min(maxW - 20, 280) }}>
                        <div className="flex items-center gap-[12px] pb-[4px] pt-[4px]">
                          <WaAvatar id={m.contactId} assetId={people.user(m.contactId ?? '').avatarAssetId} size={46} />
                          <span className="min-w-0 flex-1 truncate text-[17px] font-semibold">{people.user(m.contactId ?? '').name}</span>
                          <W.chevron c={t.meta} s={16} />
                        </div>
                        <div className="flex justify-end">{meta}</div>
                        <div className="-mx-[9px] -mb-[7px] mt-[4px] border-t py-[10px] text-center text-[16px] font-medium" style={{ borderColor: t.line, color: t.greenText }}>Message</div>
                      </div>
                    ) : m.kind === 'voice' ? (
                      <div className="flex items-center gap-[10px]" style={{ width: Math.min(maxW - 20, 280) }}>
                        <span className="relative"><WaAvatar id={m.senderId} assetId={people.user(m.senderId).avatarAssetId} size={46} /><span className="absolute -bottom-[2px] -right-[4px]"><W.mic c={mine ? t.greenText : '#53bdeb'} s={17} w={2.2} /></span></span>
                        <svg width="20" height="22" viewBox="0 0 20 22" className="shrink-0"><path d="M3 2.5v17l15-8.5z" fill={t.meta} /></svg>
                        <span className="min-w-0 flex-1">
                          <Wave seed={m.id} c={t.meta} />
                          <span className="mt-[4px] flex items-center justify-between text-[12px]" style={{ color: t.meta }}><span>{fmtDur(m.voiceDuration ?? 5)}</span>{meta}</span>
                        </span>
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap text-[16.5px] leading-[21px] [overflow-wrap:anywhere]">
                        {m.kind === 'unsent' ? <i style={{ color: t.meta }}>🚫 This message was deleted</i> : mark(m.text ?? '')}
                        <span className="inline-block" style={{ width: (mine ? 56 : 36) + (m.edited ? 38 : 0) + (m.starred ? 12 : 0) }} />
                        <span className="absolute bottom-[5px] right-[9px]">{meta}</span>
                      </div>
                    )}
                  </div>
                )}
                {reacts.length > 0 && (
                  <span className={`absolute -bottom-[16px] flex items-center gap-[1px] rounded-full px-[5px] py-[1px] text-[14px] ${mine ? 'right-[8px]' : 'left-[8px]'}`}
                    style={{ background: t.dark ? '#242626' : '#fff', border: `1.5px solid ${t.dark ? '#0b1014' : '#f5f1eb'}`, boxShadow: '0 1px 2px rgb(0 0 0 / 0.15)' }}>
                    {reacts.slice(0, 3).map((e) => <span key={e}>{e}</span>)}
                    {m.reactions.length > 1 && <span className="ml-[2px] text-[12px]" style={{ color: t.sub }}>{m.reactions.length}</span>}
                  </span>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </>
  )
}
