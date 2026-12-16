import { useActiveStory } from '../lib/activeStory'
import { ActionSheet } from '../ui/sheets'
import { useState } from 'react'
import { Link } from 'react-router'
import { APPS } from '../apps/registry'
import wall from '../assets/home-wall.webp'
import { AppIconFor } from '../ui/AppIcon'
import { Toast } from '../ui/ios'
import { describeLastBackup, useBackupReminder } from '../lib/backupReminder'
import { useBackupActions } from '../apps/settings/useBackupActions'

function BackupBanner() {
  const reminder = useBackupReminder()
  const { busy, toast, backUp } = useBackupActions()
  const [dismissed, setDismissed] = useState(false)
  if (!reminder?.due || dismissed) return <Toast message={toast} />
  return (
    <>
      <div className="fade-up glass mx-4 mb-3 rounded-[26px] bg-black/20 p-4 text-cream">
        <div className="text-[15px] font-semibold">Back up your stories</div>
        <div className="mt-0.5 text-[13px] text-cream/75">
          Last backup: {describeLastBackup(reminder.last)}. Your work is saved only on this device.
        </div>
        <div className="mt-3 flex gap-2">
          <button
            onClick={backUp}
            disabled={busy}
            className="rounded-full bg-cream px-4 py-1.5 text-[14px] font-semibold text-maroon active:scale-95 disabled:opacity-60"
          >
            {busy ? 'Working…' : 'Back Up Now'}
          </button>
          <button onClick={() => setDismissed(true)} className="rounded-full px-3 py-1.5 text-[14px] text-cream/80 active:bg-white/10">
            Later
          </button>
        </div>
      </div>
      <Toast message={toast} />
    </>
  )
}

function StoryPill() {
  const { stories, story, storyId, setStoryId } = useActiveStory()
  const [open, setOpen] = useState(false)
  if (!stories?.length) return null
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="glass mx-auto flex max-w-[80%] items-center gap-1.5 rounded-full bg-black/25 px-4 py-1.5 text-[13px] font-semibold text-cream active:scale-95"
        aria-label="Switch story"
      >
        <span className="opacity-70">Story</span>
        <span className="truncate">{story?.title || 'Untitled Story'}</span>
        <span className="opacity-70">▾</span>
      </button>
      <ActionSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Every app shows only this story"
        actions={stories.map((st) => ({ label: st.title || 'Untitled Story', selected: st.id === storyId, onClick: () => setStoryId(st.id) }))}
      />
    </>
  )
}

export default function Home() {
  return (
    <div className="relative flex h-full flex-col bg-black">
      <img src={wall} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full translate-y-[14%] object-cover" />
      <div className="relative grid grid-cols-4 gap-x-4 gap-y-5 px-6 pt-[calc(env(safe-area-inset-top)+28px)]">
        {APPS.map((app, i) => (
          <Link
            key={app.key}
            to={`/${app.key}`}
            className="pop-in flex flex-col items-center gap-1.5 transition active:scale-90"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <AppIconFor app={app} />
            <span className={`w-full line-clamp-2 break-words text-center leading-[1.15] font-medium text-cream drop-shadow ${app.name.length > 12 ? "text-[10.5px] tracking-[-0.3px]" : "text-[11.5px]"}`}>{app.name}</span>
          </Link>
        ))}
      </div>
      <div className="relative mt-auto pb-[calc(env(safe-area-inset-bottom)+20px)]">
        <BackupBanner />
        <div className="mb-3 flex"><StoryPill /></div>
        <div className="flex justify-center">
          <Link to="/" className="glass rounded-full px-4 py-1.5 font-serif text-xs tracking-widest text-cream/90">
            two be told'
          </Link>
        </div>
      </div>
    </div>
  )
}
