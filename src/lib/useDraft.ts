import { useEffect, useRef, useState } from 'react'

/**
 * Local state for a text field that saves to the database after a short pause
 * (and on unmount), so typing never fights live-query re-renders.
 */
export function useDraft(value: string, save: (v: string) => void, delay = 400) {
  const [draft, setDraft] = useState(value)
  const pending = useRef<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const saveRef = useRef(save)
  saveRef.current = save

  useEffect(() => {
    if (pending.current === null) setDraft(value)
  }, [value])

  const flush = () => {
    clearTimeout(timer.current)
    if (pending.current !== null) {
      saveRef.current(pending.current)
      pending.current = null
    }
  }
  useEffect(() => flush, [])

  const set = (v: string) => {
    setDraft(v)
    pending.current = v
    clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, delay)
  }
  return [draft, set, flush] as const
}
