import { useCallback, useEffect, useState } from 'react'
import { askPersist, checkHealth, clearBatch, deleteUnused, removeMissing, shrinkImages, type Health } from '../../lib/health'
import { useCloud } from '../../lib/cloud'
import { formatBytes } from '../../lib/files'
import { Note, Page, Row, Section, Toast } from '../../ui/ios'

type Level = 'ok' | 'tip' | 'warn'
const DOT: Record<Level, string> = { ok: '#34c759', tip: '#ff9f0a', warn: '#ff3b30' }

function Finding({ level, title, children, action, onAction, busy }: { level: Level; title: string; children: React.ReactNode; action?: string; onAction?: () => void; busy?: boolean }) {
  return (
    <div className="px-4 py-3">
      <div className="flex items-start gap-3">
        <span className="mt-[7px] h-[9px] w-[9px] shrink-0 rounded-full" style={{ background: DOT[level] }} />
        <div className="min-w-0 flex-1">
          <div className="text-[16px] font-semibold">{title}</div>
          <div className="mt-[2px] text-[14px] leading-snug text-black/55">{children}</div>
          {action && (
            <button type="button" onClick={onAction} disabled={busy} className="mt-2 rounded-full bg-[var(--ui-ink)] px-3.5 py-1.5 text-[14px] font-semibold text-[var(--ui-on-ink)] disabled:opacity-50">{action}</button>
          )}
        </div>
      </div>
    </div>
  )
}

const ago = (t?: number) => {
  if (!t) return undefined
  const d = Math.floor((Date.now() - t) / 86_400_000)
  return d === 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`
}

export default function HealthSettings() {
  const [h, setH] = useState<Health>()
  const [busy, setBusy] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const cloud = useCloud()
  const load = useCallback(() => { checkHealth().then(setH) }, [])
  useEffect(load, [load])
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2800) }
  const run = async (key: string, f: () => Promise<string>) => {
    setBusy(key)
    try { flash(await f()) } catch (e) { flash(e instanceof Error ? e.message : String(e)) } finally { setBusy(''); load() }
  }

  if (!h) return <Page app="settings" title="Data Health" back="/settings" backLabel="Settings"><p className="px-6 text-[15px] text-black/50">Checking…</p></Page>

  const backedUp = cloud.config?.lastSyncAt ?? h.lastBackupAt
  const backupAge = backedUp ? (Date.now() - backedUp) / 86_400_000 : Infinity
  const issues = [h.unused.count > 0, h.big.count > 0, h.missing.length > 0, h.fonts.heavy, !h.storage.persisted, backupAge > 7].filter(Boolean).length
  const maxStory = h.stories[0]?.bytes || 1

  return (
    <Page app="settings" title="Data Health" back="/settings" backLabel="Settings">
      <Note>
        {issues === 0 ? 'Everything looks healthy.' : `${issues} thing${issues > 1 ? 's' : ''} to look at.`} This checks what takes space on this device and what can make
        the app slow or keep images from saving. Nothing is changed until you tap a button.
      </Note>

      <Section header="Checks">
        {backupAge > 7
          ? <Finding level="warn" title="Not backed up recently">{backedUp ? `Last backup was ${ago(backedUp)}.` : 'This device has never been backed up.'} Turn on Cloud Backup so it happens on its own.</Finding>
          : <Finding level="ok" title="Backed up">{cloud.config ? `Cloud Backup to ${cloud.config.repo}, last ${ago(backedUp)}.` : `Last backup ${ago(backedUp)}.`}</Finding>}

        {h.storage.persisted
          ? <Finding level="ok" title="Storage is protected">The browser will not clear this app’s data to free space.</Finding>
          : <Finding level="warn" title="Storage is not protected" action="Ask to protect" busy={!!busy}
              onAction={() => run('persist', async () => ((await askPersist()) ? 'Storage is now protected' : 'Not granted. Add the app to your Home Screen (Share → Add to Home Screen) and open it from there.'))}>
              iOS may delete the data of websites you have not opened for a while. Adding two be told’ to the Home Screen helps.
            </Finding>}

        {h.unused.count > 0
          ? <Finding level="tip" title={`${h.unused.count} unused image${h.unused.count > 1 ? 's' : ''} · ${formatBytes(h.unused.bytes)}`} action={busy === 'unused' ? 'Deleting…' : 'Delete them'} busy={!!busy}
              onAction={() => { if (confirm(`Delete ${h.unused.count} images that no story, chat, post or setting uses?`)) run('unused', async () => { await deleteUnused(h.unused.ids); return `Freed ${formatBytes(h.unused.bytes)}` }) }}>
              Left over from deleted messages, posts or replaced photos. Nothing shows them.
            </Finding>
          : <Finding level="ok" title="No unused images">Every saved image is still used somewhere.</Finding>}

        {h.big.count > 0
          ? <Finding level="tip" title={`${h.big.count} very large image${h.big.count > 1 ? 's' : ''} · ${formatBytes(h.big.bytes)}`} action={busy === 'big' ? 'Shrinking…' : 'Shrink to 1600 px'} busy={!!busy}
              onAction={() => run('big', async () => `Saved ${formatBytes(await shrinkImages(h.big.ids))}`)}>
              Bigger than an iPhone screen needs. They make chats slower and saved images heavier. Shrinking keeps them sharp on screen.
            </Finding>
          : <Finding level="ok" title="Image sizes are fine">No image is heavier than it needs to be.</Finding>}

        {h.missing.length > 0
          ? <Finding level="warn" title={`${h.missing.length} missing photo${h.missing.length > 1 ? 's' : ''}`} action={busy === 'missing' ? 'Fixing…' : 'Remove the empty spots'} busy={!!busy}
              onAction={() => run('missing', async () => { await removeMissing(h.missing); return 'Removed links to missing photos' })}>
              Some messages or posts point to photos that are no longer saved (they show as empty boxes), usually from an incomplete restore.
            </Finding>
          : <Finding level="ok" title="No missing photos">Every message and post finds its photos.</Finding>}

        {h.fonts.heavy
          ? <Finding level="tip" title={`Custom fonts are heavy · ${formatBytes(h.fonts.bytes)}`}>
              {h.fonts.count} font files are packed into every saved image. Keep only the weights you use (Settings → Fonts) if saving gets slow.
            </Finding>
          : <Finding level="ok" title="Fonts are light">{h.fonts.count ? `${h.fonts.count} custom font files, ${formatBytes(h.fonts.bytes)}.` : 'No custom fonts.'}</Finding>}
      </Section>

      <Section header="Space by story" footer={`Images: ${h.images} (${formatBytes(h.imagesBytes)}). Used on this device in total: ${formatBytes(h.storage.usage)}.`}>
        {h.stories.length === 0 && <Row label="No stories yet" />}
        {h.stories.map((s) => (
          <div key={s.id} className="px-4 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-[16px] font-medium">{s.title}</span>
              <span className="shrink-0 text-[15px] text-black/50">{formatBytes(s.bytes)}</span>
            </div>
            <div className="mt-1.5 h-[6px] overflow-hidden rounded-full bg-black/[0.07]"><div className="h-full rounded-full bg-[var(--ui-ink)]" style={{ width: `${Math.max(2, (s.bytes / maxStory) * 100)}%` }} /></div>
            <div className="mt-1 text-[13px] text-black/45">{s.images} images · {s.chats} chats · {s.messages} messages</div>
          </div>
        ))}
      </Section>

      {h.batch.count > 0 && (
        <Section footer="Finished images waiting in Batch Export. Clear them once you have saved them.">
          <Row label="Batch Export queue" detail={`${h.batch.count} · ${formatBytes(h.batch.bytes)}`} />
          <Row label={busy === 'batch' ? 'Clearing…' : 'Clear the queue'} tone="danger" disabled={!!busy}
            onClick={() => { if (confirm('Remove every image waiting in Batch Export?')) run('batch', async () => { await clearBatch(); return 'Batch Export queue cleared' }) }} />
        </Section>
      )}

      <Section>
        <Row label="Check Again" tone="action" onClick={load} disabled={!!busy} />
      </Section>
      <Toast message={toast} />
    </Page>
  )
}
