import { useEffect } from 'react'
import { useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type XProfile } from '../../db/schema'
import { ensureXProfile, updateXProfile } from '../../db/x'
import { saveImage } from '../../db/drafting'
import { pickFile } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { appAvatar, appNameOverride, setAppIdentity } from '../../lib/appIdentity'
import { suggestUsername } from '../../db/instagram'
import { Field, Page, Row, Section, TextArea, Toggle } from '../../ui/ios'
import Avatar from '../../ui/Avatar'
import { Missing } from '../drafting/common'
import { Photo } from '../instagram/common'

export default function XProfileEditor() {
  const { id = '' } = useParams()
  const c = useLiveQuery(() => db.characters.get(id).then((x) => x ?? null), [id])
  const p = useLiveQuery(() => db.xProfiles.where({ characterId: id }).first().then((x) => x ?? null), [id])
  useEffect(() => { if (c && p === null) ensureXProfile(c) }, [c, p])
  if (c === null) return <Missing what="Character" />
  if (!c || !p) return null
  return <Form p={p} handle={appNameOverride(c, 'x') || suggestUsername(c)} avatar={appAvatar(c, 'x')} charId={c.id} />
}

function Form({ p, handle, avatar, charId }: { p: XProfile; handle: string; avatar?: string; charId: string }) {
  const set = (c: Partial<XProfile>) => updateXProfile(p.id, c)
  const [name, setName] = useDraft(p.name, (v) => set({ name: v }))
  const [user, setUser] = useDraft(handle, (v) => setAppIdentity(charId, 'x', { name: v.replace(/^@/, '').trim() }))
  const [bio, setBio] = useDraft(p.bio, (v) => set({ bio: v }))
  const [location, setLocation] = useDraft(p.location, (v) => set({ location: v }))
  const [link, setLink] = useDraft(p.link, (v) => set({ link: v }))
  const [joined, setJoined] = useDraft(p.joined, (v) => set({ joined: v }))
  const [following, setFollowing] = useDraft(p.following, (v) => set({ following: v }))
  const [followers, setFollowers] = useDraft(p.followers, (v) => set({ followers: v }))
  const pick = async (prev: string | undefined, max: number) => { const f = await pickFile('image/*'); return f ? saveImage(f, prev, max) : null }
  return (
    <Page title="X Profile" subtitle={`@${handle}`} back="/x" backLabel="X">
      <Section header="Photos">
        <Row icon={<Avatar assetId={avatar} name={p.name || handle} size={40} />} label="Change Profile Photo" tone="action" onClick={async () => { const id = await pick(undefined, 600); if (id) setAppIdentity(charId, 'x', { avatarAssetId: id }) }} />
        <Row icon={<Photo assetId={p.bannerAssetId} className="h-[30px] w-[90px] rounded-[4px]" />} label={p.bannerAssetId ? 'Change Header Photo' : 'Choose Header Photo'} tone="action" onClick={async () => { const id = await pick(p.bannerAssetId, 1500); if (id) set({ bannerAssetId: id }) }} />
        {p.bannerAssetId && <Row label="Remove Header Photo" tone="danger" onClick={async () => { await db.assets.delete(p.bannerAssetId!); set({ bannerAssetId: undefined }) }} />}
      </Section>
      <Section header="Profile" footer="The @handle and photo are only used in X.">
        <Field label="Name" value={name} onChange={setName} placeholder="optional" />
        <Field label="@handle" value={user} onChange={setUser} />
        <TextArea label="Bio" value={bio} onChange={setBio} placeholder="optional" minRows={2} />
        <Field label="Location" value={location} onChange={setLocation} placeholder="optional" />
        <Field label="Link" value={link} onChange={setLink} placeholder="optional" />
        <Field label="Joined" value={joined} onChange={setJoined} placeholder="May 2022" />
      </Section>
      <Section>
        <Field label="Following" value={following} onChange={setFollowing} />
        <Field label="Followers" value={followers} onChange={setFollowers} />
        <Row label="Verified" right={<Toggle checked={p.verified} onChange={(v) => set({ verified: v })} />} />
        <Row label="Protected (lock)" right={<Toggle checked={p.locked} onChange={(v) => set({ locked: v })} />} />
      </Section>
    </Page>
  )
}
