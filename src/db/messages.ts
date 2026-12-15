import { db, newId, type Chat, type Message, type ScreenSettings } from './schema'
import { appOfPath, modeFor } from '../lib/appearance'

export const DEFAULT_SCREEN: ScreenSettings = {
  time: '9:41', battery: 80, showBatteryPercent: false, charging: false, signal: 4, wifi: true,
  // a new screen starts in the light / dark mode of the app it is made in
  get darkMode() { return modeFor(appOfPath(location.hash.replace(/^#/, ''))) === 'dark' },
}

export async function createChat(input: {
  projectId: string
  povCharacterId: string
  participantIds: string[]
  groupName?: string
  app?: Chat['app']
}) {
  const chat: Chat = {
    id: newId(),
    projectId: input.projectId,
    title: '',
    isGroup: input.participantIds.length > 1,
    groupName: input.groupName?.trim() || undefined,
    povCharacterId: input.povCharacterId,
    participantIds: input.participantIds,
    app: input.app,
    screen: { ...DEFAULT_SCREEN },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
  await db.chats.add(chat)
  return chat.id
}

export async function updateChat(id: string, changes: Partial<Chat>) {
  await db.chats.update(id, { ...changes, updatedAt: Date.now() })
}

export async function updateScreen(id: string, changes: Partial<ScreenSettings>) {
  await db.chats.update(id, {
    ...Object.fromEntries(Object.entries(changes).map(([k, v]) => [`screen.${k}`, v])),
    updatedAt: Date.now(),
  })
}

export async function deleteChat(id: string) {
  await db.transaction('rw', [db.chats, db.messages, db.assets], async () => {
    const chat = await db.chats.get(id)
    const msgs = await db.messages.where({ chatId: id }).toArray()
    const assetIds = [chat?.groupAvatarAssetId, ...msgs.flatMap(messageAssets)].filter(Boolean) as string[]
    await db.assets.bulkDelete(assetIds)
    await db.messages.where({ chatId: id }).delete()
    await db.chats.delete(id)
  })
}

/** Every stored image a message uses. */
export const messageAssets = (m: Message) => [...(m.assetIds ?? []), m.music?.artAssetId, m.link?.imageAssetId].filter(Boolean) as string[]

export const chatMessages = (chatId: string) =>
  db.messages.where('[chatId+order]').between([chatId, -Infinity], [chatId, Infinity]).toArray()

export type NewMessage = Omit<Message, 'id' | 'chatId' | 'order' | 'edited' | 'reactions'> &
  Partial<Pick<Message, 'edited' | 'reactions'>>

/** Add a message at the end of the chat, or right after `afterId`. */
export async function addMessage(chatId: string, msg: NewMessage, afterId?: string | null) {
  const id = newId()
  await db.transaction('rw', db.messages, db.chats, async () => {
    const list = await chatMessages(chatId)
    const after = afterId ? list.find((m) => m.id === afterId) : undefined
    let order: number
    if (after) {
      order = after.order + 1
      await Promise.all(list.filter((m) => m.order > after.order).map((m) => db.messages.update(m.id, { order: m.order + 1 })))
    } else {
      order = (list.at(-1)?.order ?? -1) + 1
    }
    await db.messages.add({ edited: false, reactions: [], ...msg, id, chatId, order })
    await db.chats.update(chatId, { updatedAt: Date.now() })
  })
  return id
}

export async function updateMessage(id: string, changes: Partial<Message>) {
  await db.messages.update(id, changes)
}

export async function deleteMessage(id: string) {
  await db.messages.delete(id)
}

export async function reorderMessages(ids: string[]) {
  await db.transaction('rw', db.messages, async () => {
    await Promise.all(ids.map((id, order) => db.messages.update(id, { order })))
  })
}

/** Replace every message of a chat with a snapshot (used by undo / redo). */
export async function restoreMessages(chatId: string, snapshot: Message[]) {
  await db.transaction('rw', db.messages, async () => {
    await db.messages.where({ chatId }).delete()
    await db.messages.bulkAdd(snapshot)
  })
}
