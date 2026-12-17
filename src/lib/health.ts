import { db, DATA_TABLES, type Asset } from '../db/schema'
import { compressImage } from './image'
import { storageInfo } from './storage'

/**
 * Data health check: where the space goes, and things that slow the app down or can break saving images.
 * Images are linked from records by id, so a record "uses" every asset id that appears anywhere in it.
 */

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g
export const BIG_BYTES = 1_200_000 // an image this heavy is worth shrinking
export const BIG_SIDE = 2000 // or this wide / tall
const FONTS_HEAVY = 6_000_000 // custom fonts are packed into every saved image
const FRESH_MS = 10 * 60_000 // images younger than this may not be linked yet (being added right now)

export type StoryUsage = { id: string; title: string; bytes: number; images: number; chats: number; messages: number }
export type Health = Awaited<ReturnType<typeof checkHealth>>

export async function checkHealth() {
  const assets = await db.assets.toArray()
  const byId = new Map(assets.map((a) => [a.id, a]))
  const projects = await db.projects.toArray()
  const chats = await db.chats.toArray()
  const chatProject = new Map(chats.map((c) => [c.id, c.projectId]))
  const stories = new Map<string, StoryUsage>(projects.map((p) => [p.id, { id: p.id, title: p.title || 'Untitled Story', bytes: 0, images: 0, chats: 0, messages: 0 }]))
  const used = new Set<string>()
  const seenIn = new Map<string, Set<string>>() // asset → stories using it (counted once per story)
  const missing: { table: string; id: string; asset: string }[] = []

  for (const name of DATA_TABLES) {
    for (const row of await db.table(name).toArray()) {
      const r = row as { id?: string; key?: string; projectId?: string; chatId?: string; assetIds?: string[] }
      const story = r.projectId ?? (r.chatId ? chatProject.get(r.chatId) : name === 'projects' ? r.id : undefined)
      const json = JSON.stringify(row)
      if (story && stories.has(story)) {
        const s = stories.get(story)!
        s.bytes += json.length
        if (name === 'chats') s.chats++
        if (name === 'messages') s.messages++
      }
      for (const id of json.match(UUID) ?? []) {
        if (!byId.has(id)) continue
        used.add(id)
        if (story) {
          const set = seenIn.get(id) ?? new Set()
          set.add(story)
          seenIn.set(id, set)
        }
      }
      // photos in messages and posts that are gone
      for (const id of r.assetIds ?? []) if (!byId.has(id)) missing.push({ table: name, id: r.id ?? r.key ?? '', asset: id })
    }
  }
  for (const [id, set] of seenIn) {
    const a = byId.get(id)!
    for (const story of set) {
      const s = stories.get(story)
      if (s) { s.bytes += a.blob.size; s.images++ }
    }
  }

  const now = Date.now()
  const unused = assets.filter((a) => !used.has(a.id) && now - a.createdAt > FRESH_MS)
  const big = assets.filter((a) => used.has(a.id) && (a.blob.size > BIG_BYTES || Math.max(a.width, a.height) > BIG_SIDE))
  const fonts = await db.fonts.toArray()
  const fontBytes = fonts.reduce((n, f) => n + f.blob.size, 0)
  const batch = await db.batch.toArray()
  const lastBackupAt = (await db.meta.get('lastBackupAt'))?.value as number | undefined
  const storage = await storageInfo()

  return {
    storage,
    imagesBytes: assets.reduce((n, a) => n + a.blob.size, 0),
    images: assets.length,
    stories: [...stories.values()].sort((a, b) => b.bytes - a.bytes),
    unused: { count: unused.length, bytes: unused.reduce((n, a) => n + a.blob.size, 0), ids: unused.map((a) => a.id) },
    big: { count: big.length, bytes: big.reduce((n, a) => n + a.blob.size, 0), ids: big.map((a) => a.id) },
    missing,
    fonts: { count: fonts.length, bytes: fontBytes, heavy: fontBytes > FONTS_HEAVY },
    batch: { count: batch.length, bytes: batch.reduce((n, b) => n + b.blob.size, 0) },
    lastBackupAt,
  }
}

/** Deletes images that nothing uses any more. */
export async function deleteUnused(ids: string[]) {
  await db.assets.bulkDelete(ids)
}

/** Re-saves heavy images at most 1600 px on the long side (same id, so every place using them keeps working). */
export async function shrinkImages(ids: string[], onProgress?: (done: number) => void) {
  let saved = 0
  let done = 0
  for (const id of ids) {
    const a = await db.assets.get(id)
    if (a) {
      const keepAlpha = a.mime === 'image/png'
      const out = await compressImage(a.blob, { maxSize: 1600, keepAlpha, quality: 0.86 }).catch(() => undefined)
      if (out && out.blob.size < a.blob.size) {
        saved += a.blob.size - out.blob.size
        await db.assets.update(id, { blob: out.blob, mime: out.blob.type, width: out.width, height: out.height } satisfies Partial<Asset>)
      }
    }
    onProgress?.(++done)
  }
  return saved
}

/** Removes links to photos that no longer exist (they show as empty boxes). */
export async function removeMissing(list: Health['missing']) {
  const byRow = new Map<string, { table: string; id: string; gone: Set<string> }>()
  for (const m of list) {
    const k = `${m.table}/${m.id}`
    const e = byRow.get(k) ?? { table: m.table, id: m.id, gone: new Set<string>() }
    e.gone.add(m.asset)
    byRow.set(k, e)
  }
  for (const { table, id, gone } of byRow.values()) {
    const row = (await db.table(table).get(id)) as { assetIds?: string[] } | undefined
    if (row?.assetIds) await db.table(table).update(id, { assetIds: row.assetIds.filter((a) => !gone.has(a)) })
  }
}

export async function clearBatch() {
  await db.batch.clear()
}

export async function askPersist() {
  try { return (await navigator.storage?.persist?.()) ?? false } catch { return false }
}
