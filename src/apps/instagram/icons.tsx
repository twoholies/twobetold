/* Simple stroke icons drawn for this app, in the spirit of Instagram's UI (no Instagram assets). */
type P = { c: string; s?: number; filled?: boolean }
const sv = (s: number) => ({ width: s, height: s, viewBox: '0 0 24 24', fill: 'none', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const })

export const Ig = {
  heart: ({ c, s = 24, filled }: P) => (
    <svg {...sv(s)} stroke={filled ? 'none' : c} fill={filled ? c : 'none'}><path d="M12 20.3S3.2 15 3.2 8.9A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.8 2.3c0 6.1-8.8 11.4-8.8 11.4z" /></svg>
  ),
  comment: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c}><path d="M20.5 12a8.5 8.5 0 1 0-4 7.2L21 20.5l-1.3-4.4A8.4 8.4 0 0 0 20.5 12z" /></svg>
  ),
  share: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c}><path d="M3 4.2h18L13.4 21l-2.9-7.6zM10.5 13.4 20.6 4.4" /></svg>
  ),
  repost: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c}><path d="M4 12V9.5A3.5 3.5 0 0 1 7.5 6H19m0 0-3-3m3 3-3 3M20 12v2.5a3.5 3.5 0 0 1-3.5 3.5H5m0 0 3-3m-3 3 3 3" /></svg>
  ),
  bookmark: ({ c, s = 24, filled }: P) => (
    <svg {...sv(s)} stroke={c} fill={filled ? c : 'none'}><path d="M18.5 21 12 15.2 5.5 21V4.5a1.5 1.5 0 0 1 1.5-1.5h10a1.5 1.5 0 0 1 1.5 1.5z" /></svg>
  ),
  more: ({ c, s = 24 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={c}><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg>
  ),
  back: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c} strokeWidth={2.2}><path d="M15 4 7 12l8 8" /></svg>
  ),
  close: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c} strokeWidth={2}><path d="M5 5l14 14M19 5 5 19" /></svg>
  ),
  chevronDown: ({ c, s = 14 }: P) => (
    <svg {...sv(s)} stroke={c} strokeWidth={2.6}><path d="m5 9 7 7 7-7" /></svg>
  ),
  menu: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c} strokeWidth={2}><path d="M3.5 5.5h17M3.5 12h17M3.5 18.5h17" /></svg>
  ),
  lines: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c} strokeWidth={2}><path d="M4 9h16M10 15h10" /></svg>
  ),
  plusCircle: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c}><circle cx="12" cy="12" r="9.2" /><path d="M12 7.8v8.4M7.8 12h8.4" /></svg>
  ),
  person: ({ c, s = 26 }: P) => (
    <svg {...sv(s)} stroke={c}><circle cx="12" cy="12" r="9.5" /><circle cx="12" cy="10" r="3.3" /><path d="M6 18.6a7.6 7.6 0 0 1 12 0" /></svg>
  ),
  compose: ({ c, s = 26 }: P) => (
    <svg {...sv(s)} stroke={c}><path d="M11 3.5H6.5a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3V13" /><path d="M18 2.8 21.2 6 12.6 14.6l-4 .8.8-4z" /></svg>
  ),
  carousel: ({ c, s = 18 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2.2}><rect x="3" y="7" width="14" height="14" rx="3" fill={c} /><path d="M7 3h11a3 3 0 0 1 3 3v11" /></svg>
  ),
  play: ({ c, s = 14 }: P) => (
    <svg width={s} height={s} viewBox="0 0 10 11.5"><path d="M1 1.2v9.1c0 .8.9 1.3 1.6.9l7.2-4.5c.6-.4.6-1.4 0-1.8L2.6.3C1.9-.1 1 .4 1 1.2z" fill={c} /></svg>
  ),
  searchAi: ({ c, s = 20 }: P) => (
    <svg {...sv(s)} stroke={c} strokeWidth={2}><path d="M19.5 11a8.5 8.5 0 1 1-6.2-8.2" /><path d="m17.2 17.2 4 4" /><path d="M18 2.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill={c} strokeWidth={1} /></svg>
  ),
  bell: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c}><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2.2 2.2 0 0 0 4 0" /></svg>
  ),
  plusSquare: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c}><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M12 8v8M8 12h8" /></svg>
  ),
  plus: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c} strokeWidth={2.2}><path d="M12 5v14M5 12h14" /></svg>
  ),
  home: ({ c, s = 26, filled }: P) => (
    <svg {...sv(s)} stroke={c} fill={filled ? c : 'none'}><path d="M3.5 10.5a2 2 0 0 1 .7-1.5l6.5-5.6a2 2 0 0 1 2.6 0L19.8 9a2 2 0 0 1 .7 1.5V19a2 2 0 0 1-2 2H15v-5.5a3 3 0 0 0-6 0V21H5.5a2 2 0 0 1-2-2z" /></svg>
  ),
  search: ({ c, s = 26 }: P) => (
    <svg {...sv(s)} stroke={c} strokeWidth={2}><circle cx="10.5" cy="10.5" r="7" /><path d="m16 16 5 5" /></svg>
  ),
  reels: ({ c, s = 26 }: P) => (
    <svg {...sv(s)} stroke={c}><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M10 8.6v6.8l5.6-3.4z" fill={c} strokeWidth={1.4} /></svg>
  ),
  grid: ({ c, s = 24 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={c}>
      {[3, 9.6, 16.2].flatMap((y) => [3, 9.6, 16.2].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="4.8" height="4.8" rx="1.2" />))}
    </svg>
  ),
  tagged: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c}><rect x="3" y="3" width="18" height="18" rx="4" /><circle cx="12" cy="10" r="3" /><path d="M6.5 21a5.8 5.8 0 0 1 11 0" /></svg>
  ),
  addPerson: ({ c, s = 18 }: P) => (
    <svg {...sv(s)} stroke={c} strokeWidth={2}><circle cx="9.5" cy="8" r="4" /><path d="M2.5 20a7 7 0 0 1 14 0M19 8v6M16 11h6" /></svg>
  ),
  link: ({ c, s = 14 }: P) => (
    <svg {...sv(s)} stroke={c} strokeWidth={2.2}><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" /></svg>
  ),
  lock: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c} strokeWidth={1.6}><rect x="5" y="10.5" width="14" height="10.5" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>
  ),
  phone: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c}><path d="M7.8 3.5h-2a2 2 0 0 0-2 2.2 16 16 0 0 0 14.5 14.5 2 2 0 0 0 2.2-2v-2.3a1.3 1.3 0 0 0-1-1.2l-3.3-.8a1.3 1.3 0 0 0-1.3.4l-1.3 1.4a12 12 0 0 1-5.4-5.4l1.4-1.3a1.3 1.3 0 0 0 .4-1.3L9 4.5a1.3 1.3 0 0 0-1.2-1z" /></svg>
  ),
  video: ({ c, s = 26 }: P) => (
    <svg {...sv(s)} stroke={c}><rect x="2.5" y="6" width="13.5" height="12" rx="3" /><path d="m16 10.2 5.5-3.2v10L16 13.8z" /></svg>
  ),
  camera: ({ c, s = 22 }: P) => (
    <svg {...sv(s)} stroke={c} strokeWidth={2}><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h2l1.5-2h6l1.5 2h2A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" /><circle cx="12" cy="12.8" r="3.6" /></svg>
  ),
  mic: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></svg>
  ),
  image: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c}><rect x="3" y="3" width="18" height="18" rx="4" /><circle cx="8.8" cy="8.8" r="1.6" /><path d="m21 15-5-5-9 11" /></svg>
  ),
  sticker: ({ c, s = 24 }: P) => (
    <svg {...sv(s)} stroke={c}><path d="M15 21H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v7z" /><path d="M15 21v-3a3 3 0 0 1 3-3h3M8.5 14.5a4.5 4.5 0 0 0 7 0" /><circle cx="9" cy="9.5" r="1" fill={c} /><circle cx="15" cy="9.5" r="1" fill={c} /></svg>
  ),
  music: ({ c, s = 12 }: P) => (
    <svg width={s} height={s} viewBox="0 0 12 12" fill={c}><path d="M11 .5v8a2 2 0 1 1-1.2-1.8V3L4.5 4v5.6a2 2 0 1 1-1.2-1.8V1.8z" /></svg>
  ),
  pin: ({ c, s = 12 }: P) => (
    <svg width={s} height={s} viewBox="0 0 12 12" fill={c}><path d="M6 .5a4 4 0 0 0-4 4c0 3 4 7 4 7s4-4 4-7a4 4 0 0 0-4-4zm0 5.6a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2z" /></svg>
  ),
  verified: ({ s = 14 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 40 40" aria-label="Verified">
      <path fill="#0095f6" d="M19.998 3.094 14.638 0l-2.972 5.15H5.432v6.354L0 14.64 3.094 20 0 25.359l5.432 3.137v5.905h5.975L14.638 40l5.36-3.094L25.358 40l3.232-5.6h6.162v-6.01L40 25.359 36.905 20 40 14.641l-5.248-3.03v-6.46h-6.419L25.358 0l-5.36 3.094z" />
      <path fill="#fff" d="m17.204 27.95-6.94-6.94 2.546-2.545 4.394 4.394 9.886-9.886 2.546 2.545z" />
    </svg>
  ),
}
