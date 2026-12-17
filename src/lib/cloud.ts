import { useSyncExternalStore } from 'react'
import { applyBackup, checkManifest, collectBackup, type Manifest } from '../db/backup'
import { db } from '../db/schema'

/**
 * Cloud Backup to a private GitHub repository.
 *
 * The repo holds data.json (the same manifest as a .zip backup) plus every image under assets/ and every font
 * under fonts/. Images never change once saved (a new picture gets a new id), so each sync uploads only the new
 * ones, deletes the removed ones and writes data.json, all in one commit. Another device signs in with the same
 * repo and token and restores from it.
 */

const API = 'https://api.github.com'
const KEY = 'cloud.github'
const DIRTY = 'cloud.dirty'

export type CloudConfig = {
  token: string
  repo: string // owner/name
  auto: boolean
  device: string
  lastCommit?: string // head commit after this device's last sync or restore
  lastSyncAt?: number
  lastHash?: string // data.json fingerprint of the last sync (skip empty commits)
}
export type CloudState = { phase: 'idle' | 'syncing' | 'restoring' | 'error' | 'conflict'; detail?: string; progress?: string; remote?: Summary }
/** What a backup (or this device) holds, to compare before replacing one with the other. */
export type Summary = { stories: number; chats: number; messages: number; images: number }

export const summarize = (m: Pick<Manifest, 'tables' | 'assets'>): Summary => ({
  stories: m.tables.projects?.length ?? 0,
  chats: m.tables.chats?.length ?? 0,
  messages: m.tables.messages?.length ?? 0,
  images: m.assets?.length ?? 0,
})
export async function localSummary(): Promise<Summary> {
  return { stories: await db.projects.count(), chats: await db.chats.count(), messages: await db.messages.count(), images: await db.assets.count() }
}
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
export const describeSummary = (s: Summary) => `${plural(s.stories, 'story', 'stories')}, ${plural(s.chats, 'chat')}, ${plural(s.messages, 'message')}, ${plural(s.images, 'image')}`
/** Replacing `from` with `to` would lose things (fewer stories or images). */
export const loses = (to: Summary, from: Summary) => to.stories < from.stories || to.images < from.images || to.messages < from.messages

export class ConflictError extends Error {
  constructor(public by: string, public at: number, public remote?: Summary) {
    super(`The cloud backup was changed by ${by} since this device last synced.`)
  }
}

/* ---------- config and status ---------- */

export const loadConfig = (): CloudConfig | null => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') } catch { return null }
}
const saveConfig = (c: CloudConfig | null) => {
  if (c) localStorage.setItem(KEY, JSON.stringify(c))
  else localStorage.removeItem(KEY)
  emit()
}
export const updateConfig = (patch: Partial<CloudConfig>) => {
  const c = loadConfig()
  if (c) saveConfig({ ...c, ...patch })
}

let state: CloudState = { phase: 'idle' }
const listeners = new Set<() => void>()
let snapshot = { state, config: loadConfig() }
function emit() {
  snapshot = { state, config: loadConfig() }
  listeners.forEach((f) => f())
}
const setState = (s: CloudState) => { state = s; emit() }
export const useCloud = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, () => snapshot)

export function defaultDeviceName() {
  const ua = navigator.userAgent
  const kind = /iPad/.test(ua) ? 'iPad' : /iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : 'Computer'
  return `${kind} ${Math.random().toString(36).slice(2, 6).toUpperCase()}`
}

/* ---------- GitHub API ---------- */

async function gh<T>(c: Pick<CloudConfig, 'token'>, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${c.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string }
    const err = new Error(explain(res.status, body.message)) as Error & { status: number }
    err.status = res.status
    throw err
  }
  return res.status === 204 ? (undefined as T) : res.json()
}
function explain(status: number, msg?: string) {
  if (status === 401) return 'GitHub did not accept the token (it may be wrong or expired).'
  if (status === 403 && /rate limit/i.test(msg ?? '')) return 'GitHub rate limit reached. Try again in an hour.'
  if (status === 403) return 'The token is not allowed to change this repository. Give it “Contents: Read and write” access to it.'
  if (status === 404) return 'Repository not found. Check the name, and that the token has access to it.'
  return `GitHub error ${status}${msg ? `: ${msg}` : ''}`
}

type Tree = { path: string; sha: string; type: string; mode: string }[]
type Repo = { private: boolean; default_branch: string; full_name: string }

/** The repo's branch head, its files, and the last backup's device / time (null head: empty repo). */
async function remoteState(c: CloudConfig) {
  const repo = await gh<Repo>(c, `/repos/${c.repo}`)
  const branch = repo.default_branch
  let head: string | null = null
  try {
    head = (await gh<{ object: { sha: string } }>(c, `/repos/${c.repo}/git/ref/heads/${branch}`)).object.sha
  } catch (e) {
    if ((e as { status?: number }).status !== 404 && (e as { status?: number }).status !== 409) throw e
  }
  if (!head) return { repo, branch, head, files: new Map<string, string>(), message: '', treeSha: '' }
  const commit = await gh<{ tree: { sha: string }; message: string }>(c, `/repos/${c.repo}/git/commits/${head}`)
  const tree = await gh<{ tree: Tree; truncated: boolean }>(c, `/repos/${c.repo}/git/trees/${commit.tree.sha}?recursive=1`)
  const files = new Map(tree.tree.filter((t) => t.type === 'blob').map((t) => [t.path, t.sha]))
  return { repo, branch, head, files, message: commit.message, treeSha: commit.tree.sha }
}
const byLine = (message: string) => {
  const m = /^Backup from (.+?) · (\d+)$/m.exec(message)
  return m ? { by: m[1], at: Number(m[2]) } : { by: 'another device', at: 0 }
}

/** Reads the backup's data.json (small: images are separate files) and counts what it holds. */
async function remoteSummary(c: CloudConfig, files: Map<string, string>) {
  const sha = files.get('data.json')
  if (!sha) return undefined
  try {
    const b = await gh<{ content: string }>(c, `/repos/${c.repo}/git/blobs/${sha}`)
    return summarize(JSON.parse(await fromBase64(b.content).text()) as Manifest)
  } catch {
    return undefined
  }
}

const toBase64 = (blob: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader()
  r.onload = () => res(String(r.result).split(',')[1] ?? '')
  r.onerror = () => rej(r.error)
  r.readAsDataURL(blob)
})
const fromBase64 = (b64: string, type = '') => {
  const bin = atob(b64.replace(/\n/g, ''))
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type })
}
const utf8ToBase64 = (s: string) => toBase64(new Blob([s]))

/** Simple fingerprint (cyrb53) of data.json without its timestamp. */
function hash(s: string) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

async function pool<T>(items: T[], n: number, f: (x: T, i: number) => Promise<void>) {
  let next = 0
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const i = next++; await f(items[i], i) }
  }))
}

/* ---------- connect / sync / restore ---------- */

/** Checks the token and repo. Returns whether the repo already holds a backup, and from whom. */
export async function connect(token: string, repo: string) {
  const c: CloudConfig = { token: token.trim(), repo: repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$|\/$/g, ''), auto: true, device: loadConfig()?.device ?? defaultDeviceName() }
  if (!/^[\w.-]+\/[\w.-]+$/.test(c.repo)) throw new Error('Write the repository as owner/name, e.g. twoholies/twobetold-backup.')
  const r = await remoteState(c)
  if (!r.repo.private) throw new Error('This repository is public: anyone could see your stories. Make it private on GitHub (Settings → Danger Zone → Change visibility), then connect again.')
  saveConfig(c)
  return { hasBackup: r.files.has('data.json'), ...byLine(r.message), remote: await remoteSummary(c, r.files) }
}

/** What the cloud backup holds now. */
export async function cloudSummary() {
  const c = loadConfig()
  if (!c) return undefined
  return remoteSummary(c, (await remoteState(c)).files)
}

export function disconnect() {
  saveConfig(null)
  localStorage.removeItem(DIRTY)
  setState({ phase: 'idle' })
}

let running: Promise<unknown> | null = null

/** Uploads this device's data. force: overwrite the cloud even if another device changed it. */
export async function syncNow({ force = false } = {}) {
  if (running) return running
  const c = loadConfig()
  if (!c) return
  const job = (async () => {
    setState({ phase: 'syncing' })
    try {
      localStorage.removeItem(DIRTY) // changes made while uploading mark it dirty again
      let r = await remoteState(c)
      if (r.head && c.lastCommit !== r.head && !force) {
        const { by, at } = byLine(r.message)
        if (by !== c.device) throw new ConflictError(by, at, await remoteSummary(c, r.files))
      }
      if (!r.head) {
        // the Git Data API needs at least one commit
        await gh(c, `/repos/${c.repo}/contents/README.md`, { method: 'PUT', body: JSON.stringify({ message: 'Start two be told\' backup', content: await utf8ToBase64('Backup of the two be told\' app. Restore it from the app: Settings → Cloud Backup.\n') }) })
        r = await remoteState(c)
      }
      const { manifest, files } = await collectBackup()
      const t = manifest.tables
      if (r.files.has('data.json') && !force && !(t.projects?.length || t.chats?.length || t.characters?.length)) {
        // e.g. right after Erase All Data: never replace a backup with nothing
        setState({ phase: 'idle', detail: 'This device has no stories, so the cloud backup was left as it is.' })
        return
      }
      const json = JSON.stringify(manifest)
      const fingerprint = hash(JSON.stringify({ ...manifest, exportedAt: 0 }))
      const add = [...files].filter(([path]) => !r.files.has(path))
      const remove = [...r.files.keys()].filter((p) => /^(assets|fonts)\//.test(p) && !files.has(p))
      if (!add.length && !remove.length && fingerprint === c.lastHash && r.files.has('data.json')) {
        updateConfig({ lastCommit: r.head!, lastSyncAt: Date.now() })
        await db.meta.put({ key: 'lastBackupAt', value: Date.now() })
        setState({ phase: 'idle' })
        return
      }
      const entries: { path: string; mode: string; type: string; sha: string | null }[] = []
      let done = 0
      await pool(add, 4, async ([path, blob]) => {
        const { sha } = await gh<{ sha: string }>(c, `/repos/${c.repo}/git/blobs`, { method: 'POST', body: JSON.stringify({ content: await toBase64(blob), encoding: 'base64' }) })
        entries.push({ path, mode: '100644', type: 'blob', sha })
        setState({ phase: 'syncing', progress: `Uploading images ${++done}/${add.length}` })
      })
      const data = await gh<{ sha: string }>(c, `/repos/${c.repo}/git/blobs`, { method: 'POST', body: JSON.stringify({ content: await utf8ToBase64(json), encoding: 'base64' }) })
      entries.push({ path: 'data.json', mode: '100644', type: 'blob', sha: data.sha })
      for (const path of remove) entries.push({ path, mode: '100644', type: 'blob', sha: null })
      const tree = await gh<{ sha: string }>(c, `/repos/${c.repo}/git/trees`, { method: 'POST', body: JSON.stringify({ base_tree: r.treeSha, tree: entries }) })
      const now = Date.now()
      const commit = await gh<{ sha: string }>(c, `/repos/${c.repo}/git/commits`, { method: 'POST', body: JSON.stringify({ message: `Backup from ${c.device} · ${now}`, tree: tree.sha, parents: [r.head] }) })
      await gh(c, `/repos/${c.repo}/git/refs/heads/${r.branch}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha, force: false }) })
      updateConfig({ lastCommit: commit.sha, lastSyncAt: now, lastHash: fingerprint })
      await db.meta.put({ key: 'lastBackupAt', value: now })
      setState({ phase: 'idle' })
    } catch (e) {
      localStorage.setItem(DIRTY, '1')
      if (e instanceof ConflictError) setState({ phase: 'conflict', detail: e.message, remote: e.remote })
      else setState({ phase: 'error', detail: e instanceof Error ? e.message : String(e) })
      throw e
    }
  })()
  running = job.finally(() => { running = null })
  return running
}

/** Replaces everything on this device with the cloud backup. */
export async function restoreFromCloud() {
  const c = loadConfig()
  if (!c) throw new Error('Not connected.')
  setState({ phase: 'restoring', progress: 'Reading backup…' })
  try {
    const r = await remoteState(c)
    const blob = async (path: string) => {
      const sha = r.files.get(path)
      if (!sha) return undefined
      const b = await gh<{ content: string }>(c, `/repos/${c.repo}/git/blobs/${sha}`)
      return fromBase64(b.content)
    }
    const dataBlob = await blob('data.json')
    if (!dataBlob) throw new Error('There is no backup in this repository yet.')
    const manifest = checkManifest(JSON.parse(await dataBlob.text()) as Manifest)
    // download all files first (in parallel), then replace the data in one go
    const paths = [...Object.values(manifest.assetFiles), ...(manifest.fonts ?? []).map((f) => f.file)]
    const got = new Map<string, Blob>()
    let done = 0
    await pool(paths, 6, async (p) => {
      const b = await blob(p)
      if (b) got.set(p, b)
      setState({ phase: 'restoring', progress: `Downloading images ${++done}/${paths.length}` })
    })
    const result = await applyBackup(manifest, async (p) => got.get(p))
    updateConfig({ lastCommit: r.head ?? undefined, lastSyncAt: Date.now(), lastHash: hash(JSON.stringify({ ...manifest, exportedAt: 0 })) })
    localStorage.removeItem(DIRTY)
    setState({ phase: 'idle' })
    return { ...result, ...byLine(r.message) }
  } catch (e) {
    setState({ phase: 'error', detail: e instanceof Error ? e.message : String(e) })
    throw e
  }
}

/* ---------- automatic backup ---------- */

let timer: ReturnType<typeof setTimeout> | undefined
const AUTO_DELAY = 15_000

function schedule(delay = AUTO_DELAY) {
  const c = loadConfig()
  if (!c?.auto || state.phase === 'conflict' || state.phase === 'restoring') return
  clearTimeout(timer)
  timer = setTimeout(() => { if (navigator.onLine) syncNow().catch(() => undefined) }, delay)
}

/** Called for every change to the data (see db middleware in startCloudBackup). */
export function markDirty() {
  if (!loadConfig()) return
  localStorage.setItem(DIRTY, '1')
  schedule()
}

let started = false
/** Watches the database for changes and backs up shortly after each burst of edits. */
export function startCloudBackup() {
  if (started) return
  started = true
  const SKIP = new Set(['batch'])
  db.use({
    stack: 'dbcore',
    name: 'cloudDirty',
    create: (down) => ({
      ...down,
      table: (name) => {
        const t = down.table(name)
        if (SKIP.has(name)) return t
        return {
          ...t,
          mutate: async (req) => {
            const res = await t.mutate(req)
            // lastBackupAt is written by the backup itself
            const self = name === 'meta' && (req.type === 'put' || req.type === 'add') && req.values.every((v: { key?: string }) => v?.key === 'lastBackupAt')
            if (!self && !restoring()) markDirty()
            return res
          },
        }
      },
    }),
  })
  // leftover changes from last time (closed before the upload, offline…)
  if (localStorage.getItem(DIRTY)) schedule(3000)
  window.addEventListener('online', () => { if (localStorage.getItem(DIRTY)) schedule(2000) })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && localStorage.getItem(DIRTY)) schedule(0)
  })
}
const restoring = () => state.phase === 'restoring'
