import { db, newId, type Chapter, type DialogueLine } from './schema'

// Existing chapters and lines share a virtual first dialogue until edited.
const first = { id: 'original', title: 'Dialogue 1' }
export const dialoguesOf = (chapter: Chapter) => chapter.dialogues?.length ? chapter.dialogues : [first]
export const dialogueOf = (line: DialogueLine) => line.dialogueId ?? first.id

type Change = 'create' | 'duplicate' | 'rename' | 'up' | 'down' | 'delete'

export function changeDialogue(chapterId: string, id: string, action: Change, title = '') {
  return db.transaction('rw', db.chapters, db.dialogue, async () => {
    const chapter = await db.chapters.get(chapterId)
    if (!chapter) return
    const groups = [...dialoguesOf(chapter)]
    const index = groups.findIndex(g => g.id === id)
    if (index < 0) return
    const lines = db.dialogue.where({ chapterId }).filter(l => dialogueOf(l) === id)
    let selected = id
    if (action === 'create' || action === 'duplicate' || action === 'rename') {
      title = title.trim()
      if (!title || groups.some(g => (action !== 'rename' || g.id !== id) && g.title.toLowerCase() === title.toLowerCase())) {
        throw new Error('Choose a different dialogue name.')
      }
      if (action === 'rename') groups[index] = { id, title }
      else {
        selected = newId()
        groups.push({ id: selected, title })
        if (action === 'duplicate') {
          const copies = (await lines.toArray()).map(l => ({ ...l, id: newId(), dialogueId: selected }))
          await db.dialogue.bulkAdd(copies)
        }
      }
    } else if (action === 'delete') {
      if (groups.length === 1) return
      await lines.delete()
      groups.splice(index, 1)
      selected = groups[Math.min(index, groups.length - 1)].id
    } else {
      const target = index + (action === 'up' ? -1 : 1)
      if (!groups[target]) return
      groups.splice(target, 0, ...groups.splice(index, 1))
    }
    await db.chapters.update(chapterId, { dialogues: groups, updatedAt: Date.now() })
    return selected
  })
}
