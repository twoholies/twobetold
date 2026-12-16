import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type UserFont } from '../../db/schema'
import { pickFiles } from '../../lib/files'
import { addFontFiles, DISPLAY_FAMILY, FAMILY, removeFont, updateFont, type FontSlot } from '../../lib/fonts'
import { Page, Row, Section, Toast } from '../../ui/ios'

const WEIGHT_NAMES: [number, string][] = [
  [100, 'Thin'], [200, 'Ultralight'], [300, 'Light'], [400, 'Regular'], [500, 'Medium'],
  [600, 'Semibold'], [700, 'Bold'], [800, 'Heavy'], [900, 'Black'],
]

const SLOTS: { slot: FontSlot; title: string; hint: string; sample: string }[] = [
  {
    slot: 'ios', title: 'iOS (SF Pro)',
    hint: 'Used for the whole app and every iPhone screen: status bars, iMessage, lock screen, FaceTime, BeReal. Add each weight you have (Regular, Medium, Semibold, Bold…). SF Pro Display files are used for big text such as the lock screen clock.',
    sample: 'Hey! Are you coming tonight? 9:41',
  },
  {
    slot: 'instagram', title: 'Instagram (Instagram Sans)',
    hint: 'Used on every Instagram screen: profiles, posts, stories, Live and DMs. Without it Instagram uses the iOS font.',
    sample: 'liked your story · 2h',
  },
  {
    slot: 'tiktok', title: 'TikTok (TikTok Sans)',
    hint: 'Used on every TikTok screen: For You videos, comments, profiles, LIVE, inbox and DMs. Without it TikTok uses the iOS font.',
    sample: 'dance practice at 2am · 12.4K',
  },
  {
    slot: 'x', title: 'X',
    hint: 'Used on every X screen: posts, profiles, notifications and DMs. Without it X uses the iOS font.',
    sample: 'Post your reply · 35K Views',
  },
]

function FontRow({ f }: { f: UserFont }) {
  return (
    <div className="flex min-h-[50px] items-center gap-2 px-4 py-1.5">
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px]">{f.name}</div>
        <div className="text-[12px] text-black/45">{f.display ? 'Display · ' : ''}{f.italic ? 'Italic · ' : ''}{(f.blob.size / 1024).toFixed(0)} KB</div>
      </div>
      <select
        aria-label={`Weight of ${f.name}`}
        value={f.weight}
        onChange={(e) => updateFont(f.id, { weight: Number(e.target.value) })}
        className="rounded-lg bg-black/[0.06] px-2 py-1 text-[14px] outline-none"
      >
        {WEIGHT_NAMES.map(([w, n]) => <option key={w} value={w}>{n}</option>)}
      </select>
      <button type="button" aria-label={`Remove ${f.name}`} onClick={() => removeFont(f.id)} className="px-1 text-[15px] text-[#ff3b30]">Remove</button>
    </div>
  )
}

export default function FontSettings() {
  const fonts = useLiveQuery(() => db.fonts.orderBy('slot').toArray(), [])
  const [toast, setToast] = useState<string | null>(null)
  const [busy, setBusy] = useState<FontSlot | null>(null)
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2600) }

  const add = async (slot: FontSlot) => {
    const files = await pickFiles('.otf,.ttf,.woff,.woff2,font/otf,font/ttf,font/woff,font/woff2')
    if (!files.length) return
    setBusy(slot)
    try {
      const { added, failed } = await addFontFiles(slot, files)
      flash([added.length && `${added.length} font${added.length > 1 ? 's' : ''} added`, failed.length && `Could not read: ${failed.join(', ')}`].filter(Boolean).join(' · '))
    } finally { setBusy(null) }
  }

  return (
    <Page title="Fonts" back="/settings" backLabel="Settings">
      {SLOTS.map(({ slot, title, hint, sample }) => {
        const list = (fonts ?? []).filter((f) => f.slot === slot).sort((a, b) => Number(!!a.display) - Number(!!b.display) || a.weight - b.weight)
        const family = slot === 'ios' ? `"${FAMILY.ios}", "${DISPLAY_FAMILY}"` : `"${FAMILY[slot]}"`
        return (
          <Section key={slot} header={title} footer={hint}>
            {list.length > 0 && (
              <div className="px-4 py-3" style={{ fontFamily: `${family}, var(--font-sans)` }}>
                {[400, 600, 700].map((w) => <div key={w} className="truncate text-[19px] leading-[26px]" style={{ fontWeight: w }}>{sample}</div>)}
              </div>
            )}
            {list.map((f) => <FontRow key={f.id} f={f} />)}
            <Row label={busy === slot ? 'Adding…' : list.length ? 'Add More Font Files' : 'Add Font Files'} tone="action" onClick={() => add(slot)} disabled={busy !== null} />
          </Section>
        )
      })}
      <p className="px-8 pb-6 text-[13px] leading-[18px] text-black/45">OTF, TTF, WOFF or WOFF2. Fonts are saved with your backups and are drawn into exported images, so screenshots look the same on iPhone, Android or a computer. Use only fonts you have the right to use.</p>
      <Toast message={toast} />
    </Page>
  )
}
