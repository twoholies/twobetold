import { db } from '../db/schema'

/** Open the database and ask the browser to keep our data (not evict it under pressure). */
export async function initStorage() {
  await db.open()
  try {
    if (navigator.storage?.persisted && !(await navigator.storage.persisted())) {
      await navigator.storage.persist()
    }
  } catch {
    /* not supported — fine */
  }
}

export async function storageInfo() {
  const persisted = (await navigator.storage?.persisted?.().catch(() => false)) ?? false
  const est = (await navigator.storage?.estimate?.().catch(() => undefined)) ?? undefined
  return { persisted, usage: est?.usage ?? 0, quota: est?.quota ?? 0 }
}
