import { Route, Routes } from 'react-router'
import XEditor from './XEditor'
import XProfileEditor from './XProfileEditor'
import XLive from './live/XLive'

export default function XApp() {
  return (
    <Routes>
      <Route index element={<XLive />} />
      <Route path="screen/:id" element={<XEditor />} />
      <Route path="profile/:id" element={<XProfileEditor />} />
      <Route path="app" element={<XLive />} />
    </Routes>
  )
}
