import { Route, Routes } from 'react-router'
import FtHome from './FtHome'
import CallEditor from './CallEditor'

export default function FaceTimeApp() {
  return (
    <Routes>
      <Route index element={<FtHome />} />
      <Route path="call/:id" element={<CallEditor />} />
    </Routes>
  )
}
