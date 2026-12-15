import { db, newId, type BrPost, type ScreenSettings } from './schema'
import { DEFAULT_SCREEN } from './messages'

const now = () => Date.now()

export async function createBr(projectId: string, authorId: string, layout: BrPost['layout']) {
  const b: BrPost = {
    id: newId(), projectId, authorId, layout, caption: '', audience: layout === 'buttons' ? 'everyone' : 'friends', location: '', music: layout === 'compose',
    wordmark: 'BeReal.', screen: { ...DEFAULT_SCREEN, darkMode: true }, createdAt: now(), updatedAt: now(),
  }
  await db.brPosts.add(b)
  return b.id
}

export const updateBr = (id: string, changes: Partial<BrPost>) => db.brPosts.update(id, { ...changes, updatedAt: now() })

export const updateBrScreen = (id: string, changes: Partial<ScreenSettings>) =>
  db.brPosts.update(id, { ...Object.fromEntries(Object.entries(changes).map(([k, v]) => [`screen.${k}`, v])), updatedAt: now() })

export async function deleteBr(id: string) {
  const b = await db.brPosts.get(id)
  await db.transaction('rw', db.brPosts, db.assets, async () => {
    await db.assets.bulkDelete([b?.backAssetId, b?.frontAssetId].filter(Boolean) as string[])
    await db.brPosts.delete(id)
  })
}
