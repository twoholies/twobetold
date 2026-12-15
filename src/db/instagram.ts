import { db, newId, type Character, type IgComment, type IgLive, type IgPost, type IgProfile, type IgScreen, type IgStory, type ScreenSettings } from './schema'
import { DEFAULT_SCREEN } from './messages'

const now = () => Date.now()

/** A username from a character's name: "Eliora Kim" → "eliora.kim". */
export function suggestUsername(c?: Character) {
  if (c?.username) return c.username
  const base = (c?.name || c?.contactName || 'user')
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N} ._]/gu, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '.')
  return base || 'user'
}

/** "@Eliora Kim " → "eliorakim": what Instagram would accept as a username. */
export function cleanUsername(v: string) {
  return v.trim().replace(/^@+/, '').replace(/\s+/g, '').toLowerCase()
}

/** Set a character's username and keep their Instagram profile in step. */
export async function setCharacterUsername(characterId: string, value: string) {
  const username = cleanUsername(value) || undefined
  await db.transaction('rw', [db.characters, db.igProfiles, db.ttProfiles], async () => {
    await db.characters.update(characterId, { username })
    const c = await db.characters.get(characterId)
    const p = await db.igProfiles.where({ characterId }).first()
    if (p) await db.igProfiles.update(p.id, { username: username ?? suggestUsername(c), updatedAt: now() })
    await db.ttProfiles.where({ characterId }).modify({ username: username ?? suggestUsername(c), updatedAt: now() })
  })
}

/** The character's Instagram profile, created with sensible defaults the first time. */
export async function ensureProfile(character: Character) {
  const existing = await db.igProfiles.where({ characterId: character.id }).first()
  if (existing) return existing.id
  const p: IgProfile = {
    id: newId(),
    projectId: character.projectId,
    characterId: character.id,
    username: suggestUsername(character),
    name: character.name,
    bio: '',
    followers: '0',
    following: '0',
    verified: false,
    isPrivate: false,
    followState: 'following',
    highlights: [],
    gridAssetIds: [],
    viewerId: character.id,
    screen: { ...DEFAULT_SCREEN },
    createdAt: now(),
    updatedAt: now(),
  }
  await db.igProfiles.add(p)
  return p.id
}

/** Dotted-keypath update so two quick edits never overwrite each other. */
function patch<T extends object>(changes: Partial<T>, prefix = '') {
  return Object.fromEntries(Object.entries(changes).map(([k, v]) => [prefix + k, v]))
}

export const updateProfile = (id: string, changes: Partial<IgProfile>) => db.igProfiles.update(id, { ...changes, updatedAt: now() })
export const updatePost = (id: string, changes: Partial<IgPost>) => db.igPosts.update(id, { ...changes, updatedAt: now() })
export const updateStoryIg = (id: string, changes: Partial<IgStory>) => db.igStories.update(id, { ...changes, updatedAt: now() })

export function updateIgScreen(table: 'igProfiles' | 'igPosts' | 'igStories' | 'igScreens' | 'igLives', id: string, changes: Partial<ScreenSettings>) {
  return db.table(table).update(id, { ...patch(changes, 'screen.'), updatedAt: now() })
}

export async function createPost(projectId: string, authorId: string, viewerId = authorId) {
  const p: IgPost = {
    id: newId(), projectId, authorId, assetIds: [], caption: '', likes: '0', time: 'Just now',
    liked: false, saved: false, comments: [], showComments: false, viewerId,
    screen: { ...DEFAULT_SCREEN }, createdAt: now(), updatedAt: now(),
  }
  await db.igPosts.add(p)
  return p.id
}

export async function createStoryIg(projectId: string, authorId: string, viewerId = authorId) {
  const s: IgStory = {
    id: newId(), projectId, authorId, bg: '#3b2a4d', texts: [], time: '1h', segments: 1, current: 1, viewerId,
    screen: { ...DEFAULT_SCREEN, darkMode: true }, createdAt: now(), updatedAt: now(),
  }
  await db.igStories.add(s)
  return s.id
}

export const updateScreenIg = (id: string, changes: Partial<IgScreen>) => db.igScreens.update(id, { ...changes, updatedAt: now() })

export async function createScreenIg(projectId: string, kind: IgScreen['kind'], viewerId: string) {
  const s: IgScreen = {
    id: newId(), projectId, kind, viewerId, storyIds: [], activityDot: true, notes: [], rows: [],
    screen: { ...DEFAULT_SCREEN, darkMode: true }, createdAt: now(), updatedAt: now(),
  }
  if (kind === 'feed') {
    const post = await db.igPosts.where({ projectId }).last()
    s.postId = post?.id
  }
  await db.igScreens.add(s)
  return s.id
}

export const deleteScreenIg = (id: string) => db.igScreens.delete(id)

export async function deletePost(id: string) {
  const p = await db.igPosts.get(id)
  await db.transaction('rw', db.igPosts, db.assets, async () => {
    if (p) await db.assets.bulkDelete(p.assetIds)
    await db.igPosts.delete(id)
  })
}

export async function deleteStoryIg(id: string) {
  const s = await db.igStories.get(id)
  await db.transaction('rw', db.igStories, db.assets, async () => {
    if (s?.assetId) await db.assets.delete(s.assetId)
    await db.igStories.delete(id)
  })
}

export async function createLive(projectId: string, authorId: string) {
  const others = await db.characters.where({ projectId }).filter((c) => c.id !== authorId).toArray()
  const l: IgLive = {
    id: newId(), projectId, authorId, viewers: '1,204', hearts: true, comments: [], viewerId: others[0]?.id ?? authorId,
    screen: { ...DEFAULT_SCREEN, darkMode: true }, createdAt: now(), updatedAt: now(),
  }
  await db.igLives.add(l)
  return l.id
}

export const updateLive = (id: string, changes: Partial<IgLive>) => db.igLives.update(id, { ...changes, updatedAt: now() })

export async function deleteLive(id: string) {
  const l = await db.igLives.get(id)
  await db.transaction('rw', db.igLives, db.assets, async () => {
    await db.assets.bulkDelete([l?.assetId, l?.guestAssetId].filter(Boolean) as string[])
    await db.igLives.delete(id)
  })
}

export const newComment = (authorId: string, text: string, replyToId?: string): IgComment => ({
  id: newId(), authorId, text, time: '1m', likes: 0, liked: false, likedByAuthor: false, replyToId,
})

/** Every image the Instagram data of a story uses (for deleting a story). */
export async function instagramAssets(projectId: string) {
  const [profiles, posts, stories, lives] = await Promise.all([
    db.igProfiles.where({ projectId }).toArray(),
    db.igPosts.where({ projectId }).toArray(),
    db.igStories.where({ projectId }).toArray(),
    db.igLives.where({ projectId }).toArray(),
  ])
  return [
    ...profiles.flatMap((p) => [...p.gridAssetIds, ...p.highlights.map((h) => h.assetId)]),
    ...posts.flatMap((p) => p.assetIds),
    ...stories.map((s) => s.assetId),
    ...lives.flatMap((l) => [l.assetId, l.guestAssetId]),
  ].filter(Boolean) as string[]
}
