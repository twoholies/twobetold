import type { ScreenSettings } from '../../db/schema'
import { SystemIcons } from './Media'
import { useDateTime } from '../../lib/datetime'

/** Fake iOS 26 status bar (used in the preview and exported screenshots). */
export default function StatusBar({ s, color, fixedText }: { s: ScreenSettings; color: string; fixedText?: boolean }) {
  const dt = useDateTime()
  const level = Math.max(0, Math.min(100, s.battery))
  const low = level <= 20 && !s.charging
  const light = color === '#ffffff'
  const fill = s.charging ? '#34c759' : low ? '#ff3b30' : color
  return (
    // the status bar is drawn by iOS, so it keeps the iOS font inside Instagram / TikTok screens too
    <div className="flex h-[50px] items-center justify-between pl-[30px] pr-[28px] pt-[2px]" style={{ color, fontFamily: 'var(--font-sans)' }}>
      <span className="flex min-w-[72px] items-center justify-center gap-[4px] text-[17px] font-semibold tracking-tight">
        {fixedText ? s.time : dt.time(s.time)}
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
          <svg width="17" height="12" viewBox="-243 -343 486 343" fill="currentColor" stroke="currentColor" strokeWidth="28" strokeLinejoin="round">
            <path d="M-222.5 -242.3A329.0 329.0 0 0 1 222.5 -242.3L175.1 -194.9A262.0 262.0 0 0 0 -175.1 -194.9ZM-141.1 -160.9A214.0 214.0 0 0 1 141.1 -160.9L97.1 -116.9A152.0 152.0 0 0 0 -97.1 -116.9ZM-52.2 -72.0A89.0 89.0 0 0 1 52.2 -72.0L0 -19.8Z" />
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
