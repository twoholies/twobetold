import { Navigate, Route, Routes } from 'react-router'
import Loading from './screens/Loading'
import Home from './screens/Home'
import { APPS } from './apps/registry'
import Placeholder from './apps/Placeholder'

export default function App() {
  return (
    <div className="stage">
      <Routes>
        <Route path="/" element={<Loading />} />
        <Route path="/home" element={<Home />} />
        {APPS.map((app) => (
          <Route key={app.key} path={`/${app.key}/*`} element={<Placeholder app={app} />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
