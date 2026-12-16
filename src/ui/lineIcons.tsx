import type { ReactNode } from 'react'

/** Thin black-and-white line icons for the editor pages (they follow the text color). */
const I = ({ s = 22, children, w = 1.7 }: { s?: number; children: ReactNode; w?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
)

export const Li = {
  sparkle: (s?: number) => <I s={s}><path d="M10 3.5 11.6 8.4 16.5 10 11.6 11.6 10 16.5 8.4 11.6 3.5 10 8.4 8.4z" /><path d="M18 3v4M16 5h4M18 16v3M16.5 17.5h3" /></I>,
  plus: (s?: number) => <I s={s} w={1.9}><path d="M12 5v14M5 12h14" /></I>,
  info: (s?: number) => <I s={s}><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5" /><circle cx="12" cy="7.8" r="0.6" fill="currentColor" /></I>,
  phone: (s?: number) => <I s={s}><rect x="7" y="2.5" width="10" height="19" rx="2.6" /></I>,
  banner: (s?: number) => <I s={s}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m3.5 16.5 5-5 4 4 2.5-2.5 5.5 5" /></I>,
  call: (s?: number) => <I s={s}><path d="M5 3.5h3.3l1.6 4.3-2.2 1.4a12 12 0 0 0 7.1 7.1l1.4-2.2 4.3 1.6V19a1.6 1.6 0 0 1-1.7 1.6C10.6 20 4 13.4 3.4 5.2A1.6 1.6 0 0 1 5 3.5z" /></I>,
  video: (s?: number) => <I s={s}><rect x="2.5" y="6" width="13" height="12" rx="2.5" /><path d="m15.5 10.5 6-3.5v10l-6-3.5" /></I>,
  image: (s?: number) => <I s={s}><rect x="3" y="4" width="18" height="16" rx="2.5" /><circle cx="8.5" cy="9" r="1.6" /><path d="m3.5 17 5-4.5 4 3.5 3-2.5 5 4" /></I>,
  story: (s?: number) => <I s={s}><path d="M12 3a9 9 0 1 1-8.3 5.5" strokeDasharray="2.2 2.6" /><path d="M12 8v8M8 12h8" /></I>,
  live: (s?: number) => <I s={s}><circle cx="12" cy="12" r="1.8" fill="currentColor" /><path d="M8.3 8.3a5.2 5.2 0 0 0 0 7.4M15.7 8.3a5.2 5.2 0 0 1 0 7.4M5.5 5.5a9.2 9.2 0 0 0 0 13M18.5 5.5a9.2 9.2 0 0 1 0 13" /></I>,
  home: (s?: number) => <I s={s}><path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z" /></I>,
  send: (s?: number) => <I s={s}><path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z" /></I>,
  mail: (s?: number) => <I s={s}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></I>,
  inbox: (s?: number) => <I s={s}><path d="M3 13.5 5.5 5h13l2.5 8.5V19H3z" /><path d="M3 13.5h5l1.5 2.5h5l1.5-2.5h5" /></I>,
  list: (s?: number) => <I s={s}><path d="M4 7h16M4 12h16M4 17h16" /></I>,
  bubble: (s?: number) => <I s={s}><path d="M12 4c5 0 9 3.3 9 7.5S17 19 12 19c-1 0-2-.1-2.9-.4L4.5 20.5l1.3-3.7C4.1 15.4 3 13.5 3 11.5 3 7.3 7 4 12 4z" /></I>,
  film: (s?: number) => <I s={s}><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M3 9h18M8 4l2 5M14 4l2 5M10 12.5v5l4.5-2.5z" /></I>,
  person: (s?: number) => <I s={s}><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" /></I>,
  activity: (s?: number) => <I s={s}><path d="m3 17 5.5-6 4 4L21 7" /></I>,
  frame: (s?: number) => <I s={s}><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" strokeDasharray="0" /><path d="M11 4h2M11 20h2M4 11v2M20 11v2" /></I>,
  grid: (s?: number) => <I s={s}><rect x="3" y="3" width="18" height="18" rx="2.5" /><path d="M12 3v18M3 12h9" /><circle cx="16.5" cy="8" r="1.3" /></I>,
  people: (s?: number) => <I s={s}><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 19.5c.8-3.3 3.3-5 6.5-5s5.7 1.7 6.5 5M16 5.2a3.4 3.4 0 0 1 0 6.6M18 14.8c1.8.7 3 2.2 3.5 4.7" /></I>,
  book: (s?: number) => <I s={s}><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z" /></I>,
  note: (s?: number) => <I s={s}><path d="M5 4h14v11l-5 5H5z" /><path d="M14 20v-5h5M8.5 9h7M8.5 12.5h4" /></I>,
}

/** App glyphs for the page header tile (white line art on black). */
export const APP_GLYPH: Record<string, ReactNode> = {
  lockscreen: <I s={34}><rect x="5" y="10.5" width="14" height="10.5" rx="2.6" /><path d="M8.2 10.5V7.6a3.8 3.8 0 0 1 7.6 0v2.9" /></I>,
  facetime: <I s={34}>{Li.video(34).props.children}</I>,
  drafting: <I s={34}><path d="m12 3 9 4.6-9 4.6-9-4.6z" /><path d="m3 12 9 4.6 9-4.6M3 16.4 12 21l9-4.6" /></I>,
  instagram: <I s={34}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r="0.7" fill="currentColor" /></I>,
  tiktok: <I s={34} w={2}><path d="M13.5 3.5v11.8a3.3 3.3 0 1 1-3.3-3.3M13.5 3.5c.4 2.6 2.3 4.5 5 4.8" /></I>,
  bereal: <span className="text-[17px] font-bold tracking-tight">BeReal.</span>,
  messages: <I s={34}>{Li.bubble(34).props.children}</I>,
  x: <I s={30}><path d="M4 4l16 16M20 4 4 20" /></I>,
  batch: <I s={34}><rect x="6" y="6" width="12" height="14" rx="2" /><path d="M8.5 3.5h9a2 2 0 0 1 2 2V17M12 10v6m-2.5-2.5L12 16l2.5-2.5" /></I>,
  settings: <I s={34}><circle cx="12" cy="12" r="3" /><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8" /></I>,
}

export const APP_BLURB: Record<string, string> = {
  lockscreen: 'Create lock screens and pop-up notifications like on your device.',
  facetime: 'Simulate FaceTime calls with voice or video and optional subtitles.',
  drafting: 'All-in-one workspace for dialogue, narration, blueprint, and notes.',
  instagram: 'Create posts, stories, reels, and messages like Instagram.',
  tiktok: 'Create videos, manage your profile, and chat like TikTok.',
  bereal: 'Simulate BeReal posts, profile, and activity.',
  batch: 'Save many images at once, in one zip.',
  settings: 'Backup, fonts, icons and preferences.',
}
