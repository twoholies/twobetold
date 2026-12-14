import type { Character, Chat } from '../../db/schema'

/** How a character appears in the POV's phone. */
export function contactName(c?: Character) {
  if (!c) return 'Unknown'
  return c.contactName.trim() || c.name.trim() || 'Unnamed'
}

export function chatTitle(chat: Chat, chars: Map<string, Character>) {
  if (chat.isGroup) {
    return chat.groupName?.trim() || chat.participantIds.map((id) => chars.get(id)?.name || contactName(chars.get(id))).join(', ')
  }
  return contactName(chars.get(chat.participantIds[0]))
}
