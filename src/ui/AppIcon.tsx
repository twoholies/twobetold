import type { ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'
import { useAssetUrl } from '../lib/useAssetUrl'
import type { AppDef } from '../apps/registry'

export default function AppIcon({ children, size = 62 }: { children: ReactNode; size?: number }) {
  return (
    <div
      className="icon-sheen relative shrink-0 overflow-hidden shadow-[0_6px_16px_rgb(0_0_0/0.35)]"
      style={{ width: size, height: size, borderRadius: size * 0.235 }}
    >
      {children}
    </div>
  )
}

/** An app's icon: the user's custom image if set, otherwise the built-in art. */
export function AppIconFor({ app, size }: { app: AppDef; size?: number }) {
  const override = useLiveQuery(() => db.appIcons.get(app.key), [app.key])
  const url = useAssetUrl(override?.assetId)
  return (
    <AppIcon size={size}>
      {url ? <img src={url} alt="" className="h-full w-full object-cover" draggable={false} /> : app.icon}
    </AppIcon>
  )
}
