import type { ReactNode } from 'react'
import messagesSrc from '../assets/icons/messages.webp'
import draftingSrc from '../assets/icons/drafting.webp'
import instagramSrc from '../assets/icons/instagram.webp'
import facetimeSrc from '../assets/icons/facetime.webp'
import tiktokSrc from '../assets/icons/tiktok.webp'
import berealSrc from '../assets/icons/bereal.webp'
import xSrc from '../assets/icons/x.webp'
import whatsappSrc from '../assets/icons/whatsapp.webp'
import lockscreenSrc from '../assets/icons/lockscreen.webp'
import settingsSrc from '../assets/icons/settings.webp'

export type AppDef = {
  key: string
  name: string
  description: string
  icon: ReactNode
}

const tile = (src: string) => <img src={src} alt="" draggable={false} className="h-full w-full object-cover" />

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

export const APPS: AppDef[] = [
  { key: 'messages', name: 'Messages', description: 'Chat simulator', icon: tile(messagesSrc) },
  { key: 'instagram', name: 'Instagram', description: 'Profiles, posts, stories & DMs', icon: tile(instagramSrc) },
  { key: 'tiktok', name: 'TikTok', description: 'For You, profiles, LIVE & DMs', icon: tile(tiktokSrc) },
  { key: 'bereal', name: 'BeReal', description: 'Dual-camera photos', icon: tile(berealSrc) },
  { key: 'whatsapp', name: 'WhatsApp', description: 'Chats, groups & accounts', icon: tile(whatsappSrc) },
  { key: 'x', name: 'X', description: 'Posts, profiles & notifications', icon: tile(xSrc) },
  { key: 'lockscreen', name: 'Lockscreen & Notification', description: 'Lock screen notifications', icon: tile(lockscreenSrc) },
  { key: 'facetime', name: 'FaceTime', description: 'Voice & video calls with subtitles', icon: tile(facetimeSrc) },
  { key: 'drafting', name: 'Drafting Kit', description: 'Write your story', icon: tile(draftingSrc) },
  { key: 'batch', name: 'Batch Export', description: 'Save many images at once', icon: BatchIcon },
  { key: 'settings', name: 'Settings', description: 'Backup & preferences', icon: tile(settingsSrc) },
]
