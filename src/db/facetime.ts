import { db, newId, type Call, type ScreenSettings } from './schema'
import { DEFAULT_SCREEN } from './messages'

const now = () => Date.now()

export async function createCall(projectId: string, kind: Call['kind'], ownerId: string, otherId?: string) {
  const c: Call = {
    id: newId(),
    projectId,
    kind,
    ownerId,
    otherId,
    status: kind === 'voice' ? '00:20' : 'FaceTime Video',
    speaker: true,
    camera: true,
    mute: false,
    bright: 'them',
    lines: [],
    screen: { ...DEFAULT_SCREEN, darkMode: true },
    createdAt: now(),
    updatedAt: now(),
  }
  await db.calls.add(c)
  return c.id
}

export async function updateCall(id: string, changes: Partial<Call>) {
  await db.calls.update(id, { ...changes, updatedAt: now() })
}

export async function updateCallScreen(id: string, changes: Partial<ScreenSettings>) {
  await db.calls.update(id, {
    ...Object.fromEntries(Object.entries(changes).map(([k, v]) => [`screen.${k}`, v])),
    updatedAt: now(),
  })
}

export const callAssets = (c: Call) => [c.remoteAssetId, c.selfAssetId].filter(Boolean) as string[]

export async function deleteCall(id: string) {
  await db.transaction('rw', [db.calls, db.assets], async () => {
    const c = await db.calls.get(id)
    if (!c) return
    await db.assets.bulkDelete(callAssets(c))
    await db.calls.delete(id)
  })
}
