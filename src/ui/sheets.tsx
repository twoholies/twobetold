import { useEffect, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { appOfPath, useMode } from '../lib/appearance'

export type SheetAction = { label: ReactNode; onClick: () => void; tone?: 'default' | 'danger'; selected?: boolean; icon?: ReactNode }

/** iOS-style bottom sheet with a backdrop. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open, onClose])
  // sheets follow the page's mode, even when opened over a phone screen (e.g. the chat editor)
  const mode = useMode(appOfPath(useLocation().pathname))
  if (!open) return null
  return (
    <div className={`absolute inset-0 z-40 flex flex-col justify-end ${mode === 'dark' ? 'ui-dark' : 'ui-light'}`}>
      <button aria-label="Close" className="absolute inset-0 bg-[rgb(0_0_0/0.3)]" onClick={onClose} />
      <div className="sheet-up relative max-h-[80%] overflow-y-auto rounded-t-[28px] bg-[var(--ui-bg)] px-3 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-2 text-black">
        <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-black/15" />
        {title && <div className="px-3 pb-2 text-center text-[13px] font-medium text-black/50">{title}</div>}
        {children}
      </div>
    </div>
  )
}

/** List of actions in a sheet, plus a Cancel button. */
export function ActionSheet({ open, onClose, title, actions }: { open: boolean; onClose: () => void; title?: ReactNode; actions: SheetAction[] }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div className="overflow-hidden rounded-[18px] bg-white [&>*+*]:border-t [&>*+*]:border-black/[0.08]">
        {actions.map((a, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              a.onClick()
              onClose()
            }}
            className={`flex min-h-[54px] w-full items-center gap-3 px-4 text-left text-[17px] active:bg-black/[0.06] ${
              a.tone === 'danger' ? 'text-[#ff3b30]' : 'text-black'
            }`}
          >
            {a.icon}
            <span className="flex-1">{a.label}</span>
            {a.selected && <span className="text-[var(--ui-ink)]">✓</span>}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="mt-2 min-h-[54px] w-full rounded-[18px] bg-white text-[17px] font-semibold text-[var(--ui-ink)] active:bg-black/[0.06]"
      >
        Cancel
      </button>
    </Sheet>
  )
}

/** Segmented control (tabs) with a glass track. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-full bg-black/[0.06] p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded-full px-2 py-1.5 text-[14px] transition ${
            value === o.value ? 'bg-white font-semibold text-black shadow-[0_2px_8px_rgb(0_0_0/0.12)]' : 'text-black/60'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
