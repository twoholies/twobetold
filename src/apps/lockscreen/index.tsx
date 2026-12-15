import { Route, Routes } from 'react-router'
import LockHome from './LockHome'
import LockEditor from './LockEditor'
import NotifEditor from './NotifEditor'

export default function LockscreenApp() {
  return (
    <Routes>
      <Route index element={<LockHome />} />
      <Route path="screen/:id" element={<LockEditor />} />
      <Route path="screen/:id/n/:nid" element={<NotifEditor />} />
    </Routes>
  )
}
