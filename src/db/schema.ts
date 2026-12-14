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
  age?: string
  description: string
  relations: { characterId: string; label: string }[]
  createdAt: number
}
export interface Part {
  id: string
  projectId: string
  order: number
  title: string
}
export type BlockType = 'narration' | 'dialogue' | 'screenshot'
export interface Block {
  id: string
  partId: string
  order: number
  type: BlockType
  text?: string
  chatId?: string
}
export interface Note {
  id: string
  projectId: string
  text: string
  pinned: boolean
  updatedAt: number
}
export interface PlotPoint {
  id: string
  projectId: string
  order: number
  text: string
  done: boolean
}
export interface TimelineEvent {
  id: string
  projectId: string
  storyDateTime: string // free-form ISO-like local date/time inside the story
  title: string
  note: string
  partId?: string
  chatId?: string
}

/* ---------- Messages simulator ---------- */
export interface ScreenSettings {
  time: string
  battery: number
  signal: number
  wifi: boolean
  darkMode: boolean
}
export interface Chat {
  id: string
  projectId: string
  title: string
  isGroup: boolean
  groupName?: string
  groupAvatarAssetId?: string
  povCharacterId: string
  participantIds: string[]
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}
export type MessageKind = 'text' | 'photo' | 'sticker' | 'voice' | 'link' | 'typing' | 'timestamp' | 'unsent'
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
  parts!: EntityTable<Part, 'id'>
  blocks!: EntityTable<Block, 'id'>
  notes!: EntityTable<Note, 'id'>
  plotPoints!: EntityTable<PlotPoint, 'id'>
  timeline!: EntityTable<TimelineEvent, 'id'>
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
  }
}

export const db = new TwoBeToldDB()

/** Tables in backup order. Assets are handled separately (binary). */
export const DATA_TABLES = [
  'projects', 'characters', 'parts', 'blocks', 'notes', 'plotPoints',
  'timeline', 'chats', 'messages', 'appIcons', 'meta',
] as const

export const newId = () => crypto.randomUUID()

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined
}
export async function setMeta(key: string, value: unknown) {
  await db.meta.put({ key, value })
}
