import { dialogueOf, dialoguesOf } from './dialogues'
import { countWords } from '../lib/wordcount'
import { callAssets } from './facetime'
import { lockAssets } from './lockscreen'
import { deleteTiktokOfStory } from './tiktok'
import { messageAssets } from './messages'
import { instagramAssets } from './instagram'
import { deleteLive } from './xlive'
import { db, newId, type Asset, type Chapter, type Character, type Project } from './schema'
import { compressImage } from '../lib/image'

const now = () => Date.now()
const touch = (projectId: string) => db.projects.update(projectId, { updatedAt: now() })

/* ---------- images ---------- */

/** Store an uploaded image as an asset, replacing (and deleting) the previous one. */
export async function saveImage(file: Blob, previousId: string | undefined, maxSize = 1080) {
  const { blob, width, height } = await compressImage(file, { maxSize })
  const asset: Asset = { id: newId(), blob, mime: blob.type, width, height, createdAt: now() }
  await db.assets.add(asset)
  if (previousId) await db.assets.delete(previousId)
  return asset.id
}

/* ---------- stories ---------- */

export async function createStory(title = 'Untitled Story') {
  const p: Project = {
    id: newId(), title, synopsis: '', genre: '', tags: [], status: 'draft',
    createdAt: now(), updatedAt: now(),
  }
  await db.projects.add(p)
  return p.id
}

export async function deleteStory(id: string) {
  const igAssets = await instagramAssets(id)
  await db.transaction('rw', [db.projects, db.characters, db.chapters, db.beats, db.dialogue, db.assets, db.chats, db.messages, db.igProfiles, db.igPosts, db.igStories, db.igScreens, db.igLives, db.calls, db.ttProfiles, db.ttVideos, db.ttLives, db.ttInboxes, db.brPosts, db.lockScreens, db.xProfiles, db.xScreens, db.xPosts], async () => {
    // …its X posts, profiles and screens
    const xps = await db.xPosts.where({ projectId: id }).toArray()
    const xpr = await db.xProfiles.where({ projectId: id }).toArray()
    await db.assets.bulkDelete([...xps.flatMap((p) => p.assetIds), ...xpr.map((p) => p.bannerAssetId)].filter(Boolean) as string[])
    await db.xPosts.where({ projectId: id }).delete()
    await db.xProfiles.where({ projectId: id }).delete()
    await db.xScreens.where({ projectId: id }).delete()
    // …its FaceTime calls
    const calls = await db.calls.where({ projectId: id }).toArray()
    await db.assets.bulkDelete(calls.flatMap(callAssets))
    await db.calls.bulkDelete(calls.map((c) => c.id))
    // …and its Instagram profiles, posts and stories
    await db.assets.bulkDelete(igAssets)
    await db.igProfiles.where({ projectId: id }).delete()
    await db.igPosts.where({ projectId: id }).delete()
    await db.igStories.where({ projectId: id }).delete()
    await db.igScreens.where({ projectId: id }).delete()
    await db.igLives.where({ projectId: id }).delete()
    await deleteTiktokOfStory(id)
    const brs = await db.brPosts.where({ projectId: id }).toArray()
    await db.assets.bulkDelete(brs.flatMap((b) => [b.backAssetId, b.frontAssetId]).filter(Boolean) as string[])
    await db.brPosts.where({ projectId: id }).delete()
    const locks = await db.lockScreens.where({ projectId: id }).toArray()
    await db.assets.bulkDelete(locks.flatMap(lockAssets))
    await db.lockScreens.where({ projectId: id }).delete()
    // the story's Messages chats go too
    const chats = await db.chats.where({ projectId: id }).toArray()
    const chatIds = chats.map((c) => c.id)
    const msgs = await db.messages.where('chatId').anyOf(chatIds).toArray()
    await db.assets.bulkDelete([...chats.map((c) => c.groupAvatarAssetId), ...msgs.flatMap(messageAssets)].filter(Boolean) as string[])
    await db.messages.bulkDelete(msgs.map((m) => m.id))
    await db.chats.bulkDelete(chatIds)

    const project = await db.projects.get(id)
    const chars = await db.characters.where({ projectId: id }).toArray()
    const chapters = await db.chapters.where({ projectId: id }).toArray()
    const chapterIds = chapters.map((c) => c.id)
    await db.beats.where('chapterId').anyOf(chapterIds).delete()
    await db.dialogue.where('chapterId').anyOf(chapterIds).delete()
    await db.chapters.bulkDelete(chapterIds)
    const assetIds = [project?.coverAssetId, ...chars.flatMap((c) => [c.avatarAssetId, c.chatWallpaperAssetId])].filter(Boolean) as string[]
    await db.assets.bulkDelete(assetIds)
    await db.characters.bulkDelete(chars.map((c) => c.id))
    await db.projects.delete(id)
  })
}

export async function updateStory(id: string, changes: Partial<Project>) {
  await db.projects.update(id, { ...changes, updatedAt: now() })
}

/* ---------- characters ---------- */

export async function createCharacter(projectId: string) {
  const c: Character = {
    id: newId(), projectId, name: '', contactName: '', description: '', age: '', relations: [], createdAt: now(),
  }
  await db.characters.add(c)
  await touch(projectId)
  return c.id
}

export async function updateCharacter(id: string, changes: Partial<Character>) {
  await db.characters.update(id, changes)
}

export async function deleteCharacter(id: string) {
  await db.transaction('rw', [db.characters, db.chapters, db.dialogue, db.assets], async () => {
    const c = await db.characters.get(id)
    if (!c) return
    await db.assets.bulkDelete([c.avatarAssetId, c.chatWallpaperAssetId, ...Object.values(c.apps ?? {}).map((o) => o?.avatarAssetId)].filter(Boolean) as string[])
    await db.dialogue.where({ characterId: id }).modify({ characterId: '' })
    await db.chapters.where({ projectId: c.projectId }).modify((ch) => {
      ch.blueprint.characterIds = ch.blueprint.characterIds.filter((x) => x !== id)
    })
    await db.characters.where({ projectId: c.projectId }).modify((other) => {
      other.relations = other.relations.filter((r) => r.characterId !== id)
    })
    await db.characters.delete(id)
  })
  await deleteXAccount(id)
}

/** A deleted character's X account goes too: profile, posts (with their replies), likes and follows. */
async function deleteXAccount(id: string) {
  const prof = await db.xProfiles.where({ characterId: id }).first()
  if (prof) {
    await db.assets.bulkDelete([prof.bannerAssetId, ...(prof.drafts ?? []).flatMap((d) => d.assetIds)].filter(Boolean) as string[])
    await db.xProfiles.delete(prof.id)
  }
  const posts = await db.xPosts.where({ authorId: id }).toArray()
  for (const p of posts) await deleteLive(p.id)
  const strip = (xs: string[]) => xs.filter((x) => x !== id)
  await db.xPosts.toCollection().modify((p) => {
    p.likedBy = strip(p.likedBy); p.repostedBy = strip(p.repostedBy); p.bookmarkedBy = strip(p.bookmarkedBy)
  })
  await db.xProfiles.toCollection().modify((p) => { if (p.followingIds) p.followingIds = strip(p.followingIds) })
}

/* ---------- chapters ---------- */

export async function createChapter(projectId: string) {
  const count = await db.chapters.where({ projectId }).count()
  const last = await db.chapters.where('[projectId+order]').between([projectId, -Infinity], [projectId, Infinity]).last()
  const ch: Chapter = {
    id: newId(), projectId, order: (last?.order ?? -1) + 1,
    title: `Chapter ${String(count + 1).padStart(2, '0')}`,
    blueprint: { title: '', plot: '', characterIds: [] },
    narration: '', notes: '', createdAt: now(), updatedAt: now(),
  }
  await db.chapters.add(ch)
  await touch(projectId)
  return ch.id
}

export async function updateChapter(id: string, changes: Partial<Chapter>) {
  await db.chapters.update(id, { ...changes, updatedAt: now() })
}

export async function deleteChapter(id: string) {
  await db.transaction('rw', [db.chapters, db.beats, db.dialogue, db.chats], async () => {
    await db.chats.filter((c) => c.chapterId === id).modify((c) => { delete c.chapterId })
    await db.beats.where({ chapterId: id }).delete()
    await db.dialogue.where({ chapterId: id }).delete()
    await db.chapters.delete(id)
  })
}

/* ---------- ordering ---------- */

type Ordered = 'chapters' | 'beats' | 'dialogue'
/** Persist a new order for the given ids (index = order). */
export async function reorder(table: Ordered, ids: string[]) {
  const t = db.table(table)
  await db.transaction('rw', t, async () => {
    await Promise.all(ids.map((id, order) => t.update(id, { order })))
  })
}

/* ---------- beats ---------- */

export async function addBeat(chapterId: string, afterOrder?: number) {
  return insertOrdered('beats', chapterId, afterOrder, (id, order) => ({ id, chapterId, order, text: '', done: false }))
}

/** Insert a row into an ordered per-chapter list, at the end or right after `afterOrder`. */
async function insertOrdered(
  table: 'beats' | 'dialogue',
  chapterId: string,
  afterOrder: number | undefined,
  make: (id: string, order: number) => object,
  dialogueId?: string,
) {
  const t = db.table(table)
  const id = newId()
  await db.transaction('rw', t, async () => {
    const rows: { id: string; order: number }[] = await t
      .where('[chapterId+order]').between([chapterId, -Infinity], [chapterId, Infinity])
      .filter(row => !dialogueId || dialogueOf(row) === dialogueId).toArray()
    if (afterOrder === undefined) {
      await t.add(make(id, (rows.at(-1)?.order ?? -1) + 1))
    } else {
      await Promise.all(rows.filter((r) => r.order > afterOrder).map((r) => t.update(r.id, { order: r.order + 1 })))
      await t.add(make(id, afterOrder + 1))
    }
  })
  return id
}

/* ---------- dialogue ---------- */

export async function addDialogue(chapterId: string, dialogueId: string, characterId: string, afterOrder?: number) {
  return db.transaction('rw', db.chapters, db.dialogue, async () => {
    const chapter = await db.chapters.get(chapterId)
    if (!chapter || !dialoguesOf(chapter).some(d => d.id === dialogueId)) return null
    return insertOrdered('dialogue', chapterId, afterOrder, (id, order) => ({ id, chapterId, dialogueId, order, characterId, html: '' }), dialogueId)
  })
}

/* ---------- word counts ---------- */

/** Words per chapter: dialogue lines + narration (notes and the blueprint are not story text). */
export async function chapterWords(chapterIds: string[]) {
  const out: Record<string, number> = {}
  const chapters = await db.chapters.bulkGet(chapterIds)
  for (const ch of chapters) if (ch) out[ch.id] = countWords(ch.narration)
  const lines = await db.dialogue.where('chapterId').anyOf(chapterIds).toArray()
  for (const l of lines) out[l.chapterId] = (out[l.chapterId] ?? 0) + countWords(l.html)
  return out
}

/** Link a chat to a chapter (or unlink it with undefined). */
export const linkChat = (chatId: string, chapterId: string | undefined) =>
  db.chats.update(chatId, chapterId ? { chapterId } : { chapterId: undefined })
