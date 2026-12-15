import type { CSSProperties } from 'react'
import type { IgStory, IgStoryText, IgTextStyle } from '../../db/schema'
import { Ig } from './icons'
import { IgAvatar, Photo, type People } from './common'

export const TEXT_STYLES: { value: IgTextStyle; label: string }[] = [
  { value: 'classic', label: 'Classic' },
  { value: 'modern', label: 'Modern' },
  { value: 'typewriter', label: 'Typewriter' },
  { value: 'strong', label: 'Strong' },
]

function textStyle(x: IgStoryText): CSSProperties {
  const base: CSSProperties = { fontSize: x.size, lineHeight: 1.18, color: x.color }
  switch (x.style) {
    case 'modern': return { ...base, fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'italic' }
    case 'typewriter': return { ...base, fontFamily: '"Courier New", Courier, monospace', fontWeight: 600 }
    case 'strong': return { ...base, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '-0.01em' }
    default: return { ...base, fontWeight: 700 }
  }
}

const contrast = (hex: string) => {
  const m = hex.replace('#', '').match(/.{2}/g)?.map((h) => parseInt(h, 16)) ?? [255, 255, 255]
  return m[0] * 0.3 + m[1] * 0.59 + m[2] * 0.11 > 150 ? '#000000' : '#ffffff'
}

export function StoryText({ x }: { x: IgStoryText }) {
  const st = textStyle(x)
  return (
    <div className="absolute inset-x-[24px] flex -translate-y-1/2 justify-center text-center" style={{ top: `${x.y * 100}%` }}>
      {x.highlight ? (
        <span
          className="whitespace-pre-wrap rounded-[6px] px-[8px] py-[2px] [box-decoration-break:clone] [-webkit-box-decoration-break:clone]"
          style={{ ...st, background: x.color, color: contrast(x.color), lineHeight: 1.45 }}
        >
          {x.text}
        </span>
      ) : (
        <span className="whitespace-pre-wrap" style={{ ...st, textShadow: '0 1px 3px rgb(0 0 0 / 0.25)' }}>{x.text}</span>
      )}
    </div>
  )
}

/** Green pill with a white star: the story is for Close Friends. */
export const CloseFriendsBadge = () => (
  <span className="ml-[2px] flex h-[18px] w-[26px] shrink-0 items-center justify-center rounded-full" style={{ background: '#1fc94e' }}>
    <svg width="11" height="11" viewBox="0 0 24 24" fill="#fff"><path d="M12 2.2l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.3l-6 3.3 1.3-6.7-5-4.7 6.8-.8z" /></svg>
  </span>
)

/** A story as it looks full-screen: a rounded card under the status bar, the reply bar below. */
export function StoryView({ s, people }: { s: IgStory; people: People; height?: number }) {
  const author = people.user(s.authorId)
  const own = s.viewerId === s.authorId
  const viewers = people.chars.filter((c) => c.id !== s.authorId).slice(0, 3).map((c) => people.user(c.id))
  return (
    <>
      <div className="absolute inset-0" style={{ background: '#0b1014' }} />
      <div className="absolute inset-x-0 top-[45px] bottom-[107px] overflow-hidden rounded-[12px]" style={{ background: s.bg }}>
        {s.assetId && <Photo assetId={s.assetId} className="absolute inset-0 h-full w-full" />}
        <div className="absolute inset-x-0 top-0 h-[110px] bg-gradient-to-b from-black/30 to-transparent" />
        {s.texts.map((x) => <StoryText key={x.id} x={x} />)}

        {/* progress */}
        <div className="absolute inset-x-[8px] top-[8px] flex gap-[3px]">
          {Array.from({ length: Math.max(1, s.segments) }, (_, i) => (
            <span key={i} className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/35">
              <span className="block h-full bg-white" style={{ width: i + 1 < s.current ? '100%' : i + 1 === s.current ? '50%' : '0%' }} />
            </span>
          ))}
        </div>
        {/* header */}
        <div className="absolute left-[11px] right-[14px] top-[21px] flex items-center gap-[10px] text-white">
          <IgAvatar user={author} size={32} />
          <div className="min-w-0 flex-1 leading-[18px]">
            <div className="flex items-center gap-[5px] text-[15px]">
              <span className="truncate font-semibold">{own ? 'Your story' : author.username}</span>
              {author.verified && !own && <span className="shrink-0"><Ig.verified s={13} /></span>}
              <span className="shrink-0 pl-[3px] text-white/75">{s.time}</span>
              {s.closeFriends && <CloseFriendsBadge />}
            </div>
            {s.music && (
              <div className="flex items-center gap-[5px] text-[13px]">
                <Ig.music c="#fff" s={11} />
                <span className="truncate">{s.music.title}{s.music.artist ? ` · ${s.music.artist}` : ''}</span>
              </div>
            )}
          </div>
          <Ig.lines c="#fff" s={27} />
          <span className="pl-[8px]"><Ig.close c="#fff" s={26} /></span>
        </div>
      </div>

      {/* bottom bar */}
      <div className="absolute inset-x-0 bottom-[42px] flex h-[44px] items-center gap-[22px] pl-[15px] pr-[18px] text-white">
        {own ? (
          <>
            <div className="flex flex-col items-center gap-[1px]">
              <span className="flex">
                {viewers.map((u, i) => (
                  <span key={u.id} className="rounded-full" style={{ marginLeft: i ? -8 : 0, boxShadow: '0 0 0 2px #0b1014' }}><IgAvatar user={u} size={22} /></span>
                ))}
              </span>
              <span className="text-[11px]">Activity</span>
            </div>
            <span className="flex-1" />
            {(['Highlight', 'Mention', 'Send', 'More'] as const).map((label, i) => (
              <span key={label} className="flex flex-col items-center gap-[2px] text-[11px]">
                {[<Ig.heart c="#fff" s={22} key="a" />, <Ig.addPerson c="#fff" s={22} key="b" />, <Ig.share c="#fff" s={22} key="c" />, <Ig.more c="#fff" s={22} key="d" />][i]}
                {label}
              </span>
            ))}
          </>
        ) : (
          <>
            <span className="flex h-[42px] flex-1 items-center rounded-full border border-white/55 px-[19px] text-[16px] text-white/95">Send message...</span>
            <Ig.heart c="#fff" s={28} />
            <Ig.share c="#fff" s={27} />
          </>
        )}
      </div>
    </>
  )
}
