import { Route, Routes } from 'react-router'
import ChatList from './ChatList'
import NewChat from './NewChat'
import ChatScreen from './ChatScreen'
import ChatInfo from './ChatInfo'

export default function MessagesApp() {
  return (
    <Routes>
      <Route index element={<ChatList />} />
      <Route path="new" element={<NewChat />} />
      <Route path=":chatId" element={<ChatScreen />} />
      <Route path=":chatId/info" element={<ChatInfo />} />
    </Routes>
  )
}
