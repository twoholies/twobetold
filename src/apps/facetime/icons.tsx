// Original line/fill icons for the call screens (drawn here, no Apple assets).
type P = { c?: string; s?: number }

export const FtIcons = {
  speaker: ({ c = '#000', s = 30 }: P) => (
    <svg width={s} height={s} viewBox="0 0 30 30" fill="none">
      <path d="M4 11.2h4.6L14.4 6.3v17.4L8.6 18.8H4z" fill={c} stroke={c} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M18 11.6a4.6 4.6 0 0 1 0 6.8M20.9 8.9a8.4 8.4 0 0 1 0 12.2M23.8 6.2a12.2 12.2 0 0 1 0 17.6" stroke={c} strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  ),
  video: ({ c = '#000', s = 30 }: P) => (
    <svg width={s} height={s} viewBox="0 0 30 30" fill={c}>
      <rect x="2.5" y="7.5" width="17.5" height="15" rx="3.6" />
      <path d="M21.6 13.2l5.4-3.7v11l-5.4-3.7z" />
    </svg>
  ),
  /** Camera with a question mark: FaceTime isn't known to be available. */
  videoUnknown: ({ c = '#fff', s = 30, bg = '#474d52' }: P & { bg?: string }) => (
    <svg width={s} height={s} viewBox="0 0 30 30">
      <rect x="2" y="7" width="18.5" height="16" rx="3.4" fill={c} />
      <path d="M22 13.2l5.6-3.9v11.4L22 16.8z" fill={c} />
      <text x="11.25" y="20.2" textAnchor="middle" fontSize="13" fontWeight="700" fill={bg} fontFamily="-apple-system, system-ui, sans-serif">?</text>
    </svg>
  ),
  micOff: ({ c = '#fff', s = 30 }: P) => (
    <svg width={s} height={s} viewBox="0 0 30 30" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round">
      <rect x="11.2" y="3.5" width="7.6" height="14" rx="3.8" />
      <path d="M7.5 13.5a7.5 7.5 0 0 0 15 0M15 21v4.5M11 25.5h8" />
      <path d="M6 4.5l18 20" stroke={c} strokeWidth="1.8" />
    </svg>
  ),
  addPerson: ({ c = '#fff', s = 30 }: P) => (
    <svg width={s} height={s} viewBox="0 0 30 30" fill="none">
      <circle cx="16.5" cy="15" r="11.5" stroke={c} strokeWidth="1.8" />
      <circle cx="16.5" cy="12" r="4.3" fill={c} />
      <path d="M9.2 23.4c1.6-3.2 4.2-4.9 7.3-4.9s5.7 1.7 7.3 4.9" fill={c} />
      <circle cx="8" cy="21.5" r="6.4" fill={c} />
      <path d="M8 18.2v6.6M4.7 21.5h6.6" stroke="#474d52" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  ),
  keypad: ({ c = '#fff', s = 30 }: P) => (
    <svg width={s} height={s} viewBox="0 0 30 30" fill={c}>
      {[0, 1, 2].flatMap((r) => [0, 1, 2].map((k) => <circle key={`${r}${k}`} cx={6.5 + k * 8.5} cy={6.5 + r * 8.5} r="3.9" />))}
    </svg>
  ),
  endCall: ({ c = '#fff', s = 32 }: P) => (
    <svg width={s} height={s} viewBox="0 0 32 32" fill={c}>
      <path d="M2.8 17.4C6.3 13.9 10.9 12 16 12s9.7 1.9 13.2 5.4c.6.6.6 1.5 0 2.1l-1.9 1.8c-.5.5-1.3.6-1.9.2l-3.3-2.1c-.5-.3-.7-.8-.7-1.3v-2.4a17 17 0 0 0-10.8 0v2.4c0 .5-.3 1-.7 1.3l-3.3 2.1c-.6.4-1.4.3-1.9-.2l-1.9-1.8c-.6-.6-.6-1.5 0-2.1z" />
    </svg>
  ),
  close: ({ c = '#fff', s = 30 }: P) => (
    <svg width={s} height={s} viewBox="0 0 30 30" stroke={c} strokeWidth="3.6" strokeLinecap="round">
      <path d="M7 7l16 16M23 7L7 23" />
    </svg>
  ),
  share: ({ c = '#fff', s = 30 }: P) => (
    <svg width={s} height={s} viewBox="0 0 30 30" fill="none">
      <rect x="2.5" y="6" width="22" height="16" rx="2.6" stroke={c} strokeWidth="1.8" />
      <path d="M11 26h7" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="22.5" cy="16" r="6.2" fill={c} stroke="currentColor" strokeWidth="0" />
      <circle cx="22.5" cy="14.2" r="2.2" fill="#3f3a38" />
      <path d="M18.6 20.2c.9-1.7 2.3-2.6 3.9-2.6s3 .9 3.9 2.6" fill="#3f3a38" />
    </svg>
  ),
  info: ({ c = '#fff', s = 24 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.4">
      <circle cx="12" cy="12" r="10.6" />
      <path d="M12 10.6v6.6M10.3 17.2h3.4" strokeLinecap="round" />
      <circle cx="12" cy="7.4" r="1.05" fill={c} stroke="none" />
    </svg>
  ),
  camSmall: ({ c = '#fff', s = 16 }: P) => (
    <svg width={s} height={s} viewBox="0 0 30 30" fill={c}>
      <rect x="2.5" y="8" width="17.5" height="14" rx="3" />
      <path d="M21.6 13.2l5.4-3.7v11l-5.4-3.7z" />
    </svg>
  ),
  effects: ({ c = '#fff', s = 20 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.5" strokeLinejoin="round">
      <path d="M12 2.8l2.4 6.3 6.6.3-5.2 4.2 1.8 6.5L12 16.4l-5.6 3.7 1.8-6.5L3 9.4l6.6-.3z" />
      <path d="M12 7.6l1 3 3.1.2-2.4 2 .8 3L12 14l-2.5 1.8.8-3-2.4-2 3.1-.2z" />
    </svg>
  ),
  flip: ({ c = '#fff', s = 20 }: P) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
      <path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h2.2l1.4-2h5.8l1.4 2h2.2A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" fill={c} />
      <path d="M8.3 12.4a3.8 3.8 0 0 1 6.6-1.8M15.7 14a3.8 3.8 0 0 1-6.6 1.8" stroke="#555" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M15.4 8.6v2.3h-2.3M8.6 17.8v-2.3h2.3" stroke="#555" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
}
