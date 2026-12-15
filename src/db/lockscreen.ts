import { db, newId, type LockNotif, type LockScreen, type ScreenSettings } from './schema'
import { DEFAULT_SCREEN } from './messages'

const now = () => Date.now()

export const lockAssets = (l: LockScreen) => [l.bgAssetId, ...l.notifs.map((n) => n.avatarAssetId)].filter(Boolean) as string[]

export async function createLock(projectId: string, ownerId: string, mode: LockScreen['mode'] = 'lock') {
  const owner = await db.characters.get(ownerId)
  const others = (await db.characters.where({ projectId }).sortBy('createdAt')).filter((c) => c.id !== ownerId)
  const first = (owner?.contactName || owner?.name || 'My').trim().split(/\s+/)[0]
  const l: LockScreen = {
    id: newId(), projectId, ownerId, mode, bannerTop: 9, bannerStyle: 'light', carrier: '', date: 'Apr 1', clock: '9:41', clockStyle: 'classic', worldClock: 'SFO 9:41 AM',
    weather: { temp: '72', condition: 'Partly Cloudy', high: '88', low: '64' },
    notifs: [{ id: newId(), app: mode === 'banner' ? 'instagram' : 'whatsapp', senderId: others[0]?.id, title: '', text: mode === 'banner' ? 'sent you a message' : 'WKWKWKWKKW lagian', time: 'now' }],
    draft: '', widgets: true, deviceName: `${first}'s iPhone`, temp: '67', low: '50', high: '78', sunset: '8:29',
    screen: { ...DEFAULT_SCREEN, battery: 92, darkMode: true }, createdAt: now(), updatedAt: now(),
  }
  await db.lockScreens.add(l)
  return l.id
}

export const updateLock = (id: string, changes: Partial<LockScreen>) => db.lockScreens.update(id, { ...changes, updatedAt: now() })

export const updateLockScreen = (id: string, changes: Partial<ScreenSettings>) =>
  db.lockScreens.update(id, { ...Object.fromEntries(Object.entries(changes).map(([k, v]) => [`screen.${k}`, v])), updatedAt: now() })

export async function updateNotif(id: string, nid: string, changes: Partial<LockNotif>) {
  const l = await db.lockScreens.get(id)
  if (l) await updateLock(id, { notifs: l.notifs.map((n) => (n.id === nid ? { ...n, ...changes } : n)) })
}

export async function addNotif(id: string) {
  const l = await db.lockScreens.get(id)
  if (!l) return ''
  const last = l.notifs[l.notifs.length - 1]
  const n: LockNotif = { id: newId(), app: last?.app ?? 'imessage', senderId: last?.senderId, title: '', text: '', time: 'now' }
  await updateLock(id, { notifs: [...l.notifs, n] })
  return n.id
}

export async function removeNotif(id: string, nid: string) {
  const l = await db.lockScreens.get(id)
  const n = l?.notifs.find((x) => x.id === nid)
  if (!l || !n) return
  if (n.avatarAssetId) await db.assets.delete(n.avatarAssetId)
  await updateLock(id, { notifs: l.notifs.filter((x) => x.id !== nid) })
}

export async function deleteLock(id: string) {
  const l = await db.lockScreens.get(id)
  await db.transaction('rw', db.lockScreens, db.assets, async () => {
    if (l) await db.assets.bulkDelete(lockAssets(l))
    await db.lockScreens.delete(id)
  })
}
