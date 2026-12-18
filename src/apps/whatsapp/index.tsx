import { Route, Routes } from 'react-router'
import WaLive from './WaLive'

export default function WhatsAppApp() {
  return (
    <Routes>
      <Route index element={<WaLive />} />
      <Route path="*" element={<WaLive />} />
    </Routes>
  )
}
