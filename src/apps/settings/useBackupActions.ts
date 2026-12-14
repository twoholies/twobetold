import { useCallback, useState } from 'react'
import { exportBackup, markBackedUp, restoreBackup } from '../../db/backup'
import { pickFile, saveFile } from '../../lib/files'

/** Shared Back Up / Restore actions with a busy flag and toast message. */
export function useBackupActions() {
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const flash = useCallback((msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2600)
  }, [])

  const backUp = useCallback(async () => {
    setBusy(true)
    try {
      const { blob, filename } = await exportBackup()
      if (await saveFile(blob, filename)) {
        await markBackedUp()
        flash('Backup saved')
      }
    } catch (e) {
      flash(`Backup failed: ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }, [flash])

  const restore = useCallback(async () => {
    const file = await pickFile('.zip,application/zip')
    if (!file) return
    if (!confirm('Restore this backup?\n\nEverything currently in the app will be replaced by the backup.')) return
    setBusy(true)
    try {
      const { exportedAt } = await restoreBackup(file)
      flash(`Restored backup from ${new Date(exportedAt).toLocaleDateString()}`)
    } catch (e) {
      flash((e as Error).message)
    } finally {
      setBusy(false)
    }
  }, [flash])

  return { busy, toast, flash, backUp, restore }
}
