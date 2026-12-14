import type { ScreenSettings } from '../../db/schema'
import { SystemIcons } from './Media'

/** Fake iOS 26 status bar (used in the preview and exported screenshots). */
export default function StatusBar({ s, color }: { s: ScreenSettings; color: string }) {
  const level = Math.max(0, Math.min(100, s.battery))
  const low = level <= 20 && !s.charging
  const light = color === '#ffffff'
  const fill = s.charging ? '#34c759' : low ? '#ff3b30' : color
  return (
    <div className="flex h-[50px] items-center justify-between pl-[30px] pr-[28px] pt-[2px]" style={{ color }}>
      <span className="flex min-w-[72px] items-center justify-center gap-[4px] text-[17px] font-semibold tracking-tight">
        {s.time}
        {s.statusIcon === 'moon' && <span className="scale-[1.35]">{SystemIcons.moon(color)}</span>}
        {s.statusIcon === 'location' && <span className="scale-[1.3]">{SystemIcons.location(color)}</span>}
      </span>
      <span className="flex items-center gap-[6px]">
        {/* signal */}
        <svg width="18" height="12" viewBox="0 0 18 12">
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={i * 5} y={9 - i * 3} width="3" height={3 + i * 3} rx="1" fill="currentColor" opacity={i < s.signal ? 1 : 0.3} />
          ))}
        </svg>
        {!s.wifi && s.cellular && <span className="text-[15px] font-semibold tracking-tight">{s.cellular}</span>}
        {s.wifi && (
          <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor">
            <path d="M8 2.3c2.4 0 4.6.9 6.3 2.5l1.2-1.2A10.6 10.6 0 0 0 8 .6 10.6 10.6 0 0 0 .5 3.6l1.2 1.2A8.9 8.9 0 0 1 8 2.3z" />
            <path d="M8 5.6c1.5 0 2.9.6 3.9 1.5l1.2-1.2A7.3 7.3 0 0 0 8 3.9 7.3 7.3 0 0 0 2.9 5.9l1.2 1.2c1-.9 2.4-1.5 3.9-1.5z" />
            <path d="M8 8.9c.6 0 1.2.2 1.6.6L8 11.2 6.4 9.5c.4-.4 1-.6 1.6-.6z" />
          </svg>
        )}
        {/* battery: iOS 26 draws the level as a fill with the number on top */}
        <span className="relative flex items-center">
          <span className="relative h-[13px] w-[26px] overflow-hidden rounded-[4.3px]" style={{ background: light ? 'rgb(255 255 255 / 0.35)' : 'rgb(0 0 0 / 0.3)' }}>
            <span className="absolute inset-y-0 left-0" style={{ width: `${level}%`, background: fill }} />
            {s.showBatteryPercent && (
              <span
                className="absolute inset-0 flex items-center justify-center text-[10.5px] font-bold tracking-tight"
                style={{ color: s.charging || low || !light ? '#fff' : '#000' }}
              >
                {level}
              </span>
            )}
          </span>
          <span className="ml-[1.5px] h-[4.5px] w-[1.5px] rounded-r-sm" style={{ background: 'currentColor', opacity: 0.4 }} />
        </span>
      </span>
    </div>
  )
}
