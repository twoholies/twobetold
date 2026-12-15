import type { ReactNode } from 'react'
import type { LockApp } from '../../db/schema'
import { APPS } from '../registry'

// Original badge art for apps that have no tile in this project (not the official logos).
const WhatsAppTile = (
  <svg viewBox="0 0 60 60" className="h-full w-full">
    <rect width="60" height="60" fill="#25d366" />
    <path d="M30 12.5a17.5 17.5 0 0 0-15.1 26.3L12.5 47.5l8.9-2.3A17.5 17.5 0 1 0 30 12.5z" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M23.6 22.4c.5-.5 1.3-.5 1.7.1l1.8 2.7c.3.5.3 1.1-.1 1.5l-1.1 1.1c.9 1.9 2.4 3.4 4.3 4.3l1.1-1.1c.4-.4 1-.5 1.5-.1l2.7 1.8c.6.4.6 1.2.1 1.7l-1.1 1.1c-.9.9-2.2 1.2-3.4.8-4-1.4-7.1-4.5-8.5-8.5-.4-1.2-.1-2.5.8-3.4z" fill="#fff" />
  </svg>
)
const XTile = (
  <svg viewBox="0 0 60 60" className="h-full w-full">
    <rect width="60" height="60" fill="#000" />
    <path d="M17 16h8.5L43 44h-8.5z" fill="#fff" />
    <path d="M41.5 16 19 44" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
  </svg>
)

export const LOCK_APPS: { key: LockApp; name: string }[] = [
  { key: 'imessage', name: 'iMessage' },
  { key: 'whatsapp', name: 'WhatsApp' },
  { key: 'instagram', name: 'Instagram' },
  { key: 'x', name: 'X' },
  { key: 'tiktok', name: 'TikTok' },
  { key: 'bereal', name: 'BeReal' },
]
export const lockAppName = (k: LockApp) => LOCK_APPS.find((a) => a.key === k)?.name ?? ''

export function lockAppIcon(k: LockApp): ReactNode {
  if (k === 'whatsapp') return WhatsAppTile
  if (k === 'x') return XTile
  return APPS.find((a) => a.key === (k === 'imessage' ? 'messages' : k))?.icon
}

/** App icon as a rounded square. */
export function AppTile({ app, size, radius }: { app: LockApp; size: number; radius?: number }) {
  return (
    <span className="block shrink-0 overflow-hidden" style={{ width: size, height: size, borderRadius: radius ?? size * 0.24 }}>
      {lockAppIcon(app)}
    </span>
  )
}

/* ---------- Lock Screen glyphs ---------- */
export const PhoneOutline = (
  <svg width="10" height="17" viewBox="0 0 10 17" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="0.75" y="0.75" width="8.5" height="15.5" rx="2.2" /></svg>
)
export const SunsetIcon = (
  <svg width="17" height="12" viewBox="0 0 17 12" fill="currentColor">
    <path d="M8.5 0 11 2.7H9.3V5H7.7V2.7H6z" />
    <path d="M3.4 11a5.1 5.1 0 0 1 10.2 0z" />
    <rect x="0" y="10.6" width="17" height="1.4" rx=".7" />
    <path d="M1.4 6.4l1.6.9-.5.8-1.6-.9zM15.6 6.4l-1.6.9.5.8 1.6-.9z" />
  </svg>
)
export const FlashlightIcon = (
  <svg width="14" height="30" viewBox="0 0 14 30" fill="#fff">
    <path d="M1 1.5C1 .7 1.7 0 2.5 0h9c.8 0 1.5.7 1.5 1.5V6L10.5 10.5V28c0 1.1-.9 2-2 2h-3c-1.1 0-2-.9-2-2V10.5L1 6z" />
    <rect x="5.6" y="14.5" width="2.8" height="5.5" rx="1.4" fill="#000" opacity=".55" />
  </svg>
)
export const CameraIcon = (
  <svg width="32" height="25" viewBox="0 0 32 25" fill="#fff">
    <path d="M10.6 1.2C11 .5 11.8 0 12.6 0h6.8c.8 0 1.6.5 2 1.2L22.8 4H28c2.2 0 4 1.8 4 4v13c0 2.2-1.8 4-4 4H4c-2.2 0-4-1.8-4-4V8c0-2.2 1.8-4 4-4h5.2z" />
    <circle cx="16" cy="14.2" r="6.9" fill="#000" opacity=".5" />
    <circle cx="16" cy="14.2" r="4.9" fill="#fff" />
  </svg>
)
export const ShiftIcon = (
  <svg width="24" height="22" viewBox="0 0 24 22" fill="none" stroke="#000" strokeWidth="1.9" strokeLinejoin="round"><path d="M12 1.5 1.8 12.2h5.6V20.5h9.2v-8.3h5.6z" /></svg>
)
export const DeleteKeyIcon = (
  <svg width="28" height="20" viewBox="0 0 28 20" fill="none" stroke="#000" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round">
    <path d="M8.5 1h16.3A2.2 2.2 0 0 1 27 3.2v13.6a2.2 2.2 0 0 1-2.2 2.2H8.5L1 10z" /><path d="m13 6 8 8m0-8-8 8" />
  </svg>
)
export const ReturnIcon = (
  <svg width="26" height="18" viewBox="0 0 26 18" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M24 1v6.5c0 1.4-1.1 2.5-2.5 2.5H2.5M8 4 2 10l6 6" /></svg>
)
export const EmojiIcon = (
  <svg width="31" height="31" viewBox="0 0 31 31" fill="none" stroke="#4f5666" strokeWidth="2.1">
    <circle cx="15.5" cy="15.5" r="14" />
    <circle cx="10.6" cy="12" r="1.9" fill="#4f5666" stroke="none" /><circle cx="20.4" cy="12" r="1.9" fill="#4f5666" stroke="none" />
    <path d="M8.4 17.6h14.2c-.6 3.9-3.5 6.4-7.1 6.4s-6.5-2.5-7.1-6.4z" fill="#4f5666" stroke="none" />
  </svg>
)
export const MicIcon = (
  <svg width="22" height="31" viewBox="0 0 22 31" fill="none" stroke="#4f5666" strokeWidth="2.1" strokeLinecap="round">
    <rect x="6" y="1" width="10" height="18" rx="5" /><path d="M1.5 14.5a9.5 9.5 0 0 0 19 0M11 24v6M6 30h10" />
  </svg>
)
