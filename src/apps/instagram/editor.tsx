import { useState, type ReactNode } from 'react'
import type { ScreenSettings } from '../../db/schema'
import { MiniPhone, PhonePreview } from '../../ui/PhonePreview'
import { IgAvatar, IgPhone, deviceSize, type People } from './common'
import type { IgTheme } from './theme'

/** Pick one character (shown with avatar + username). */
export function CharChips({ people, value, onChange, none }: { people: People; value?: string; onChange: (id: string | undefined) => void; none?: string }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto px-4 py-3">
      {none && (
        <button type="button" onClick={() => onChange(undefined)} className={`shrink-0 rounded-full px-3 py-1.5 text-[14px] font-medium ${!value ? 'bg-[var(--ui-ink)] text-[var(--ui-on-ink)]' : 'bg-black/[0.06]'}`}>
          {none}
        </button>
      )}
      {people.chars.map((c) => {
        const u = people.user(c.id)
        const on = value === c.id
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            aria-label={`Choose ${u.username}`}
            onClick={() => onChange(c.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[14px] font-medium ${on ? 'bg-[var(--ui-ink)] text-[var(--ui-on-ink)]' : 'bg-black/[0.06]'}`}
          >
            <IgAvatar user={u} size={26} />
            {u.username}
          </button>
        )
      })}
    </div>
  )
}

/** Live mini preview at the top of an editor, with a full-screen preview + Save Image. */
export function ScreenPreview({ s, t, filename, statusColor, homeColor, font, children }: {
  s: ScreenSettings; t: IgTheme; filename: string; statusColor?: string; homeColor?: string; font?: string; children: (size: { w: number; h: number }) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const size = deviceSize(s)
  const screen = <IgPhone s={s} t={t} statusColor={statusColor} homeColor={homeColor} font={font}>{children(size)}</IgPhone>
  return (
    <div className="mb-7">
      <MiniPhone w={size.w} h={size.h} onOpen={() => setOpen(true)}>{screen}</MiniPhone>
      {open && <PhonePreview w={size.w} h={size.h} filename={filename} onClose={() => setOpen(false)}>{screen}</PhonePreview>}
    </div>
  )
}

export function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <div className="flex min-h-[50px] items-center gap-3 px-4">
      <span className="w-[104px] shrink-0 text-[17px]">{label}</span>
      <div className="flex flex-1 gap-1">
        {options.map(([v, text]) => (
          <button key={v} type="button" onClick={() => onChange(v)} className={`h-8 flex-1 rounded-full px-1 text-[14px] ${value === v ? 'bg-[var(--ui-ink)] text-[var(--ui-on-ink)]' : 'bg-black/[0.06]'}`}>
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

export const ask = (label: string, initial = '') => {
  const v = prompt(label, initial)
  return v === null ? null : v.trim()
}
