import { db, newId, type Character, type ScreenSettings, type TtComment, type TtInbox, type TtLive, type TtProfile, type TtVideo } from './schema'
import { DEFAULT_SCREEN } from './messages'
import { suggestUsername } from './instagram'

const now = () => Date.now()
const dotted = (changes: Partial<ScreenSettings>) => Object.fromEntries(Object.entries(changes).map(([k, v]) => [`screen.${k}`, v]))

export type TtTable = 'ttProfiles' | 'ttVideos' | 'ttLives' | 'ttInboxes'

export function updateTtScreen(table: TtTable, id: string, changes: Partial<ScreenSettings>) {
  return db.table(table).update(id, { ...dotted(changes), updatedAt: now() })
}
export function updateTt<T extends TtTable>(table: T, id: string, changes: object) {
  return db.table(table).update(id, { ...changes, updatedAt: now() })
}

/** The character's TikTok profile, created the first time. */
export async function ensureTtProfile(c: Character) {
  const existing = await db.ttProfiles.where({ characterId: c.id }).first()
  if (existing) return existing.id
  const p: TtProfile = {
    id: newId(), projectId: c.projectId, characterId: c.id, username: suggestUsername(c), name: c.name, bio: '', following: '0',
    followers: '0', likes: '0', verified: false, isPrivate: false, followState: 'follow', grid: [], viewerId: c.id,
    screen: { ...DEFAULT_SCREEN }, createdAt: now(), updatedAt: now(),
  }
  await db.ttProfiles.add(p)
  return p.id
}

export async function createTtVideo(projectId: string, authorId: string) {
  const others = await db.characters.where({ projectId }).filter((c) => c.id !== authorId).toArray()
  const v: TtVideo = {
    id: newId(), projectId, authorId, caption: '', sound: '', time: '1d ago', likes: '12.4K', comments: '318', saves: '1,024', shares: '256',
    liked: false, saved: false, following: false, tab: 'foryou', thread: [], showComments: false, viewerId: others[0]?.id ?? authorId,
    screen: { ...DEFAULT_SCREEN, darkMode: true }, createdAt: now(), updatedAt: now(),
  }
  await db.ttVideos.add(v)
  return v.id
}

export async function createTtLive(projectId: string, authorId: string) {
  const others = await db.characters.where({ projectId }).filter((c) => c.id !== authorId).toArray()
  const l: TtLive = {
    id: newId(), projectId, authorId, viewers: '1.2K', likes: '24.5K', hearts: true, comments: [], viewerId: others[0]?.id ?? authorId,
    screen: { ...DEFAULT_SCREEN, darkMode: true }, createdAt: now(), updatedAt: now(),
  }
  await db.ttLives.add(l)
  return l.id
}

export async function createTtInbox(projectId: string, viewerId: string) {
  const s: TtInbox = {
    id: newId(), projectId, viewerId,
    followers: { text: 'mia started following you.', badge: 2 },
    activity: { text: 'jun liked your video.', badge: 5 },
    system: { text: 'Account updates: Your video is live', badge: 0 },
    rows: [], screen: { ...DEFAULT_SCREEN }, createdAt: now(), updatedAt: now(),
  }
  await db.ttInboxes.add(s)
  return s.id
}

export const newTtComment = (authorId: string | undefined, text: string, replyToId?: string, name?: string): TtComment => ({
  id: newId(), authorId, name, text, time: '1d ago', likes: '0', liked: false, likedByCreator: false, replyToId,
})

export async function deleteTt(table: TtTable, id: string) {
  const row = await db.table(table).get(id)
  const assets = row ? ttRowAssets(table, row) : []
  await db.transaction('rw', db.table(table), db.assets, async () => {
    await db.assets.bulkDelete(assets)
    await db.table(table).delete(id)
  })
}

function ttRowAssets(table: TtTable, row: unknown): string[] {
  if (table === 'ttProfiles') return (row as TtProfile).grid.map((g) => g.assetId)
  if (table === 'ttVideos' || table === 'ttLives') return [(row as TtVideo | TtLive).assetId].filter(Boolean) as string[]
  return []
}

/** Every TikTok row and asset of a story (for deleting the story). */
export async function deleteTiktokOfStory(projectId: string) {
  for (const table of ['ttProfiles', 'ttVideos', 'ttLives', 'ttInboxes'] as const) {
    const rows = await db.table(table).where({ projectId }).toArray()
    await db.assets.bulkDelete(rows.flatMap((r) => ttRowAssets(table, r)))
    await db.table(table).where({ projectId }).delete()
  }
}
