import { suggestUsername } from './instagram'
import { appAvatar, appNameOverride } from '../lib/appIdentity'
import { db, newId, type Character, type ScreenSettings, type XPost, type XProfile, type XScreen } from './schema'
import { DEFAULT_SCREEN } from './messages'

const now = () => Date.now()

// Legacy posts, conversations and saved selections used the character ID.
// Keep that key for existing accounts. New accounts use their own profile ID.
export const xAccountId = (p: XProfile) => p.accountId ?? p.characterId
export const cleanHandle = (value: string) => value.trim().replace(/^@+/, '').trim()
export const defaultHandle = (c: Character) => cleanHandle(suggestUsername(c)) || 'user'

async function copyAvatar(assetId?: string) {
  const asset = assetId && await db.assets.get(assetId)
  if (!asset) return undefined
  const id = newId()
  await db.assets.add({ ...asset, id })
  return id
}

function initialProfile(c: Character): XProfile {
  const id = newId()
  return {
    id, accountId: id, projectId: c.projectId, characterId: c.id, name: c.name, username: defaultHandle(c),
    bio: '', location: '', link: '', joined: 'January 2024', following: '6', followers: '1,3K',
    verified: false, locked: false, createdAt: now(), updatedAt: now(),
  }
}

// Recheck inside a write transaction because multiple screens may initialize together.
export function ensureXProfile(c: Character) {
  return db.transaction('rw', db.xProfiles, db.assets, async () => {
    const existing = await db.xProfiles.where({ characterId: c.id }).filter(p => !p.alternate).first()
    if (existing?.accountId) return existing.id
    const profile = existing ?? initialProfile(c)
    if (existing) profile.accountId = existing.characterId
    profile.username = cleanHandle(appNameOverride(c, 'x') ?? '') || defaultHandle(c)
    profile.avatarAssetId = await copyAvatar(appAvatar(c, 'x'))
    await db.xProfiles.put(profile)
    return profile.id
  })
}

type AccountFields = Pick<XProfile, 'name' | 'verified' | 'locked' | 'bio' | 'location' | 'link' | 'birth' | 'work' | 'bannerAssetId'> & { username: string; avatarAssetId?: string }

export function createXAccount(c: Character, fields: AccountFields) {
  return db.transaction('rw', db.xProfiles, db.assets, async () => {
    const profile = initialProfile(c)
    const avatarAssetId = fields.avatarAssetId ?? await copyAvatar(c.avatarAssetId)
    await db.xProfiles.add({ ...profile, ...fields, avatarAssetId, alternate: true })
    return profile.id
  })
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
