import { pickAvatar } from '../../ui/AvatarCrop'
import { useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type XProfile } from '../../db/schema'
import { cleanHandle, updateXProfile } from '../../db/x'
import { saveImage } from '../../db/drafting'
import { pickFile } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { VerificationChoice, useXPeople } from './common'
import { Field, Page, Row, Section, TextArea, Toggle } from '../../ui/ios'
import Avatar from '../../ui/Avatar'
import { Missing } from '../drafting/common'
import { Photo } from '../instagram/common'

export default function XProfileEditor() {
  const { id = '' } = useParams()
  const projectId = useLiveQuery(async () =>
    (await db.xProfiles.get(id))?.projectId ?? (await db.characters.get(id))?.projectId ?? null, [id])
  const people = useXPeople(projectId ?? undefined)
  if (projectId === null) return <Missing what="Account" />
  if (!people) return null
  const p = people.profile(id)
  if (!p) return <Missing what="Account" />
  return <Form key={p.id} p={p} handle={people.user(id).handle} />
}

function Form({ p, handle }: { p: XProfile; handle: string }) {
  const avatar = p.avatarAssetId
  const set = (c: Partial<XProfile>) => updateXProfile(p.id, c)
  const [name, setName] = useDraft(p.name, (v) => set({ name: v }))
  const [user, setUser] = useDraft(handle, (v) => set({ username: cleanHandle(v) || handle }))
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
        <Row icon={<Avatar assetId={avatar} name={p.name || handle} size={40} />} label="Change Profile Photo" tone="action" onClick={async () => { const file = await pickAvatar(avatar); if (file) set({ avatarAssetId: await saveImage(file, undefined, 600) }) }} />
        <Row icon={<Photo assetId={p.bannerAssetId} className="h-[30px] w-[90px] rounded-[4px]" />} label={p.bannerAssetId ? 'Change Header Photo' : 'Choose Header Photo'} tone="action" onClick={async () => { const id = await pick(p.bannerAssetId, 1500); if (id) set({ bannerAssetId: id }) }} />
        {p.bannerAssetId && <Row label="Remove Header Photo" tone="danger" onClick={async () => { await db.assets.delete(p.bannerAssetId!); set({ bannerAssetId: undefined }) }} />}
      </Section>
      <Section header="Profile" footer="The @handle and photo are only used in X.">
        <Field label="Name" value={name} onChange={setName} placeholder="optional" />
        <Field label="Username" value={user} onChange={setUser} />
        <TextArea label="Bio" value={bio} onChange={setBio} placeholder="optional" minRows={2} />
        <Field label="Location" value={location} onChange={setLocation} placeholder="optional" />
        <Field label="Link" value={link} onChange={setLink} placeholder="optional" />
        <Field label="Joined" value={joined} onChange={setJoined} placeholder="May 2022" />
      </Section>
      <Section>
        <Field label="Following" value={following} onChange={setFollowing} />
        <Field label="Followers" value={followers} onChange={setFollowers} />
        <Row label="Verification" right={<VerificationChoice value={p.verified} onChange={(v) => set({ verified: v })} />} />
        <Row label="Private Account" right={<Toggle checked={p.locked} onChange={(v) => set({ locked: v })} />} />
      </Section>
    </Page>
  )
}
