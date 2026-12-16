import { Link } from 'react-router'
import type { AppDef } from './registry'
import { AppIconFor } from '../ui/AppIcon'

export default function Placeholder({ app }: { app: AppDef }) {
  return (
    <div className="flex h-full flex-col bg-[var(--ui-bg)]">
      <header className="flex items-center px-4 pb-2 pt-[calc(env(safe-area-inset-top)+12px)]">
        <Link to="/home" className="glass rounded-full bg-white/60 px-4 py-1.5 text-[15px] text-[var(--ui-ink)]">
          ‹ Home
        </Link>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
        <AppIconFor app={app} size={88} />
        <h1 className="text-2xl font-semibold text-black">{app.name}</h1>
        <p className="text-[15px] text-black/50">{app.description} — coming soon.</p>
      </div>
    </div>
  )
}
