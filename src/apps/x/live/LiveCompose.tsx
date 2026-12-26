import { pickAvatar } from '../../../ui/AvatarCrop'
import { useEffect, useRef, useState } from 'react'
import { db, newId, type XDraft } from '../../../db/schema'
import { saveImage } from '../../../db/drafting'
import { postLive, updateLive } from '../../../db/xlive'
import { cleanHandle, createXAccount, defaultHandle, updateXProfile } from '../../../db/x'
import { pickFile, pickFiles } from '../../../lib/files'
import { useAsset } from '../../../lib/useAssetUrl'
import { VerificationChoice, XAvatar } from '../common'
import { X } from '../icons'
import { LiveQuote } from './LivePost'
import { SAFE_TOP, useLive } from './ctx'

/** Height the on-screen keyboard takes from the bottom (iOS visual viewport). */
export function useKeyboardInset() {
  const [inset, setInset] = useState(0)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const f = () => setInset(Math.max(0, window.innerHeight - vv.height - vv.offsetTop))
    f()
    vv.addEventListener('resize', f); vv.addEventListener('scroll', f)
    return () => { vv.removeEventListener('resize', f); vv.removeEventListener('scroll', f) }
  }, [])
  return inset
}

function Thumb({ id, onRemove }: { id: string; onRemove: () => void }) {
  const a = useAsset(id)
  return (
    <span className="relative block h-[150px] w-[116px] shrink-0 overflow-hidden rounded-[14px] bg-[#2a2a2a]">
      {a && <img src={a.url} alt="" className="h-full w-full object-contain" style={{ maxWidth: 'none' }} />}
      <button type="button" aria-label="Remove photo" onClick={onRemove} className="absolute right-[6px] top-[6px] flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ background: 'rgb(0 0 0 / 0.7)' }}><X.close c="#fff" s={14} /></button>
    </span>
  )
}

/** The two-button card iOS X shows when you cancel a post with text. */
function CancelCard({ onSave, onDiscard, onClose }: { onSave: () => void; onDiscard: () => void; onClose: () => void }) {
  const { t } = useLive()
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center" style={{ background: 'rgb(0 0 0 / 0.45)' }} onClick={onClose}>
      <div className="w-[78%] rounded-[22px] p-[12px]" style={{ background: t.dark ? '#1c1c1e' : '#ffffff' }} onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onSave} className="h-[44px] w-full rounded-full text-[16px] font-bold text-white" style={{ background: t.blue }}>Save to drafts</button>
        <button type="button" onClick={onDiscard} className="mt-[10px] h-[44px] w-full rounded-full text-[16px] font-bold" style={{ background: t.dark ? '#2c2c2e' : '#eff3f4', color: '#f4212e' }}>Discard</button>
      </div>
    </div>
  )
}

export function LiveCompose({ replyTo, quote, edit, w }: { replyTo?: string; quote?: string; edit?: string; w: number }) {
  const L = useLive()
  const { t } = L
  const me = L.people.user(edit ? L.byId.get(edit)?.authorId ?? L.me : L.me)
  const profile = L.people.profile(L.me)
  const editing = edit ? L.byId.get(edit) : undefined
  const [text, setText] = useState(editing?.text ?? '')
  const [ids, setIds] = useState<string[]>(editing?.assetIds ?? [])
  const [cancel, setCancel] = useState(false)
  const [drafts, setDrafts] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)
  const kb = useKeyboardInset()
  const parent = replyTo ? L.byId.get(replyTo) : undefined
  const can = !!text.trim() || ids.length > 0
  useEffect(() => { const id = setTimeout(() => ref.current?.focus(), 350); return () => clearTimeout(id) }, [])

  const close = () => {
    if (editing) { db.assets.bulkDelete(ids.filter((x) => !editing.assetIds.includes(x))); L.pop(); return }
    if (can) setCancel(true); else L.pop()
  }
  const post = async () => {
    if (!can) return
    if (editing) {
      await db.assets.bulkDelete(editing.assetIds.filter((x) => !ids.includes(x)))
      await updateLive(editing.id, { text: text.trim(), assetIds: ids }); L.pop(); return
    }
    await postLive(L.projectId, L.me, text.trim(), ids, { replyToId: replyTo, quoteId: quote })
    L.pop()
  }
  const addPhotos = async () => {
    if (ids.length >= 4) return
    const files = await pickFiles('image/*')
    const saved = await Promise.all(files.slice(0, 4 - ids.length).map((f) => saveImage(f, undefined, 1600)))
    setIds([...ids, ...saved])
  }
  const saveDraft = async () => {
    if (profile) { const d: XDraft = { id: newId(), authorId: L.me, text, assetIds: ids, createdAt: Date.now() }; await updateXProfile(profile.id, { drafts: [d, ...(profile.drafts ?? [])] }) }
    L.pop()
  }
  const discard = async () => { await db.assets.bulkDelete(ids); L.pop() }
  const tools = [X.image, X.camera, X.spark, X.gif, X.schedule, X.quote, X.poll]

  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: t.bg }}>
      <div className="flex h-[44px] shrink-0 items-center px-[12px]" style={{ marginTop: SAFE_TOP }}>
        <button type="button" onClick={close} className="text-[16px]">Cancel</button>
        {!replyTo && !editing && !!profile?.drafts?.length && <button type="button" onClick={() => setDrafts(true)} className="ml-auto mr-[22px] text-[15px] font-bold" style={{ color: t.blue }}>Drafts</button>}
        <button type="button" onClick={post} className={`${!replyTo && profile?.drafts?.length ? '' : 'ml-auto'} flex h-[31px] items-center rounded-full px-[16px] text-[15px] font-bold text-white`} style={{ background: t.blue, opacity: can ? 1 : 0.5 }}>{editing ? 'Save' : replyTo ? 'Reply' : 'Post'}</button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-[12px] pt-[8px]">
        {parent && (
          <div className="mb-[6px] pl-[44px] text-[15px]" style={{ color: t.sub }}>Replying to <span style={{ color: t.blue }}>@{L.people.user(parent.authorId).handle}</span></div>
        )}
        <div className="flex">
          <XAvatar u={me} size={34} />
          <div className="ml-[9px] min-w-0 flex-1">
            <textarea ref={ref} value={text} onChange={(e) => setText(e.target.value)} placeholder={replyTo ? 'Post your reply' : 'What’s happening?'} rows={3}
              className="block w-full resize-none bg-transparent pt-[4px] text-[18px] leading-[24px] outline-none [field-sizing:content]" style={{ color: t.text, caretColor: t.blue }} />
            {ids.length > 0 && <div className="mt-[10px] flex gap-[8px] overflow-x-auto">{ids.map((id) => <Thumb key={id} id={id} onRemove={() => { if (!editing?.assetIds.includes(id)) db.assets.delete(id); setIds(ids.filter((x) => x !== id)) }} />)}</div>}
            {quote && <div className="mt-[12px]"><LiveQuote id={quote} width={w - 67} /></div>}
          </div>
        </div>
      </div>
      <div className="shrink-0" style={{ marginBottom: kb || 'env(safe-area-inset-bottom)', transition: 'margin .25s' }}>
        <div className="flex h-[40px] items-center px-[14px]">
          <span className="flex items-center gap-[8px] text-[14.5px] font-medium" style={{ color: t.blue }}><X.globe c={t.blue} s={18} /> Everyone can reply</span>
          <span className="ml-auto flex gap-[20px]"><X.undo c={t.sub} s={21} /><span style={{ transform: 'scaleX(-1)' }}><X.undo c={t.sub} s={21} /></span></span>
        </div>
        <div className="flex h-[48px] items-center gap-[20px] px-[12px]" style={{ borderTop: `0.5px solid ${t.line}` }}>
          {tools.map((Ic, i) => <button key={i} type="button" disabled={i < 2 && ids.length >= 4} className="disabled:opacity-40" onClick={i < 2 ? addPhotos : undefined}><Ic c={t.blue} s={21} /></button>)}
          <span className="ml-auto h-[19px] w-[19px] rounded-full" style={{ border: `2px solid ${t.line}` }} />
        </div>
      </div>
      {cancel && <CancelCard onSave={saveDraft} onDiscard={discard} onClose={() => setCancel(false)} />}
      {drafts && profile && (
        <div className="absolute inset-0 z-40 flex flex-col" style={{ background: t.bg }}>
          <div className="flex h-[44px] items-center justify-center" style={{ marginTop: SAFE_TOP }}>
            <button type="button" className="absolute left-[12px] text-[16px]" onClick={() => setDrafts(false)}>Cancel</button>
            <span className="text-[17px] font-bold">Drafts</span>
          </div>
          {(profile.drafts ?? []).map((d) => (
            <button key={d.id} type="button" className="px-[14px] py-[14px] text-left text-[15px]" style={{ borderBottom: `0.5px solid ${t.line}` }}
              onClick={async () => { setText(d.text); setIds(d.assetIds); setDrafts(false); await updateXProfile(profile.id, { drafts: (profile.drafts ?? []).filter((x) => x.id !== d.id) }) }}>
              {d.text || '📷'}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------- Edit profile ---------- */

function EditRow({ label, value, onChange, placeholder, multi }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; multi?: boolean }) {
  const { t } = useLive()
  const cls = 'block w-full resize-none bg-transparent text-[15px] leading-[20px] outline-none [field-sizing:content]'
  return (
    <label className="flex items-start px-[12px] py-[12px]" style={{ borderBottom: `0.5px solid ${t.line}` }}>
      <span className="w-[100px] shrink-0 text-[15px] font-bold leading-[20px]">{label}</span>
      {multi
        ? <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={2} className={cls} style={{ color: t.blue }} />
        : <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cls} style={{ color: t.blue }} />}
    </label>
  )
}

function Cam({ t }: { t: { text: string } }) {
  return <span className="flex h-[38px] w-[38px] items-center justify-center rounded-full" style={{ background: 'rgb(0 0 0 / 0.55)' }}><X.camera c="#fff" s={20} />{t ? null : null}</span>
}

export function LiveEditProfile({ characterId, onCreated }: { characterId?: string; onCreated: (id: string) => void }) {
  const L = useLive()
  const { t } = L
  const source = L.people.characters.find(c => c.id === characterId)
  const u = L.people.user(L.me)
  const p = characterId ? undefined : u.profile
  const initial = {
    name: source?.name ?? p?.name ?? u.name, username: source ? defaultHandle(source) : u.handle,
    bio: p?.bio ?? '', location: p?.location ?? '', link: p?.link ?? '', birth: p?.birth ?? '', work: p?.work ?? '',
  }
  const [f, setF] = useState(initial)
  const [verified, setVerified] = useState(p?.verified ?? false)
  const [locked, setLocked] = useState(p?.locked ?? false)
  const [saving, setSaving] = useState(false)
  const [banner, setBanner] = useState(p?.bannerAssetId)
  const [avatar, setAvatar] = useState<string>()
  const bannerA = useAsset(banner)
  const avatarU = { ...u, name: f.name, avatarAssetId: avatar ?? (source ? source.avatarAssetId : u.avatarAssetId) }
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v })
  const username = cleanHandle(f.username)
  const taken = L.people.accounts.some(c => c.id !== p?.accountId && c.username?.toLowerCase() === username.toLowerCase())
  const error = !username || /[\s@]/.test(username) ? 'Enter a username without spaces.'
    : taken && (source || username !== u.handle) ? 'Choose a different username for this account.' : ''
  const dirty = !!source || JSON.stringify(f) !== JSON.stringify(initial) || verified !== p?.verified || locked !== p?.locked || banner !== p?.bannerAssetId || !!avatar
  const canSave = !saving && dirty && !error && !!(source || p)
  const editAvatar = async () => {
    const file = await pickAvatar(avatarU.avatarAssetId)
    if (file) setAvatar(await saveImage(file, undefined, 600))
  }
  const editBanner = () => L.sheet(undefined, [
    { label: 'Photo library', onClick: async () => { const file = await pickFile('image/*'); if (file) setBanner(await saveImage(file, undefined, 1500)) } },
  ])
  const done = async () => {
    if (!canSave) return
    setSaving(true)
    try {
      const fields = { ...f, username, locked, verified, bannerAssetId: banner, avatarAssetId: avatar }
      if (source) {
        onCreated(await createXAccount(source, fields))
      } else if (p) {
        await updateXProfile(p.id, { ...fields, avatarAssetId: avatar ?? p.avatarAssetId })
        L.pop()
      }
    } catch {
      setSaving(false)
      alert('Could not save this X account. Please try again.')
    }
  }
  return (
    <div className="absolute inset-0 overflow-y-auto" style={{ background: t.bg }}>
      <div className="sticky top-0 z-10 flex h-[44px] items-center justify-center" style={{ marginTop: SAFE_TOP, background: t.bg }}>
        <button type="button" onClick={L.pop} className="absolute left-[12px] text-[16px]">Cancel</button>
        <span className="text-[16px] font-bold">{source ? 'Add account' : 'Edit profile'}</span>
        <button type="button" onClick={done} disabled={!canSave} className="absolute right-[12px] text-[16px] font-bold" style={{ opacity: canSave ? 1 : 0.4 }}>Done</button>
      </div>
      <button type="button" onClick={editBanner} className="relative block h-[118px] w-full overflow-hidden" style={{ background: '#333639' }}>
        {bannerA && <img src={bannerA.url} alt="" className="h-full w-full object-cover" style={{ maxWidth: 'none' }} />}
        <span className="absolute inset-0 flex items-center justify-center"><Cam t={t} /></span>
      </button>
      <div className="flex items-end px-[12px]">
        <button type="button" aria-label="Edit profile photo" onClick={editAvatar} className="relative -mt-[26px] rounded-full" style={{ padding: 3, background: t.bg }}>
          <XAvatar u={avatarU} size={64} />
          <span className="absolute inset-[3px] flex items-center justify-center rounded-full"><Cam t={t} /></span>
        </button>
      </div>
      <div className="mt-[10px]" style={{ borderTop: `0.5px solid ${t.line}` }}>
        <EditRow label="Name" value={f.name} onChange={set('name')} />
        <EditRow label="Username" value={f.username} onChange={set('username')} placeholder="@username" />
        {error && <div role="status" className="px-3 py-2 text-[13px]" style={{ color: t.sub }}>{error}</div>}
        <button type="button" role="switch" aria-checked={locked} onClick={() => setLocked(!locked)}
          className="flex w-full items-center justify-between px-3 py-2 text-[15px] font-bold" style={{ borderBottom: `0.5px solid ${t.line}` }}>
          Private Account
          <span className="relative h-[31px] w-[51px] rounded-full transition-colors" style={{ background: locked ? t.blue : t.line }}>
            <span className={`absolute left-[2px] top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow transition-transform ${locked ? 'translate-x-[20px]' : ''}`} />
          </span>
        </button>
        <div className="flex flex-wrap items-center justify-between gap-1 px-3 py-2 text-[15px] font-bold" style={{ borderBottom: `0.5px solid ${t.line}` }}>
          Verification
          <VerificationChoice value={verified} onChange={setVerified} />
        </div>
        <EditRow label="Bio" value={f.bio} onChange={set('bio')} multi />
        <EditRow label="Location" value={f.location} onChange={set('location')} placeholder="Add your location" />
        <EditRow label="Website" value={f.link} onChange={set('link')} placeholder="Add your website" />
        <EditRow label="Birth date" value={f.birth} onChange={set('birth')} placeholder="Add your date of birth" />
        <EditRow label="Work" value={f.work} onChange={set('work')} placeholder="Add a work experience" />
        <div className="flex items-center px-[12px] py-[14px] text-[15px] font-bold" style={{ borderBottom: `0.5px solid ${t.line}` }}>Switch to Professional<span className="ml-auto"><X.chevronRight c={t.sub} s={14} /></span></div>
      </div>
    </div>
  )
}
