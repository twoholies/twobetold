import { useShaped } from '../../ui/shape'
import type { XNotif, XScreen } from '../../db/schema'
import Avatar from '../../ui/Avatar'
import { useAsset } from '../../lib/useAssetUrl'
import { DEVICES } from '../messages/PhoneScreen'
import { Fab, NameLine, PostRow, QuoteCard, XAvatar, XMedia, XPhone, XTabBar, XText, useXPeople, type XPeople, type XUser } from './common'
import { X } from './icons'
import { xTheme, type XTheme } from './theme'

const TOP = 47 // under the status bar

function Header({ t, title, left, right }: { t: XTheme; title: React.ReactNode; left?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="absolute inset-x-0 z-10 flex h-[44px] items-center justify-center" style={{ top: TOP, background: t.bg }}>
      <span className="absolute left-[19px] flex items-center">{left}</span>
      <span className="text-[17px] font-bold">{title}</span>
      <span className="absolute right-[16px] flex items-center gap-[24px]">{right}</span>
    </div>
  )
}

/* ---------- post page ---------- */

function PostPage({ s, people, t, w, h }: { s: XScreen; people: XPeople; t: XTheme; w: number; h: number }) {
  const p = s.post
  if (!p) return null
  const u = people.who(p.who)
  const me = people.user(s.viewerId)
  const inner = w - 17
  const n = (v?: string) => v && <span className="ml-[7px] text-[14.5px]">{v}</span>
  return (
    <>
      <Header t={t} title="Post" left={<X.back c={t.text} s={23} />} right={<><X.spark c={t.text} s={22} /><X.dots c={t.text} s={21} /></>} />
      <div className="absolute inset-x-0" style={{ top: TOP + 53 }}>
        <div className="flex items-center px-[8.5px]">
          <XAvatar u={u} size={45} />
          <div className="ml-[8.5px] min-w-0 flex-1 leading-[20px]">
            <div><NameLine u={u} t={t} /></div>
            <div className="truncate text-[15px]" style={{ color: t.sub }}>@{u.handle}</div>
          </div>
          {s.xcom && <span className="mr-[18px] text-[15.5px] font-bold">X.com</span>}
        </div>
        {p.translation && (
          <div className="mt-[17px] flex items-center gap-[5px] px-[8.5px] text-[14px]" style={{ color: t.blue }}><X.translate c={t.sub} s={13} /> Show translation</div>
        )}
        {p.text && <div className={`${p.translation ? 'mt-[8px]' : 'mt-[14px]'} px-[8.5px] text-[16.5px] leading-[22px]`}><XText text={p.text} t={t} /></div>}
        {p.assetIds.length > 0 && <div className="mt-[14px] pl-[8.5px]"><XMedia ids={p.assetIds} t={t} width={inner - 8} maxH={460} radius={8} /></div>}
        {p.quote && <div className="mt-[14px] px-[8.5px]"><QuoteCard q={p.quote} people={people} t={t} width={inner - 8} big /></div>}
        <div className="mt-[17px] px-[8.5px] text-[15px]" style={{ color: t.sub }}>
          {[p.time, p.date].filter(Boolean).join(' · ')}{p.views && <> · <b className="font-bold" style={{ color: t.text }}>{p.views}</b> Views</>}
        </div>
        <div className="mt-[16px] flex items-center justify-between px-[9px]" style={{ color: t.sub }}>
          <span className="flex items-center"><X.reply c={t.sub} s={20} />{n(p.replies)}</span>
          <span className="flex items-center" style={{ color: p.reposted ? t.repost : t.sub }}><X.repost c={p.reposted ? t.repost : t.sub} s={20} />{n(p.reposts)}</span>
          <span className="flex items-center" style={{ color: p.liked ? t.like : t.sub }}><X.like c={p.liked ? t.like : t.sub} s={20} filled={p.liked} />{n(p.likes)}</span>
          <span className="flex items-center" style={{ color: p.bookmarked ? t.blue : t.sub }}><X.bookmark c={p.bookmarked ? t.blue : t.sub} s={20} filled={p.bookmarked} />{n(p.bookmarks)}</span>
          <X.share c={t.sub} s={20} />
        </div>
        <div className="mt-[18px] flex items-center justify-between px-[8.5px] text-[14.5px] font-bold" style={{ color: t.sub }}>
          <span className="flex items-center gap-[3px]">Relevant <X.chevronDown c={t.sub} s={13} /></span>
          {s.viewQuotes && <span className="flex items-center gap-[3px]">View quotes <X.chevronRight c={t.sub} s={13} /></span>}
        </div>
        <div className="mt-[12px]" style={{ borderTop: `0.5px solid ${t.line}` }}>
          {(s.replies ?? []).map((r) => <PostRow key={r.id} p={r} people={people} t={t} w={w} />)}
        </div>
      </div>
      {/* reply bar */}
      <div className="absolute inset-x-0 z-20 flex h-[45px] items-center gap-[9px] px-[8.5px]" style={{ bottom: 81, background: t.bg }}>
        <XAvatar u={me} size={33} />
        <span className="flex h-[33px] flex-1 items-center rounded-full px-[11px] text-[16px]" style={{ background: t.field, color: t.sub }}>Post your reply</span>
      </div>
      <XTabBar t={t} active="home" />
      <div className="absolute" style={{ height: h, width: 0 }} />
    </>
  )
}

/* ---------- profile ---------- */

function Banner({ id }: { id?: string }) {
  const a = useAsset(id)
  return (
    <div className="absolute inset-x-0 top-0 h-[157px] overflow-hidden" style={{ background: '#333639' }}>
      {a && <img src={a.url} alt="" draggable={false} className="h-full w-full object-cover" style={{ maxWidth: 'none' }} />}
    </div>
  )
}

function ProfilePage({ s, people, t, w }: { s: XScreen; people: XPeople; t: XTheme; w: number }) {
  const u = people.user(s.ownerId)
  const pr = u.profile
  const own = s.viewerId === s.ownerId
  const circle = 'flex h-[38px] w-[38px] items-center justify-center rounded-full'
  const btn = 'flex h-[37px] flex-1 items-center justify-center rounded-full text-[16px] font-bold'
  return (
    <>
      <Banner id={pr?.bannerAssetId} />
      <span className={`${circle} absolute left-[15px] top-[53px] z-10`} style={{ background: 'rgb(0 0 0 / 0.45)' }}><X.back c="#fff" s={21} /></span>
      <span className="absolute right-[15px] top-[53px] z-10 flex gap-[9px]">
        {own && <span className={circle} style={{ background: 'rgb(0 0 0 / 0.45)' }}><X.spark c="#fff" s={20} /></span>}
        <span className={circle} style={{ background: 'rgb(0 0 0 / 0.45)' }}><X.search c="#fff" s={20} /></span>
      </span>
      <div className="absolute inset-x-0" style={{ top: 157 }}>
        <div className="relative h-[62px]">
          <span className="absolute left-[8.5px] -top-[15px] rounded-full" style={{ padding: 3, background: t.bg }}><XAvatar u={u} size={71} /></span>
          {!own && <span className="absolute right-[9px] top-[12px] flex h-[34px] items-center rounded-full px-[17px] text-[15px] font-bold" style={{ background: t.text, color: t.bg }}>Follow</span>}
        </div>
        <div className="flex items-center gap-[8px] px-[8.5px] leading-[26px]">
          <NameLine u={u} t={t} size={21} />
          {own && !u.verified && (
            <span className="flex h-[22px] shrink-0 items-center gap-[4px] rounded-full px-[11px] text-[13px] font-bold" style={{ border: `1px solid ${t.btnBorder}` }}>
              <X.verified s={15} /> Get verified
            </span>
          )}
        </div>
        <div className="px-[8.5px] text-[16px] leading-[22px]" style={{ color: t.sub }}>@{u.handle}</div>
        {pr?.bio && <div className="mt-[11px] px-[8.5px] text-[16px] leading-[21px]"><XText text={pr.bio} t={t} /></div>}
        <div className="mt-[9px] flex flex-wrap items-center gap-x-[12px] gap-y-[6px] px-[8.5px] text-[15px] leading-[19px]" style={{ color: t.sub }}>
          {pr?.location && <span className="flex items-center gap-[3px]"><X.location c={t.sub} s={16} />{pr.location}</span>}
          {pr?.link && <span className="flex min-w-0 items-center gap-[3px]"><X.link c={t.sub} s={16} /><span className="truncate" style={{ color: t.blue }}>{pr.link}</span></span>}
          {pr?.joined && <span className="flex items-center gap-[3px]"><X.calendar c={t.sub} s={16} />Joined {pr.joined}<X.chevronRight c={t.sub} s={13} /></span>}
        </div>
        <div className="mt-[10px] flex gap-[16px] px-[8.5px] text-[15px]" style={{ color: t.sub }}>
          <span><b className="font-bold" style={{ color: t.text }}>{pr?.following ?? '0'}</b> Following</span>
          <span><b className="font-bold" style={{ color: t.text }}>{pr?.followers ?? '0'}</b> Followers</span>
        </div>
        {own && (
          <div className="mt-[13px] flex gap-[8.5px] px-[8.5px]">
            <span className={btn} style={{ border: `1px solid ${t.btnBorder}` }}>Share Profile</span>
            <span className={btn} style={{ border: `1px solid ${t.btnBorder}` }}>Edit Profile</span>
          </div>
        )}
        <div className="mt-[14px] flex h-[48px] items-end" style={{ borderBottom: `0.5px solid ${t.line}` }}>
          <span className="flex w-[120px] flex-col items-center">
            <span className="flex items-center gap-[7px] pb-[10px] text-[16px] font-bold"><X.list c={t.text} s={21} /> Posts <X.chevronDown c={t.text} s={13} /></span>
            <span className="h-[3px] w-[109px] rounded-full" style={{ background: t.text }} />
          </span>
          <span className="flex flex-1 justify-around pb-[13px]">
            <X.reply c={t.sub} s={21} /><X.repost c={t.sub} s={21} /><X.image c={t.sub} s={21} />
          </span>
        </div>
        {(s.posts ?? []).map((p) => <PostRow key={p.id} p={p} people={people} t={t} w={w} logo />)}
      </div>
      <Fab t={t}><X.plus c="#fff" s={24} /></Fab>
      <XTabBar t={t} active="home" dot />
    </>
  )
}

/* ---------- notifications ---------- */

function Thumb({ id, t }: { id?: string; t: XTheme }) {
  const a = useAsset(id)
  if (!id) return null
  return (
    <span className="ml-[10px] block h-[60px] w-[60px] shrink-0 overflow-hidden rounded-[10px]" style={{ background: '#2a2a2a', border: `0.5px solid ${t.line}` }}>
      {a && <img src={a.url} alt="" draggable={false} className="h-full w-full object-cover" style={{ maxWidth: 'none' }} />}
    </span>
  )
}

const notifIcon = (n: XNotif, t: XTheme) =>
  n.type === 'like' ? <X.like c={t.like} s={22} filled /> : n.type === 'repost' ? <X.repost c={t.repost} s={22} /> : n.type === 'follow' ? <X.person c={t.blue} s={22} /> : <X.reply c={t.blue} s={22} />

function NotifRow({ n, people, t }: { n: XNotif; people: XPeople; t: XTheme }) {
  const users: XUser[] = n.people.map((p) => people.who(p))
  const first = users[0]
  const others = n.others?.trim()
  return (
    <div className="flex px-[8.5px] pb-[13px] pt-[14px]" style={{ borderBottom: `0.5px solid ${t.line}` }}>
      <span className="flex w-[45px] shrink-0 justify-center pr-[4px] pt-[4px]">{notifIcon(n, t)}</span>
      <div className="ml-[8px] min-w-0 flex-1">
        <div className="flex gap-[1px]">
          {users.slice(0, 8).map((u, i) => <span key={i} className="shrink-0"><Avatar assetId={u.avatarAssetId} name={u.name || u.handle} size={32} /></span>)}
        </div>
        <div className="mt-[8px] text-[15.5px] leading-[20px]">
          {first && <NameLine u={first} t={t} size={15.5} className="mr-[4px] max-w-full align-bottom" />}
          {users.length === 2 && !others && <span>and </span>}
          {users.length === 2 && !others && users[1] && <NameLine u={users[1]} t={t} size={15.5} className="mr-[4px] align-bottom" />}
          {others && <span>and {others} others </span>}
          <span>{n.action}</span>
          <span style={{ color: t.sub }}> · {n.time}</span>
        </div>
        {n.snippet && <div className="mt-[4px] text-[15.5px] leading-[20px]" style={{ color: t.sub }}>{n.snippet}</div>}
      </div>
      <Thumb id={n.thumbAssetId} t={t} />
    </div>
  )
}

function NotificationsPage({ s, people, t }: { s: XScreen; people: XPeople; t: XTheme }) {
  const me = people.user(s.viewerId)
  const tab = s.tab ?? 'all'
  const tabs = [['all', 'All'], ['priority', 'Priority'], ['mentions', 'Mentions']] as const
  return (
    <>
      <Header t={t} title="Notifications" left={<XAvatar u={me} size={30} />} right={<X.gear c={t.text} s={23} />} />
      <div className="absolute inset-x-0 flex h-[46px]" style={{ top: TOP + 44, borderBottom: `0.5px solid ${t.line}` }}>
        {tabs.map(([k, label]) => (
          <span key={k} className="relative flex flex-1 items-center justify-center gap-[6px] text-[15.5px] font-bold" style={{ color: tab === k ? t.text : t.sub }}>
            {k === 'all' && <X.bell c={tab === k ? t.text : t.sub} s={19} />}{label}
            {tab === k && <span className="absolute bottom-0 h-[3px] w-[62px] rounded-full" style={{ background: t.blue }} />}
          </span>
        ))}
      </div>
      <div className="absolute inset-x-0" style={{ top: TOP + 90 }}>
        {(s.notifs ?? []).map((n) => <NotifRow key={n.id} n={n} people={people} t={t} />)}
      </div>
      <Fab t={t}><X.plus c="#fff" s={24} /></Fab>
      <XTabBar t={t} active="bell" />
    </>
  )
}

/* ---------- compose ---------- */

const KB_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']
function XKeyboard({ t, w }: { t: XTheme; w: number }) {
  const k = w / 393
  const keyBg = t.dark ? '#464648' : '#ffffff'
  const modBg = t.dark ? '#2e2e30' : '#aeb3be'
  const fg = t.dark ? '#ffffff' : '#000000'
  const key = (x: number, y: number, kw: number, content: React.ReactNode, bg = keyBg, id?: string) => (
    <span key={id ?? `${x}-${y}`} className="absolute flex items-center justify-center rounded-[8px] text-[23px]" style={{ left: x * k, top: y, width: kw * k, height: 42, background: bg, color: fg }}>{content}</span>
  )
  return (
    <div className="absolute inset-x-0 bottom-0 z-20 h-[302px] rounded-t-[30px]" style={{ background: t.dark ? '#1b1b1d' : '#d4d6dc' }}>
      {[...KB_ROWS[0]].map((c, i) => key(6 + i * 38.6, 22, 32.5, c))}
      {[...KB_ROWS[1]].map((c, i) => key(25.5 + i * 38.6, 76, 32.5, c))}
      {key(6, 130, 44, <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={fg} strokeWidth="1.9" strokeLinejoin="round"><path d="M12 3.5 3.5 12.5H8v8h8v-8h4.5z" /></svg>, modBg, 'shift')}
      {[...KB_ROWS[2]].map((c, i) => key(64 + i * 38.6, 130, 32.5, c))}
      {key(343, 130, 44, <svg width="22" height="18" viewBox="0 0 26 20" fill="none" stroke={fg} strokeWidth="1.8" strokeLinejoin="round"><path d="M8 2h15a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 23 18H8l-6.5-8z" /><path d="m12 6.5 7 7M19 6.5l-7 7" strokeLinecap="round" /></svg>, modBg, 'del')}
      {key(6, 184, 44, <span className="text-[17px]">123</span>, modBg, '123')}
      {key(55, 184, 44, <span className="text-[22px]">☺</span>, modBg, 'emoji')}
      {key(104, 184, 185, null, keyBg, 'space')}
      {key(294, 184, 93, <svg width="22" height="18" viewBox="0 0 24 20" fill="none" stroke={fg} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M21 3v7H4M8.5 5.5 4 10l4.5 4.5" /></svg>, modBg, 'ret')}
      <span className="absolute left-[30px] top-[247px]"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={fg} strokeWidth="1.5"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z" /></svg></span>
    </div>
  )
}

function ComposePage({ s, people, t, w, h }: { s: XScreen; people: XPeople; t: XTheme; w: number; h: number }) {
  const me = people.user(s.viewerId)
  const text = s.composeText ?? ''
  const tools = [X.image, X.camera, X.spark, X.gif, X.schedule, X.quote, X.poll]
  return (
    <>
      <div className="absolute inset-x-0 z-10 flex h-[44px] items-center px-[8.5px]" style={{ top: TOP }}>
        <span className="text-[17px]">Cancel</span>
        <span className="ml-auto mr-[34px] text-[15.5px] font-bold" style={{ color: t.blue }}>Drafts</span>
        <span className="flex h-[31px] items-center rounded-full px-[16px] text-[15.5px] font-bold text-white" style={{ background: t.blue, opacity: text.trim() ? 1 : 0.55 }}>Post</span>
      </div>
      <div className="absolute inset-x-0 flex px-[8.5px]" style={{ top: TOP + 53 }}>
        <XAvatar u={me} size={35} />
        <div className="ml-[8px] min-w-0 flex-1 pt-[5px] text-[19px] leading-[25px]">
          {text ? <XText text={text} t={t} /> : <span style={{ color: t.sub }}><span className="mr-[1px] inline-block h-[22px] w-[2px] align-middle" style={{ background: t.blue }} />What’s happening?</span>}
          {(s.composeAssetIds?.length ?? 0) > 0 && <div className="mt-[12px]"><XMedia ids={s.composeAssetIds!} t={t} width={w - 60} maxH={260} /></div>}
        </div>
      </div>
      <div className="absolute inset-x-0 flex h-[40px] items-center px-[14px]" style={{ bottom: 302 + 52 }}>
        <span className="flex items-center gap-[8px] text-[15.5px] font-medium" style={{ color: t.blue }}><X.globe c={t.blue} s={19} /> Everyone can reply</span>
        <span className="ml-auto flex gap-[22px]"><X.undo c={t.sub} s={22} /><span style={{ transform: 'scaleX(-1)' }}><X.undo c={t.sub} s={22} /></span></span>
      </div>
      <div className="absolute inset-x-0 flex h-[52px] items-center gap-[22px] px-[10px]" style={{ bottom: 302, borderTop: `0.5px solid ${t.line}` }}>
        {tools.map((Ic, i) => <Ic key={i} c={t.blue} s={21} />)}
        <span className="h-[19px] w-[19px] rounded-full" style={{ border: `2px solid ${t.line}` }} />
        <span className="ml-auto h-[22px] w-px" style={{ background: t.line }} />
        <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full" style={{ background: t.blue, opacity: 0.5 }}><X.plus c={t.bg} s={14} /></span>
      </div>
      <XKeyboard t={t} w={w} />
      <div className="absolute" style={{ height: h, width: 0 }} />
    </>
  )
}

/* ---------- side menu ---------- */

function DrawerPage({ s, people, t, w, h }: { s: XScreen; people: XPeople; t: XTheme; w: number; h: number }) {
  const me = people.user(s.viewerId)
  const other = s.otherAccountId ? people.user(s.otherAccountId) : undefined
  const pr = me.profile
  const panel = Math.round(w * 0.776)
  const items: [typeof X.person, string][] = [[X.person, 'Profile'], [X.badgeCheck, 'Subscription'], [X.history, 'History'], [X.phone, 'Calls'], [X.people, 'Communities'], [X.list, 'Lists'], [X.spaces, 'Spaces'], [X.rocket, 'Creator Studio']]
  return (
    <>
      {/* the timeline pushed to the side, dimmed */}
      <div className="absolute top-0 overflow-hidden rounded-l-[42px]" style={{ left: panel, width: w, height: h, background: t.dark ? '#16181c' : '#f2f2f2', boxShadow: `-1px 0 0 ${t.line}` }}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-[8px] px-[14px] pt-[20px]" style={{ height: 300, borderBottom: `0.5px solid ${t.line}`, marginTop: i ? 0 : 90 }}>
            <span className="h-[45px] w-[45px] shrink-0 rounded-full" style={{ background: t.dark ? '#2f3336' : '#dfe3e6' }} />
            <span className="mt-[60px] h-[200px] flex-1 rounded-[14px]" style={{ background: t.dark ? '#2f3336' : '#dfe3e6' }} />
          </div>
        ))}
        <div className="absolute inset-0" style={{ background: t.dark ? 'rgb(255 255 255 / 0.06)' : 'rgb(0 0 0 / 0.05)' }} />
      </div>
      <div className="absolute left-0 top-0" style={{ width: panel, height: h, background: t.bg }}>
        <div className="flex items-center px-[30px]" style={{ paddingTop: 57 }}>
          <XAvatar u={me} size={39} />
          <span className="ml-auto flex items-center gap-[19px]">
            {other && <XAvatar u={other} size={22} />}
            <span className="flex h-[23px] w-[23px] items-center justify-center rounded-full" style={{ border: `1.6px solid ${t.text}` }}><X.dots c={t.text} s={13} /></span>
          </span>
        </div>
        {me.name && <div className="mt-[10px] px-[30px]"><NameLine u={me} t={t} size={18} /></div>}
        <div className={`${me.name ? 'mt-[1px]' : 'mt-[15px]'} px-[30px] text-[16px]`} style={{ color: t.sub }}>@{me.handle}</div>
        <div className="mt-[12px] flex gap-[11px] px-[30px] text-[15.5px]" style={{ color: t.sub }}>
          <span><b className="font-normal" style={{ color: t.text }}>{pr?.following ?? '0'}</b> Following</span>
          <span><b className="font-normal" style={{ color: t.text }}>{pr?.followers ?? '0'}</b> Followers</span>
        </div>
        <div className="mt-[30px]">
          {items.map(([Ic, label]) => (
            <div key={label} className="flex h-[51px] items-center gap-[19px] px-[29px] text-[21px] font-bold"><Ic c={t.text} s={24} />{label}</div>
          ))}
        </div>
        <div className="mx-[30px] mt-[18px] h-px" style={{ background: t.line }} />
        <div className="mt-[30px] flex flex-col gap-[23px] px-[30px] text-[15.5px]">
          <span className="flex items-center gap-[24px]"><span className="h-[19px] w-[19px] rounded-full" style={{ background: t.text }} />Try Grok Bot<span className="-ml-[12px] rounded-full px-[9px] py-[2px] text-[14px]" style={{ background: 'rgb(255 122 0 / 0.15)', color: '#ff7a00' }}>New</span></span>
          <span className="flex items-center gap-[24px]"><X.gear c={t.text} s={19} />Settings and privacy</span>
          <span className="flex items-center gap-[24px]"><X.help c={t.text} s={19} />Help Center</span>
        </div>
      </div>
    </>
  )
}

/* ---------- any X screen ---------- */

export function XScreenView({ s }: { s: XScreen }) {
  const people = useXPeople(s.projectId)
  const t = xTheme(s.screen.darkMode)
  const { w, h } = useShaped(DEVICES[s.screen.device ?? 'pro'])
  if (!people) return null
  return (
    <XPhone s={s.screen} t={t} statusColor={s.kind === 'profile' ? '#ffffff' : undefined}>
      {s.kind === 'post' && <PostPage s={s} people={people} t={t} w={w} h={h} />}
      {s.kind === 'profile' && <ProfilePage s={s} people={people} t={t} w={w} />}
      {s.kind === 'notifications' && <NotificationsPage s={s} people={people} t={t} />}
      {s.kind === 'compose' && <ComposePage s={s} people={people} t={t} w={w} h={h} />}
      {s.kind === 'drawer' && <DrawerPage s={s} people={people} t={t} w={w} h={h} />}
    </XPhone>
  )
}


