import JSZip from 'jszip'
import { db, DATA_TABLES, setMeta, type Asset } from './schema'

const FORMAT = 1
const EXT: Record<string, string> = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif' }

type Manifest = {
  app: 'twobetold'
  format: number
  exportedAt: number
  tables: Record<string, unknown[]>
  assets: Omit<Asset, 'blob'>[]
  assetFiles: Record<string, string>
}

export async function exportBackup(): Promise<{ blob: Blob; filename: string }> {
  const zip = new JSZip()
  const tables: Record<string, unknown[]> = {}
  for (const name of DATA_TABLES) {
    // lastBackupAt is about this device, not the data
    const rows = await db.table(name).toArray()
    tables[name] = name === 'meta' ? rows.filter((r) => r.key !== 'lastBackupAt') : rows
  }
  const assets = await db.assets.toArray()
  const assetFiles: Record<string, string> = {}
  for (const { blob, ...rest } of assets) {
    const file = `assets/${rest.id}.${EXT[rest.mime] ?? 'bin'}`
    assetFiles[rest.id] = file
    zip.file(file, blob)
  }
  const manifest: Manifest = {
    app: 'twobetold',
    format: FORMAT,
    exportedAt: Date.now(),
    tables,
    assets: assets.map(({ blob: _blob, ...rest }) => rest),
    assetFiles,
  }
  zip.file('data.json', JSON.stringify(manifest))
  const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/zip' })
  const d = new Date()
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return { blob, filename: `twobetold-backup-${stamp}.zip` }
}

export async function markBackedUp() {
  await setMeta('lastBackupAt', Date.now())
}

export async function readBackup(file: Blob) {
  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(file)
  } catch {
    throw new Error('This file is not a two be told\' backup (.zip).')
  }
  const raw = await zip.file('data.json')?.async('string')
  if (!raw) throw new Error('Backup is missing data.json.')
  const manifest = JSON.parse(raw) as Manifest
  if (manifest.app !== 'twobetold') throw new Error('This file is not a two be told\' backup.')
  if (manifest.format > FORMAT) throw new Error('This backup was made by a newer version of the app.')
  return { zip, manifest }
}

/** Replaces ALL current data with the backup's contents. */
export async function restoreBackup(file: Blob) {
  const { zip, manifest } = await readBackup(file)
  const assets: Asset[] = []
  for (const meta of manifest.assets) {
    const path = manifest.assetFiles[meta.id]
    const data = path ? await zip.file(path)?.async('blob') : undefined
    if (data) assets.push({ ...meta, blob: new Blob([data], { type: meta.mime }) })
  }
  // Restored data is, by definition, backed up as of the backup's date (or later).
  const prev = (await db.meta.get('lastBackupAt'))?.value as number | undefined
  const lastBackupAt = Math.max(prev ?? 0, manifest.exportedAt)
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
    for (const name of DATA_TABLES) {
      const rows = manifest.tables[name]
      if (rows?.length) await db.table(name).bulkPut(rows)
    }
    if (assets.length) await db.assets.bulkPut(assets)
    await db.meta.put({ key: 'lastBackupAt', value: lastBackupAt })
  })
  return { assets: assets.length, exportedAt: manifest.exportedAt }
}

export async function eraseAll() {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
  })
}
