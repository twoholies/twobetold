import type { CSSProperties, ReactNode } from 'react'
import { useAsset, useAssetUrl } from '../../lib/useAssetUrl'
import type { Chat, Message } from '../../db/schema'
import { clock, dayLabel, doodleUrl, sameDay, WaAvatar, type WaPeople } from './common'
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
      <span className="rounded-[9px] px-[10px] py-[4px] text-[12.5px] font-medium" style={{ background: t.pill, color: t.dark ? '#d1d7db' : '#54656f', boxShadow: '0 1px 1px rgb(0 0 0 / 0.08)' }}>{children}</span>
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
        const dim = q && !(m.text ?? '').toLowerCase().includes(q)
        return (
          <div key={m.id} data-msg={m.id}>
            {newDay && <DateChip t={t}>{dayLabel(at)}</DateChip>}
            <div className={`flex items-end px-[10px] ${mine ? 'justify-end' : 'justify-start'}`} style={{ marginTop: firstOfRun && !newDay ? 8 : 2, marginBottom: reacts.length ? 14 : 0, opacity: dim ? 0.45 : 1 }}>
              {chat.isGroup && !mine && <span className="mr-[6px] w-[28px] shrink-0">{!contNext && <WaAvatar id={m.senderId} assetId={people.user(m.senderId).avatarAssetId} size={28} />}</span>}
              <div className="relative select-none [-webkit-touch-callout:none]" style={{ maxWidth: maxW }} {...(hold?.(m) ?? {})}>
                {m.kind === 'typing' ? (
                  <div className="flex h-[36px] items-center gap-[4px] rounded-[18px] px-[14px]" style={{ background: bg }}>
                    {[0, 1, 2].map((d) => <span key={d} className="typing-dot h-[7px] w-[7px] rounded-full" style={{ background: t.meta, animationDelay: `${d * 0.18}s` }} />)}
                    {!contNext && <Tail mine={mine} color={bg} />}
                  </div>
                ) : (
                  <div className="relative rounded-[18px]" style={{ background: bg, padding: photo ? 3 : '6px 9px 7px 10px', color: t.text, boxShadow: t.dark ? undefined : '0 1px 0.5px rgb(11 20 26 / 0.13)' }}>
                    {!contNext && <Tail mine={mine} color={bg} />}
                    {showName && <div className="text-[13.5px] font-semibold" style={{ color: nameColor(m.senderId), padding: photo ? '3px 7px 4px' : '0 0 1px' }}>{people.user(m.senderId).name}</div>}
                    {quoted && (
                      <button type="button" onClick={() => onQuote?.(quoted.id)} className="mb-[4px] flex w-full min-w-[160px] overflow-hidden rounded-[8px] text-left" style={{ background: t.dark ? 'rgb(255 255 255 / 0.07)' : 'rgb(0 0 0 / 0.05)' }}>
                        <span className="w-[4px] shrink-0" style={{ background: quoted.senderId === me ? '#06cf9c' : nameColor(quoted.senderId) }} />
                        <span className="min-w-0 px-[8px] py-[5px]">
                          <span className="block text-[13px] font-semibold" style={{ color: quoted.senderId === me ? '#06cf9c' : nameColor(quoted.senderId) }}>{quoted.senderId === me ? 'You' : people.user(quoted.senderId).name}</span>
                          <span className="line-clamp-2 block text-[13.5px] leading-[17px]" style={{ color: t.dark ? '#c7cbcd' : '#667781' }}>{quoted.kind === 'photo' ? '📷 Photo' : quoted.text}</span>
                        </span>
                      </button>
                    )}
                    {photo ? (
                      <div className="relative">
                        <div className="flex flex-col gap-[3px]">{m.assetIds!.map((a) => <Photo key={a} id={a} w={Math.min(250, maxW - 6)} />)}</div>
                        {m.text
                          ? <div className="relative px-[7px] pb-[4px] pt-[5px] text-[16.5px] leading-[21px] [overflow-wrap:anywhere]">{mark(m.text)}<span className="inline-block w-[64px]" /><span className="absolute bottom-[3px] right-[6px]">{meta}</span></div>
                          : <span className="absolute bottom-[7px] right-[9px] rounded-full bg-black/25 px-[5px] py-[1px]">{meta}</span>}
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
