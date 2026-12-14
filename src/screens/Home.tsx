import { Link } from 'react-router'
import { APPS } from '../apps/registry'
import AppIcon from '../ui/AppIcon'

export default function Home() {
  return (
    <div
      className="flex h-full flex-col"
      style={{
        background:
          'radial-gradient(120% 70% at 50% 0%, #6a1a20 0%, #4d0c12 45%, #1e100f 100%)',
      }}
    >
      <div className="grid grid-cols-4 gap-x-4 gap-y-6 px-6 pt-[calc(env(safe-area-inset-top)+56px)]">
        {APPS.map((app, i) => (
          <Link
            key={app.key}
            to={`/${app.key}`}
            className="pop-in flex flex-col items-center gap-1.5 transition active:scale-90"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <AppIcon>{app.icon}</AppIcon>
            <span className="w-full truncate text-center text-[11.5px] font-medium text-cream drop-shadow">
              {app.name}
            </span>
          </Link>
        ))}
      </div>
      <div className="mt-auto flex justify-center pb-[calc(env(safe-area-inset-bottom)+20px)]">
        <Link to="/" className="glass rounded-full px-4 py-1.5 font-serif text-xs tracking-widest text-cream/90">
          two be told'
        </Link>
      </div>
    </div>
  )
}
