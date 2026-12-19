import { useEffect, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { appOfPath, useMode } from '../lib/appearance'

const compactIcons = {
  save: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  bookmark: 'M6 4h12v17l-6-4-6 4z',
  edit: 'M4 20l1-5L17 3l4 4L9 19zM14 6l4 4',
  account: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
  repost: 'M2 9l4-4 4 4M6 5v12h7m9-2-4 4-4-4m4 4V7h-7',
  more: 'M5 12h.5M12 12h.5M19 12h.5',
  preview: 'M2 12Q12-3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  arrange: 'M4 6h16M4 12h16M4 18h16',
  dialogue: 'M3 4h18v13H9l-5 4v-4H3zM7 9h10M7 13h6',
  settings: 'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
}

export type SheetAction = { compactIcon?: keyof typeof compactIcons; label: ReactNode; onClick: () => void; tone?: 'default' | 'danger'; selected?: boolean; icon?: ReactNode }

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
  if (actions.length && actions.every(a => a.compactIcon)) {
    return (
      <Sheet open={open} onClose={onClose} title={title}>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[15px] bg-black/[0.07]">
          {actions.map(a => (
            <button key={a.compactIcon} type="button" onClick={() => { a.onClick(); onClose() }}
              className="flex min-h-[48px] items-center gap-2 bg-white px-3 py-2 text-left text-[15px] leading-[19px] text-black last:odd:col-span-2 active:opacity-70">
              <svg aria-hidden="true" className="shrink-0 text-black/60" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={a.compactIcon === 'more' ? 3 : 1.7} strokeLinecap="round" strokeLinejoin="round">
                <path d={compactIcons[a.compactIcon!]} />
              </svg>
              {a.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={onClose} className="mt-2 min-h-[44px] w-full rounded-[15px] bg-white text-[15px] font-medium text-[var(--ui-ink)] active:opacity-70">Cancel</button>
      </Sheet>
    )
  }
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
