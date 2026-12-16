import { useState } from 'react'
import { db, newId } from '../../db/schema'
import { compressImage } from '../../lib/image'
import { pickFile } from '../../lib/files'
import { APPS, type AppDef } from '../registry'
import { AppIconFor } from '../../ui/AppIcon'
import { Page, Section, Toast } from '../../ui/ios'
import { useLiveQuery } from 'dexie-react-hooks'

export default function IconSettings() {
  const [toast, setToast] = useState<string | null>(null)
  const overrides = useLiveQuery(() => db.appIcons.toArray())
  const flash = (m: string) => {
    setToast(m)
    setTimeout(() => setToast(null), 2200)
  }

  const change = async (app: AppDef) => {
    const file = await pickFile('image/*')
    if (!file) return
    try {
      const { blob, width, height } = await compressImage(file, { maxSize: 512, keepAlpha: true })
      const old = await db.appIcons.get(app.key)
      const id = newId()
      await db.transaction('rw', db.assets, db.appIcons, async () => {
        await db.assets.add({ id, blob, mime: blob.type, width, height, createdAt: Date.now() })
        await db.appIcons.put({ appKey: app.key, assetId: id })
        if (old) await db.assets.delete(old.assetId)
      })
      flash(`${app.name} icon updated`)
    } catch (e) {
      flash((e as Error).message)
    }
  }

  const reset = async (app: AppDef) => {
    const old = await db.appIcons.get(app.key)
    if (!old) return
    await db.transaction('rw', db.assets, db.appIcons, async () => {
      await db.appIcons.delete(app.key)
      await db.assets.delete(old.assetId)
    })
    flash(`${app.name} icon reset`)
  }

  return (
    <Page title="Home Screen Icons" back="/settings" backLabel="Settings">
      <Section footer="Pick any image (square works best). It's cropped to the rounded icon shape.">
        {APPS.map((app) => {
          const custom = overrides?.some((o) => o.appKey === app.key)
          return (
            <div key={app.key} className="flex items-center gap-4 px-4 py-3">
              <AppIconFor app={app} size={52} />
              <div className="min-w-0 flex-1">
                <div className="text-[17px]">{app.name}</div>
                <div className="text-[13px] text-black/45">{custom ? 'Custom icon' : 'Default icon'}</div>
              </div>
              {custom && (
                <button onClick={() => reset(app)} className="rounded-full px-3 py-1.5 text-[15px] text-[#ff3b30] active:bg-black/5">
                  Reset
                </button>
              )}
              <button onClick={() => change(app)} className="rounded-full bg-[var(--ui-ink)]/10 px-4 py-1.5 text-[15px] font-medium text-[var(--ui-ink)] active:bg-[var(--ui-ink)]/20">
                Change
              </button>
            </div>
          )
        })}
      </Section>
      <Toast message={toast} />
    </Page>
  )
}
