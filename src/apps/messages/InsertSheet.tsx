import { ActionSheet, Sheet, type SheetAction } from '../../ui/sheets'

const sections = [
  ['Media', 'M3 7h18v13H3z M3 17l5-5 4 4 3-3 6 6 M8 4h8'],
  ['Location', 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
  ['Conversation', 'M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2 M7 9h10 M7 13h6'],
  ['Notices', 'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4z M10 20q2 3 4 0 M12 2v1'],
] as const

export type InsertAction = SheetAction & {
  group?: typeof sections[number][0]
  short?: string
  detail?: string
}

export function InsertSheet({ compact, actions, ...props }: Omit<React.ComponentProps<typeof ActionSheet>, 'actions'> & { compact: boolean; actions: InsertAction[] }) {
  if (!compact) return <ActionSheet {...props} actions={actions} />
  return (
    <Sheet {...props}>
      {sections.map(([name, path]) => {
        const items = actions.filter(a => a.group === name)
        return (
          <section key={name} aria-label={name} className="mb-3">
            <h3 className="mb-1.5 flex items-center gap-1.5 px-2 text-[13px] font-medium text-black/60">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d={path} /></svg>
              {name}
            </h3>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[15px] bg-black/[0.07]">
              {items.map(a => (
                <button key={String(a.label)} type="button" onClick={() => { a.onClick(); props.onClose() }}
                  className="min-h-[44px] min-w-0 bg-white px-3 py-1.5 text-left text-[15px] leading-[19px] text-black last:odd:col-span-2 active:opacity-70">
                  {a.short ?? a.label}
                  {a.detail && <span className="block truncate text-[12px] leading-4 text-black/60">{a.detail}</span>}
                </button>
              ))}
            </div>
          </section>
        )
      })}
      <button type="button" onClick={props.onClose} className="min-h-[44px] w-full rounded-[15px] bg-white text-[15px] font-medium text-[var(--ui-ink)] active:opacity-70">Cancel</button>
    </Sheet>
  )
}
