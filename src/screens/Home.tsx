import { useActiveStory } from '../lib/activeStory'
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

/** Story switcher at the top of the Home Screen; the list drops down right under it. */
function StorySwitcher() {
  const { stories, story, storyId, setStoryId } = useActiveStory()
  const [open, setOpen] = useState(false)
  if (!stories?.length) return <div className="pt-[calc(env(safe-area-inset-top)+12px)]" />
  return (
    <div className="relative z-30 px-4 pt-[calc(env(safe-area-inset-top)+12px)]">
      {open && <button type="button" aria-label="Close" className="fixed inset-0 cursor-default" onClick={() => setOpen(false)} />}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Switch story"
        className="glass relative flex w-full items-center gap-3 rounded-[22px] bg-black/35 px-4 py-2.5 text-left text-cream active:scale-[0.98]"
      >
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cream/60">Active story</div>
          <div className="truncate text-[17px] font-semibold leading-snug">{story?.title || 'Untitled Story'}</div>
        </div>
        <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-cream/15 px-3 text-[13px] font-semibold">
          {stories.length > 1 ? 'Switch' : 'Story'}
          <svg viewBox="0 0 12 12" className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
        </span>
      </button>
      {open && (
        <div className="fade-up absolute inset-x-4 top-full mt-2 overflow-hidden rounded-[22px] bg-[rgb(28_24_24/0.92)] text-cream shadow-[0_12px_40px_rgb(0_0_0/0.45)] backdrop-blur-xl">
          <div className="px-4 pb-1 pt-3 text-[12px] text-cream/55">Every app shows only this story</div>
          <div className="max-h-[50cqh] overflow-y-auto [&>*+*]:border-t [&>*+*]:border-cream/10">
            {stories.map((st) => {
              const on = st.id === storyId
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => { setStoryId(st.id); setOpen(false) }}
                  className={`flex min-h-[50px] w-full items-center gap-3 px-4 text-left text-[16px] active:bg-cream/10 ${on ? 'font-semibold' : ''}`}
                >
                  <span className="flex-1 truncate">{st.title || 'Untitled Story'}</span>
                  {on && <span aria-hidden>✓</span>}
                </button>
              )
            })}
          </div>
          <Link to="/drafting" onClick={() => setOpen(false)} className="block border-t border-cream/10 px-4 py-3 text-[14px] text-cream/70 active:bg-cream/10">
            Manage stories in Drafting Kit
          </Link>
        </div>
      )}
    </div>
  )
}

export default function Home() {
  return (
    <div className="relative flex h-full flex-col bg-black">
      <img src={wall} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full translate-y-[14%] object-cover" />
      <StorySwitcher />
      <div className="relative grid grid-cols-4 gap-x-4 gap-y-5 px-6 pt-6">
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
                <div className="flex justify-center">
          <Link to="/" className="glass rounded-full px-4 py-1.5 font-serif text-xs tracking-widest text-cream/90">
            two be told'
          </Link>
        </div>
      </div>
    </div>
  )
}
