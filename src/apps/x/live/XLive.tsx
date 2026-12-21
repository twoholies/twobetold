import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { PhonePreview } from '../../../ui/PhonePreview'
import { Layer } from '../../../ui/Layer'
import { ShapeCtx, useShaped, useSnapping } from '../../../ui/shape'
import { DEVICES } from '../../messages/PhoneScreen'
import { DEFAULT_SCREEN } from '../../../db/messages'
import type { ScreenSettings } from '../../../db/schema'
import { useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../db/schema'
import { useActiveStory } from '../../../lib/activeStory'
import { setAppMode, useMode } from '../../../lib/appearance'
import { ActionSheet, type SheetAction } from '../../../ui/sheets'
import { NameLine, XAvatar, XPhone, XTabBar, useXPeople } from '../common'
import { X } from '../icons'
import { xTheme } from '../theme'
import { LiveCtx, SAFE_TOP, useLive, type Live, type Route, type Tab } from './ctx'
import { LivePostPage, LivePostRow } from './LivePost'
import { LiveProfile, type PTab } from './LiveProfile'
import { LiveCompose, LiveEditProfile } from './LiveCompose'
import { ChatList, LiveDM } from './LiveDM'
import { HomeTab, LiveTabBar, NotifTab, SearchTab, SparkTab } from './LiveTabs'

const ACCOUNT = (story: string) => `x.account.${story}`
const DUR = 280

function useWidth() {
  const [w, setW] = useState(() => Math.min(window.innerWidth, 500))
  useEffect(() => { const f = () => setW(Math.min(window.innerWidth, 500)); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  return w
}

function PostHeader() {
  const L = useLive()
  const { t } = L
  return (
    <div className="sticky top-0 z-10" style={{ background: t.bg, paddingTop: SAFE_TOP }}>
      <div className="relative flex h-[44px] items-center justify-center">
        <button type="button" aria-label="Back" onClick={L.pop} className="absolute left-[12px] p-[4px]"><X.back c={t.text} s={22} /></button>
        <span className="text-[17px] font-bold">Post</span>
        <span className="absolute right-[14px] flex items-center gap-[22px]"><X.spark c={t.text} s={21} /><X.dots c={t.text} s={20} /></span>
      </div>
    </div>
  )
}

function ReplyBar({ id }: { id: string }) {
  const L = useLive()
  const { t } = L
  return (
    <div className="absolute inset-x-0 z-20 flex h-[50px] items-center gap-[9px] px-[9px]" style={{ bottom: 'calc(max(env(safe-area-inset-bottom), 8px) + 49px)', background: t.bg, borderTop: `0.5px solid ${t.line}` }}>
      <XAvatar u={L.people.user(L.me)} size={32} />
      <button type="button" onClick={() => L.push({ k: 'compose', replyTo: id })} className="flex h-[34px] flex-1 items-center rounded-full px-[12px] text-left text-[15px]" style={{ background: t.field, color: t.sub }}>Post your reply</button>
    </div>
  )
}

function Drawer({ open, onClose, onAccounts, onSettings, onAdd, onExit }: { open: boolean; onClose: () => void; onAccounts: () => void; onSettings: () => void; onAdd: () => void; onExit: () => void }) {
  const L = useLive()
  const { t } = L
  const me = L.people.user(L.me)
  const others = L.people.accounts.filter((c) => c.id !== L.me).slice(0, 2)
  const go = (r: Route) => () => { onClose(); L.push(r) }
  const plus = ({ c, s = 24 }: { c: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="8.5" /><path d="M12 8v8M8 12h8" /></svg>
  const pencil = ({ c, s = 24 }: { c: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinejoin="round"><path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z" /><path d="m13.5 7 3 3" /></svg>
  const items: [(p: { c: string; s?: number }) => React.ReactNode, string, () => void][] = [
    [X.person, 'Profile', go({ k: 'profile', id: L.me })],
    [X.list, 'Lists', go({ k: 'lists' })],
    [(p) => <X.bookmark {...p} />, 'Bookmarks', go({ k: 'bookmarks' })],
    [pencil, 'Edit profile', go({ k: 'edit' })],
    [plus, 'Add account', () => { onClose(); onAdd() }],
    [X.logo, 'Exit X', onExit],
  ]
  return (
    <div className="absolute inset-0 z-[35]" style={{ pointerEvents: open ? 'auto' : 'none' }}>
      <div className="absolute inset-0" onClick={onClose} style={{ background: t.dark ? 'rgb(91 112 131 / 0.25)' : 'rgb(0 0 0 / 0.2)', opacity: open ? 1 : 0, transition: `opacity ${DUR}ms` }} />
      <div className="absolute inset-y-0 left-0 w-[78%] overflow-y-auto" style={{ background: t.bg, transform: open ? 'none' : 'translateX(-100%)', transition: `transform ${DUR}ms cubic-bezier(.2,.8,.2,1)`, paddingTop: `calc(${SAFE_TOP} + 10px)` }}>
        <div className="flex items-center px-[24px]">
          <X.logo c={t.text} s={22} />
          <span className="ml-auto flex items-center gap-[14px]">
            {others.map((c) => <button key={c.id} type="button" aria-label="Switch account" onClick={() => { localStorage.setItem(ACCOUNT(L.projectId), c.id); window.dispatchEvent(new Event('x-account')); onClose() }}><XAvatar u={L.people.user(c.id)} size={24} /></button>)}
            <button type="button" aria-label="Accounts" onClick={onAccounts} className="flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ border: `1.6px solid ${t.text}` }}><X.dots c={t.text} s={14} /></button>
          </span>
        </div>
        <button type="button" onClick={go({ k: 'profile', id: L.me })} className="mt-[18px] flex w-full items-center gap-[12px] px-[24px] text-left">
          <XAvatar u={me} size={44} />
          <span className="min-w-0 leading-[20px]">{me.name && <NameLine u={me} t={t} size={17} />}<span className="block truncate text-[15px]" style={{ color: t.sub }}>@{me.handle}</span></span>
        </button>
        <div className="mt-[12px] flex gap-[12px] px-[24px] text-[15px]" style={{ color: t.sub }}>
          <span><b className="font-bold" style={{ color: t.text }}>{me.profile?.following ?? '0'}</b> Following</span>
          <span><b className="font-bold" style={{ color: t.text }}>{me.profile?.followers ?? '0'}</b> Followers</span>
        </div>
        <div className="mt-[18px]">
          {items.map(([Ic, label, on]) => <button key={label} type="button" onClick={on} className="flex h-[54px] w-full items-center gap-[20px] px-[23px] text-[20px] font-bold"><Ic c={t.text} s={24} />{label}</button>)}
        </div>
        <div className="mx-[24px] mt-[10px] h-px" style={{ background: t.line }} />
        <div className="mt-[20px] flex flex-col items-start gap-[22px] px-[24px] pb-[40px] text-[15px]">
          <button type="button" onClick={onSettings} className="flex items-center gap-[22px]"><X.gear c={t.text} s={19} />Settings and privacy</button>
        </div>
      </div>
    </div>
  )
}

type Shot = { id: string; profile?: PTab }

// Position the content explicitly so the PNG clone retains the selected view.
function XShot({ target, limit, onMeasure }: { target: Shot; limit?: number; onMeasure: (h: number) => void }) {
  const { id, profile } = target
  const L = useLive()
  const { t } = L
  const shape = useContext(ShapeCtx)
  const { w, h } = useShaped(DEVICES.pro)
  const snapping = useSnapping()
  const body = useRef<HTMLDivElement>(null)
  const drag = useRef<{ y: number; offset: number; scale: number } | null>(null)
  const [height, setHeight] = useState(0)
  const [offset, setOffset] = useState(0)
  const top = profile ? 47 : 91
  const bottom = shape === 'screen' ? (profile ? 81 : 131) : 26
  const max = Math.max(0, height + top + bottom - h)
  const move = (y: number) => setOffset(Math.max(0, Math.min(max, Math.round(y))))
  useLayoutEffect(() => {
    const el = body.current!
    const measure = () => {
      setHeight(el.offsetHeight)
      onMeasure(top + el.offsetHeight + 26)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [onMeasure, top])
  useLayoutEffect(() => { setOffset(y => Math.min(y, max)) }, [max])
  return (
    <XPhone s={{ ...DEFAULT_SCREEN, darkMode: t.dark } as ScreenSettings} t={t}>
      {!profile && (
        <div className="absolute inset-x-0 top-[47px] flex h-[44px] items-center justify-center">
          <span className="absolute left-[16px]"><X.back c={t.text} s={22} /></span>
          <span className="text-[17px] font-bold">Post</span>
          <span className="absolute right-[18px]"><X.dots c={t.text} s={20} /></span>
        </div>
      )}
      <div className="absolute inset-x-0 overflow-hidden select-none" style={{ top, bottom, touchAction: 'none', cursor: max ? 'grab' : undefined }}
        onPointerDown={e => {
          if (!max || snapping || !e.isPrimary) return
          const el = e.currentTarget
          el.setPointerCapture(e.pointerId)
          drag.current = { y: e.clientY, offset, scale: el.getBoundingClientRect().width / w }
        }}
        onPointerMove={e => {
          const d = drag.current
          if (d && e.isPrimary && !snapping) move(d.offset + (d.y - e.clientY) / d.scale)
        }}
        onLostPointerCapture={() => { drag.current = null }}
        onWheel={e => { if (!snapping) move(offset + e.deltaY) }}>
        <div ref={body} inert className="absolute inset-x-0 flow-root pointer-events-none" style={{ top: -offset }}>
          {profile ? <LiveProfile id={id} w={w} preview={profile} /> : <LivePostPage id={id} w={w} shot limit={limit} />}
        </div>
      </div>
      {shape === 'screen' && (
        <>
          {!profile && <div className="absolute inset-x-0 z-20 flex h-[50px] items-center gap-[9px] px-[9px]" style={{ bottom: 81, background: t.bg, borderTop: `0.5px solid ${t.line}` }}>
            <XAvatar u={L.people.user(L.me)} size={32} />
            <span className="flex h-[34px] flex-1 items-center rounded-full px-[12px] text-[15px]" style={{ background: t.field, color: t.sub }}>Post your reply</span>
          </div>}
          <XTabBar t={t} active="home" />
        </>
      )}
    </XPhone>
  )
}

/** Under the preview: how many replies go into the picture. */
function ShotReplies({ value, onChange, total }: { value: number | undefined; onChange: (v: number | undefined) => void; total: number }) {
  const opts: [string, number | undefined][] = [['Post only', 0], ['1 reply', 1], ['3 replies', 3], ['All', undefined]]
  return (
    <div className="flex rounded-full bg-[rgb(255_255_255/0.1)] p-1" role="radiogroup" aria-label="Replies in the image">
      {opts.filter(([, n]) => n === undefined || n === 0 || n <= Math.max(1, total)).map(([label, n]) => (
        <button key={label} type="button" role="radio" aria-checked={value === n} onClick={() => onChange(n)}
          className={`flex-1 rounded-full py-1.5 text-[13.5px] ${value === n ? 'bg-white font-semibold text-black' : 'text-white/70'}`}>{label}</button>
      ))}
    </div>
  )
}

function SubPage({ title, children }: { title: string; children: React.ReactNode }) {
  const L = useLive()
  const { t } = L
  return (
    <div className="absolute inset-0 overflow-y-auto overscroll-contain">
      <div className="sticky top-0 z-10" style={{ background: t.bg, paddingTop: SAFE_TOP, borderBottom: `0.5px solid ${t.line}` }}>
        <div className="relative flex h-[44px] items-center px-[12px]">
          <button type="button" aria-label="Back" onClick={L.pop} className="p-[4px]"><X.back c={t.text} s={22} /></button>
          <span className="ml-[22px] min-w-0 leading-[18px]"><span className="block text-[17px] font-bold">{title}</span><span className="block truncate text-[13px]" style={{ color: t.sub }}>@{L.people.user(L.me).handle}</span></span>
        </div>
      </div>
      {children}
      <div className="h-[140px]" />
    </div>
  )
}

function Bookmarks({ w }: { w: number }) {
  const L = useLive()
  const list = L.posts.filter((p) => p.bookmarkedBy.includes(L.me)).sort((a, b) => b.createdAt - a.createdAt)
  return (
    <SubPage title="Bookmarks">
      {list.map((p) => <LivePostRow key={p.id} p={p} w={w} />)}
      {!list.length && <div className="px-[30px] pt-[50px]"><div className="text-[28px] font-extrabold leading-[32px]">Save posts for later</div><div className="mt-[8px] text-[15px]" style={{ color: L.t.sub }}>Bookmark posts to easily find them again in the future.</div></div>}
    </SubPage>
  )
}

function Lists() {
  const L = useLive()
  return (
    <SubPage title="Lists">
      <div className="px-[30px] pt-[50px]"><div className="text-[28px] font-extrabold leading-[32px]">You haven’t created any Lists yet</div><div className="mt-[8px] text-[15px]" style={{ color: L.t.sub }}>When you do, they’ll show up here.</div></div>
    </SubPage>
  )
}

export default function XLive() {
  const { storyId, stories } = useActiveStory()
  return <StoryX key={storyId} storyId={storyId} empty={stories?.length === 0} />
}

function StoryX({ storyId, empty }: { storyId: string; empty: boolean }) {
  const navigate = useNavigate()
  const people = useXPeople(storyId)
  const mode = useMode('x')
  const t = xTheme(mode === 'dark')
  const w = useWidth()
  const posts = useLiveQuery(() => (storyId ? db.xPosts.where({ projectId: storyId }).toArray() : []), [storyId])
  const [, bump] = useState(0)
  const [stack, setStack] = useState<{ r: Route; key: number; leaving?: boolean }[]>([])
  const [tab, setTabState] = useState<Tab>('home')
  const [drawer, setDrawer] = useState(false)
  const [sheet, setSheetRaw] = useState<{ title?: string; actions: SheetAction[]; id: number } | null>(null)
  const sheetId = useRef(0)
  const setSheet = (v: { title?: string; actions: SheetAction[] } | null) => setSheetRaw(v ? { ...v, id: ++sheetId.current } : null)
  const [splash, setSplash] = useState(true)
  const [shot, setShot] = useState<Shot | null>(null)
  const [shotH, setShotH] = useState<number | undefined>(undefined)
  const [shotLimit, setShotLimit] = useState<number | undefined>(0)
  const keyRef = useRef(1)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => { const id = setTimeout(() => setSplash(false), 900); return () => clearTimeout(id) }, [])
  useEffect(() => { const f = () => bump((n) => n + 1); window.addEventListener('x-account', f); return () => window.removeEventListener('x-account', f) }, [])

  const saved = storyId ? localStorage.getItem(ACCOUNT(storyId)) : null
  const me = people?.accounts.find((c) => c.id === saved)?.id ?? people?.accounts[0]?.id

  const live: Live | null = useMemo(() => {
    if (!storyId || !people || !posts || !me) return null
    const byId = new Map(posts.map((p) => [p.id, p]))
    return {
      projectId: storyId, me, people, t, posts, byId,
      push: (r) => setStack((s) => [...s, { r, key: keyRef.current++ }]),
      pop: () => {
        setStack((s) => { const i = s.findLastIndex((x) => !x.leaving); return i < 0 ? s : s.map((x, j) => (j === i ? { ...x, leaving: true } : x)) })
        setTimeout(() => setStack((s) => s.filter((x) => !x.leaving)), DUR)
      },
      setTab: (x) => setTabState(x),
      openDrawer: () => setDrawer(true),
      shot: (id) => setShot({ id }),
      sheet: (title, actions) => setSheet({ title, actions }),
    }
  }, [storyId, people, posts, me, t])

  if (empty) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-black px-8 text-center text-[#e7e9ea]">
        <X.logo c="#e7e9ea" s={44} />
        <p className="text-[15px] text-[#71767b]">X uses the characters from a story. Create a story and add characters first.</p>
        <button type="button" onClick={() => navigate('/drafting')} className="rounded-full bg-[#e7e9ea] px-5 py-2 font-bold text-black">Open Drafting Kit</button>
        <button type="button" onClick={() => navigate('/home')} className="text-[15px] text-[#71767b]">Back to Home</button>
      </div>
    )
  }
  if (!storyId || !people) return <div className="h-full bg-black" />
  if (!people.accounts.length || !live) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-black px-8 text-center text-[#e7e9ea]">
        <X.logo c="#e7e9ea" s={44} />
        <p className="text-[15px] text-[#71767b]">Add characters to this story first. Each character can have multiple X accounts.</p>
        <button type="button" onClick={() => navigate('/home')} className="rounded-full bg-[#e7e9ea] px-5 py-2 font-bold text-black">Back</button>
      </div>
    )
  }

  const top = stack.filter((x) => !x.leaving).at(-1)?.r
  const tabBar = !top || (top.k !== 'compose' && top.k !== 'edit' && top.k !== 'dm')
  const onTab = (x: Tab) => {
    if (stack.length) { setStack([]) }
    if (x === tab && !stack.length) scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    setTabState(x)
  }
  const exit = () => navigate('/home')
  const switchAccount = (id: string) => {
    localStorage.setItem(ACCOUNT(storyId), id)
    setDrawer(false)
    setStack([])
    bump(n => n + 1)
  }
  const accounts = () => setSheet({ title: 'Switch account', actions: [
    ...people.accounts.map((c) => ({ label: `@${people.user(c.id).handle}`, selected: c.id === me, icon: <XAvatar u={people.user(c.id)} size={28} />, onClick: () => switchAccount(c.id) })),
    { label: 'Add account', onClick: addAccount },
  ] })
  const addAccount = () => setSheet({
    title: 'Choose a character',
    actions: people.characters.map(c => ({
      label: c.name || c.contactName || 'Unnamed',
      icon: <XAvatar u={{ ...people.user(c.id), name: c.name, avatarAssetId: c.avatarAssetId }} size={28} />,
      onClick: () => { setDrawer(false); live.push({ k: 'edit', characterId: c.id }) },
    })),
  })
  const settings = () => setSheet({ title: 'Settings', actions: [
    { label: mode === 'dark' ? 'Light mode' : 'Dark mode', onClick: () => { setDrawer(false); setAppMode('x', mode === 'dark' ? 'light' : 'dark') } },
    { label: 'Exit X', tone: 'danger' as const, onClick: exit },
  ] })

  return (
    <LiveCtx.Provider value={live}>
      <div className="relative mx-auto h-full overflow-hidden" style={{ width: w, background: t.bg, color: t.text, fontFamily: 'var(--font-x)' }}>
        <div ref={scrollRef} key={tab} className="absolute inset-0 overflow-y-auto overscroll-contain">
          {tab === 'home' && <HomeTab w={w} />}
          {tab === 'search' && <SearchTab w={w} />}
          {tab === 'spark' && <SparkTab />}
          {tab === 'bell' && <NotifTab />}
          {tab === 'chat' && <ChatList />}
        </div>
        {(tab === 'home' || tab === 'bell') && (
          <button type="button" aria-label="Post" onClick={() => live.push({ k: 'compose' })} className="absolute right-[14px] z-20 flex h-[56px] w-[56px] items-center justify-center rounded-full"
            style={{ bottom: 'calc(max(env(safe-area-inset-bottom), 8px) + 66px)', background: t.blue, boxShadow: '0 4px 14px rgb(0 0 0 / 0.3)' }}><X.plus c="#fff" s={26} /></button>
        )}

        {stack.map(({ r, key, leaving }) => {
          const modal = r.k === 'compose' || r.k === 'edit'
          return (
            <Layer key={key} modal={modal} leaving={!!leaving} onBack={live.pop} bg={t.bg}>
              {r.k === 'post' && <><div className="absolute inset-0 overflow-y-auto overscroll-contain"><PostHeader /><LivePostPage id={r.id} w={w} /></div><ReplyBar id={r.id} /></>}
              {r.k === 'profile' && <div className="absolute inset-0 overflow-y-auto overscroll-contain"><LiveProfile id={r.id} w={w} onSave={profile => setShot({ id: r.id, profile })} /></div>}
              {r.k === 'compose' && <LiveCompose replyTo={r.replyTo} quote={r.quote} edit={r.edit} w={w} />}
              {r.k === 'bookmarks' && <Bookmarks w={w} />}
              {r.k === 'lists' && <Lists />}
              {r.k === 'edit' && <LiveEditProfile characterId={r.characterId} onCreated={switchAccount} />}
              {r.k === 'dm' && <LiveDM id={r.id} />}
            </Layer>
          )
        })}

        {tabBar && <div className="absolute inset-x-0 bottom-0 z-30"><LiveTabBar tab={stack.length ? null : tab} onTab={onTab} /></div>}
        <Drawer open={drawer} onClose={() => setDrawer(false)} onAccounts={accounts} onSettings={settings} onAdd={addAccount} onExit={exit} />

        <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center" style={{ background: t.bg, opacity: splash ? 1 : 0, transition: 'opacity .35s' }}>
          <X.logo c={t.text} s={74} />
        </div>
        {shot && (
          <PhonePreview w={DEVICES.pro.w} h={DEVICES.pro.h} fitH={shotH} filename={`${people.user(shot.profile ? shot.id : live.byId.get(shot.id)?.authorId ?? me ?? '').handle} ${shot.profile ? 'profile' : 'post'}.png`} onClose={() => setShot(null)}
            footer={<><p className="text-center text-[13px] text-white/70">Swipe up or down to frame the image</p>{!shot.profile && <ShotReplies value={shotLimit} onChange={setShotLimit} total={live.posts.filter((p) => p.replyToId === shot.id).length} />}</>}>
            <XShot target={shot} limit={shotLimit} onMeasure={setShotH} />
          </PhonePreview>
        )}
        <ActionSheet open={!!sheet} onClose={() => { const id = sheet?.id; setSheetRaw((cur) => (cur?.id === id ? null : cur)) }} title={sheet?.title} actions={sheet?.actions ?? []} />
      </div>
    </LiveCtx.Provider>
  )
}
