import { db, type AppKey, type Character } from '../db/schema'

/** The character as they appear in one app: that app's own name / photo when set. */
export function asApp<C extends Character | undefined>(c: C, app: AppKey): C {
  const o = c?.apps?.[app]
  if (!c || !o) return c
  const name = o.name?.trim()
  return {
    ...c,
    avatarAssetId: o.avatarAssetId ?? c.avatarAssetId,
    ...(name ? { name, contactName: name, username: name } : {}),
  }
}

export const appNameOverride = (c: Character | undefined, app: AppKey) => c?.apps?.[app]?.name?.trim() || undefined
export const appAvatar = (c: Character | undefined, app: AppKey) => c?.apps?.[app]?.avatarAssetId ?? c?.avatarAssetId

export async function setAppIdentity(characterId: string, app: AppKey, changes: { name?: string; avatarAssetId?: string | null }) {
  const c = await db.characters.get(characterId)
  if (!c) return
  const cur = { ...(c.apps?.[app] ?? {}) }
  if ('name' in changes) cur.name = changes.name?.trim() || undefined
  if ('avatarAssetId' in changes) {
    if (cur.avatarAssetId && cur.avatarAssetId !== changes.avatarAssetId) await db.assets.delete(cur.avatarAssetId)
    cur.avatarAssetId = changes.avatarAssetId ?? undefined
  }
  const apps = { ...(c.apps ?? {}) }
  if (cur.name || cur.avatarAssetId) apps[app] = cur
  else delete apps[app]
  await db.characters.update(characterId, { apps })
}
