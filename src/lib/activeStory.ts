import { useEffect, useSyncExternalStore } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Project } from '../db/schema'

/** The story every app shows. Switching it switches the content of all apps. */
const KEY = 'story.active'
const listeners = new Set<() => void>()

const read = () => localStorage.getItem(KEY) ?? localStorage.getItem('ig.story') ?? ''
export function setActiveStory(id: string) {
  if (id === read()) return
  localStorage.setItem(KEY, id)
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  const onStorage = (e: StorageEvent) => e.key === KEY && l()
  addEventListener('storage', onStorage)
  return () => { listeners.delete(l); removeEventListener('storage', onStorage) }
}

/** Active story id (falls back to the most recent story when the saved one is gone). */
export function useActiveStory() {
  const stories = useLiveQuery(() => db.projects.orderBy('updatedAt').reverse().toArray())
  const saved = useSyncExternalStore(subscribe, read)
  const valid = stories?.some((s) => s.id === saved)
  const storyId = valid ? saved : stories?.[0]?.id ?? ''
  useEffect(() => {
    if (stories && !valid && storyId) setActiveStory(storyId)
  }, [stories, valid, storyId])
  const story: Project | undefined = stories?.find((s) => s.id === storyId)
  return { stories, storyId, story, setStoryId: setActiveStory }
}
