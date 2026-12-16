import type { ReactNode } from 'react'
import { useShaped } from '../../ui/shape'
import type { BrPerson, BrPost } from '../../db/schema'
import Avatar from '../../ui/Avatar'
import { DEVICES } from '../messages/PhoneScreen'
import StatusBar from '../messages/StatusBar'
import { Photo, usePeople, type People } from '../instagram/common'

/* The in-app BeReal screens: feed, post detail, profile and activity. */

const GRAY = '#a3a3a3'
const BLUE = '#2a8bf2'
const WORDMARK = { fontWeight: 800, letterSpacing: '-0.035em' } as const

// ---------- icons (drawn for this app) ----------
const SendIcon = ({ s, c = '#fff' }: { s: number; c?: string }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
    <path d="M21.2 2.8 2.9 10.1l7.6 3.4 3.4 7.6z" /><path d="m10.5 13.5 5-5" />
  </svg>
)
const BellIcon = ({ s }: { s: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="#fff"><path d="M12 2.3c-3.6 0-6.2 2.8-6.2 6.4v4.6L3.6 16.6c-.4.6 0 1.4.8 1.4h15.2c.8 0 1.2-.8.8-1.4l-2.2-3.3V8.7c0-3.6-2.6-6.4-6.2-6.4zM9.2 19.4a2.9 2.9 0 0 0 5.6 0z" /></svg>
)
const Dots = ({ w = 18 }: { w?: number }) => (
  <svg width={w} height={w / 4} viewBox="0 0 24 6" fill="#fff"><circle cx="3.2" cy="3" r="2.6" /><circle cx="12" cy="3" r="2.6" /><circle cx="20.8" cy="3" r="2.6" /></svg>
)
const BubbleIcon = ({ s }: { s: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="#fff"><path d="M4.6 2.8h14.8c1.3 0 2.3 1 2.3 2.3v9.6c0 1.3-1 2.3-2.3 2.3h-9.3l-4.6 4.1c-.5.4-1.2.1-1.2-.5v-3.6h.3c-1.3 0-2.3-1-2.3-2.3V5.1c0-1.3 1-2.3 2.3-2.3z" /></svg>
)
const SmileIcon = ({ s, bg = '#fff', fg = '#000' }: { s: number; bg?: string; fg?: string }) => (
  <svg width={s} height={s} viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="11" fill={bg} />
    <path d="M6.9 9.6c.4-1.1 1.9-1.1 2.3 0M14.8 9.6c.4-1.1 1.9-1.1 2.3 0" stroke={fg} strokeWidth="1.8" strokeLinecap="round" fill="none" />
    <path d="M6.6 13h10.8c0 3-2.4 5.3-5.4 5.3S6.6 16 6.6 13z" fill={fg} />
  </svg>
)
const Chevron = ({ s, left }: { s: number; left?: boolean }) => (
  <svg width={s * 0.55} height={s} viewBox="0 0 11 20" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={left ? 'M9.5 1.5 1.5 10l8 8.5' : 'M1.5 1.5 9.5 10l-8 8.5'} />
  </svg>
)
const PeopleIcon = ({ s, c = '#fff' }: { s: number; c?: string }) => (
  <svg width={s} height={s * 0.82} viewBox="0 0 28 23" fill={c}>
    <circle cx="17.5" cy="6.3" r="5.2" /><path d="M7.3 22.2c0-5.2 4.5-8.6 10.2-8.6s10.2 3.4 10.2 8.6z" />
    <circle cx="8" cy="8" r="4.1" /><path d="M0 21.6c0-4.3 3.3-7 7.7-7 1.2 0 2.3.2 3.3.6-2.3 1.6-3.6 4-3.8 6.4z" />
  </svg>
)
const HomeIcon = ({ s }: { s: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="#fff"><path d="M10.6 2.4a2.2 2.2 0 0 1 2.8 0l7.4 6.2c.5.4.8 1.1.8 1.7v9.3c0 1.2-1 2.2-2.2 2.2h-4.2v-5.6a3.2 3.2 0 0 0-6.4 0v5.6H4.6c-1.2 0-2.2-1-2.2-2.2v-9.3c0-.6.3-1.3.8-1.7z" /></svg>
)
const CameraIcon = ({ s }: { s: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2.2" strokeLinejoin="round">
    <path d="M3.5 7.6h3.6l1.6-2.6h6.6l1.6 2.6h3.6v11.3h-17z" /><circle cx="12" cy="13" r="3.6" />
  </svg>
)
const MemoriesIcon = ({ s }: { s: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24">
    <rect x="2.6" y="3.2" width="18.8" height="17.6" rx="3.4" fill="none" stroke="#fff" strokeWidth="2" />
    <path d="M2.6 8.2h18.8" stroke="#fff" strokeWidth="2" />
    {[0, 1, 2, 3].flatMap((x) => [0, 1, 2].map((y) => <rect key={`${x}${y}`} x={6.1 + x * 3.4} y={10.9 + y * 2.9} width="1.8" height="1.6" rx=".4" fill="#fff" />))}
  </svg>
)
const MoonIcon = ({ s }: { s: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={GRAY}>
    <path d="M13.2 2.6A9.6 9.6 0 1 0 21.4 15 8 8 0 0 1 13.2 2.6z" />
    <circle cx="18.2" cy="5.2" r="1.2" /><circle cx="21" cy="9.4" r=".9" />
  </svg>
)
const PencilIcon = ({ s }: { s: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round"><path d="M16.2 3.6a2.3 2.3 0 0 1 3.3 0l.9.9a2.3 2.3 0 0 1 0 3.3L8.6 19.6 3.4 20.6l1-5.2z" /><path d="m14.4 5.4 4.2 4.2" /></svg>
)
/** A music-app tile: white note on a pink-red square. */
const MusicTile = ({ s }: { s: number }) => (
  <span className="inline-flex shrink-0 items-center justify-center" style={{ width: s, height: s, borderRadius: s * 0.24, background: 'linear-gradient(180deg,#ff5c75,#f8243e)' }}>
    <svg width={s * 0.62} height={s * 0.62} viewBox="0 0 24 24" fill="#fff"><path d="M18.6 3v11.9a2.9 2.9 0 1 1-1.6-2.6V7.4l-7.6 1.7v7.9a2.9 2.9 0 1 1-1.6-2.6V5.2z" /></svg>
  </span>
)

// ---------- helpers ----------
type Who = { name: string; avatarAssetId?: string }
const who = (people: People, p: BrPerson): Who =>
  p.authorId ? { name: people.user(p.authorId).username, avatarAssetId: people.user(p.authorId).avatarAssetId } : { name: p.name || 'user', avatarAssetId: p.avatarAssetId }

/** "@name" in blue. */
const Mentions = ({ text }: { text: string }) => (
  <>{text.split(/(@[\p{L}\p{N}._]+)/u).map((part, i) => (part.startsWith('@') ? <span key={i} style={{ color: BLUE }}>{part}</span> : part))}</>
)

/** Main photo with the selfie in the corner. */
function Dual({ back, front, w, h, r, sx, sy, sw, sh, sr, border = 1.5, children }: {
  back?: string; front?: string; w: number; h: number; r: number; sx: number; sy: number; sw: number; sh: number; sr: number; border?: number; children?: ReactNode
}) {
  return (
    <div className="relative shrink-0 overflow-hidden bg-[#1a1a1a]" style={{ width: w, height: h, borderRadius: r }}>
      <Photo assetId={back} className="absolute inset-0 h-full w-full object-cover" style={{ maxWidth: 'none' }} dark />
      <div className="absolute overflow-hidden bg-black" style={{ left: sx, top: sy, width: sw, height: sh, borderRadius: sr }}>
        <Photo assetId={front} className="absolute object-cover" style={{ left: border, top: border, width: sw - border * 2, height: sh - border * 2, borderRadius: sr - border, maxWidth: 'none' }} dark />
      </div>
      {children}
    </div>
  )
}

function Screen({ b, children, w, h }: { b: BrPost; children: ReactNode; w: number; h: number }) {
  return (
    <div className="relative overflow-hidden bg-black text-white" style={{ width: w, height: h, fontFamily: 'var(--font-sans)' }}>
      {children}
      <div className="absolute inset-x-0 top-0 z-30"><StatusBar s={b.screen} color="#ffffff" /></div>
      <div className="absolute bottom-[8px] left-1/2 z-30 h-[5px] w-[139px] -translate-x-1/2 rounded-full bg-white" />
    </div>
  )
}

const pillStyle = { background: '#141414', boxShadow: 'inset 0 0 0 1px #2c2c2c' }

// ---------- feed ----------
function TabBarBr({ me, h }: { me: Who; h: number }) {
  const label = 'mt-[2px] text-[10.5px] font-semibold leading-[13px]'
  const item = 'flex w-[66px] flex-col items-center'
  return (
    <div className="absolute left-[19px] z-20 flex h-[53px] w-[355px] items-center rounded-full px-[4px]" style={{ top: h - 87, background: 'rgb(16 16 16 / 0.82)', boxShadow: 'inset 0 0 0 1px #2c2c2c' }}>
      <span className={`${item} h-[46px] w-[75px] justify-center rounded-full bg-[#272727]`}><HomeIcon s={21} /><span className={label}>Home</span></span>
      <span className={item}><PeopleIcon s={24} /><span className={label}>Friends</span></span>
      <span className="mx-[2px] flex h-[43px] w-[43px] items-center justify-center rounded-full bg-white"><CameraIcon s={22} /></span>
      <span className={item}><MemoriesIcon s={21} /><span className={label}>Memories</span></span>
      <span className={item}><Avatar assetId={me.avatarAssetId} name={me.name} size={22} /><span className={label}>Profile</span></span>
    </div>
  )
}

function PostHead({ a, line }: { a: Who; line: string }) {
  return (
    <div className="flex h-[36px] items-center px-[10px]">
      <Avatar assetId={a.avatarAssetId} name={a.name} size={29} />
      <div className="ml-[9px] min-w-0 flex-1">
        <div className="truncate text-[14.5px] font-medium leading-[18px]">{a.name}</div>
        <div className="truncate text-[13px] leading-[16px]" style={{ color: GRAY }}>{line}</div>
      </div>
      <span className="mr-[4px]"><Dots /></span>
    </div>
  )
}

function Feed({ b, people }: { b: BrPost; people: People }) {
  const { w, h } = useShaped(DEVICES[b.screen.device ?? 'pro'])
  const a = who(people, { authorId: b.authorId })
  const line = b.feedLine === 'location' ? b.location : b.feedLine === 'song' && b.song?.title ? `${b.song.artist ? `${b.song.artist} - ` : ''}${b.song.title}` : b.time ?? ''
  const photoH = Math.round(w * 4 / 3)
  // fixed selfie frame (any uploaded photo is cropped to fill it)
  const sw = 118
  const sh = 158
  const icons = 'absolute right-[13px] flex flex-col items-center'
  const next = b.next
  const na = next?.authorId ? who(people, { authorId: next.authorId }) : undefined
  return (
    <Screen b={b} w={w} h={h}>
      <div className="absolute inset-x-0 top-[50px]">
        <div className="relative h-[40px]">
          <div className="absolute inset-x-0 top-[4px] text-center text-[25px] leading-[32px]" style={WORDMARK}>{b.wordmark}</div>
          <div className="absolute right-[19px] top-[0px] flex h-[40px] w-[101px] items-center justify-around rounded-full px-[8px]" style={pillStyle}>
            <SendIcon s={21} /><BellIcon s={20} />
          </div>
        </div>
        <div className="mt-[12px] flex justify-center gap-[28px] text-[16px] leading-[22px]">
          <span style={{ color: b.tab === 'friends' ? '#fff' : GRAY }}>My Friends</span>
          <span style={{ color: b.tab === 'friends' ? GRAY : '#fff' }}>Friends of Friends</span>
        </div>
        {b.friendsWith?.trim() ? (
          <div className="mt-[13px] flex items-center gap-[6px] px-[11px] text-[13px] font-semibold leading-[18px] text-[#d4d4d4]">
            <PeopleIcon s={14} c="#d4d4d4" /> <span className="truncate">Friends with {b.friendsWith.trim()}</span>
          </div>
        ) : <div className="h-[4px]" />}
        <div className="mt-[8px]"><PostHead a={a} line={line} /></div>
        {b.caption.trim() && <div className="mt-[6px] truncate px-[10px] text-[17px] font-medium leading-[24px]"><Mentions text={b.caption} /></div>}
        <div className="mt-[8px]">
          <Dual back={b.backAssetId} front={b.frontAssetId} w={w} h={photoH} r={9} sx={11} sy={8} sw={sw} sh={sh} sr={11}>
            <span className={icons} style={{ bottom: photoH * 0.2 }}><SendIcon s={24} /></span>
            <span className={icons} style={{ bottom: photoH * 0.13 }}><BubbleIcon s={24} /></span>
            <span className={icons} style={{ bottom: photoH * 0.045 }}><SmileIcon s={24} /></span>
          </Dual>
        </div>
        {next && (
          <div className="mt-[30px]">
            <PostHead a={na ?? { name: 'user' }} line={next.line} />
            <div className="mt-[14px] px-[0px]">
              <Dual back={next.backAssetId} front={next.frontAssetId} w={w} h={photoH} r={9} sx={11} sy={8} sw={sw} sh={sh} sr={11} />
            </div>
          </div>
        )}
      </div>
      <TabBarBr me={who(people, { authorId: b.viewerId ?? b.authorId })} h={h} />
    </Screen>
  )
}

// ---------- post detail ----------
function SongPill({ b }: { b: BrPost }) {
  if (!b.song?.title) return null
  return (
    <div className="mx-auto flex h-[29px] max-w-[340px] items-center gap-[9px] rounded-full bg-[#1f1f1f] pl-[15px] pr-[11px]" style={{ width: 'fit-content' }}>
      <Photo assetId={b.song.coverAssetId} className="h-[17px] w-[17px] shrink-0 rounded-[3px]" dark />
      <span className="truncate text-[12px] font-bold leading-[16px]">{b.song.title}{b.song.artist ? ` - ${b.song.artist}` : ''}</span>
      <MusicTile s={13.5} />
    </div>
  )
}

function Detail({ b, people }: { b: BrPost; people: People }) {
  const { w, h } = useShaped(DEVICES[b.screen.device ?? 'pro'])
  const a = who(people, { authorId: b.authorId })
  const mojis = b.mojis ?? []
  const comments = b.comments ?? []
  return (
    <Screen b={b} w={w} h={h}>
      <div className="absolute inset-x-0 top-[62px] flex h-[36px] items-center pl-[33px] pr-[18px]">
        <Chevron s={18} left />
        <span className="ml-[24px]"><Avatar assetId={a.avatarAssetId} name={a.name} size={29} /></span>
        <div className="ml-[9px] min-w-0 flex-1">
          <div className="truncate text-[15px] leading-[18px]">{a.name}</div>
          <div className="truncate text-[13.5px] leading-[17px]" style={{ color: '#c4c4c4' }}>{b.time}</div>
        </div>
        <div className="flex h-[36px] w-[91px] items-center justify-around rounded-full px-[6px]" style={pillStyle}><SendIcon s={20} /><Dots /></div>
      </div>
      <div className="absolute inset-x-0 top-[117px]">
        <div className="flex justify-center">
          <Dual back={b.backAssetId} front={b.frontAssetId} w={109} h={145} r={11} sx={3} sy={3} sw={34} sh={45} sr={7} border={1} />
        </div>
        {b.caption.trim() && <div className="mt-[11px] truncate px-4 text-center text-[15px] leading-[20px]"><Mentions text={b.caption} /></div>}
        <div className={b.caption.trim() ? 'mt-[8px]' : 'mt-[18px]'}><SongPill b={b} /></div>
        <div className="mt-[18px] h-px bg-[#3a3a3a]" />
        {mojis.length > 0 && (
          <>
            <div className="px-[15px] pt-[16px]">
              <span className="text-[19.5px] leading-[24px]">RealMojis</span>
              <span className="ml-[10px] text-[12.5px] font-bold">{mojis.length}</span>
            </div>
            <div className="flex gap-[13px] overflow-hidden px-[17px] pt-[12px]">
              {mojis.map((m) => {
                const p = who(people, m)
                return (
                  <div key={m.id} className="flex w-[61px] shrink-0 flex-col items-center">
                    <span className="relative">
                      <Avatar assetId={p.avatarAssetId} name={p.name} size={61} />
                      <span className="absolute -bottom-[2px] -right-[4px] text-[24px] leading-[26px]">{m.emoji}</span>
                    </span>
                    <span className="mt-[6px] w-[74px] truncate text-center text-[11px] leading-[14px]">{p.name}</span>
                  </div>
                )
              })}
            </div>
            <div className="mt-[15px] h-px bg-[#3a3a3a]" />
          </>
        )}
        <div className="px-[15px] pt-[13px]">
          <span className="text-[19.5px] leading-[24px]">Comments</span>
          <span className="ml-[10px] text-[12.5px] font-bold">{comments.length}</span>
        </div>
        <div className="pt-[10px]">
          {comments.map((c) => {
            const p = who(people, c)
            return (
              <div key={c.id} className="flex px-[15px] pb-[12px]">
                <span className="mt-[1px]"><Avatar assetId={p.avatarAssetId} name={p.name} size={29} /></span>
                <div className="ml-[8px] min-w-0 flex-1">
                  <div className="truncate text-[13.5px] leading-[17px]">{p.name}<span className="ml-[5px] text-[12px]" style={{ color: '#c4c4c4' }}>{c.time}</span></div>
                  <div className="mt-[2px] break-words text-[14px] leading-[18px]"><Mentions text={c.text} /></div>
                  <div className="mt-[3px] text-[12px] leading-[15px]" style={{ color: '#c4c4c4' }}>Reply</div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 z-20 bg-black" style={{ height: 106 }}>
        <div className="absolute left-[17px] right-[73px] top-[13px] flex h-[37px] items-center rounded-full px-[14px] text-[15px]" style={{ boxShadow: 'inset 0 0 0 1.2px #3c3c3c', color: '#9a9a9a' }}>Add a comment...</div>
        <span className="absolute right-[15px] top-[7px] flex h-[49px] w-[49px] items-center justify-center rounded-full" style={{ background: BLUE }}>
          <SmileIcon s={22} bg="#fff" fg={BLUE} />
        </span>
      </div>
    </Screen>
  )
}

// ---------- profile ----------
function Profile({ b, people }: { b: BrPost; people: People }) {
  const { w, h } = useShaped(DEVICES[b.screen.device ?? 'pro'])
  const u = people.user(b.authorId)
  const pr = b.profile ?? { bio: '', zodiac: '', friends: '0', followers: '0', following: '0' }
  const coverH = 430
  const mojis = b.mojis ?? []
  return (
    <Screen b={b} w={w} h={h}>
      <div className="absolute inset-x-0 top-0" style={{ height: coverH }}>
        <Photo assetId={pr.coverAssetId ?? u.avatarAssetId} className="h-full w-full" dark />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgb(0 0 0 / 0.25) 0%, transparent 18%, transparent 55%, rgb(0 0 0 / 0.75) 85%, #000 100%)' }} />
      </div>
      <div className="absolute inset-x-0" style={{ top: 340 }}>
        <div className="px-[17px]">
          <div className="truncate text-[27px] font-bold leading-[34px]">{pr.name?.trim() || u.name || u.username}</div>
          <div className="truncate text-[15.5px] font-semibold leading-[22px]">@{u.username}</div>
          {pr.bio.trim() && <div className="truncate text-[15.5px] leading-[22px]">{pr.bio}</div>}
        </div>
        <div className="mt-[30px] px-[17px]">
          {pr.zodiac.trim() && <div className="flex items-center gap-[7px] text-[15px] leading-[20px]" style={{ color: '#c0c0c0' }}><MoonIcon s={17} />{pr.zodiac}</div>}
          <div className="mt-[11px] flex gap-[15px] text-[15.5px] leading-[20px] text-[#dcdcdc]">
            <span>{pr.friends} friends</span><span>{pr.followers} followers</span><span>{pr.following} following</span>
          </div>
        </div>
        <div className="mt-[21px] flex gap-[8px] px-[15px]">
          <span className="flex h-[32px] flex-1 items-center justify-center rounded-[7px] bg-[#2a2a2a] text-[14.5px] font-semibold">Share Profile</span>
          <span className="flex h-[32px] w-[31px] items-center justify-center rounded-[7px] bg-[#2a2a2a]"><PencilIcon s={17} /></span>
        </div>
        <div className="mt-[17px] px-[15px] text-[14.5px] font-bold leading-[20px]">Today’s BeReal</div>
        <div className="relative mx-[8px] mt-[11px] flex h-[155px] rounded-[16px] p-[5px]" style={{ background: 'linear-gradient(180deg,#4a4a4c,#1f1f20)' }}>
          <Dual back={b.backAssetId} front={b.frontAssetId} w={110} h={145} r={10} sx={2} sy={2} sw={34} sh={46} sr={8} border={1} />
          <div className="ml-[15px] flex min-w-0 flex-1 flex-col pt-[11px]">
            <div className="truncate text-[17px] font-semibold leading-[22px]">{b.caption || ' '}</div>
            <div className="text-[14px] leading-[20px]">{b.late}</div>
            <div className="mt-auto flex items-center pb-[12px] pr-[12px]">
              {mojis.length ? (
                <span className="flex flex-1 items-center">
                  {mojis.slice(0, 4).map((m, i) => {
                    const p = who(people, m)
                    return (
                      <span key={m.id} className="relative" style={{ marginLeft: i ? -6 : 0 }}>
                        <span className="inline-flex rounded-full" style={{ boxShadow: '0 0 0 1.5px #232324' }}><Avatar assetId={p.avatarAssetId} name={p.name} size={24} /></span>
                        <span className="absolute -bottom-[3px] -right-[3px] text-[11px] leading-none">{m.emoji}</span>
                      </span>
                    )
                  })}
                </span>
              ) : <span className="flex-1 text-[14px]">No RealMojis yet</span>}
              <BubbleIcon s={25} />
            </div>
          </div>
        </div>
      </div>
    </Screen>
  )
}

// ---------- activity ----------
function Activity({ b, people }: { b: BrPost; people: People }) {
  const { w, h } = useShaped(DEVICES[b.screen.device ?? 'pro'])
  return (
    <Screen b={b} w={w} h={h}>
      <div className="absolute inset-x-0 top-[66px] flex h-[30px] items-center justify-center">
        <span className="absolute left-[33px]"><Chevron s={18} left /></span>
        <span className="text-[17px] leading-[22px]">Activity</span>
      </div>
      <div className="absolute inset-x-0 top-[118px]">
        <div className="flex h-[55px] items-center pl-[15px] pr-[16px]">
          <span className="flex h-[55px] w-[55px] items-center justify-center rounded-full bg-[#262626]"><PeopleIcon s={25} /></span>
          <div className="ml-[11px] min-w-0 flex-1">
            <div className="text-[14.5px] font-bold leading-[18px]">Friend requests</div>
            <div className="truncate text-[14.5px] leading-[19px]" style={{ color: '#c0c0c0' }}>{b.requests}</div>
          </div>
          <Chevron s={15} />
        </div>
        <div className="mt-[22px] px-[15px] text-[12.5px] leading-[16px]" style={{ color: '#bcbcbc' }}>LAST 7 DAYS</div>
        <div className="mt-[20px]">
          {(b.activity ?? []).map((x) => {
            const p = who(people, x)
            return (
              <div key={x.id} className="flex h-[56px] items-center pl-[12px] pr-[12px]" style={{ marginBottom: 14 }}>
                <Avatar assetId={p.avatarAssetId} name={p.name} size={56} />
                <div className="ml-[11px] min-w-0 flex-1 text-[14.5px] leading-[19px]">
                  <b className="font-bold">{p.name}</b> {x.text}<span className="ml-[5px]" style={{ color: '#c0c0c0' }}>{x.time}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </Screen>
  )
}

export function BrAppView({ b }: { b: BrPost }) {
  const people = usePeople(b.projectId, 'bereal')
  if (!people) return null
  if (b.layout === 'feed') return <Feed b={b} people={people} />
  if (b.layout === 'detail') return <Detail b={b} people={people} />
  if (b.layout === 'profile') return <Profile b={b} people={people} />
  return <Activity b={b} people={people} />
}
