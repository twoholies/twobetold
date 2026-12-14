import type { ScreenSettings } from '../../db/schema'

/** Fake iOS status bar (used in the preview and exported screenshots). */
export default function StatusBar({ s, color }: { s: ScreenSettings; color: string }) {
  const level = Math.max(0, Math.min(100, s.battery))
  const low = level <= 20 && !s.charging
  return (
    <div className="flex h-[54px] items-center justify-between px-[34px] pt-[6px]" style={{ color }}>
      <span className="w-[72px] text-center text-[17px] font-semibold tracking-tight">{s.time}</span>
      <span className="flex items-center gap-[6px]">
        {/* signal */}
        <svg width="18" height="12" viewBox="0 0 18 12">
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={i * 5} y={9 - i * 3} width="3" height={3 + i * 3} rx="1" fill="currentColor" opacity={i < s.signal ? 1 : 0.3} />
          ))}
        </svg>
        {s.wifi && (
          <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor">
            <path d="M8 2.3c2.4 0 4.6.9 6.3 2.5l1.2-1.2A10.6 10.6 0 0 0 8 .6 10.6 10.6 0 0 0 .5 3.6l1.2 1.2A8.9 8.9 0 0 1 8 2.3z" />
            <path d="M8 5.6c1.5 0 2.9.6 3.9 1.5l1.2-1.2A7.3 7.3 0 0 0 8 3.9 7.3 7.3 0 0 0 2.9 5.9l1.2 1.2c1-.9 2.4-1.5 3.9-1.5z" />
            <path d="M8 8.9c.6 0 1.2.2 1.6.6L8 11.2 6.4 9.5c.4-.4 1-.6 1.6-.6z" />
          </svg>
        )}
        {/* battery */}
        <span className="relative flex items-center">
          <span className="relative flex h-[13px] w-[27px] items-center rounded-[4px] border p-[1.5px]" style={{ borderColor: 'currentColor', opacity: 0.95 }}>
            <span
              className="h-full rounded-[2px]"
              style={{ width: `${level}%`, background: s.charging ? '#34c759' : low ? '#ff3b30' : 'currentColor' }}
            />
            {s.showBatteryPercent && (
              <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold" style={{ color: level > 45 ? (color === '#ffffff' ? '#000' : '#fff') : 'currentColor' }}>
                {level}
              </span>
            )}
          </span>
          <span className="ml-[1px] h-[4px] w-[1.5px] rounded-r-sm" style={{ background: 'currentColor', opacity: 0.5 }} />
        </span>
      </span>
    </div>
  )
}
