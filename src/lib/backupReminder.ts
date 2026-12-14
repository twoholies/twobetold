import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'

export const REMIND_AFTER_DAYS = 7

/** Whether to nudge the user to back up, and how long it has been. */
export function useBackupReminder() {
  return useLiveQuery(async () => {
    const enabled = (await db.meta.get('backupReminder'))?.value !== false
    const last = (await db.meta.get('lastBackupAt'))?.value as number | undefined
    const hasData = (await db.projects.count()) + (await db.chats.count()) + (await db.characters.count()) > 0
    const days = last ? Math.floor((Date.now() - last) / 86_400_000) : undefined
    const due = enabled && hasData && (days === undefined || days >= REMIND_AFTER_DAYS)
    return { enabled, last, days, due }
  })
}

export function describeLastBackup(last?: number) {
  if (!last) return 'Never'
  const days = Math.floor((Date.now() - last) / 86_400_000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  return `${days} days ago`
}
