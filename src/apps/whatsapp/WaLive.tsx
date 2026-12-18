import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Chat } from '../../db/schema'
import { chatMessages } from '../../db/messages'
import { createCharacter, updateCharacter } from '../../db/drafting'
import { setAppIdentity } from '../../lib/appIdentity'
import { useActiveStory } from '../../lib/activeStory'
import { useMode } from '../../lib/appearance'
import { Layer, DUR } from '../../ui/Layer'
import { PhonePreview } from '../../ui/PhonePreview'
import { ActionSheet, type SheetAction } from '../../ui/sheets'
import { DEVICES } from '../messages/PhoneScreen'
import { LiveCtx, useLive, useWaPeople, chatName, type Live, type Route, type Tab } from './common'
import { ChatRoom } from './ChatRoom'
import { ChatInfo, ChatTheme, EditMessage, EditProfile, GroupName, MediaPage, NewChat, NewGroup, Starred } from './Pages'
import { Archived, CallsTab, ChatsTab, CommunitiesTab, TabBar, totalUnread, UpdatesTab, useWaChats, YouTab } from './Tabs'
import { ChatShot, ShotCount } from './Shot'
import { ChatScrollProvider, ScrollBar, useChatScroll } from '../messages/chatScroll'
import { W } from './icons'
import { waTheme } from './theme'

const ACCOUNT = (story: string) => `wa.account.${story}`

function useWidth() {
  const [w, setW] = useState(() => Math.min(window.innerWidth, 500))
  useEffect(() => { const f = () => setW(Math.min(window.innerWidth, 500)); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  return w
}

export default function WaLive() {
  const navigate = useNavigate()
  const { storyId, stories } = useActiveStory()
  const people = useWaPeople(storyId)
  const mode = useMode('whatsapp')
  const t = waTheme(mode === 'dark')
  const w = useWidth()
  const [, bump] = useState(0)
  const [stack, setStack] = useState<{ r: Route; key: number; leaving?: boolean }[]>([])
  const [tab, setTab] = useState<Tab>('chats')
  const [sheet, setSheetRaw] = useState<{ title?: string; actions: SheetAction[]; id: number } | null>(null)
  const sheetId = useRef(0)
  const [splash, setSplash] = useState(true)
  const [shot, setShot] = useState<string | null>(null)
  const keyRef = useRef(1)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => { const id = setTimeout(() => setSplash(false), 1100); return () => clearTimeout(id) }, [])

  const saved = storyId ? localStorage.getItem(ACCOUNT(storyId)) : null
  const me = people?.chars.find((c) => c.id === saved)?.id ?? people?.chars[0]?.id
  const shotChat = useLiveQuery(() => (shot ? db.chats.get(shot) : undefined), [shot])
  const shotTotal = useLiveQuery(async () => (shot ? (await chatMessages(shot)).length : 0), [shot]) ?? 0

  const live: Live | null = useMemo(() => {
    if (!storyId || !people || !me) return null
    const switchTo = (id: string) => { localStorage.setItem(ACCOUNT(storyId), id); setStack([]); bump((n) => n + 1) }
    return {
      projectId: storyId, me, people, t,
      push: (r) => setStack((s) => [...s, { r, key: keyRef.current++ }]),
      pop: () => {
        setStack((s) => { const i = s.findLastIndex((x) => !x.leaving); return i < 0 ? s : s.map((x, j) => (j === i ? { ...x, leaving: true } : x)) })
        setTimeout(() => setStack((s) => s.filter((x) => !x.leaving)), DUR)
      },
      setTab,
      sheet: (title, actions) => setSheetRaw({ title, actions, id: ++sheetId.current }),
      shot: (id) => setShot(id),
      switchTo,
      addAccount: async () => {
        const name = prompt('Name for the new account')?.trim()
        if (!name) return
        const id = await createCharacter(storyId)
        await updateCharacter(id, { name, contactName: name })
        await setAppIdentity(id, 'whatsapp', { name })
        switchTo(id)
      },
    }
  }, [storyId, people, me, t])

  const empty = (msg: string, action: [string, () => void]) => (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-white px-8 text-center">
      <W.logo s={64} />
      <p className="text-[15px] text-[#86868b]">{msg}</p>
      <button type="button" onClick={action[1]} className="rounded-full bg-[#25d366] px-5 py-2 font-semibold text-white">{action[0]}</button>
      <button type="button" onClick={() => navigate('/home')} className="text-[15px] text-[#86868b]">Back to Home</button>
    </div>
  )
  if (stories?.length === 0) return empty('WhatsApp uses the characters from a story. Create a story and add characters first.', ['Open Drafting Kit', () => navigate('/drafting')])
  if (!storyId || !people) return <div className="h-full" style={{ background: t.bg }} />
  if (!people.chars.length || !live) return empty('Add characters to this story first. Each character is a WhatsApp account.', ['Open Story Info', () => navigate(`/drafting/${storyId}/info?section=characters`)])

  const top = stack.filter((x) => !x.leaving).at(-1)?.r
  const tabBar = !top
  const onTab = (x: Tab) => {
    if (x === tab) scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    setTab(x)
  }
  const openChat = (id: string) => setStack([{ r: { k: 'chat', id }, key: keyRef.current++ }])
  const exit = () => navigate('/home')

  return (
    <LiveCtx.Provider value={live}>
      <div className="relative mx-auto h-full overflow-hidden" style={{ width: w, background: t.bg, color: t.text, fontFamily: 'var(--font-sans)' }}>
        <div ref={scrollRef} key={tab + me} className="absolute inset-0 overflow-y-auto overscroll-contain">
          {tab === 'chats' && <ChatsTab />}
          {tab === 'updates' && <UpdatesTab />}
          {tab === 'calls' && <CallsTab />}
          {tab === 'communities' && <CommunitiesTab />}
          {tab === 'you' && <YouTab onExit={exit} />}
        </div>

        {stack.map(({ r, key, leaving }) => {
          const modal = r.k === 'newchat' || r.k === 'edit'
          return (
            <Layer key={key} modal={modal} leaving={!!leaving} onBack={live.pop} bg={t.bg}>
              {r.k === 'chat' && <ChatRoom id={r.id} w={w} />}
              {r.k === 'info' && <ChatInfo id={r.id} />}
              {r.k === 'theme' && <ChatTheme id={r.id} />}
              {r.k === 'media' && <MediaPage id={r.id} />}
              {r.k === 'starred' && <Starred id={r.id} />}
              {r.k === 'edit' && <EditMessage id={r.id} />}
              {r.k === 'newchat' && <NewChat onOpen={openChat} />}
              {r.k === 'newgroup' && <NewGroup />}
              {r.k === 'groupname' && <GroupName ids={r.ids} onCreated={openChat} />}
              {r.k === 'profile' && <EditProfile />}
              {r.k === 'archived' && <Archived />}
            </Layer>
          )
        })}

        {tabBar && <UnreadTabBar tab={tab} onTab={onTab} />}

        <div className="pointer-events-none absolute inset-0 z-50 flex flex-col items-center justify-center" style={{ background: t.bg, opacity: splash ? 1 : 0, transition: 'opacity .35s' }}>
          <W.logo c={t.green} s={64} />
          <div className="absolute bottom-[calc(env(safe-area-inset-bottom)+44px)] flex flex-col items-center">
            <div className="text-[15px]" style={{ color: t.sub }}>from</div>
            <div className="mt-[2px] flex items-center gap-[4px] text-[19px] font-semibold" style={{ color: t.green }}>
              <svg width="26" height="16" viewBox="0 0 26 16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M3 13C1.2 10 2 3 5 3c3.5 0 6.5 10 10 10 4.5 0 6.5-3 6.5-5.5S20 3 17.5 3C14 3 11 13 7 13c-2 0-3.2-1-4-2" /></svg>Meta
            </div>
          </div>
        </div>
        {shot && shotChat?.id === shot && (
          <ShotPreview key={shot} chat={shotChat} filename={`${chatName(shotChat, me!, people)} chat.png`} total={shotTotal} onClose={() => setShot(null)} />
        )}
        <ActionSheet open={!!sheet} onClose={() => { const id = sheet?.id; setSheetRaw((cur) => (cur?.id === id ? null : cur)) }} title={sheet?.title} actions={sheet?.actions ?? []} />
      </div>
    </LiveCtx.Provider>
  )
}

/** Save image: one screen of the chat, scrolled like the Messages preview (drag it, or the slider), or the whole chat with "Fit". */
function ShotPreview({ chat, filename, total, onClose }: { chat: Chat; filename: string; total: number; onClose: () => void }) {
  const [last, setLast] = useState<number | undefined>(undefined)
  const [h, setH] = useState<number>()
  const sc = useChatScroll(chat)
  return (
    <PhonePreview w={DEVICES.pro.w} h={DEVICES.pro.h} fitH={h} filename={filename} onClose={onClose}
      footer={(shape) => (shape === 'fit' ? (total > 5 ? <ShotCount value={last} onChange={setLast} total={total} /> : undefined) : <ScrollBar {...sc} />)}>
      <ChatScrollProvider value={sc.ctx}>
        <ChatShot id={chat.id} last={last} onMeasure={(v) => setH((cur) => (Math.abs((cur ?? 0) - v) > 1 ? v : cur))} />
      </ChatScrollProvider>
    </PhonePreview>
  )
}

function UnreadTabBar({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const L = useLive()
  const rows = useWaChats()
  return <TabBar tab={tab} onTab={onTab} unread={totalUnread(rows, L.me)} />
}
