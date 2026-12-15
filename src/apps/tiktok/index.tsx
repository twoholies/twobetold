import { Route, Routes } from 'react-router'
import TtHome from './TtHome'
import TtProfileEditor from './ProfileEditor'
import VideoEditor from './VideoEditor'
import TtLiveEditor from './LiveEditor'
import InboxEditor from './InboxEditor'
import NewChat from '../messages/NewChat'
import ChatScreen from '../messages/ChatScreen'
import ChatInfo from '../messages/ChatInfo'

export default function TikTokApp() {
  return (
    <Routes>
      <Route index element={<TtHome />} />
      <Route path="profile/:id" element={<TtProfileEditor />} />
      <Route path="video/:id" element={<VideoEditor />} />
      <Route path="live/:id" element={<TtLiveEditor />} />
      <Route path="inbox/:id" element={<InboxEditor />} />
      <Route path="dm/new" element={<NewChat />} />
      <Route path="dm/:chatId" element={<ChatScreen />} />
      <Route path="dm/:chatId/info" element={<ChatInfo />} />
    </Routes>
  )
}
