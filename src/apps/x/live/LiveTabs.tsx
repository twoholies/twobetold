import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../db/schema'
import { ago } from '../../../db/xlive'
import { asApp } from '../../../lib/appIdentity'
import Avatar from '../../../ui/Avatar'
import { NameLine, XAvatar, XText } from '../common'
import { X } from '../icons'
import { LivePostRow } from './LivePost'
import { SAFE_TOP, useLive, type Tab } from './ctx'

function TopBar({ children, left, right }: { children: React.ReactNode; left?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="relative flex h-[44px] items-center justify-center">
      <span className="absolute left-[14px] flex items-center">{left}</span>
      {children}
      <span className="absolute right-[14px] flex items-center">{right}</span>
    </div>
  )
}

function MeButton() {
  const L = useLive()
  return <button type="button" aria-label="Menu" onClick={L.openDrawer}><XAvatar u={L.people.user(L.me)} size={30} /></button>
}

function Tabs<T extends string>({ items, value, onChange }: { items: [T, React.ReactNode][]; value: T; onChange: (v: T) => void }) {
  const { t } = useLive()
  return (
    <div className="flex h-[44px]" style={{ borderBottom: `0.5px solid ${t.line}` }}>
      {items.map(([k, label]) => (
        <button key={k} type="button" onClick={() => onChange(k)} className="relative flex flex-1 items-center justify-center gap-[5px] text-[15px] font-bold" style={{ color: value === k ? t.text : t.sub }}>
          {label}
          {value === k && <span className="absolute bottom-0 h-[3.5px] w-[58px] rounded-full" style={{ background: t.blue }} />}
        </button>
      ))}
    </div>
  )
}

function Empty({ title, body }: { title: string; body: string }) {
  const { t } = useLive()
  return (
    <div className="px-[30px] pt-[50px]">
      <div className="text-[28px] font-extrabold leading-[32px]">{title}</div>
      <div className="mt-[8px] text-[15px] leading-[20px]" style={{ color: t.sub }}>{body}</div>
    </div>
  )
}

/* ---------- Home ---------- */
export function HomeTab({ w }: { w: number }) {
  const L = useLive()
  const { t } = L
  const [feed, setFeed] = useState<'foryou' | 'following'>('foryou')
  const following = L.people.profile(L.me)?.followingIds ?? []
  type Item = { key: string; post: (typeof L.posts)[number]; by?: string; at: number }
  const items: Item[] = []
  for (const p of L.posts) {
    if (p.replyToId) continue
    if (feed === 'following' && p.authorId !== L.me && !following.includes(p.authorId)) continue
    items.push({ key: p.id, post: p, at: p.createdAt })
  }
  // reposts by people you follow show again with “… reposted”
  for (const p of L.posts) for (const who of p.repostedBy) {
    if (who === p.authorId) continue
    if (feed === 'following' && who !== L.me && !following.includes(who)) continue
    items.push({ key: `${p.id}-${who}`, post: p, by: who === L.me ? 'You reposted' : `${L.people.user(who).name || L.people.user(who).handle} reposted`, at: p.createdAt + 1 })
  }
  items.sort((a, b) => b.at - a.at)
  return (
    <>
      <div className="sticky top-0 z-10" style={{ background: t.dark ? 'rgb(0 0 0 / 0.85)' : 'rgb(255 255 255 / 0.85)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', paddingTop: SAFE_TOP }}>
        <TopBar left={<MeButton />}><X.logo c={t.text} s={26} /></TopBar>
        <Tabs items={[['foryou', <>For you <X.chevronDown c={feed === 'foryou' ? t.text : t.sub} s={12} /></>], ['following', 'Following']]} value={feed} onChange={setFeed} />
      </div>
      {items.map((it) => <LivePostRow key={it.key} p={it.post} w={w} by={it.by} />)}
      {!items.length && <Empty title={feed === 'following' ? 'Nothing from people you follow' : 'Welcome to X!'} body={feed === 'following' ? 'Follow accounts from their profile to see their posts here.' : 'Tap the + button to post. Switch accounts from the menu (your photo, top left) to post as other characters.'} />}
      <div className="h-[140px]" />
    </>
  )
}

/* ---------- Notifications: built from what the characters did ---------- */
type N = { key: string; icon: 'like' | 'repost' | 'reply' | 'person'; who: string[]; text: string; at: number; snippet?: string; postId?: string; thumb?: string; mention?: boolean }

export function NotifTab() {
  const L = useLive()
  const { t } = L
  const [tab, setTab] = useState<'all' | 'priority' | 'mentions'>('all')
  const profiles = useLiveQuery(() => db.xProfiles.where({ projectId: L.projectId }).toArray(), [L.projectId]) ?? []
  const me = L.people.user(L.me)
  const list: N[] = []
  for (const p of L.posts) {
    if (p.authorId === L.me) {
      const kind = p.replyToId ? 'reply' : 'post'
      const likes = p.likedBy.filter((x) => x !== L.me)
      if (likes.length) list.push({ key: `l${p.id}`, icon: 'like', who: likes.slice().reverse(), text: `liked your ${kind}`, at: p.createdAt + 60_000, snippet: p.text, postId: p.id, thumb: p.assetIds[0] })
      const reps = p.repostedBy.filter((x) => x !== L.me)
      if (reps.length) list.push({ key: `r${p.id}`, icon: 'repost', who: reps.slice().reverse(), text: `reposted your ${kind}`, at: p.createdAt + 90_000, snippet: p.text, postId: p.id, thumb: p.assetIds[0] })
    }
    const parent = p.replyToId ? L.byId.get(p.replyToId) : undefined
    const mentioned = new RegExp(`@${me.handle}\\b`, 'i').test(p.text)
    if (p.authorId !== L.me && (parent?.authorId === L.me || mentioned)) list.push({ key: `m${p.id}`, icon: 'reply', who: [p.authorId], text: p.text, at: p.createdAt, postId: p.id, mention: true })
    if (p.authorId !== L.me && p.quoteId && L.byId.get(p.quoteId)?.authorId === L.me) list.push({ key: `q${p.id}`, icon: 'repost', who: [p.authorId], text: 'quoted your post', at: p.createdAt, snippet: p.text, postId: p.id })
  }
  const fans = profiles.filter((p) => p.characterId !== L.me && p.followingIds?.includes(L.me)).map((p) => p.characterId)
  if (fans.length) list.push({ key: 'follow', icon: 'person', who: fans, text: 'followed you', at: Math.max(0, ...profiles.map((p) => p.updatedAt)) })
  list.sort((a, b) => b.at - a.at)
  const shown = tab === 'mentions' ? list.filter((n) => n.mention) : list
  return (
    <>
      <div className="sticky top-0 z-10" style={{ background: t.bg, paddingTop: SAFE_TOP }}>
        <TopBar left={<MeButton />} right={<X.gear c={t.text} s={22} />}><span className="text-[17px] font-bold">Notifications</span></TopBar>
        <Tabs items={[['all', <><X.bell c={tab === 'all' ? t.text : t.sub} s={18} />All</>], ['priority', 'Priority'], ['mentions', 'Mentions']]} value={tab} onChange={setTab} />
      </div>
      {shown.map((n) => n.mention ? (
        <div key={n.key}>{L.byId.get(n.postId!) && <LivePostRow p={L.byId.get(n.postId!)!} w={393} />}</div>
      ) : (
        <button key={n.key} type="button" onClick={() => (n.postId ? L.push({ k: 'post', id: n.postId }) : L.push({ k: 'profile', id: n.who[0] }))}
          className="flex w-full px-[8.5px] pb-[13px] pt-[13px] text-left" style={{ borderBottom: `0.5px solid ${t.line}` }}>
          <span className="flex w-[44px] shrink-0 justify-center pt-[4px]">
            {n.icon === 'like' ? <X.like c={t.like} s={22} filled /> : n.icon === 'repost' ? <X.repost c={t.repost} s={22} /> : <X.person c={t.blue} s={22} />}
          </span>
          <div className="ml-[8px] min-w-0 flex-1">
            <div className="flex gap-[2px]">{n.who.slice(0, 8).map((id) => <XAvatar key={id} u={L.people.user(id)} size={32} />)}</div>
            <div className="mt-[8px] text-[15px] leading-[20px]">
              <NameLine u={L.people.user(n.who[0])} t={t} size={15} className="mr-[4px] max-w-full align-bottom" />
              {n.who.length === 2 && <>and <NameLine u={L.people.user(n.who[1])} t={t} size={15} className="mr-[4px] align-bottom" /></>}
              {n.who.length > 2 && <span>and {n.who.length - 1} others </span>}
              <span>{n.text}</span><span style={{ color: t.sub }}> · {ago(n.at)}</span>
            </div>
            {n.snippet && <div className="mt-[4px] line-clamp-3 text-[15px] leading-[20px]" style={{ color: t.sub }}>{n.snippet}</div>}
          </div>
        </button>
      ))}
      {!shown.length && <Empty title={tab === 'mentions' ? 'Nothing to see here — yet' : 'Join the conversation'} body={tab === 'mentions' ? 'When someone mentions you, you’ll find it here.' : 'When other characters like, repost or reply to your posts, you’ll see it here.'} />}
      <div className="h-[140px]" />
    </>
  )
}

/* ---------- Chat list (DMs come next) ---------- */
export function ChatTab() {
  const L = useLive()
  const { t } = L
  const chats = useLiveQuery(() => db.chats.where({ projectId: L.projectId }).filter((c) => c.app === 'x' && c.povCharacterId === L.me).toArray(), [L.projectId, L.me]) ?? []
  const chars = new Map(L.people.chars.map((c) => [c.id, asApp(c, 'x')]))
  return (
    <>
      <div className="sticky top-0 z-10" style={{ background: t.bg, paddingTop: SAFE_TOP }}>
        <TopBar left={<MeButton />} right={<span className="flex items-center gap-[4px] text-[15px] font-bold">All <X.chevronDown c={t.text} s={12} /></span>}><span className="text-[17px] font-bold">Chat</span></TopBar>
        <div className="mx-[12px] mb-[8px] mt-[4px] flex h-[36px] items-center gap-[8px] rounded-full px-[12px] text-[15px]" style={{ background: t.field, color: t.sub }}><X.search c={t.sub} s={16} /> Search</div>
      </div>
      {chats.map((c) => {
        const other = chars.get(c.participantIds[0])
        const name = c.isGroup ? c.groupName || 'Group' : L.people.user(c.participantIds[0]).name || other?.name || 'Chat'
        return (
          <div key={c.id} className="flex items-center gap-[12px] px-[12px] py-[9px]">
            <Avatar assetId={c.isGroup ? c.groupAvatarAssetId : L.people.user(c.participantIds[0]).avatarAssetId} name={name} size={46} />
            <div className="min-w-0 flex-1"><div className="text-[15px] font-bold">{name}</div><div className="truncate text-[14.5px]" style={{ color: t.sub }}>@{L.people.user(c.participantIds[0]).handle}</div></div>
          </div>
        )
      })}
      {!chats.length && <Empty title="Welcome to your inbox!" body="Chats between characters come with the X DM update." />}
    </>
  )
}

/* ---------- Search ---------- */
export function SearchTab({ w }: { w: number }) {
  const L = useLive()
  const { t } = L
  const [q, setQ] = useState('')
  const s = q.trim().toLowerCase()
  const accounts = L.people.chars.map((c) => L.people.user(c.id)).filter((u) => !s || u.handle.toLowerCase().includes(s) || u.name.toLowerCase().includes(s))
  const posts = s ? L.posts.filter((p) => p.text.toLowerCase().includes(s)).sort((a, b) => b.createdAt - a.createdAt) : []
  return (
    <>
      <div className="sticky top-0 z-10 flex items-center gap-[12px] px-[14px] pb-[8px]" style={{ background: t.bg, paddingTop: `calc(${SAFE_TOP} + 6px)` }}>
        <MeButton />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="h-[36px] min-w-0 flex-1 rounded-full px-[14px] text-[15px] outline-none" style={{ background: t.field, color: t.text }} />
        <X.gear c={t.text} s={22} />
      </div>
      <div className="px-[14px] pb-[6px] pt-[10px] text-[19px] font-extrabold">{s ? 'People' : 'Who to follow'}</div>
      {accounts.filter((u) => u.id !== L.me).map((u) => (
        <button key={u.id} type="button" onClick={() => L.push({ k: 'profile', id: u.id! })} className="flex w-full items-center gap-[10px] px-[14px] py-[9px] text-left">
          <XAvatar u={u} size={42} />
          <div className="min-w-0 flex-1 leading-[19px]"><NameLine u={u} t={t} size={15} /><div className="truncate text-[15px]" style={{ color: t.sub }}>@{u.handle}</div>
            {u.profile?.bio && <div className="truncate text-[15px]"><XText text={u.profile.bio} t={t} /></div>}</div>
        </button>
      ))}
      {posts.length > 0 && <div className="mt-[8px]" style={{ borderTop: `0.5px solid ${t.line}` }}>{posts.map((p) => <LivePostRow key={p.id} p={p} w={w} />)}</div>}
      <div className="h-[140px]" />
    </>
  )
}

export function SparkTab() {
  const L = useLive()
  const { t } = L
  return (
    <div className="flex h-full flex-col" style={{ paddingTop: SAFE_TOP }}>
      <TopBar left={<MeButton />}><span /></TopBar>
      <div className="flex flex-1 flex-col items-center justify-center gap-[14px]"><X.spark c={t.text} s={56} /></div>
      <div className="mx-[12px] mb-[110px] flex h-[48px] items-center rounded-[24px] px-[16px] text-[16px]" style={{ background: t.field, color: t.sub }}>Ask anything</div>
    </div>
  )
}

/* ---------- Tab bar ---------- */
export function LiveTabBar({ tab, onTab }: { tab: Tab | null; onTab: (t: Tab) => void }) {
  const { t } = useLive()
  const s = 23
  const items: [Tab, (a: boolean) => React.ReactNode][] = [
    ['home', (a) => <X.home c={t.text} s={s} filled={a} />],
    ['search', () => <X.search c={t.text} s={s} />],
    ['spark', () => <X.spark c={t.text} s={s} />],
    ['bell', (a) => <X.bell c={t.text} s={s} filled={a} />],
    ['chat', (a) => <X.chat c={t.text} s={s} filled={a} />],
  ]
  return (
    <div className="absolute inset-x-0 bottom-0 z-20" style={{ background: t.bg, borderTop: `0.5px solid ${t.line}`, paddingBottom: 'max(env(safe-area-inset-bottom), 8px)' }}>
      <div className="flex h-[49px] items-center justify-around px-[6px]">
        {items.map(([k, icon]) => <button key={k} type="button" aria-label={k} onClick={() => onTab(k)} className="flex h-full flex-1 items-center justify-center">{icon(tab === k)}</button>)}
      </div>
    </div>
  )
}
