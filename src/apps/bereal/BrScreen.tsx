import { useShaped } from '../../ui/shape'
import type { BrPost } from '../../db/schema'
import { DEVICES } from '../messages/PhoneScreen'
import StatusBar from '../messages/StatusBar'
import { Photo } from '../instagram/common'
import { BrAppView } from './BrApp'

const PILL = 'rgb(22 20 19 / 0.78)'
const WORDMARK = { fontWeight: 800, letterSpacing: '-0.035em' } as const

/** Export size of each layout: the posting screen is a phone screen, the others are photo crops. */
export function brSize(b: BrPost) {
  if (b.layout !== 'buttons' && b.layout !== 'logo' && b.layout !== 'logoSoft') return DEVICES[b.screen.device ?? 'pro']
  if (b.layout === 'logo') return { w: 393, h: 491 } // 4:5
  return { w: 393, h: 524 } // 3:4
}

// Original icons
const PersonIcon = ({ s }: { s: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="7.6" r="4.4" /><path d="M3.4 21c.6-4.7 4.2-7.6 8.6-7.6s8 2.9 8.6 7.6z" /></svg>
)
const FriendsIcon = ({ s }: { s: number }) => (
  <svg width={s} height={s} viewBox="0 0 28 24" fill="#fff"><circle cx="9.5" cy="7.5" r="4.2" /><path d="M1.5 20.5c.5-4.4 3.8-7 8-7s7.5 2.6 8 7z" /><circle cx="19.5" cy="7.5" r="4" /><path d="M19.5 13.5c4 0 7 2.6 7.5 7h-7.6c-.2-2.8-1.3-5.1-3.2-6.6.9-.3 2.1-.4 3.3-.4z" /></svg>
)
const GlobeIcon = ({ s }: { s: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.9"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z" /></svg>
)
const LocationIcon = ({ s, off }: { s: number; off?: boolean }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round">
    <path d="M20.5 3.5 3.5 10.6l7.2 2.7 2.7 7.2z" fill={off ? 'none' : '#fff'} />
    {off && <path d="M3.5 3.5l17 17" strokeLinecap="round" />}
  </svg>
)
const MusicIcon = ({ s, off }: { s: number; off?: boolean }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={off ? 'none' : '#fff'} stroke="#fff" strokeWidth={off ? 1.9 : 0} strokeLinejoin="round">
    <path d="M19 3.2v11.6a3.3 3.3 0 1 1-1.9-3V7.2l-8 1.8v8a3.3 3.3 0 1 1-1.9-3V5.6z" />
    {off && <path d="M3.5 3.5l17 17" strokeLinecap="round" />}
  </svg>
)
const CloseIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" stroke="#fff" strokeWidth="3.2" strokeLinecap="round"><path d="M5 5l14 14M19 5 5 19" /></svg>
)

function Selfie({ b, x, y, w, h, r, border }: { b: BrPost; x: number; y: number; w: number; h: number; r: number; border: number }) {
  return (
    <div className="absolute overflow-hidden bg-black" style={{ left: x - border, top: y - border, width: w + border * 2, height: h + border * 2, borderRadius: r + border }}>
      <Photo assetId={b.frontAssetId} className="absolute object-cover" style={{ left: border, top: border, width: w, height: h, borderRadius: r, maxWidth: 'none' }} dark />
    </div>
  )
}

/** Audience, location and music buttons on the photo. */
function Pills({ b, h, font, icon, gap }: { b: BrPost; h: number; font: number; icon: number; gap: number }) {
  const pill = 'flex shrink-0 items-center justify-center rounded-full font-semibold text-white'
  return (
    <div className="flex items-center justify-center" style={{ gap }}>
      <span className={pill} style={{ height: h, width: h * 1.3, background: PILL }}><PersonIcon s={icon} /></span>
      <span className={pill} style={{ height: h, padding: `0 ${h * 0.45}px`, gap: h * 0.25, background: PILL, fontSize: font }}>
        {b.audience === 'everyone' ? <GlobeIcon s={icon} /> : <FriendsIcon s={icon * 1.15} />}
        {b.audience === 'everyone' ? 'Everyone' : 'My Friends'}
      </span>
      <span className={pill} style={{ height: h, padding: `0 ${h * 0.4}px`, gap: h * 0.15, background: PILL, fontSize: font }}>
        <LocationIcon s={icon * 0.95} off={!b.location.trim()} />
        <span className="max-w-[110px] truncate">{b.location.trim() || 'Off'}</span>
      </span>
      <span className={pill} style={{ height: h, width: h * 1.1 }}><MusicIcon s={icon} off={!b.music} /></span>
    </div>
  )
}

function ComposeScreen({ b }: { b: BrPost }) {
  const { w, h } = useShaped(DEVICES[b.screen.device ?? 'pro'])
  const cardTop = 159
  const cardH = Math.round(w * (4 / 3) * 0.985)
  return (
    <div className="relative overflow-hidden bg-black text-white" style={{ width: w, height: h, fontFamily: 'var(--font-sans)' }}>
      <StatusBar s={b.screen} color="#ffffff" />
      <div className="absolute inset-x-0 top-[66px] text-center text-[29px] leading-[36px]" style={WORDMARK}>{b.wordmark}</div>
      <div className={`absolute left-[13px] right-[13px] top-[123px] truncate text-[20px] font-bold leading-[26px] ${b.caption ? 'text-white' : 'text-[#cacfd3]'}`}>
        {b.caption || 'Add a caption...'}
      </div>
      <div className="absolute inset-x-0 overflow-hidden rounded-[18px] bg-[#1a1a1a]" style={{ top: cardTop, height: cardH }}>
        <Photo assetId={b.backAssetId} className="absolute inset-0 h-full w-full object-cover" style={{ maxWidth: 'none' }} dark />
        <Selfie b={b} x={18} y={19} w={117} h={160} r={14} border={1.5} />
        <span className="absolute right-[13px] top-[19px] flex h-[30px] w-[30px] items-center justify-center rounded-full" style={{ background: 'rgb(30 26 23 / 0.85)' }}><CloseIcon /></span>
        <div className="absolute inset-x-0 bottom-[17px]"><Pills b={b} h={33} font={16.5} icon={17} gap={11} /></div>
      </div>
      <div className="absolute inset-x-0 flex items-center justify-center gap-[12px]" style={{ top: cardTop + cardH + 22 }}>
        <span className="text-[38px] leading-[44px]" style={{ fontWeight: 900, letterSpacing: '0.02em', transform: 'scaleX(1.12)' }}>SEND</span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M3 2.5 22 12 3 21.5l3.4-9.5z" /></svg>
      </div>
      <div className="absolute bottom-[8px] left-1/2 h-[5px] w-[139px] -translate-x-1/2 rounded-full bg-white" />
    </div>
  )
}

/** A BeReal as a picture: the back photo with the selfie in the corner. */
function PhotoLayout({ b }: { b: BrPost }) {
  const { w, h } = useShaped(brSize(b))
  return (
    <div className="relative overflow-hidden bg-[#1a1a1a] text-white" style={{ width: w, height: h, fontFamily: 'var(--font-sans)' }}>
      <Photo assetId={b.backAssetId} className="absolute inset-0 h-full w-full object-cover" style={{ maxWidth: 'none' }} dark />
      {b.layout === 'buttons' && (
        <>
          <Selfie b={b} x={15} y={15} w={118} h={159} r={14} border={2.2} />
          <div className="absolute inset-x-0 bottom-[16px]"><Pills b={b} h={25} font={12.5} icon={13} gap={8} /></div>
        </>
      )}
      {b.layout === 'logo' && (
        <>
          <Selfie b={b} x={23} y={19} w={117} h={156} r={14} border={2} />
          <div className="absolute inset-x-0 text-center text-[24px] leading-[30px]" style={{ ...WORDMARK, bottom: 22, textShadow: '0 1px 6px rgb(0 0 0 / 0.25)' }}>{b.wordmark}</div>
        </>
      )}
      {b.layout === 'logoSoft' && (
        <>
          <Selfie b={b} x={13} y={20} w={132} h={175} r={16} border={1.6} />
          <div className="absolute inset-x-0 text-center text-[19px] leading-[24px] text-white/[0.62]" style={{ ...WORDMARK, bottom: 21 }}>{b.wordmark}</div>
        </>
      )}
    </div>
  )
}

export function BrView({ b }: { b: BrPost }) {
  if (b.layout === 'compose') return <ComposeScreen b={b} />
  if (b.layout === 'buttons' || b.layout === 'logo' || b.layout === 'logoSoft') return <PhotoLayout b={b} />
  return <BrAppView b={b} />
}
