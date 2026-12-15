import type { ReactNode } from 'react'

export type AppDef = {
  key: string
  name: string
  description: string
  icon: ReactNode
}

// Generic, original icon art (inspired by common iOS icon styles; no Apple assets).
const MessagesIcon = (
  <svg viewBox="0 0 60 60" className="h-full w-full">
    <defs>
      <linearGradient id="msg-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6af57a" />
        <stop offset="1" stopColor="#0bc634" />
      </linearGradient>
    </defs>
    <rect width="60" height="60" fill="url(#msg-bg)" />
    <path
      d="M30 13c-10.5 0-19 6.9-19 15.4 0 4.9 2.8 9.2 7.2 12-.4 2.4-1.7 4.6-3.6 6.1 3.4.1 6.6-1.2 9-3.4 2 .5 4.2.8 6.4.8 10.5 0 19-6.9 19-15.5S40.5 13 30 13z"
      fill="#fff"
    />
  </svg>
)

const DraftingIcon = (
  <svg viewBox="0 0 60 60" className="h-full w-full">
    <rect width="60" height="60" fill="#f6f3e4" />
    <rect x="14" y="11" width="28" height="36" rx="3" fill="#fff" stroke="#4d0c12" strokeWidth="2" />
    <path d="M19 20h18M19 26h18M19 32h11" stroke="#4d0c12" strokeWidth="2" strokeLinecap="round" />
    <path d="M44 24l5 5-15 15-6.5 1.5L29 39z" fill="#4d0c12" />
    <path d="M42 26l5 5" stroke="#f6f3e4" strokeWidth="1.5" />
  </svg>
)

// Original art: a warm sunset gradient with a rounded photo frame and a heart (not Instagram's glyph).
const InstagramIcon = (
  <svg viewBox="0 0 60 60" className="h-full w-full">
    <defs>
      <linearGradient id="ig-bg" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#ffb347" />
        <stop offset="0.45" stopColor="#f0476e" />
        <stop offset="1" stopColor="#7b3fe4" />
      </linearGradient>
    </defs>
    <rect width="60" height="60" fill="url(#ig-bg)" />
    <rect x="13" y="13" width="34" height="34" rx="9" fill="none" stroke="#fff" strokeWidth="3.4" />
    <path d="M30 40.5s-9-5.4-9-11.2a4.8 4.8 0 0 1 9-2.4 4.8 4.8 0 0 1 9 2.4c0 5.8-9 11.2-9 11.2z" fill="#fff" />
  </svg>
)

// Original art: a green tile with a phone handset and a small camera lens.
const FaceTimeIcon = (
  <svg viewBox="0 0 60 60" className="h-full w-full">
    <defs>
      <linearGradient id="ft-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5ee07a" />
        <stop offset="1" stopColor="#17b145" />
      </linearGradient>
    </defs>
    <rect width="60" height="60" fill="url(#ft-bg)" />
    <path d="M21.5 14.5c1-.6 2.3-.3 3 .7l3.4 5.2c.6 1 .5 2.2-.3 3l-2.6 2.4c1.6 3.6 4.4 6.6 8 8.3l2.5-2.5c.8-.8 2.1-1 3.1-.3l5.1 3.5c1 .7 1.3 2 .7 3l-1.6 2.8c-1 1.7-3 2.6-4.9 2.1-11.2-2.7-19.6-11.4-22.2-22.6-.4-1.9.4-3.8 2-4.8z" fill="#fff" />
    <circle cx="42" cy="18" r="6.5" fill="none" stroke="#fff" strokeWidth="2.6" />
    <circle cx="42" cy="18" r="2.2" fill="#fff" />
  </svg>
)

// Original art: a black tile with a play button and offset cyan / pink edges.
const TikTokIcon = (
  <svg viewBox="0 0 60 60" className="h-full w-full">
    <rect width="60" height="60" fill="#111" />
    <path d="M23 17.5 43.5 30 23 42.5z" fill="#25f4ee" transform="translate(-2 -1.5)" strokeLinejoin="round" />
    <path d="M23 17.5 43.5 30 23 42.5z" fill="#fe2c55" transform="translate(2 1.5)" />
    <path d="M23 17.5 43.5 30 23 42.5z" fill="#fff" />
  </svg>
)

// Original art: a black tile with a big photo frame and a small selfie frame in its corner.
const BeRealIcon = (
  <svg viewBox="0 0 60 60" className="h-full w-full">
    <rect width="60" height="60" fill="#000" />
    <rect x="15" y="12" width="30" height="38" rx="6" fill="none" stroke="#fff" strokeWidth="3" />
    <rect x="11" y="9" width="13" height="17" rx="3.5" fill="#fff" stroke="#000" strokeWidth="2" />
  </svg>
)

// Original art: a blue-violet wallpaper with a tall clock and a notification pill.
const LockscreenIcon = (
  <svg viewBox="0 0 60 60" className="h-full w-full">
    <defs>
      <linearGradient id="lk-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#5b7cfa" />
        <stop offset="1" stopColor="#2b1b5e" />
      </linearGradient>
    </defs>
    <rect width="60" height="60" fill="url(#lk-bg)" />
    <g fill="none" stroke="#fff" strokeWidth="3.4" opacity=".92">
      <path d="M17 15.5 21.5 11V33" />
      <path d="M27 17.5a4.5 4.5 0 0 1 9 0v11a4.5 4.5 0 0 1-9 0z" />
      <path d="M40 17.5a4.5 4.5 0 0 1 9 0v3.5L40 33h9.5" />
    </g>
    <rect x="9" y="39" width="42" height="11" rx="5.5" fill="#fff" opacity=".88" />
    <rect x="11.5" y="41.5" width="6" height="6" rx="1.8" fill="#34c759" />
    <rect x="20.5" y="42.3" width="18" height="1.8" rx=".9" fill="#2b1b5e" opacity=".75" />
    <rect x="20.5" y="45.3" width="24" height="1.6" rx=".8" fill="#2b1b5e" opacity=".4" />
  </svg>
)

// Original art: a stack of three photo cards with a down arrow.
const BatchIcon = (
  <svg viewBox="0 0 60 60" className="h-full w-full">
    <defs>
      <linearGradient id="bt-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6e1a22" />
        <stop offset="1" stopColor="#4d0c12" />
      </linearGradient>
    </defs>
    <rect width="60" height="60" fill="url(#bt-bg)" />
    <rect x="20" y="10" width="26" height="32" rx="4" fill="#f6f3e4" opacity="0.45" transform="rotate(8 33 26)" />
    <rect x="15" y="12" width="26" height="32" rx="4" fill="#f6f3e4" opacity="0.7" transform="rotate(-6 28 28)" />
    <rect x="17" y="15" width="26" height="32" rx="4" fill="#f6f3e4" />
    <path d="M30 22v14m-5.5-5.5L30 36l5.5-5.5" fill="none" stroke="#4d0c12" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const SettingsIcon = (
  <svg viewBox="0 0 60 60" className="h-full w-full">
    <defs>
      <linearGradient id="set-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#a5a9b1" />
        <stop offset="1" stopColor="#6c707a" />
      </linearGradient>
    </defs>
    <rect width="60" height="60" fill="url(#set-bg)" />
    <g transform="translate(30 30)" fill="#3a3d44">
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x="-2.6" y="-21" width="5.2" height="8" rx="1.5" transform={`rotate(${i * 30})`} />
      ))}
      <circle r="15" />
      <circle r="11" fill="#c9ccd2" />
      <circle r="5" fill="#3a3d44" />
    </g>
  </svg>
)

export const APPS: AppDef[] = [
  { key: 'messages', name: 'Messages', description: 'Chat simulator', icon: MessagesIcon },
  { key: 'instagram', name: 'Instagram', description: 'Profiles, posts, stories & DMs', icon: InstagramIcon },
  { key: 'tiktok', name: 'TikTok', description: 'For You, profiles, LIVE & DMs', icon: TikTokIcon },
  { key: 'bereal', name: 'BeReal', description: 'Dual-camera photos', icon: BeRealIcon },
  { key: 'lockscreen', name: 'Lockscreen UI', description: 'Lock screen notifications', icon: LockscreenIcon },
  { key: 'facetime', name: 'FaceTime', description: 'Voice & video calls with subtitles', icon: FaceTimeIcon },
  { key: 'drafting', name: 'Drafting Kit', description: 'Write your story', icon: DraftingIcon },
  { key: 'batch', name: 'Batch Export', description: 'Save many images at once', icon: BatchIcon },
  { key: 'settings', name: 'Settings', description: 'Backup & preferences', icon: SettingsIcon },
]
