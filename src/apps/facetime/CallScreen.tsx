import { useShaped } from '../../ui/shape'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Call, Character } from '../../db/schema'
import { useAssetUrl } from '../../lib/useAssetUrl'
import Avatar from '../../ui/Avatar'
import StatusBar from '../messages/StatusBar'
import { DEVICES } from '../messages/PhoneScreen'
import { FtIcons } from './icons'

export const callSize = (c: Call) => DEVICES[c.screen.device ?? 'pro']
export const callName = (c: Call, other?: Character) => c.name?.trim() || other?.contactName.trim() || other?.name.trim() || 'Unknown'

const RED = '#ff3b30'
const VOICE_BG = 'linear-gradient(180deg, #64686c 0%, #4f5357 35%, #3c4044 70%, #2b2f33 100%)'
const VOICE_BTN = '#474d52'
const VIDEO_BTN = 'rgb(40 36 35 / 0.55)'

/** Dynamic Island with the in-use dot (orange: microphone, green: camera). */
function Island({ dot }: { dot: string }) {
  return (
    <div className="absolute left-1/2 top-[11px] z-30 h-[37px] w-[125px] -translate-x-1/2 rounded-full bg-black">
      <span className="absolute top-1/2 h-[5px] w-[5px] -translate-y-1/2 rounded-full" style={{ left: 62.5 + 23 - 2.5, background: dot }} />
    </div>
  )
}

function CallButton({ size, iconOn, on, red, label, labelClass, offBg, children }: {
  size: number; iconOn?: boolean; on?: boolean; red?: boolean; label: string; labelClass: string; offBg: string; children: ReactNode
}) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center justify-center rounded-full" style={{ width: size, height: size, background: red ? RED : on ? '#fff' : offBg }} data-on={iconOn}>
        {children}
      </div>
      <span className={`whitespace-nowrap text-white ${labelClass}`}>{label}</span>
    </div>
  )
}

/** Subtitles: one side in bright white (right-aligned), the other dimmed (left-aligned). Keeps the latest lines in view. */
/** `subtle`: small, left-aligned and anchored to the bottom (video calls, so the picture stays visible); one side white, the other yellow. */
function Captions({ call, style, subtle }: { call: Call; style: React.CSSProperties; subtle?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [shift, setShift] = useState(0)
  useLayoutEffect(() => {
    const b = box.current, el = inner.current
    if (!b || !el) return
    // when the lines don't fit, start at the first whole line that lets the last one show
    const total = el.scrollHeight
    let next = subtle ? b.clientHeight - total : 0
    if (total > b.clientHeight) {
      next = 0
      for (const child of Array.from(el.children) as HTMLElement[]) {
        if (total - child.offsetTop <= b.clientHeight) { next = -child.offsetTop; break }
      }
    }
    if (next !== shift) setShift(next)
  })
  const brightId = call.bright === 'me' ? call.ownerId : call.otherId
  return (
    <div ref={box} className="absolute overflow-hidden" style={style}>
      <div ref={inner} className="relative" style={{ transform: `translateY(${shift}px)`, textShadow: subtle ? '0 1px 3px rgb(0 0 0 / 0.6)' : undefined }}>
        {call.lines.map((l, i) => {
          const bright = l.speakerId === brightId
          const prev = i > 0 ? call.lines[i - 1].speakerId === brightId : null
          const mt = prev === null ? 0 : subtle ? 6 : prev && !bright ? 8 : !prev && bright ? 16 : 10
          return (
            <p
              key={l.id}
              className={`whitespace-pre-wrap break-words ${
                subtle
                  ? `text-[14.5px] font-semibold leading-[19px] ${bright ? 'text-white' : 'text-[#ffd84d]'}`
                  : `text-[17px] font-bold ${bright ? 'pl-[15px] text-right leading-[23px] text-white' : 'leading-[39px] text-[#ffd84d]'}`
              }`}
              style={{ marginTop: mt }}
            >
              {l.text}
            </p>
          )
        })}
      </div>
    </div>
  )
}

function VoiceCall({ call, other, w, h }: { call: Call; other?: Character; w: number; h: number }) {
  const name = callName(call, other)
  const compact = h < 700
  const bs = compact ? 54 : 74
  const lc = compact ? 'mt-[5px] text-[12.5px] leading-[16px]' : 'mt-[7px] text-[16px] leading-[20px]'
  return (
    <>
      <div className="absolute right-[18px] top-[57px]"><FtIcons.info c="rgb(255 255 255 / 0.55)" s={23} /></div>
      <div className="absolute left-[46px] top-[87px] flex items-center gap-[12px]">
        <Avatar assetId={other?.avatarAssetId} name={name} size={52} />
        <div className="min-w-0 text-white" style={{ maxWidth: w - 46 - 64 - 24 }}>
          <div className="text-[20px] leading-[24px] tracking-[0.2px]">{call.status}</div>
          <div className="truncate text-[27px] font-bold leading-[33px] tracking-[-0.3px]">{name}</div>
        </div>
      </div>
      <Captions call={call} style={{ left: 34, right: 38, top: 160, height: h - 160 - (compact ? 118 : 262) }} />
      {/* short shapes (4:5, 1:1): the six buttons sit in one row of smaller circles */}
      <div className={`absolute inset-x-0 grid justify-center ${compact ? 'gap-x-[10px]' : 'gap-x-[36px] gap-y-[14px]'}`} style={{ bottom: compact ? 30 : 42, gridTemplateColumns: compact ? 'repeat(6, 54px)' : 'repeat(3, 74px)' }}>
        {(
          [
            ['Speaker', call.speaker, <FtIcons.speaker c={call.speaker ? '#000' : '#fff'} s={34} />],
            ['FaceTime', false, <FtIcons.videoUnknown c="#fff" s={36} bg={VOICE_BTN} />],
            ['Mute', call.mute, <FtIcons.micOff c={call.mute ? '#000' : 'rgb(255 255 255 / 0.9)'} s={30} />],
            ['Add', false, <FtIcons.addPerson c="#fff" s={32} />],
            ['Keypad', false, <FtIcons.keypad c="#fff" s={28} />],
          ] as const
        ).map(([label, on, icon]) => (
          <CallButton key={label} size={bs} on={on} label={label} labelClass={lc} offBg={VOICE_BTN}><span style={{ transform: `scale(${bs / 74})` }} className="flex">{icon}</span></CallButton>
        ))}
        <CallButton size={bs} red label="End" labelClass={lc} offBg={VOICE_BTN}><span style={{ transform: `scale(${bs / 74})` }} className="flex"><FtIcons.endCall s={36} /></span></CallButton>
      </div>
    </>
  )
}

function VideoCall({ call, other, h }: { call: Call; other?: Character; h: number }) {
  const remote = useAssetUrl(call.remoteAssetId)
  const self = useAssetUrl(call.selfAssetId)
  const name = callName(call, other)
  const pipH = Math.min(251, h - 41 - 215)
  return (
    <>
      {remote ? <img src={remote} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg,#3a3634,#1d1b1a)' }} />}
      <div className="absolute inset-x-0 top-0 h-[260px]" style={{ background: 'linear-gradient(180deg, rgb(0 0 0 / 0.28), rgb(0 0 0 / 0))' }} />
      <div className="absolute left-[20px] right-[20px] top-[59px] flex items-center gap-[10px]">
        <Avatar assetId={other?.avatarAssetId} name={name} size={51} />
        <div className="min-w-0 flex-1 text-white">
          <div className="truncate text-[17px] leading-[19px]">{name}</div>
          <div className="flex items-center gap-[5px] text-[17px] leading-[21px] text-white/[0.72]">
            <FtIcons.camSmall c="rgb(255 255 255 / 0.72)" s={21} />
            <span className="truncate">{call.status}</span>
          </div>
        </div>
        <FtIcons.info c="rgb(255 255 255 / 0.85)" s={23} />
      </div>
      <div className="absolute inset-x-[19px] top-[123px] flex justify-between">
        {(
          [
            ['Speaker', call.speaker, <FtIcons.speaker c={call.speaker ? '#000' : '#fff'} s={27} />],
            ['Camera', call.camera, <FtIcons.video c={call.camera ? '#000' : '#fff'} s={27} />],
            ['Mute', call.mute, <FtIcons.micOff c={call.mute ? '#000' : 'rgb(255 255 255 / 0.75)'} s={25} />],
            ['Share', false, <FtIcons.share c="rgb(255 255 255 / 0.85)" s={28} />],
          ] as const
        ).map(([label, on, icon]) => (
          <CallButton key={label} size={51.5} on={on} label={label} labelClass="mt-[5px] text-[13px] leading-[16px]" offBg={VIDEO_BTN}>{icon}</CallButton>
        ))}
        <CallButton size={51.5} red label="End" labelClass="mt-[5px] text-[13px] leading-[16px]" offBg={VIDEO_BTN}><FtIcons.close s={24} /></CallButton>
      </div>
      {/* beside the small window, above the shutter button */}
      <Captions call={call} subtle style={{ left: 18, right: 12 + 147 + 14, bottom: 33 + 50 + 14, height: Math.min(150, h - 97 - 212) }} />
      <div className="absolute right-[12px] overflow-hidden rounded-[17px]" style={{ bottom: 41, width: 147, height: pipH, background: '#2a2a2c' }}>
        {self && <img src={self} alt="" className="h-full w-full object-cover" />}
        <span className="absolute bottom-[6px] left-[9px] flex h-[30px] w-[30px] items-center justify-center rounded-full bg-black/30"><FtIcons.effects s={18} /></span>
        <span className="absolute bottom-[6px] right-[9px] flex h-[30px] w-[30px] items-center justify-center rounded-full bg-black/30"><FtIcons.flip s={18} /></span>
      </div>
      <div className="absolute bottom-[33px] left-[15px] flex h-[50px] w-[50px] items-center justify-center rounded-full border-[3.5px] border-white">
        <span className="h-[38px] w-[38px] rounded-full border border-white/30" />
      </div>
      <div className="absolute bottom-[8px] left-1/2 h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-white" />
    </>
  )
}

/** A complete call screen for preview / export. */
export function CallPhone({ call, other }: { call: Call; other?: Character }) {
  const { w, h } = useShaped(callSize(call))
  const video = call.kind === 'video'
  return (
    <div className="relative overflow-hidden" style={{ width: w, height: h, background: video ? '#000' : VOICE_BG, color: '#fff', fontFamily: 'var(--font-sans)' }}>
      {video ? <VideoCall call={call} other={other} h={h} /> : <VoiceCall call={call} other={other} w={w} h={h} />}
      <div className="absolute inset-x-0 top-0 z-30"><StatusBar s={call.screen} color="#ffffff" /></div>
      <Island dot={video ? '#30d158' : '#ff9f0a'} />
    </div>
  )
}
