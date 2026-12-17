import { Route, Routes } from 'react-router'
import SettingsHome from './SettingsHome'
import IconSettings from './IconSettings'
import FontSettings from './FontSettings'
import CloudSettings from './CloudSettings'
import HealthSettings from './HealthSettings'

export default function SettingsApp() {
  return (
    <Routes>
      <Route index element={<SettingsHome />} />
      <Route path="icons" element={<IconSettings />} />
      <Route path="fonts" element={<FontSettings />} />
      <Route path="cloud" element={<CloudSettings />} />
      <Route path="health" element={<HealthSettings />} />
    </Routes>
  )
}
