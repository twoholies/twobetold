import type { ReactNode } from 'react'

type P = { c?: string; s?: number; w?: number; fill?: boolean }
const S = ({ c = 'currentColor', s = 24, w = 1.8, children }: P & { children: ReactNode }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">{children}</svg>
)

/** Line icons in the style of WhatsApp for iOS (SF Symbols-like). Original drawings. */
export const W = {
  back: (p: P) => <S {...p} w={p.w ?? 2.2}><path d="M15 4.5 7.5 12l7.5 7.5" /></S>,
  chevron: (p: P) => <S {...p} w={p.w ?? 2}><path d="m9 5 7 7-7 7" /></S>,
  close: (p: P) => <S {...p} w={p.w ?? 2}><path d="M6 6l12 12M18 6 6 18" /></S>,
  plus: (p: P) => <S {...p} w={p.w ?? 2}><path d="M12 5v14M5 12h14" /></S>,
  dots: ({ c = 'currentColor', s = 24 }: P) => <svg width={s} height={s} viewBox="0 0 24 24" fill={c}><circle cx="5.5" cy="12" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="18.5" cy="12" r="1.9" /></svg>,
  camera: (p: P) => <S {...p}><path d="M3 8.5A2 2 0 0 1 5 6.5h2.3l1.5-2h6.4l1.5 2H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><circle cx="12" cy="13" r="3.8" /></S>,
  mic: (p: P) => <S {...p}><rect x="9" y="3" width="6" height="11.5" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></S>,
  sticker: (p: P) => <S {...p}><path d="M20.5 13V7.5a4 4 0 0 0-4-4h-9a4 4 0 0 0-4 4v9a4 4 0 0 0 4 4H13z" /><path d="M13 20.5V17a4 4 0 0 1 4-4h3.5" /></S>,
  video: (p: P) => <S {...p}><rect x="2.5" y="6" width="13" height="12" rx="3" /><path d="m15.5 10.2 5-3v9.6l-5-3" /></S>,
  phone: (p: P) => <S {...p}><path d="M6.6 3.5h2.6l1.5 4.1-2 1.3a11.5 11.5 0 0 0 6.4 6.4l1.3-2 4.1 1.5v2.6a2 2 0 0 1-2.2 2C10.5 18.8 5.2 13.5 4.6 5.7a2 2 0 0 1 2-2.2z" /></S>,
  search: (p: P) => <S {...p} w={p.w ?? 2}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></S>,
  info: (p: P) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5" /><circle cx="12" cy="7.7" r=".6" fill={p.c ?? 'currentColor'} /></S>,
  media: (p: P) => <S {...p}><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="8.5" cy="9" r="1.6" /><path d="m3.5 17 5-4.5 4 3.5 3-2.5 5 4" /></S>,
  palette: (p: P) => <S {...p}><path d="M12 3a9 9 0 1 0 0 18c1.3 0 2-.8 2-1.8 0-1.4-1.2-1.6-1.2-2.8 0-1 .8-1.6 1.8-1.6H17a4 4 0 0 0 4-4C21 6.4 17 3 12 3z" /><circle cx="7.5" cy="11" r="1.2" /><circle cx="10" cy="7" r="1.2" /><circle cx="15" cy="7.2" r="1.2" /></S>,
  bellOff: (p: P) => <S {...p}><path d="M8.5 5.2A6 6 0 0 1 18 10v3.5l2 3H9M6.2 9.2A6 6 0 0 0 6 10v3.5l-2 3h9.5M10 19.5a2.2 2.2 0 0 0 4 0M3.5 3.5l17 17" /></S>,
  bell: (p: P) => <S {...p}><path d="M6 10a6 6 0 0 1 12 0v3.5l2 3H4l2-3zM10 19.5a2.2 2.2 0 0 0 4 0" /></S>,
  star: (p: P) => <S {...p}><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill={p.fill ? (p.c ?? 'currentColor') : 'none'} /></S>,
  pin: ({ c = 'currentColor', s = 16 }: P) => <svg width={s} height={s} viewBox="0 0 24 24" fill={c}><path d="M15.6 2.8a1 1 0 0 1 1.4 0l4.2 4.2a1 1 0 0 1 0 1.4l-.7.7a1 1 0 0 1-1.1.2l-1.1-.5-3.7 3.7.4 3a1 1 0 0 1-.3.8l-1 1a1 1 0 0 1-1.4 0l-3-3-4.8 4.8a.7.7 0 0 1-1-1l4.8-4.8-3-3a1 1 0 0 1 0-1.4l1-1a1 1 0 0 1 .8-.3l3 .4 3.7-3.7-.5-1.1a1 1 0 0 1 .2-1.1z" /></svg>,
  mutedSmall: ({ c = 'currentColor', s = 15 }: P) => <svg width={s} height={s} viewBox="0 0 24 24" fill={c}><path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z" /><path d="m15.5 9.5 5 5m0-5-5 5" stroke={c} strokeWidth="2" strokeLinecap="round" /></svg>,
  archive: (p: P) => <S {...p}><rect x="3" y="4" width="18" height="5" rx="1.5" /><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4" /></S>,
  qr: (p: P) => <S {...p}><rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.2" /><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.2" /><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2" /><path d="M14 14h2.5v2.5H14zM18 18h2.5v2.5H18zM18 14h2.5M14 18v2.5" /></S>,
  group: (p: P) => <S {...p}><circle cx="9" cy="8.5" r="3.4" /><path d="M2.8 19.5c.7-3.3 3.1-5 6.2-5s5.5 1.7 6.2 5M15.8 5.4a3.3 3.3 0 0 1 0 6.3M17.6 14.8c1.8.7 3 2.2 3.5 4.7" /></S>,
  personPlus: (p: P) => <S {...p}><circle cx="10" cy="8" r="3.8" /><path d="M3 20c.8-3.6 3.6-5.6 7-5.6 1.5 0 2.9.4 4 1.1M18.5 13v6M15.5 16h6" /></S>,
  person: (p: P) => <S {...p}><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" /></S>,
  pencil: (p: P) => <S {...p}><path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z" /><path d="m13.5 7 3 3" /></S>,
  trash: (p: P) => <S {...p}><path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l1 13h9l1-13M10 10.5v6M14 10.5v6" /></S>,
  reply: (p: P) => <S {...p}><path d="M10 6 4 12l6 6M4.5 12H14a6 6 0 0 1 6 6" /></S>,
  forward: (p: P) => <S {...p}><path d="m14 6 6 6-6 6M19.5 12H10a6 6 0 0 0-6 6" /></S>,
  copy: (p: P) => <S {...p}><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></S>,
  swap: (p: P) => <S {...p}><path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5" /></S>,
  duplicate: (p: P) => <S {...p}><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2M14 11v6M11 14h6" /></S>,
  download: (p: P) => <S {...p}><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14" /></S>,
  lock: (p: P) => <S {...p}><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7" /></S>,
  key: (p: P) => <S {...p}><circle cx="8" cy="15" r="4" /><path d="m11 12 8.5-8.5M16.5 6.5l2.5 2.5M14 9l2 2" /></S>,
  chat: (p: P) => <S {...p}><path d="M12 4c4.7 0 8.5 3.2 8.5 7.3S16.7 18.6 12 18.6c-1 0-1.9-.1-2.8-.4L4.5 20l1.3-3.6C4.4 15 3.5 13.2 3.5 11.3 3.5 7.2 7.3 4 12 4z" /></S>,
  heart: (p: P) => <S {...p}><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" /></S>,
  check: (p: P) => <S {...p} w={p.w ?? 2.4}><path d="m5 12.5 4.5 4.5L19 7.5" /></S>,
  checkCircle: ({ c = '#25d366', s = 24 }: P) => <svg width={s} height={s} viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill={c} /><path d="m7.5 12.3 3 3 6-6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  circle: ({ c = 'currentColor', s = 24 }: P) => <svg width={s} height={s} viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke={c} strokeWidth="1.5" /></svg>,
  crop: (p: P) => <S {...p}><path d="M6 2.5V18h15.5M2.5 6H18v15.5" /></S>,
  gear: (p: P) => <S {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4.9a7.5 7.5 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.4A7.5 7.5 0 0 0 7 6.4l-2.4-.9-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-.9a7.5 7.5 0 0 0 2.6 1.5l.4 2.4h4l.4-2.4a7.5 7.5 0 0 0 2.6-1.5l2.4.9 2-3.4z" /></S>,
  exit: (p: P) => <S {...p}><path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14M10 12h10.5m-3.5-3.5L20.5 12 17 15.5" /></S>,
  moon: (p: P) => <S {...p}><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" /></S>,
  /* tab bar */
  updates: ({ c = 'currentColor', s = 26, fill }: P) => <svg width={s} height={s} viewBox="0 0 26 26" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round"><path d="M13 3a10 10 0 0 1 0 20M8 4.4a10 10 0 0 0-3.6 3.6M3.1 11.3a10 10 0 0 0 0 3.4M4.4 18a10 10 0 0 0 3.6 3.6" /><circle cx="13" cy="13" r="5" fill={fill ? c : 'none'} /></svg>,
  calls: ({ c = 'currentColor', s = 26, fill }: P) => <svg width={s} height={s} viewBox="0 0 24 24" fill={fill ? c : 'none'} stroke={c} strokeWidth="1.8" strokeLinejoin="round"><path d="M6.6 3.5h2.6l1.5 4.1-2 1.3a11.5 11.5 0 0 0 6.4 6.4l1.3-2 4.1 1.5v2.6a2 2 0 0 1-2.2 2C10.5 18.8 5.2 13.5 4.6 5.7a2 2 0 0 1 2-2.2z" /></svg>,
  contacts: ({ c = 'currentColor', s = 26, fill }: P) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round"><circle cx="9" cy="8.5" r="3.4" fill={fill ? c : 'none'} /><path d="M2.8 19.5c.7-3.3 3.1-5 6.2-5s5.5 1.7 6.2 5z" fill={fill ? c : 'none'} /><path d="M15.8 5.4a3.3 3.3 0 0 1 0 6.3M17.6 14.8c1.8.7 3 2.2 3.5 4.7" /></svg>,
  communities: ({ c = 'currentColor', s = 26, fill }: P) => <svg width={s} height={s} viewBox="0 0 28 24" fill={fill ? c : 'none'} stroke={c} strokeWidth="1.7" strokeLinejoin="round"><circle cx="14" cy="6.5" r="3.3" /><circle cx="5.5" cy="9" r="2.6" /><circle cx="22.5" cy="9" r="2.6" /><path d="M8 19.5c.4-4 2.8-6.4 6-6.4s5.6 2.4 6 6.4zM1.5 19c.3-2.9 1.9-4.6 4.2-4.6 1 0 1.9.3 2.6.9M26.5 19c-.3-2.9-1.9-4.6-4.2-4.6-1 0-1.9.3-2.6.9" /></svg>,
  chats: ({ c = 'currentColor', s = 26, fill }: P) => <svg width={s} height={s} viewBox="0 0 24 24" fill={fill ? c : 'none'} stroke={c} strokeWidth="1.8" strokeLinejoin="round"><path d="M12 3.5c4.8 0 8.7 3.3 8.7 7.5s-3.9 7.5-8.7 7.5c-1 0-2-.1-2.9-.4L4.3 20l1.3-3.8C4.2 14.8 3.3 13 3.3 11c0-4.2 3.9-7.5 8.7-7.5z" />{fill && <path d="M8 9.5h8M8 12.5h5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />}</svg>,
  /* the WhatsApp mark for the splash (phone in a speech bubble) */
  logo: ({ c = '#25d366', s = 72 }: P) => (
    <svg width={s} height={s} viewBox="0 0 64 64">
      <path d="M32 6C17.6 6 6 17.4 6 31.5c0 4.9 1.4 9.5 3.9 13.4L6.5 57.5l13-3.3A26.3 26.3 0 0 0 32 57C46.4 57 58 45.6 58 31.5S46.4 6 32 6z" fill="none" stroke={c} strokeWidth="4.2" strokeLinejoin="round" />
      <path d="M24.3 18.5c-.8 0-2 .3-3 1.4-1 1.1-3.5 3.4-3.5 8.3s3.6 9.7 4.1 10.3c.5.7 7 11 17.2 15 8.5 3.3 10.2 2.6 12 2.5 1.9-.2 6-2.4 6.8-4.8.9-2.3.9-4.3.6-4.8-.2-.4-.9-.7-1.9-1.2s-6-2.9-6.9-3.3c-.9-.3-1.6-.5-2.3.5-.7 1-2.6 3.3-3.2 4-.6.7-1.2.8-2.2.3-1-.5-4.3-1.6-8.2-5-3-2.7-5-6-5.6-7-.6-1-.1-1.6.4-2.1.5-.4 1-1.1 1.5-1.7.5-.6.7-1 1-1.6.3-.7.2-1.3-.1-1.8-.2-.5-2.2-5.4-3.1-7.3-.7-1.6-1.5-1.6-2.2-1.7h-1.9z" fill={c} transform="translate(-2.2 -1.8) scale(.88)" />
    </svg>
  ),
}

/** Message status: one gray check (sent), two gray (delivered), two blue (read). */
export function Ticks({ status, c, blue, s = 16 }: { status?: 'delivered' | 'read'; c: string; blue: string; s?: number }) {
  const col = status === 'read' ? blue : c
  return (
    <svg width={s * 1.1} height={s * 0.75} viewBox="0 0 18 12" fill="none" stroke={col} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {status ? <><path d="m1.5 6.5 3 3 6-7" /><path d="m7.5 9.5 0 0M8.5 8.5l6-6" /></> : <path d="m4 6.5 3 3 6.5-7" />}
    </svg>
  )
}
