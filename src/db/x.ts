import { db, newId, type Character, type ScreenSettings, type XPost, type XProfile, type XScreen } from './schema'
import { DEFAULT_SCREEN } from './messages'

const now = () => Date.now()

export async function ensureXProfile(c: Character) {
  const existing = await db.xProfiles.where({ characterId: c.id }).first()
  if (existing) return existing.id
  const p: XProfile = {
    id: newId(), projectId: c.projectId, characterId: c.id, name: c.name, bio: '', location: '', link: '',
    joined: 'January 2024', following: '6', followers: '1,3K', verified: false, locked: false, createdAt: now(), updatedAt: now(),
  }
  await db.xProfiles.add(p)
  return p.id
}

export const updateXProfile = (id: string, c: Partial<XProfile>) => db.xProfiles.update(id, { ...c, updatedAt: now() })

export const newXPost = (authorId: string, c: Partial<XPost> = {}): XPost => ({
  id: newId(), who: { authorId }, text: '', time: '1h', assetIds: [], ...c,
})

export async function createXScreen(projectId: string, kind: XScreen['kind'], ownerId: string) {
  const s: XScreen = {
    id: newId(), projectId, kind, viewerId: ownerId, ownerId,
    screen: { ...DEFAULT_SCREEN, darkMode: true } as ScreenSettings, createdAt: now(), updatedAt: now(),
  }
  if (kind === 'post') {
    s.post = newXPost(ownerId, { time: '13.52', date: '16/12/26', views: '35K', replies: '4', reposts: '14', likes: '662', bookmarks: '77' })
    s.replies = []
  }
  if (kind === 'profile') s.posts = [newXPost(ownerId, { pinned: true, time: '26/09/26', replies: '10' })]
  if (kind === 'notifications') { s.tab = 'all'; s.notifs = [] }
  if (kind === 'compose') s.composeText = ''
  await db.xScreens.add(s)
  return s.id
}

export const updateXScreen = (id: string, c: Partial<XScreen>) => db.xScreens.update(id, { ...c, updatedAt: now() })
export const updateXScreenSettings = (id: string, c: Partial<ScreenSettings>) =>
  db.xScreens.update(id, { ...Object.fromEntries(Object.entries(c).map(([k, v]) => [`screen.${k}`, v])), updatedAt: now() })

const postAssets = (p?: XPost) => [...(p?.assetIds ?? []), ...(p?.quote?.assetIds ?? []), p?.who.avatarAssetId, p?.quote?.who.avatarAssetId]

export async function deleteXScreen(id: string) {
  const s = await db.xScreens.get(id)
  if (!s) return
  const ids = [
    ...postAssets(s.post), ...(s.replies ?? []).flatMap(postAssets), ...(s.posts ?? []).flatMap(postAssets),
    ...(s.notifs ?? []).flatMap((n) => [n.thumbAssetId, ...n.people.map((p) => p.avatarAssetId)]), ...(s.composeAssetIds ?? []),
  ].filter(Boolean) as string[]
  await db.transaction('rw', db.xScreens, db.assets, async () => {
    await db.assets.bulkDelete(ids)
    await db.xScreens.delete(id)
  })
}
