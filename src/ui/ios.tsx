import type { ReactNode } from 'react'
import { Link } from 'react-router'

/** Scrollable iOS-style grouped page with a glass back button and large title. */
export function Page({ title, back, backLabel = 'Back', children }: {
  title: string
  back?: string
  backLabel?: string
  children: ReactNode
}) {
  return (
    <div className="h-full overflow-y-auto bg-[#f2f2f7] text-black">
      <div className="sticky top-0 z-10 flex h-[calc(env(safe-area-inset-top)+52px)] items-end px-3 pb-2">
        {back && (
          <Link
            to={back}
            className="glass flex items-center gap-0.5 rounded-full bg-white/70 py-1.5 pl-2.5 pr-3.5 text-[16px] text-[#007aff] active:opacity-60"
          >
            <svg width="11" height="18" viewBox="0 0 11 18" className="-ml-0.5">
              <path d="M9.5 1.5 2 9l7.5 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {backLabel}
          </Link>
        )}
      </div>
      <h1 className="px-5 pb-3 pt-1 text-[34px] font-bold leading-tight tracking-tight">{title}</h1>
      <div className="pb-[calc(env(safe-area-inset-bottom)+32px)]">{children}</div>
    </div>
  )
}

export function Section({ header, footer, children }: { header?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-7 px-4">
      {header && <h2 className="px-4 pb-1.5 text-[13px] uppercase tracking-wide text-black/45">{header}</h2>}
      <div className="overflow-hidden rounded-[22px] bg-white [&>*+*]:border-t [&>*+*]:border-black/[0.08]">{children}</div>
      {footer && <p className="px-4 pt-1.5 text-[13px] leading-snug text-black/45">{footer}</p>}
    </section>
  )
}

type RowProps = {
  label: ReactNode
  detail?: ReactNode
  icon?: ReactNode
  onClick?: () => void
  to?: string
  tone?: 'default' | 'action' | 'danger'
  chevron?: boolean
  disabled?: boolean
  right?: ReactNode
}

export function Row({ label, detail, icon, onClick, to, tone = 'default', chevron, disabled, right }: RowProps) {
  const color = tone === 'action' ? 'text-[#007aff]' : tone === 'danger' ? 'text-[#ff3b30]' : 'text-black'
  const body = (
    <>
      {icon && <span className="shrink-0">{icon}</span>}
      <span className={`min-w-0 flex-1 truncate text-left text-[17px] ${color}`}>{label}</span>
      {detail !== undefined && <span className="shrink-0 text-[17px] text-black/45">{detail}</span>}
      {right}
      {(chevron ?? Boolean(to)) && (
        <svg width="8" height="14" viewBox="0 0 8 14" className="shrink-0 text-black/25">
          <path d="m1 1 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </>
  )
  const cls = `flex min-h-[50px] w-full items-center gap-3 px-4 py-2.5 ${disabled ? 'opacity-40' : ''} ${
    onClick || to ? 'active:bg-black/[0.06]' : ''
  }`
  if (to) return <Link to={to} className={cls}>{body}</Link>
  if (onClick) return <button type="button" disabled={disabled} onClick={onClick} className={cls}>{body}</button>
  return <div className={cls}>{body}</div>
}

export function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors ${checked ? 'bg-[#34c759]' : 'bg-black/15'}`}
    >
      <span
        className={`absolute left-0 top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_6px_rgb(0_0_0/0.25)] transition-transform ${
          checked ? 'translate-x-[22px]' : 'translate-x-[2px]'
        }`}
      />
    </button>
  )
}

/** Small glass toast pinned to the bottom of the stage. */
export function Toast({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+24px)] z-50 flex justify-center px-6">
      <div className="fade-up glass rounded-full bg-black/60 px-5 py-2.5 text-center text-[15px] text-white">{message}</div>
    </div>
  )
}

/** Settings-style rounded square glyph. */
export function Glyph({ bg, children }: { bg: string; children: ReactNode }) {
  return (
    <span className="flex h-[29px] w-[29px] items-center justify-center rounded-[8px] text-white" style={{ background: bg }}>
      {children}
    </span>
  )
}
