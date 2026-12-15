import { Navigate, Route, Routes } from 'react-router'
import Loading from './screens/Loading'
import Home from './screens/Home'
import { APPS } from './apps/registry'
import Placeholder from './apps/Placeholder'
import SettingsApp from './apps/settings'
import DraftingApp from './apps/drafting'
import MessagesApp from './apps/messages'
import InstagramApp from './apps/instagram'
import FaceTimeApp from './apps/facetime'

export default function App() {
  return (
    <div className="stage">
      <Routes>
        <Route path="/" element={<Loading />} />
        <Route path="/home" element={<Home />} />
        <Route path="/settings/*" element={<SettingsApp />} />
        <Route path="/drafting/*" element={<DraftingApp />} />
        <Route path="/messages/*" element={<MessagesApp />} />
        <Route path="/instagram/*" element={<InstagramApp />} />
        <Route path="/facetime/*" element={<FaceTimeApp />} />
        {APPS.filter((a) => !['settings', 'drafting', 'messages', 'instagram', 'facetime'].includes(a.key)).map((app) => (
          <Route key={app.key} path={`/${app.key}/*`} element={<Placeholder app={app} />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
