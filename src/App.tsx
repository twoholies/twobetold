import { Navigate, Route, Routes, useLocation } from 'react-router'
import { appOfPath, useMode } from './lib/appearance'
import Loading from './screens/Loading'
import Home from './screens/Home'
import { APPS } from './apps/registry'
import Placeholder from './apps/Placeholder'
import SettingsApp from './apps/settings'
import DraftingApp from './apps/drafting'
import MessagesApp from './apps/messages'
import InstagramApp from './apps/instagram'
import FaceTimeApp from './apps/facetime'
import TikTokApp from './apps/tiktok'
import BeRealApp from './apps/bereal'
import LockscreenApp from './apps/lockscreen'

export default function App() {
  const app = appOfPath(useLocation().pathname)
  const mode = useMode(['', 'home'].includes(app) ? undefined : app)
  const themed = !['', 'home'].includes(app)
  return (
    <div className={`stage ${themed && mode === 'dark' ? 'ui-dark' : ''}`}>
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
        {APPS.filter((a) => !['settings', 'drafting', 'messages', 'instagram', 'facetime', 'tiktok', 'bereal', 'lockscreen'].includes(a.key)).map((app) => (
          <Route key={app.key} path={`/${app.key}/*`} element={<Placeholder app={app} />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
