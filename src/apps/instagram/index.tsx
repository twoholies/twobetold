import { Route, Routes } from 'react-router'
import IgHome from './IgHome'
import ProfileEditor from './ProfileEditor'
import PostEditor from './PostEditor'
import StoryEditor from './StoryEditor'
import ScreenEditor from './ScreenEditor'
import LiveEditor from './LiveEditor'
import NewChat from '../messages/NewChat'
import ChatScreen from '../messages/ChatScreen'
import ChatInfo from '../messages/ChatInfo'

export default function InstagramApp() {
  return (
    <Routes>
      <Route index element={<IgHome />} />
      <Route path="profile/:id" element={<ProfileEditor />} />
      <Route path="post/:id" element={<PostEditor />} />
      <Route path="story/:id" element={<StoryEditor />} />
      <Route path="live/:id" element={<LiveEditor />} />
      <Route path="screen/:id" element={<ScreenEditor />} />
      <Route path="dm/new" element={<NewChat />} />
      <Route path="dm/:chatId" element={<ChatScreen />} />
      <Route path="dm/:chatId/info" element={<ChatInfo />} />
    </Routes>
  )
}
