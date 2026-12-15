import { Route, Routes } from 'react-router'
import SettingsHome from './SettingsHome'
import IconSettings from './IconSettings'
import FontSettings from './FontSettings'

export default function SettingsApp() {
  return (
    <Routes>
      <Route index element={<SettingsHome />} />
      <Route path="icons" element={<IconSettings />} />
      <Route path="fonts" element={<FontSettings />} />
    </Routes>
  )
}
