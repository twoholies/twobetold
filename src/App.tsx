import { lazy, Suspense, useEffect, useRef } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router'
import { appOfPath, useMode } from './lib/appearance'
import Loading from './screens/Loading'
import Home from './screens/Home'
import { APPS } from './apps/registry'
import Placeholder from './apps/Placeholder'
import UpdateBanner from './ui/UpdateBanner'

// Each app is loaded the first time it is opened (and fetched in the background after START),
// so the first screen comes up quickly.
const load = {
  batch: () => import('./apps/batch'),
  settings: () => import('./apps/settings'),
  drafting: () => import('./apps/drafting'),
  messages: () => import('./apps/messages'),
  instagram: () => import('./apps/instagram'),
  facetime: () => import('./apps/facetime'),
  tiktok: () => import('./apps/tiktok'),
  bereal: () => import('./apps/bereal'),
  lockscreen: () => import('./apps/lockscreen'),
  x: () => import('./apps/x'),
  whatsapp: () => import('./apps/whatsapp'),
}
const BatchApp = lazy(load.batch)
const SettingsApp = lazy(load.settings)
const DraftingApp = lazy(load.drafting)
const MessagesApp = lazy(load.messages)
const InstagramApp = lazy(load.instagram)
const FaceTimeApp = lazy(load.facetime)
const TikTokApp = lazy(load.tiktok)
const BeRealApp = lazy(load.bereal)
const LockscreenApp = lazy(load.lockscreen)
const XApp = lazy(load.x)
const WhatsAppApp = lazy(load.whatsapp)

/** Fetch every app in the background (called once the splash is done). */
export const preloadApps = () => Object.values(load).forEach((f) => f().catch(() => undefined))

export default function App() {
  const { pathname } = useLocation()
  const app = appOfPath(pathname)
  const navType = useNavigationType()
  // iOS-like page transitions: opening an app zooms in from Home, a new page slides in from the right,
  // going back slides in from the left. The animation leaves no transform behind (fixed overlays stay put).
  const prev = useRef(pathname)
  const fromHome = ['', 'home'].includes(appOfPath(prev.current)) && prev.current !== pathname
  useEffect(() => { prev.current = pathname }, [pathname])
  const anim = ['', 'home'].includes(app) ? 'page-fade' : fromHome ? 'page-open' : navType === 'POP' ? 'page-back' : 'page-push'
  const mode = useMode(['', 'home'].includes(app) ? undefined : app)
  const themed = !['', 'home'].includes(app)
  return (
    <div className={`stage ${themed && mode === 'dark' ? 'ui-dark' : ''}`}>
      {/* iOS draws the status bar in white over the app (black-translucent), so keep a dark band under it
          on every app page; the launcher keeps its wallpaper showing through */}
      {themed && <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[env(safe-area-inset-top)] bg-black" />}
      <UpdateBanner />
      <Suspense fallback={<div className="h-full bg-[var(--ui-bg)]" />}>
      <div key={pathname} className={`h-full ${anim}`}>
      <Routes>
        <Route path="/" element={<Loading />} />
        <Route path="/home" element={<Home />} />
        <Route path="/settings/*" element={<SettingsApp />} />
        <Route path="/drafting/*" element={<DraftingApp />} />
        <Route path="/messages/*" element={<MessagesApp />} />
        <Route path="/instagram/*" element={<InstagramApp />} />
        <Route path="/facetime/*" element={<FaceTimeApp />} />
        <Route path="/tiktok/*" element={<TikTokApp />} />
        <Route path="/bereal/*" element={<BeRealApp />} />
        <Route path="/lockscreen/*" element={<LockscreenApp />} />
        <Route path="/x/*" element={<XApp />} />
        <Route path="/whatsapp/*" element={<WhatsAppApp />} />
        <Route path="/batch/*" element={<BatchApp />} />
        {APPS.filter((a) => !['settings', 'drafting', 'messages', 'instagram', 'facetime', 'tiktok', 'bereal', 'lockscreen', 'x', 'whatsapp', 'batch'].includes(a.key)).map((app) => (
          <Route key={app.key} path={`/${app.key}/*`} element={<Placeholder app={app} />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </div>
      </Suspense>
    </div>
  )
}
