import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, setMeta } from '../../db/schema'
import { eraseAll } from '../../db/backup'
import { formatBytes } from '../../lib/files'
import { storageInfo } from '../../lib/storage'
import { describeLastBackup, REMIND_AFTER_DAYS, useBackupReminder } from '../../lib/backupReminder'
import { Glyph, Page, Row, Section, Toast, Toggle } from '../../ui/ios'
import { useBackupActions } from './useBackupActions'
import { setGlobalMode, useMode } from '../../lib/appearance'
import { Segmented } from '../../ui/sheets'
import { clockText, dateText, set24h, setTimeMode, useDateTime } from '../../lib/datetime'

const I = {
  backup: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" /></svg>,
  restore: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" /></svg>,
  bell: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1z" /></svg>,
  font: <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M9.6 4h2.8l6.1 16h-2.9l-1.5-4.2H7.8L6.3 20H3.5zm-1 9.4h5.4L11 6.9z" /></svg>,
  grid: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="8" height="8" rx="2.5" /><rect x="13" y="3" width="8" height="8" rx="2.5" /><rect x="3" y="13" width="8" height="8" rx="2.5" /><rect x="13" y="13" width="8" height="8" rx="2.5" /></svg>,
}

export default function SettingsHome() {
  const { busy, toast, flash, backUp, restore } = useBackupActions()
  const reminder = useBackupReminder()
  const mode = useMode()
  const fontCount = useLiveQuery(() => db.fonts.count(), [])
  const dt = useDateTime()
  const counts = useLiveQuery(async () => ({
    projects: await db.projects.count(),
    characters: await db.characters.count(),
    chapters: await db.chapters.count(),
    chats: await db.chats.count(),
    messages: await db.messages.count(),
    assets: await db.assets.count(),
  }))
  const [info, setInfo] = useState<Awaited<ReturnType<typeof storageInfo>>>()
  useEffect(() => {
    storageInfo().then(setInfo)
  }, [counts])

  const erase = async () => {
    if (!confirm('Erase all data?\n\nAll projects, characters, chats and images on this device will be deleted.')) return
    if (!confirm('This cannot be undone. Erase everything now?')) return
    await eraseAll()
    flash('All data erased')
  }

  return (
    <Page app="settings" title="Settings" back="/home" backLabel="Home">
      <Section
        header="Backup"
        footer={
          <>
            Last backup: <b className="font-medium text-black/60">{describeLastBackup(reminder?.last)}</b>. Your
            stories are stored only on this device — back up regularly and keep the file somewhere safe (Files, iCloud
            Drive). Restoring replaces everything in the app.
          </>
        }
      >
        <Row icon={<Glyph bg="#007aff">{I.backup}</Glyph>} label={busy ? 'Working…' : 'Back Up Now'} tone="action" onClick={backUp} disabled={busy} />
        <Row icon={<Glyph bg="#34c759">{I.restore}</Glyph>} label="Restore from Backup" tone="action" onClick={restore} disabled={busy} />
      </Section>

      <Section footer={`Shows a reminder on the Home screen when your last backup is more than ${REMIND_AFTER_DAYS} days old.`}>
        <Row
          icon={<Glyph bg="#ff3b30">{I.bell}</Glyph>}
          label="Backup Reminder"
          right={<Toggle checked={reminder?.enabled ?? true} onChange={(v) => setMeta('backupReminder', v)} />}
        />
      </Section>

      <Section header="Appearance" footer="Applies to every app: its pages and all of its phone screens (chats, posts, profiles…). Each app still has its own switch (the moon / sun button on its first page), and each screen keeps its own Dark Mode.">
        <div className="px-4 py-2.5">
          <Segmented options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} value={mode} onChange={(v) => setGlobalMode(v)} />
        </div>
        <Row icon={<Glyph bg="#4d0c12">{I.grid}</Glyph>} label="Home Screen Icons" to="/settings/icons" />
        <Row icon={<Glyph bg="#1c1c1e">{I.font}</Glyph>} label="Fonts" detail={fontCount ? String(fontCount) : undefined} to="/settings/fonts" />
      </Section>

      <Section
        header="Date & Time"
        footer={dt.auto
          ? `Every phone screen shows this device's current time and date (now ${clockText()}, ${dateText()}): status bars, lock screen clocks and dates.`
          : 'Each screen uses the time (and lock screen date) typed in its own editor.'}
      >
        <div className="px-4 py-2.5">
          <Segmented options={[{ value: 'auto', label: 'Automatic' }, { value: 'manual', label: 'Manual' }]} value={dt.auto ? 'auto' : 'manual'} onChange={(v) => setTimeMode(v)} />
        </div>
        {dt.auto && <Row label="24-Hour Time" right={<Toggle checked={dt.h24} onChange={set24h} />} />}
      </Section>

      <Section
        header="Storage"
        footer={
          info?.persisted
            ? 'This device is keeping your data protected from automatic clean-up.'
            : 'Tip: add two be told\' to your Home Screen (Share → Add to Home Screen) so iOS is less likely to clear its data.'
        }
      >
        <Row label="Used" detail={info ? formatBytes(info.usage) : '…'} />
        <Row label="Protected Storage" detail={info ? (info.persisted ? 'On' : 'Off') : '…'} />
        <Row label="Stories" detail={counts?.projects ?? '…'} />
        <Row label="Chapters" detail={counts?.chapters ?? '…'} />
        <Row label="Characters" detail={counts?.characters ?? '…'} />
        <Row label="Chats" detail={counts ? `${counts.chats} (${counts.messages} messages)` : '…'} />
        <Row label="Images" detail={counts?.assets ?? '…'} />
      </Section>

      <Section header="About">
        <Row label="App" detail="two be told'" />
        <Row label="Version" detail={__APP_VERSION__} />
      </Section>

      <Section>
        <Row label="Erase All Data" tone="danger" onClick={erase} disabled={busy} />
      </Section>

      <Toast message={toast} />
    </Page>
  )
}
