import { Dexie, type EntityTable } from 'dexie'

/* ---------- Drafting Kit ---------- */
export type ProjectStatus = 'draft' | 'ongoing' | 'completed'
export interface Project {
  id: string
  title: string
  synopsis: string
  genre: string
  tags: string[]
  status: ProjectStatus
  coverAssetId?: string
  createdAt: number
  updatedAt: number
}
export interface Character {
  id: string
  projectId: string
  name: string
  contactName: string
  avatarAssetId?: string
  chatWallpaperAssetId?: string // background of chats on this character's phone
  age?: string
  description: string
  relations: { characterId: string; label: string }[]
  createdAt: number
}
export interface ChapterBlueprint {
  title: string
  plot: string
  characterIds: string[]
}
export interface Chapter {
  id: string
  projectId: string
  order: number
  title: string
  blueprint: ChapterBlueprint
  narration: string // rich text (html: b / i / s)
  notes: string // rich text
  createdAt: number
  updatedAt: number
}
export interface Beat {
  id: string
  chapterId: string
  order: number
  text: string
  done: boolean
}
export interface DialogueLine {
  id: string
  chapterId: string
  order: number
  characterId: string // '' = no speaker picked yet
  html: string // rich text
}

/* ---------- Messages simulator ---------- */
export interface ScreenSettings {
  time: string // status bar clock, e.g. "9:41"
  battery: number // 0–100
  showBatteryPercent?: boolean
  charging?: boolean
  signal: number // 0–4 bars
  wifi: boolean
  darkMode: boolean
  statusIcon?: 'none' | 'moon' | 'location' // next to the clock (Focus / Location in use)
  unreadCount?: number // badge on the back button
  cellular?: string // e.g. "4G", "5G", "LTE": shown when Wi-Fi is off
  device?: 'pro' | 'max' // screen size of the preview / export (393×852 or 430×932)
}
export interface Chat {
  id: string
  projectId: string
  title: string
  isGroup: boolean
  groupName?: string
  groupAvatarAssetId?: string
  povCharacterId: string
  participantIds: string[] // everyone except the POV
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}
export type MessageKind =
  | 'text' | 'photo' | 'sticker' | 'voice' | 'link' | 'typing' | 'timestamp' | 'unsent'
  | 'file' | 'music' | 'location' | 'system'
export interface Message {
  id: string
  chatId: string
  order: number
  senderId: string
  kind: MessageKind
  text?: string
  assetIds?: string[]
  voiceDuration?: number
  link?: { title: string; domain: string; imageAssetId?: string }
  file?: { name: string; detail: string } // e.g. "Audio Message.caf", "Audio Recording · 17 KB"
  music?: { title: string; artist: string; artAssetId?: string }
  /** live = "sharing location" card with a timer pill; pin = someone's location with a directions button */
  location?: { mode: 'live' | 'pin'; badge: string }
  systemIcon?: 'location' | 'moon' | 'none' // for kind 'system'
  replyToId?: string
  edited: boolean
  reactions: { characterId: string; emoji: string }[]
  status?: 'delivered' | 'read'
  statusTime?: string
}

/* ---------- Shared ---------- */
export interface Asset {
  id: string
  blob: Blob
  mime: string
  width: number
  height: number
  createdAt: number
}
export interface AppIconOverride {
  appKey: string
  assetId: string
}
export interface MetaEntry {
  key: string
  value: unknown
}

export class TwoBeToldDB extends Dexie {
  projects!: EntityTable<Project, 'id'>
  characters!: EntityTable<Character, 'id'>
  chapters!: EntityTable<Chapter, 'id'>
  beats!: EntityTable<Beat, 'id'>
  dialogue!: EntityTable<DialogueLine, 'id'>
  chats!: EntityTable<Chat, 'id'>
  messages!: EntityTable<Message, 'id'>
  assets!: EntityTable<Asset, 'id'>
  appIcons!: EntityTable<AppIconOverride, 'appKey'>
  meta!: EntityTable<MetaEntry, 'key'>

  constructor() {
    super('twobetold')
    this.version(1).stores({
      projects: 'id, updatedAt',
      characters: 'id, projectId',
      parts: 'id, projectId, [projectId+order]',
      blocks: 'id, partId, [partId+order], chatId',
      notes: 'id, projectId',
      plotPoints: 'id, projectId, [projectId+order]',
      timeline: 'id, projectId',
      chats: 'id, projectId, updatedAt',
      messages: 'id, chatId, [chatId+order]',
      assets: 'id',
      appIcons: 'appKey',
      meta: 'key',
    })
    // v2: Drafting Kit reshaped into Story → Chapter (Dialogue / Narration / Blueprint / Notes)
    this.version(2).stores({
      parts: null,
      blocks: null,
      notes: null,
      plotPoints: null,
      timeline: null,
      chapters: 'id, projectId, [projectId+order]',
      beats: 'id, chapterId, [chapterId+order]',
      dialogue: 'id, chapterId, [chapterId+order], characterId',
    })
  }
}

export const db = new TwoBeToldDB()

/** Tables in backup order. Assets are handled separately (binary). */
export const DATA_TABLES = [
  'projects', 'characters', 'chapters', 'beats', 'dialogue',
  'chats', 'messages', 'appIcons', 'meta',
] as const

export const newId = () => crypto.randomUUID()

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined
}
export async function setMeta(key: string, value: unknown) {
  await db.meta.put({ key, value })
}
