import { db, newId, type XLivePost, type XProfile } from './schema'

export async function postLive(projectId: string, authorId: string, text: string, assetIds: string[], extra: Partial<XLivePost> = {}) {
  const p: XLivePost = { id: newId(), projectId, authorId, text, assetIds, likedBy: [], repostedBy: [], bookmarkedBy: [], createdAt: Date.now(), ...extra }
  await db.xPosts.add(p)
  return p.id
}

export const updateLive = (id: string, c: Partial<XLivePost>) => db.xPosts.update(id, c)

/** Add / remove a character from likedBy, repostedBy or bookmarkedBy. */
export async function toggleLive(id: string, key: 'likedBy' | 'repostedBy' | 'bookmarkedBy', charId: string) {
  const p = await db.xPosts.get(id)
  if (!p) return
  const on = p[key].includes(charId)
  await db.xPosts.update(id, { [key]: on ? p[key].filter((x) => x !== charId) : [...p[key], charId] } as Partial<XLivePost>)
}

/** Delete a post with its replies (and the photos only they use). */
export async function deleteLive(id: string) {
  const all = await db.xPosts.where({ replyToId: id }).toArray()
  for (const r of all) await deleteLive(r.id)
  const p = await db.xPosts.get(id)
  if (!p) return
  await db.assets.bulkDelete(p.assetIds)
  await db.xPosts.delete(id)
}

export async function toggleFollow(viewer: XProfile, targetId: string) {
  const list = viewer.followingIds ?? []
  await db.xProfiles.update(viewer.id, { followingIds: list.includes(targetId) ? list.filter((x) => x !== targetId) : [...list, targetId], updatedAt: Date.now() })
}

/* ---------- numbers & times ---------- */

/** "1,8K" → 1800, "35K" → 35000, "1.305" → 1305. NaN when it isn't a number. */
export function parseCount(s?: string) {
  if (!s?.trim()) return 0
  const m = s.trim().match(/^([\d.,]+)\s*([KkMm]?)$/)
  if (!m) return NaN
  const mult = /k/i.test(m[2]) ? 1e3 : /m/i.test(m[2]) ? 1e6 : 1
  const num = mult === 1 ? Number(m[1].replace(/[.,]/g, '')) : Number(m[1].replace(',', '.'))
  return Math.round(num * mult)
}

export function formatCount(n: number) {
  if (n < 10000) return n.toLocaleString('id-ID')
  const short = (v: number, u: string) => `${(Math.floor(v * 10) / 10).toFixed(1).replace(/\.0$/, '').replace('.', ',')}${u}`
  return n < 1e6 ? short(n / 1e3, 'K') : short(n / 1e6, 'M')
}

/** A base number ("1,8K") plus the characters' own taps; empty when 0. */
export function count(base: string | undefined, extra: number) {
  const b = parseCount(base)
  if (Number.isNaN(b)) return base ?? ''
  const n = b + extra
  return n ? formatCount(n) : ''
}

const pad = (n: number) => String(n).padStart(2, '0')
export const clock = (t: number) => { const d = new Date(t); return `${pad(d.getHours())}.${pad(d.getMinutes())}` }
export const shortDate = (t: number) => { const d = new Date(t); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}` }

/** "now", "5m", "3h", "2d", then the date. */
export function ago(t: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - t) / 1000))
  if (s < 60) return s < 5 ? 'now' : `${s}s`
  if (s < 3600) return `${Math.floor(s / 60)}m`
  if (s < 86400) return `${Math.floor(s / 3600)}h`
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`
  return shortDate(t)
}

/** "2h ago", "30m", "1d", or "16/12/26 21.25" → a timestamp. */
export function parseWhen(v: string, now = Date.now()): number | null {
  const s = v.trim().toLowerCase()
  const rel = s.match(/^(\d+)\s*(s|m|min|h|j|d|hari|w)\b/)
  if (rel) {
    const n = Number(rel[1])
    const unit = { s: 1, m: 60, min: 60, h: 3600, j: 3600, d: 86400, hari: 86400, w: 604800 }[rel[2]] ?? 60
    return now - n * unit * 1000
  }
  const abs = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\s+(\d{1,2})[.:](\d{2}))?$/)
  if (abs) {
    const y = Number(abs[3]) < 100 ? 2000 + Number(abs[3]) : Number(abs[3])
    return new Date(y, Number(abs[2]) - 1, Number(abs[1]), Number(abs[4] ?? 12), Number(abs[5] ?? 0)).getTime()
  }
  return null
}

/** Views that grow with likes, steady for a post. */
export function views(p: XLivePost) {
  const base = parseCount(p.baseViews)
  if (p.baseViews && Number.isNaN(base)) return p.baseViews
  const seed = [...p.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7)
  const likes = (Number.isNaN(parseCount(p.baseLikes)) ? 0 : parseCount(p.baseLikes)) + p.likedBy.length
  return formatCount((base || 0) + 20 + (seed % 140) + likes * 14)
}
