import { Route, Routes } from 'react-router'
import StoryList from './StoryList'
import StoryPage from './StoryPage'
import StoryInfo from './StoryInfo'
import CharacterPage from './CharacterPage'
import ChapterPage from './ChapterPage'

export default function DraftingApp() {
  return (
    <Routes>
      <Route index element={<StoryList />} />
      <Route path=":storyId" element={<StoryPage />} />
      <Route path=":storyId/info" element={<StoryInfo />} />
      <Route path=":storyId/characters/:characterId" element={<CharacterPage />} />
      <Route path=":storyId/chapters/:chapterId" element={<ChapterPage />} />
    </Routes>
  )
}
