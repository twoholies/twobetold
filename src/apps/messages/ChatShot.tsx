import { asApp } from '../../lib/appIdentity'
import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { chatMessages } from '../../db/messages'
import { useAssetUrl } from '../../lib/useAssetUrl'
import { MessageList } from './Bubbles'
import { DEVICES, PhoneFrame } from './PhoneScreen'
import { theme } from './theme'
import { igTheme } from '../instagram/theme'
import { DmFrame, DmList } from '../instagram/Dm'
import { usePeople } from '../instagram/common'
import { ttTheme } from '../tiktok/theme'
import { TtDmFrame, TtDmList } from '../tiktok/TtDm'
import { useTtPeople } from '../tiktok/common'

export const useChatSize = (chatId: string | undefined) => {
  const chat = useLiveQuery(() => (chatId ? db.chats.get(chatId) : undefined), [chatId])
  return chat ? DEVICES[chat.screen.device ?? 'pro'] : undefined
}

/** A chat (iMessage, Instagram or TikTok DM) as a finished phone screen, the same as its Preview Screen. */
export function ChatShot({ chatId }: { chatId: string }) {
  const chat = useLiveQuery(() => db.chats.get(chatId), [chatId])
  const messages = useLiveQuery(() => chatMessages(chatId), [chatId])
  const characters = useLiveQuery(async () => (chat ? await db.characters.where({ projectId: chat.projectId }).toArray() : undefined), [chat?.projectId])
  const chars = useMemo(() => new Map((characters ?? []).map((c) => [c.id, asApp(c, 'messages')])), [characters])
  const igPeople = usePeople(chat?.projectId)
  const ttPeople = useTtPeople(chat?.projectId)
  const wallpaperUrl = useAssetUrl(chat ? chars.get(chat.povCharacterId)?.chatWallpaperAssetId : undefined)
  if (!chat || !messages || !characters) return null
  const tt = chat.app === 'tiktok'
  if (chat.app === 'instagram' || tt) {
    const people = tt ? ttPeople : igPeople
    if (!people) return null
    const ctx = { t: tt ? ttTheme(chat.screen.darkMode) : igTheme(chat.screen.darkMode), chat, people }
    return tt ? <TtDmFrame ctx={ctx}><TtDmList messages={messages} ctx={ctx} /></TtDmFrame> : <DmFrame ctx={ctx}><DmList messages={messages} ctx={ctx} /></DmFrame>
  }
  const t = theme(chat.screen.darkMode, !!wallpaperUrl)
  return (
    <PhoneFrame chat={chat} chars={chars} t={t} wallpaperUrl={wallpaperUrl}>
      <MessageList messages={messages} ctx={{ t, povId: chat.povCharacterId, isGroup: chat.isGroup, chars }} />
    </PhoneFrame>
  )
}
