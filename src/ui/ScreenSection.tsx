import { useDateTime } from '../lib/datetime'
import type { ScreenSettings } from '../db/schema'
import { useDraft } from '../lib/useDraft'
import { Field, Row, Section, Toggle } from './ios'

function Choice<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void
}) {
  return (
    <div className="flex min-h-[50px] items-center gap-3 px-4">
      <span className="w-[104px] shrink-0 text-[17px]">{label}</span>
      <div className="flex flex-1 gap-1">
        {options.map(([v, text]) => (
          <button key={String(v)} type="button" onClick={() => onChange(v)} className={`h-8 flex-1 rounded-full text-[14px] ${value === v ? 'bg-[var(--ui-ink)] text-[var(--ui-on-ink)]' : 'bg-black/[0.06]'}`}>
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Status bar, appearance and screen size of a phone screenshot. */
export function ScreenSection({ s, onChange, unread, footer, noDark, noTime }: {
  s: ScreenSettings; onChange: (c: Partial<ScreenSettings>) => void; unread?: boolean; footer?: string; noDark?: boolean; noTime?: boolean
}) {
  const [time, setTime] = useDraft(s.time, (v) => onChange({ time: v }))
  const dt = useDateTime()
  return (
    <Section header="Screen" footer={footer ?? 'Used for the status bar in the preview and in exported screenshots.'}>
      {!noTime && (dt.auto ? <Row label="Time" detail={`Automatic · ${dt.time(s.time)}`} to="/settings" /> : <Field label="Time" value={time} onChange={setTime} placeholder="9:41" />)}
      <div className="flex min-h-[50px] items-center gap-3 px-4">
        <span className="w-[104px] shrink-0 text-[17px]">Battery</span>
        <input type="range" min={1} max={100} value={s.battery} onChange={(e) => onChange({ battery: Number(e.target.value) })} className="flex-1 accent-[#34c759]" />
        <span className="w-10 text-right text-[15px] text-black/50">{s.battery}%</span>
      </div>
      <Row label="Battery %" right={<Toggle checked={!!s.showBatteryPercent} onChange={(v) => onChange({ showBatteryPercent: v })} />} />
      <Row label="Charging" right={<Toggle checked={!!s.charging} onChange={(v) => onChange({ charging: v })} />} />
      <Choice label="Signal" value={s.signal} options={[0, 1, 2, 3, 4].map((n) => [n, String(n)] as const)} onChange={(v) => onChange({ signal: v })} />
      <Row label="Wi-Fi" right={<Toggle checked={s.wifi} onChange={(v) => onChange({ wifi: v })} />} />
      {!s.wifi && (
        <Choice label="Cellular" value={s.cellular ?? ''} options={[['', 'None'], ['LTE', 'LTE'], ['4G', '4G'], ['5G', '5G']] as const} onChange={(v) => onChange({ cellular: v || undefined })} />
      )}
      {!noTime && <Choice label="Next to Time" value={s.statusIcon ?? 'none'} options={[['none', 'None'], ['moon', 'Focus'], ['location', 'Location']] as const} onChange={(v) => onChange({ statusIcon: v })} />}
      {unread && (
        <div className="flex min-h-[50px] items-center gap-3 px-4">
          <span className="w-[104px] shrink-0 text-[17px]">Unread Badge</span>
          <input
            type="number" inputMode="numeric" min={0} max={9999} placeholder="none"
            value={s.unreadCount || ''}
            onChange={(e) => onChange({ unreadCount: Math.max(0, Math.min(9999, Number(e.target.value) || 0)) || undefined })}
            className="min-w-0 flex-1 bg-transparent text-right text-[17px] outline-none"
          />
        </div>
      )}
      {!noDark && <Row label="Dark Mode" right={<Toggle checked={s.darkMode} onChange={(v) => onChange({ darkMode: v })} />} />}
      <Choice label="Screen Size" value={s.device ?? 'pro'} options={[['pro', 'iPhone Pro'], ['max', 'Pro Max']] as const} onChange={(v) => onChange({ device: v })} />
    </Section>
  )
}
