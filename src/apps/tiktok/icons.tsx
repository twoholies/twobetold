// Original icons for the TikTok-style screens (drawn here, no TikTok assets).
type P = { c?: string; s?: number; filled?: boolean }

export const Tt = {
  home: ({ c = '#fff', s = 26, filled }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={filled ? c : 'none'} stroke={c} strokeWidth="1.8" strokeLinejoin="round">
      <path d="M3.5 10.4 12 3.6l8.5 6.8V20a.9.9 0 0 1-.9.9h-4.7v-6h-5.8v6H4.4a.9.9 0 0 1-.9-.9z" />
    </svg>
  ),
  friends: ({ c = '#fff', s = 26, filled }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={filled ? c : 'none'} stroke={c} strokeWidth="1.8" strokeLinecap="round">
      <circle cx="9" cy="8" r="3.6" />
      <path d="M2.8 19.5c.6-3.3 3.1-5.4 6.2-5.4s5.6 2.1 6.2 5.4z" strokeLinejoin="round" />
      <path d="M15.6 4.8a3.4 3.4 0 0 1 0 6.4M17.6 14.4c2 .7 3.3 2.5 3.7 5.1" fill="none" />
    </svg>
  ),
  inbox: ({ c = '#fff', s = 26, filled }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={filled ? c : 'none'} stroke={c} strokeWidth="1.8" strokeLinejoin="round">
      <path d="M4 4.5h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-5.2L12 20.4l-2.8-2.9H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z" />
      {!filled && <path d="M8 11h8" strokeLinecap="round" />}
    </svg>
  ),
  profile: ({ c = '#fff', s = 26, filled }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={filled ? c : 'none'} stroke={c} strokeWidth="1.8" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20.5c.7-4 3.9-6.5 8-6.5s7.3 2.5 8 6.5z" />
    </svg>
  ),
  heart: ({ c = '#fff', s = 36 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={c}>
      <path d="M12 20.6s-8.8-5.2-8.8-11.3A4.9 4.9 0 0 1 12 6.4a4.9 4.9 0 0 1 8.8 2.9c0 6.1-8.8 11.3-8.8 11.3z" />
    </svg>
  ),
  heartLine: ({ c = '#8a8b91', s = 18 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.9">
      <path d="M12 20s-8.3-5-8.3-10.8A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.3 2.6C20.3 15 12 20 12 20z" strokeLinejoin="round" />
    </svg>
  ),
  comment: ({ c = '#fff', s = 36 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24">
      <path d="M12 3.6c5 0 9 3.4 9 7.7s-4 7.7-9 7.7c-.8 0-1.6-.1-2.3-.3L5 21v-4.3A7.3 7.3 0 0 1 3 11.3C3 7 7 3.6 12 3.6z" fill={c} />
      <circle cx="8.2" cy="11.4" r="1.25" fill="#000" opacity=".55" /><circle cx="12" cy="11.4" r="1.25" fill="#000" opacity=".55" /><circle cx="15.8" cy="11.4" r="1.25" fill="#000" opacity=".55" />
    </svg>
  ),
  bookmark: ({ c = '#fff', s = 34 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={c}><path d="M6.2 3h11.6c.7 0 1.2.5 1.2 1.2v16.4c0 .6-.7.9-1.1.5L12 16.6l-5.9 4.5c-.4.4-1.1.1-1.1-.5V4.2C5 3.5 5.5 3 6.2 3z" /></svg>
  ),
  share: ({ c = '#fff', s = 34 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={c}><path d="M13.2 3.6 22 11.4l-8.8 7.9v-4.4c-5.2 0-8.6 1.7-11 5.4.7-5.8 3.8-10.3 11-11.2z" /></svg>
  ),
  shareLine: ({ c = '#fff', s = 26 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinejoin="round"><path d="M13.2 4.6 21 11.4l-7.8 6.9v-3.9c-4.6 0-7.6 1.5-9.8 4.8.6-5.2 3.4-9.2 9.8-10z" /></svg>
  ),
  plus: ({ c = '#fff', s = 14 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" stroke={c} strokeWidth="3.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
  ),
  check: ({ c = '#fff', s = 14 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  ),
  search: ({ c = '#fff', s = 26 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round"><circle cx="10.8" cy="10.8" r="6.6" /><path d="M15.8 15.8 20.5 20.5" /></svg>
  ),
  liveTv: ({ c = '#fff', s = 30 }: P) => (
    <svg width={s} height={s} viewBox="0 0 30 30" fill="none">
      <rect x="2.5" y="7" width="25" height="17" rx="4" stroke={c} strokeWidth="2" />
      <path d="M10.5 3.5 15 7l4.5-3.5" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="15" y="19.3" textAnchor="middle" fontSize="7.6" fontWeight="800" fill={c} fontFamily="-apple-system, system-ui, sans-serif">LIVE</text>
    </svg>
  ),
  music: ({ c = '#fff', s = 14 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={c}><path d="M19 3.2v11.6a3.3 3.3 0 1 1-1.9-3V7.2l-8 1.8v8a3.3 3.3 0 1 1-1.9-3V5.6z" /></svg>
  ),
  close: ({ c = '#000', s = 20 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" stroke={c} strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
  ),
  back: ({ c = '#000', s = 26 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 4 7 12l8 8" /></svg>
  ),
  more: ({ c = '#000', s = 24 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={c}><circle cx="5" cy="12" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="19" cy="12" r="1.9" /></svg>
  ),
  menu: ({ c = '#000', s = 26 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" stroke={c} strokeWidth="2" strokeLinecap="round"><path d="M4 6.5h16M4 12h16M4 17.5h16" /></svg>
  ),
  bell: ({ c = '#000', s = 25 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.9" strokeLinejoin="round"><path d="M6 16.5V10a6 6 0 0 1 12 0v6.5l1.6 1.7H4.4zM9.8 20.6a2.4 2.4 0 0 0 4.4 0" strokeLinecap="round" /></svg>
  ),
  addPerson: ({ c = '#000', s = 25 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.9" strokeLinecap="round"><circle cx="9.5" cy="8" r="3.8" /><path d="M2.8 20c.7-3.7 3.4-6 6.7-6s6 2.3 6.7 6z" strokeLinejoin="round" /><path d="M19 8v6M16 11h6" /></svg>
  ),
  chevronDown: ({ c = '#000', s = 14 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
  ),
  grid: ({ c = '#000', s = 22 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinejoin="round">
      <rect x="3.5" y="4" width="7" height="7" rx="1.6" /><rect x="13.5" y="4" width="7" height="7" rx="1.6" />
      <rect x="3.5" y="13" width="7" height="7" rx="1.6" /><rect x="13.5" y="13" width="7" height="7" rx="1.6" />
    </svg>
  ),
  repost: ({ c = '#000', s = 22 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 11V8.5A2.5 2.5 0 0 1 6.5 6H19l-3-3M20 13v2.5a2.5 2.5 0 0 1-2.5 2.5H5l3 3" /></svg>
  ),
  lock: ({ c = '#000', s = 22 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2"><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></svg>
  ),
  bookmarkLine: ({ c = '#000', s = 22 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinejoin="round"><path d="M6.5 3.5h11v17L12 16.3l-5.5 4.2z" /></svg>
  ),
  likedLine: ({ c = '#000', s = 22 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinejoin="round"><path d="M12 20s-8.3-5-8.3-10.8A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.3 2.6C20.3 15 12 20 12 20z" /></svg>
  ),
  play: ({ c = '#fff', s = 14 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.4" strokeLinejoin="round"><path d="M7 4.5v15l12-7.5z" /></svg>
  ),
  link: ({ c = '#000', s = 15 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.4" strokeLinecap="round"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3A4.5 4.5 0 0 0 13 4.6l-1.2 1.2M14 10a4.5 4.5 0 0 0-6.4 0l-3 3A4.5 4.5 0 0 0 11 19.4l1.2-1.2" /></svg>
  ),
  message: ({ c = '#000', s = 22 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinejoin="round"><path d="M21 4 3 11l6.5 2.5L12 20z" /><path d="M9.5 13.5 21 4" /></svg>
  ),
  at: ({ c = '#000', s = 24 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.9" strokeLinecap="round"><circle cx="12" cy="12" r="3.6" /><path d="M15.6 8.6v4.6a2.4 2.4 0 0 0 4.8 0V12a8.4 8.4 0 1 0-3.4 6.8" /></svg>
  ),
  smile: ({ c = '#000', s = 24 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.9" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M8 14a4.6 4.6 0 0 0 8 0" /><circle cx="9" cy="9.6" r="1" fill={c} stroke="none" /><circle cx="15" cy="9.6" r="1" fill={c} stroke="none" /></svg>
  ),
  image: ({ c = '#000', s = 24 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.9" strokeLinejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><circle cx="9" cy="9.6" r="1.6" fill={c} stroke="none" /><path d="m4 17 5-5 4 4 2.5-2.5L20 18" /></svg>
  ),
  gift: ({ s = 30 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24">
      <rect x="3.5" y="9" width="17" height="11.5" rx="2" fill="#ff4d7a" />
      <rect x="2.5" y="6.5" width="19" height="4" rx="1.4" fill="#ff7aa0" />
      <path d="M12 6.5v14" stroke="#ffd34d" strokeWidth="2.6" />
      <path d="M12 6.4C10 3 7 2.8 7 5c0 1.6 2.6 1.6 5 1.4zM12 6.4C14 3 17 2.8 17 5c0 1.6-2.6 1.6-5 1.4z" fill="#ffd34d" />
    </svg>
  ),
  eye: ({ c = '#fff', s = 14 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.2"><path d="M1.8 12S5.6 5 12 5s10.2 7 10.2 7-3.8 7-10.2 7S1.8 12 1.8 12z" /><circle cx="12" cy="12" r="3" fill={c} stroke="none" /></svg>
  ),
  person: ({ c = '#fff', s = 26 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={c}><circle cx="12" cy="8" r="4.2" /><path d="M3.8 20.5c.8-4.2 4-6.7 8.2-6.7s7.4 2.5 8.2 6.7z" /></svg>
  ),
  verified: ({ s = 14 }: { s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#20d5ec" /><path d="M7.2 12.3l3.2 3.2 6.4-6.6" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
}
