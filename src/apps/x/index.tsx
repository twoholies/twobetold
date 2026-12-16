import { Route, Routes } from 'react-router'
import XHome from './XHome'
import XEditor from './XEditor'
import XProfileEditor from './XProfileEditor'
import XLive from './live/XLive'

export default function XApp() {
  return (
    <Routes>
      <Route index element={<XHome />} />
      <Route path="screen/:id" element={<XEditor />} />
      <Route path="profile/:id" element={<XProfileEditor />} />
      <Route path="app" element={<XLive />} />
    </Routes>
  )
}
