import { useCallback, useRef, useState } from 'react'
import type { Message } from '../../db/schema'
import { chatMessages, restoreMessages } from '../../db/messages'

const LIMIT = 60

/**
 * Undo / redo for one chat's messages. Wrap every change in `commit(fn)`: a snapshot
 * of the messages is taken first, so undo simply restores it.
 */
export function useHistory(chatId: string) {
  const undoStack = useRef<Message[][]>([])
  const redoStack = useRef<Message[][]>([])
  const [, bump] = useState(0)
  const refresh = () => bump((n) => n + 1)

  const commit = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T> => {
      undoStack.current.push(await chatMessages(chatId))
      if (undoStack.current.length > LIMIT) undoStack.current.shift()
      redoStack.current = []
      refresh()
      return fn()
    },
    [chatId],
  )

  const step = async (from: typeof undoStack, to: typeof undoStack) => {
    const snap = from.current.pop()
    if (!snap) return
    to.current.push(await chatMessages(chatId))
    await restoreMessages(chatId, snap)
    refresh()
  }

  return {
    commit,
    undo: () => step(undoStack, redoStack),
    redo: () => step(redoStack, undoStack),
    canUndo: undoStack.current.length > 0,
    canRedo: redoStack.current.length > 0,
  }
}
