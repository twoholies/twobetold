import { Route, Routes } from 'react-router'
import BrHome from './BrHome'
import BrEditor from './BrEditor'

export default function BeRealApp() {
  return (
    <Routes>
      <Route index element={<BrHome />} />
      <Route path="post/:id" element={<BrEditor />} />
    </Routes>
  )
}
