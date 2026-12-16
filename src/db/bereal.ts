import { db, newId, type BrPost, type ScreenSettings } from './schema'
import { DEFAULT_SCREEN } from './messages'

const now = () => Date.now()

export const APP_LAYOUTS: BrPost['layout'][] = ['feed', 'detail', 'profile', 'activity']
export const brId = () => newId()

export async function createBr(projectId: string, authorId: string, layout: BrPost['layout']) {
  const b: BrPost = {
    id: newId(), projectId, authorId, layout, caption: '', audience: layout === 'buttons' ? 'everyone' : 'friends', location: '', music: layout === 'compose',
    wordmark: 'BeReal.', screen: { ...DEFAULT_SCREEN, darkMode: true }, createdAt: now(), updatedAt: now(),
  }
  if (APP_LAYOUTS.includes(layout)) {
    Object.assign(b, {
      caption: '', time: layout === 'feed' ? '21:14:04' : '15m ago', feedLine: 'time', tab: 'fof', viewerId: authorId, mojis: [], comments: [], activity: [],
      late: '3m late', requests: 'You don’t have any pending requests',
      profile: { bio: '', zodiac: '', friends: '8', followers: '5', following: '9' },
    } satisfies Partial<BrPost>)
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
    await db.assets.bulkDelete([
      b?.backAssetId, b?.frontAssetId, b?.song?.coverAssetId, b?.profile?.coverAssetId, b?.next?.backAssetId, b?.next?.frontAssetId,
      ...[...(b?.mojis ?? []), ...(b?.comments ?? []), ...(b?.activity ?? [])].map((x) => x.avatarAssetId),
    ].filter(Boolean) as string[])
    await db.brPosts.delete(id)
  })
}
