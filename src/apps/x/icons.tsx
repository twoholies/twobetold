import { useId } from 'react'
/* X icons, drawn for this app (outline style, 24×24). */
type P = { c: string; s?: number; filled?: boolean }
const svg = (s: number, children: React.ReactNode, extra: React.SVGProps<SVGSVGElement> = {}) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" {...extra}>{children}</svg>
)

export const X = {
  back: ({ c, s = 22 }: P) => svg(s, <path d="M15 4.5 7.5 12l7.5 7.5" stroke={c} strokeWidth="2.1" />),
  chevronDown: ({ c, s = 14 }: P) => svg(s, <path d="m6 9 6 6 6-6" stroke={c} strokeWidth="2.2" />),
  chevronRight: ({ c, s = 14 }: P) => svg(s, <path d="m9 6 6 6-6 6" stroke={c} strokeWidth="2.2" />),
  dots: ({ c, s = 20 }: P) => svg(s, <><circle cx="5" cy="12" r="1.7" fill={c} /><circle cx="12" cy="12" r="1.7" fill={c} /><circle cx="19" cy="12" r="1.7" fill={c} /></>),
  /** the slashed circle "assistant" mark */
  spark: ({ c, s = 22 }: P) => svg(s, <><path d="M17.3 6.6A7.4 7.4 0 0 0 5.2 15.3M7 17.8a7.4 7.4 0 0 0 11.6-7.4" stroke={c} strokeWidth="1.9" /><path d="M20.5 3.5 4 20" stroke={c} strokeWidth="1.9" /></>),
  logo: ({ c, s = 20 }: P) => svg(s, <><path d="M4 3.5h4.3l11.7 17H15.7z" stroke={c} strokeWidth="1.6" /><path d="M19.6 3.5 13.3 10.7M4.4 20.5l6.4-7.3" stroke={c} strokeWidth="1.9" /></>),
  reply: ({ c, s = 19 }: P) => svg(s, <path d="M12 3.8c4.8 0 8.4 3.3 8.4 7.6s-3.6 7.6-8.4 7.6c-.8 0-1.6-.1-2.4-.3L5 20.6l.9-3.6c-1.4-1.4-2.3-3.3-2.3-5.6 0-4.3 3.6-7.6 8.4-7.6z" stroke={c} strokeWidth="1.8" />),
  repost: ({ c, s = 19 }: P) => svg(s, <><path d="M4.5 9V7.5a2 2 0 0 1 2-2h11.5M15.5 2.8 18.2 5.5l-2.7 2.7" stroke={c} strokeWidth="1.9" /><path d="M19.5 15v1.5a2 2 0 0 1-2 2H6M8.5 21.2 5.8 18.5l2.7-2.7" stroke={c} strokeWidth="1.9" /></>),
  like: ({ c, s = 19, filled }: P) => svg(s, <path d="M12 20s-7.8-4.6-8.4-10.2C3.2 6.6 5.4 4.4 8 4.4c1.7 0 3.1.9 4 2.3.9-1.4 2.3-2.3 4-2.3 2.6 0 4.8 2.2 4.4 5.4C19.8 15.4 12 20 12 20z" stroke={c} strokeWidth="1.8" fill={filled ? c : 'none'} />),
  bookmark: ({ c, s = 19, filled }: P) => svg(s, <path d="M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4.4-6.5 4.4v-16a1 1 0 0 1 1-1z" stroke={c} strokeWidth="1.8" fill={filled ? c : 'none'} />),
  share: ({ c, s = 19 }: P) => svg(s, <><path d="M12 15V3.8M7.5 8 12 3.5 16.5 8" stroke={c} strokeWidth="1.9" /><path d="M4.5 13.5v5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5" stroke={c} strokeWidth="1.9" /></>),
  views: ({ c, s = 19 }: P) => svg(s, <path d="M5 20V12M10 20V5M15 20v-9M20 20v-5" stroke={c} strokeWidth="1.9" />),
  translate: ({ c, s = 14 }: P) => svg(s, <><path d="M16.6 6.3A6.6 6.6 0 0 0 5.6 14M7.3 17.6a6.6 6.6 0 0 0 10.6-6.4" stroke={c} strokeWidth="2" /><path d="M19.5 4.5 4.6 19.4" stroke={c} strokeWidth="2" /></>),
  pin: ({ c, s = 15 }: P) => svg(s, <path d="M9 3.5h6l-.8 6 3.3 3.3v1.7H6.5v-1.7l3.3-3.3zM12 14.5v6" stroke={c} strokeWidth="1.9" fill={c} />),
  location: ({ c, s = 17 }: P) => svg(s, <><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" stroke={c} strokeWidth="1.8" /><circle cx="12" cy="10" r="2.3" stroke={c} strokeWidth="1.8" /></>),
  link: ({ c, s = 17 }: P) => svg(s, <><path d="M10.2 13.8a3.6 3.6 0 0 0 5.1 0l3.2-3.2a3.6 3.6 0 0 0-5.1-5.1l-1.1 1.1" stroke={c} strokeWidth="1.8" /><path d="M13.8 10.2a3.6 3.6 0 0 0-5.1 0l-3.2 3.2a3.6 3.6 0 0 0 5.1 5.1l1.1-1.1" stroke={c} strokeWidth="1.8" /></>),
  calendar: ({ c, s = 17 }: P) => svg(s, <><rect x="3.5" y="5" width="17" height="15" rx="2.5" stroke={c} strokeWidth="1.8" /><path d="M3.5 10h17M8 3v4M16 3v4" stroke={c} strokeWidth="1.8" /></>),
  lock: ({ c, s = 18 }: P) => svg(s, <><rect x="5" y="10.5" width="14" height="10" rx="2.6" fill={c} /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke={c} strokeWidth="2.4" /></>),
  verified: function Verified({ s = 18, gold = false }: { s?: number; gold?: boolean }) {
    const id = useId()
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        {gold && <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#f5c43c" /><stop offset=".36" stopColor="#ffe98c" />
            <stop offset=".62" stopColor="#d99d13" /><stop offset="1" stopColor="#ffda56" />
          </linearGradient>
        </defs>}
        <path fill={gold ? `url(#${id})` : '#1d9bf0'} stroke={gold ? '#c99719' : 'none'} strokeWidth=".6"
          d="M12 1.2c1.4 0 2.5.7 3.2 1.8a4.2 4.2 0 0 1 5.8 5.8 3.8 3.8 0 0 1 0 6.4 4.2 4.2 0 0 1-5.8 5.8 3.8 3.8 0 0 1-6.4 0A4.2 4.2 0 0 1 3 15.2a3.8 3.8 0 0 1 0-6.4A4.2 4.2 0 0 1 8.8 3C9.5 1.9 10.6 1.2 12 1.2Z" />
        <path d="m7 12 3.2 3.2L17 8.5" stroke={gold ? '#704807' : '#fff'} strokeWidth="2.3" fill="none" />
      </svg>
    )
  },
  search: ({ c, s = 21 }: P) => svg(s, <><circle cx="10.8" cy="10.8" r="6.8" stroke={c} strokeWidth="2" /><path d="m16 16 4.5 4.5" stroke={c} strokeWidth="2" /></>),
  home: ({ c, s = 22, filled }: P) => svg(s, <path d="M4 10.2 12 3.8l8 6.4V19a1.5 1.5 0 0 1-1.5 1.5h-3.8v-5.5a2.7 2.7 0 0 0-5.4 0v5.5H5.5A1.5 1.5 0 0 1 4 19z" stroke={c} strokeWidth="1.9" fill={filled ? c : 'none'} />),
  bell: ({ c, s = 22, filled }: P) => svg(s, <><path d="M6 16.5V10.8a6 6 0 0 1 12 0v5.7l1.6 1.8H4.4z" stroke={c} strokeWidth="1.9" fill={filled ? c : 'none'} /><path d="M9.8 20.6a2.4 2.4 0 0 0 4.4 0" stroke={c} strokeWidth="1.9" /></>),
  chat: ({ c, s = 22, filled }: P) => svg(s, <path d="M12 3.6c4.9 0 8.6 3.4 8.6 7.7S16.9 19 12 19c-1 0-2-.1-2.9-.4L4.6 20.4l1-3.8c-1.4-1.4-2.2-3.2-2.2-5.3 0-4.3 3.7-7.7 8.6-7.7z" stroke={c} strokeWidth="1.9" fill={filled ? c : 'none'} />),
  gear: ({ c, s = 22 }: P) => svg(s, <><circle cx="12" cy="12" r="3.2" stroke={c} strokeWidth="1.8" /><path d="M12 2.8l1.6 2.1 2.6-.5.8 2.5 2.4 1.2-.8 2.5 1.4 2.3-2 1.7.1 2.6-2.6.4-1.3 2.3L12 18.6 9.8 19.9l-1.3-2.3-2.6-.4.1-2.6-2-1.7 1.4-2.3-.8-2.5 2.4-1.2.8-2.5 2.6.5z" stroke={c} strokeWidth="1.6" /></>),
  plus: ({ c, s = 22 }: P) => svg(s, <path d="M12 4.5v15M4.5 12h15" stroke={c} strokeWidth="2.2" />),
  mic: ({ c, s = 22 }: P) => svg(s, <><rect x="9" y="3" width="6" height="11" rx="3" stroke={c} strokeWidth="1.9" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke={c} strokeWidth="1.9" /></>),
  video: ({ c, s = 24 }: P) => svg(s, <><rect x="2.8" y="5.5" width="13" height="13" rx="2.5" stroke={c} strokeWidth="1.9" /><path d="M15.8 10.2 21 7v10l-5.2-3.2" stroke={c} strokeWidth="1.9" /></>),
  phone: ({ c, s = 23 }: P) => svg(s, <path d="M6.6 3.5h2.6l1.4 4.1-2 1.4a11 11 0 0 0 6.4 6.4l1.4-2 4.1 1.4v2.6a2 2 0 0 1-2.2 2C10.6 18.8 5.2 13.4 4.6 5.7a2 2 0 0 1 2-2.2z" stroke={c} strokeWidth="1.8" />),
  person: ({ c, s = 24 }: P) => svg(s, <><circle cx="12" cy="7.8" r="4" stroke={c} strokeWidth="1.9" /><path d="M4.5 20.5c.6-4 3.6-6.3 7.5-6.3s6.9 2.3 7.5 6.3z" stroke={c} strokeWidth="1.9" /></>),
  people: ({ c, s = 24 }: P) => svg(s, <><circle cx="8.5" cy="8" r="3.4" stroke={c} strokeWidth="1.8" /><path d="M2.5 19.5c.4-3.5 2.8-5.4 6-5.4s5.6 1.9 6 5.4z" stroke={c} strokeWidth="1.8" /><circle cx="16.5" cy="7" r="3" stroke={c} strokeWidth="1.8" /><path d="M16.8 12.8c2.8.2 4.4 2 4.7 4.7h-4" stroke={c} strokeWidth="1.8" /></>),
  badgeCheck: ({ c, s = 24 }: P) => svg(s, <><path d="M12 2.8l2.3 1.7 2.9-.2.8 2.7 2.4 1.7-.9 2.8.9 2.8-2.4 1.7-.8 2.7-2.9-.2L12 20.8l-2.3-1.7-2.9.2-.8-2.7-2.4-1.7.9-2.8-.9-2.8 2.4-1.7.8-2.7 2.9.2z" stroke={c} strokeWidth="1.7" /><path d="m8.5 12 2.4 2.4 4.6-4.8" stroke={c} strokeWidth="1.9" /></>),
  list: ({ c, s = 24 }: P) => svg(s, <><rect x="4.5" y="3.5" width="15" height="17" rx="2.5" stroke={c} strokeWidth="1.8" /><path d="M8.5 9h7M8.5 13h7" stroke={c} strokeWidth="1.8" /></>),
  spaces: ({ c, s = 24 }: P) => svg(s, <><circle cx="12" cy="11" r="7.5" stroke={c} strokeWidth="1.8" /><path d="M9.5 9v4M12 7.5v7M14.5 9v4" stroke={c} strokeWidth="1.8" /><path d="M5 19.5h14" stroke={c} strokeWidth="1.8" /></>),
  rocket: ({ c, s = 24 }: P) => svg(s, <><path d="M14.5 4.5c2.5-1 5-1 5-1s0 2.5-1 5L12 15l-3-3z" stroke={c} strokeWidth="1.8" /><path d="M9 12 5.5 11l2.5-3.5h4M12 15l1 3.5 3.5-2.5v-4M6.5 17.5 4 20" stroke={c} strokeWidth="1.8" /></>),
  help: ({ c, s = 22 }: P) => svg(s, <><circle cx="12" cy="12" r="8.6" stroke={c} strokeWidth="1.8" /><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.5" stroke={c} strokeWidth="1.8" /><circle cx="12" cy="16.8" r="1" fill={c} /></>),
  history: ({ c, s = 24 }: P) => svg(s, <path d="M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4.4-6.5 4.4v-16a1 1 0 0 1 1-1z" stroke={c} strokeWidth="1.8" />),
  globe: ({ c, s = 18 }: P) => svg(s, <><circle cx="12" cy="12" r="9" fill={c} /><path d="M3.5 12h17M12 3c2.5 2.5 3.6 5.5 3.6 9s-1.1 6.5-3.6 9c-2.5-2.5-3.6-5.5-3.6-9S9.5 5.5 12 3z" stroke="#000" strokeOpacity=".35" strokeWidth="1.4" /></>),
  undo: ({ c, s = 22 }: P) => svg(s, <path d="M9 6 4.5 10.5 9 15M4.5 10.5h10a5 5 0 0 1 0 10H12" stroke={c} strokeWidth="1.9" />),
  image: ({ c, s = 22 }: P) => svg(s, <><rect x="3.5" y="3.5" width="17" height="17" rx="3" stroke={c} strokeWidth="1.9" /><circle cx="9" cy="9" r="1.8" fill={c} /><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5" stroke={c} strokeWidth="1.9" /></>),
  camera: ({ c, s = 22 }: P) => svg(s, <><path d="M3.5 8h3.6L9 5h6l1.9 3h3.6v11.5h-17z" stroke={c} strokeWidth="1.9" /><circle cx="12" cy="13.3" r="3.4" stroke={c} strokeWidth="1.9" /></>),
  gif: ({ c, s = 22 }: P) => svg(s, <><rect x="3" y="4.5" width="18" height="15" rx="2.5" stroke={c} strokeWidth="1.9" /><text x="12" y="15" textAnchor="middle" fontSize="6.6" fontWeight="800" fill={c} fontFamily="system-ui">GIF</text></>),
  schedule: ({ c, s = 22 }: P) => svg(s, <><rect x="3.5" y="5" width="17" height="15" rx="2.5" stroke={c} strokeWidth="1.9" /><path d="M3.5 10h17M8 3v4M16 3v4" stroke={c} strokeWidth="1.9" /></>),
  quote: ({ c, s = 22 }: P) => svg(s, <path d="M10 7.5a3.5 3.5 0 1 0-3.4 4.4c0 2.3-1 3.9-3.1 4.9M20.5 7.5a3.5 3.5 0 1 0-3.4 4.4c0 2.3-1 3.9-3.1 4.9" stroke={c} strokeWidth="2" />),
  poll: ({ c, s = 22 }: P) => svg(s, <><circle cx="6" cy="7" r="2.3" stroke={c} strokeWidth="1.8" /><circle cx="6" cy="16" r="2.3" stroke={c} strokeWidth="1.8" /><path d="M11 7h9M11 16h6" stroke={c} strokeWidth="1.9" /></>),
  close: ({ c, s = 16 }: P) => svg(s, <path d="M6 6l12 12M18 6 6 18" stroke={c} strokeWidth="2.2" />),
}
