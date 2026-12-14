import { Navigate, Route, Routes } from 'react-router'
import Loading from './screens/Loading'
import Home from './screens/Home'
import { APPS } from './apps/registry'
import Placeholder from './apps/Placeholder'
import SettingsApp from './apps/settings'
import DraftingApp from './apps/drafting'

export default function App() {
  return (
    <div className="stage">
      <Routes>
        <Route path="/" element={<Loading />} />
        <Route path="/home" element={<Home />} />
        <Route path="/settings/*" element={<SettingsApp />} />
        <Route path="/drafting/*" element={<DraftingApp />} />
        {APPS.filter((a) => a.key !== 'settings' && a.key !== 'drafting').map((app) => (
          <Route key={app.key} path={`/${app.key}/*`} element={<Placeholder app={app} />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
