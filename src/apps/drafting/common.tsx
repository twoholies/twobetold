import type { ProjectStatus } from '../../db/schema'

export const STATUS: Record<ProjectStatus, { label: string; color: string }> = {
  draft: { label: 'Draft', color: '#8e8e93' },
  ongoing: { label: 'Ongoing', color: '#ff9500' },
  completed: { label: 'Completed', color: '#34c759' },
}

export function StatusPill({ status }: { status: ProjectStatus }) {
  const s = STATUS[status]
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold" style={{ color: s.color, background: `${s.color}1f` }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.color }} />
      {s.label}
    </span>
  )
}

export function displayName(c?: { name: string; contactName: string }) {
  if (!c) return 'Unknown'
  return c.name.trim() || c.contactName.trim() || 'Unnamed'
}

/** Not-found / loading guard text for pages. */
export function Missing({ what }: { what: string }) {
  return <div className="flex h-full items-center justify-center bg-[#f2f2f7] text-black/40">{what} not found</div>
}
