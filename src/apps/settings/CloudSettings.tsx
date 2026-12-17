import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { cloudSummary, connect, describeSummary, disconnect, localSummary, loses, restoreFromCloud, syncNow, updateConfig, useCloud, type Summary } from '../../lib/cloud'
import { Note, Page, Row, Section, Toast, Toggle } from '../../ui/ios'
import { ActionSheet } from '../../ui/sheets'

const when = (t?: number) => (t ? new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Never')
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e))

function Input({ label, value, onChange, placeholder, secret }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; secret?: boolean }) {
  return (
    <label className="flex min-h-[50px] items-center gap-3 px-4">
      <span className="w-[92px] shrink-0 text-[17px]">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type={secret ? 'password' : 'text'}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        className="min-w-0 flex-1 bg-transparent py-3 text-[16px] outline-none placeholder:text-black/25"
      />
    </label>
  )
}

/** Upload (arrow up) / download (arrow down) icon. */
const Up = (up: boolean) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={up ? 'M12 15V3M7 8l5-5 5 5' : 'M12 3v12M7 10l5 5 5-5'} /><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
  </svg>
)

function Compare({ remote, local }: { remote: Summary; local?: Summary }) {
  const line = (label: string, s: Summary | undefined, warn: boolean) => (
    <div className="flex gap-3 px-4 py-2.5 text-[14px]">
      <span className="w-[88px] shrink-0 font-semibold">{label}</span>
      <span className={warn ? 'font-medium text-[#ff3b30]' : 'text-black/60'}>{s ? describeSummary(s) : '…'}</span>
    </div>
  )
  return <>{line('In the cloud', remote, !!local && loses(remote, local))}{line('This device', local, !!local && loses(local, remote))}</>
}

const A = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noreferrer" className="font-medium text-black underline">{children}</a>
)

export default function CloudSettings() {
  const { state, config } = useCloud()
  const [repo, setRepo] = useState(config?.repo ?? '')
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [choice, setChoice] = useState<null | { by: string; at: number; remote?: Summary; local: Summary }>(null)
  const local = useLiveQuery(localSummary)
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 3200) }
  const working = busy || state.phase === 'syncing' || state.phase === 'restoring'

  const run = async (f: () => Promise<unknown>, done?: string) => {
    setBusy(true)
    try { await f(); if (done) flash(done) } catch (e) { flash(msg(e)) } finally { setBusy(false) }
  }
  const backUp = (force = false) => run(() => syncNow({ force }), 'Backed up to GitHub')
  const restore = () => run(async () => {
    const r = await restoreFromCloud()
    flash(`Restored the backup from ${r.by} (${r.assets} images)`)
  })
  const askRestore = async () => {
    const [remote, here] = await Promise.all([cloudSummary().catch(() => undefined), localSummary()])
    const lines = remote ? `\n\nIn the cloud: ${describeSummary(remote)}\nOn this device: ${describeSummary(here)}${loses(remote, here) ? '\n\n⚠️ This device has more. Restoring would replace it with less.' : ''}` : ''
    if (confirm(`Restore from the cloud backup?\n\nEverything on this device will be replaced by the backup.${lines}`)) restore()
  }
  const onConnect = () => run(async () => {
    const r = await connect(token, repo)
    setToken('')
    if (r.hasBackup) setChoice({ by: r.by, at: r.at, remote: r.remote, local: await localSummary() })
    else { await syncNow({ force: true }); flash('Connected. Your first backup is done.') }
  })

  if (!config) {
    return (
      <Page app="settings" title="Cloud Backup" back="/settings" backLabel="Settings">
        <Note>
          Backs up your stories, images and fonts to a <b>private GitHub repository</b>, automatically a few seconds after each change.
          On a new phone, connect the same repository and restore — everything comes back.
        </Note>
        <Section header="1. Make a private repository">
          <p className="px-4 py-3 text-[15px] leading-snug text-black/70">
            Open <A href="https://github.com/new">github.com/new</A>, name it e.g. <b>twobetold-backup</b>, choose <b>Private</b>, and create it.
          </p>
        </Section>
        <Section header="2. Make a token for it">
          <p className="px-4 py-3 text-[15px] leading-snug text-black/70">
            Open <A href="https://github.com/settings/personal-access-tokens/new">GitHub → new fine-grained token</A>.
            Expiration: as long as you like. Repository access: <b>Only select repositories</b> → your backup repository.
            Permissions → Repository → <b>Contents: Read and write</b>. Generate it and copy the token.
          </p>
        </Section>
        <Section header="3. Connect" footer="The token is kept only on this device and is sent only to GitHub. Use it for this repository alone.">
          <Input label="Repository" value={repo} onChange={setRepo} placeholder="yourname/twobetold-backup" />
          <Input label="Token" value={token} onChange={setToken} placeholder="github_pat_…" secret />
          <Row label={busy ? 'Connecting…' : 'Connect'} tone="action" onClick={onConnect} disabled={busy || !repo.trim() || !token.trim()} />
        </Section>
        <Toast message={toast} />
      </Page>
    )
  }

  const status = state.phase === 'syncing' ? state.progress ?? 'Backing up…'
    : state.phase === 'restoring' ? state.progress ?? 'Restoring…'
    : state.phase === 'error' ? 'Last backup failed'
    : state.phase === 'conflict' ? 'Waiting for you'
    : 'Up to date'
  return (
    <Page app="settings" title="Cloud Backup" back="/settings" backLabel="Settings">
      {state.phase === 'conflict' && (
        <Section header="Changed on another device" footer="Pick one. Automatic backup waits until you do.">
          <p className="px-4 py-3 text-[15px] leading-snug text-black/70">{state.detail} To keep both safe, nothing was overwritten.</p>
          {state.remote && <Compare remote={state.remote} local={local} />}
          <Row label="Use the cloud backup here" icon={Up(false)} tone="action" onClick={askRestore} disabled={working} />
          <Row label="Overwrite cloud with this device" tone="danger" onClick={() => { if (confirm('Replace the cloud backup with what is on this device?')) backUp(true) }} disabled={working} />
        </Section>
      )}
      {state.phase === 'error' && <Note>{state.detail}</Note>}
      <Section header="GitHub" footer={<>Backups go to <A href={`https://github.com/${config.repo}`}>{config.repo}</A>. Each one is a commit, so older versions stay in the repository’s history.</>}>
        <Row label="Status" detail={status} />
        <Row label="Last backup" detail={when(config.lastSyncAt)} />
        <Row label="This device" detail={config.device} onClick={() => { const v = prompt('Name of this device (shown in the backup)', config.device)?.trim(); if (v) updateConfig({ device: v }) }} chevron />
        <Row label="Automatic Backup" right={<Toggle checked={config.auto} onChange={(v) => updateConfig({ auto: v })} />} />
      </Section>
      <Section>
        <Row label={state.phase === 'syncing' ? 'Backing up…' : 'Back Up Now'} icon={Up(true)} tone="action" onClick={() => backUp()} disabled={working || state.phase === 'conflict'} />
        <Row label={state.phase === 'restoring' ? 'Restoring…' : 'Restore from Cloud'} icon={Up(false)} tone="action" onClick={askRestore} disabled={working} />
      </Section>
      <Section footer="Disconnecting keeps both this device’s data and the backup on GitHub. Delete the token on GitHub if you no longer use it.">
        <Row label="Disconnect" tone="danger" onClick={() => { if (confirm('Disconnect Cloud Backup on this device?')) disconnect() }} disabled={working} />
      </Section>
      <ActionSheet
        open={!!choice}
        onClose={() => setChoice(null)}
        title={choice ? (
          <span className="block text-left">
            This repository already has a backup from {choice.by}{choice.at ? ` (${when(choice.at)})` : ''}.
            {choice.remote && <><br /><b>In the cloud:</b> {describeSummary(choice.remote)}</>}
            <br /><b>On this device:</b> {describeSummary(choice.local)}
            {choice.remote && loses(choice.remote, choice.local) && <><br /><b className="text-[#ff3b30]">This device has more. Restoring would replace it with less.</b></>}
          </span>
        ) : undefined}
        actions={choice ? [
          { label: 'Restore it to this device', tone: choice.remote && loses(choice.remote, choice.local) ? 'danger' : 'default', onClick: () => { setChoice(null); restore() } },
          { label: 'Replace it with this device', tone: choice.remote && !loses(choice.local, choice.remote) ? 'default' : 'danger', onClick: () => { setChoice(null); backUp(true) } },
        ] : []}
      />
      <Toast message={toast} />
    </Page>
  )
}
