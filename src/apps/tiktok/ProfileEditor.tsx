import { pickAvatar } from '../../ui/AvatarCrop'
import Avatar from '../../ui/Avatar'
import { setAppIdentity } from '../../lib/appIdentity'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, type TtProfile } from '../../db/schema'
import { cleanUsername } from '../../db/instagram'
import { deleteTt, updateTt, updateTtScreen } from '../../db/tiktok'
import { saveImage } from '../../db/drafting'
import { pickFiles } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, TextArea, Toggle } from '../../ui/ios'
import { ActionSheet } from '../../ui/sheets'
import { ScreenSection } from '../../ui/ScreenSection'
import { Missing } from '../drafting/common'
import { Photo } from '../instagram/common'
import { CharChips, Choice, ScreenPreview, ask } from '../instagram/editor'
import { useTtPeople, type TtPeople } from './common'
import { ProfileView } from './ProfileScreen'
import { ttTheme } from './theme'

export default function TtProfileEditor() {
  const { id = '' } = useParams()
  const p = useLiveQuery(() => db.ttProfiles.get(id).then((x) => x ?? null), [id])
  const people = useTtPeople(p?.projectId)
  if (p === null) return <Missing what="Profile" />
  if (!p || !people) return null
  return <Form p={p} people={people} />
}

function Form({ p, people }: { p: TtProfile; people: TtPeople }) {
  const navigate = useNavigate()
  const t = ttTheme(p.screen.darkMode)
  const set = (c: Partial<TtProfile>) => updateTt('ttProfiles', p.id, c)
  const shownUsername = people.user(p.characterId).username
  const [username, setUsername] = useDraft(shownUsername, (v) => { if (cleanUsername(v)) setAppIdentity(p.characterId, 'tiktok', { name: cleanUsername(v) }) })
  const changePhoto = async () => {
    const f = await pickAvatar(people.user(p.characterId).avatarAssetId)
    if (f) setAppIdentity(p.characterId, 'tiktok', { avatarAssetId: await saveImage(f, undefined, 600) })
  }
  const [name, setName] = useDraft(p.name, (v) => set({ name: v }))
  const [bio, setBio] = useDraft(p.bio, (v) => set({ bio: v }))
  const [link, setLink] = useDraft(p.link ?? '', (v) => set({ link: v.trim() || undefined }))
  const [following, setFollowing] = useDraft(p.following, (v) => set({ following: v.trim() || '0' }))
  const [followers, setFollowers] = useDraft(p.followers, (v) => set({ followers: v.trim() || '0' }))
  const [likes, setLikes] = useDraft(p.likes, (v) => set({ likes: v.trim() || '0' }))
  const [item, setItem] = useState<string | null>(null)
  const own = p.viewerId === p.characterId
  const g = p.grid.find((x) => x.id === item)
  const patch = (id: string, c: Partial<TtProfile['grid'][number]>) => set({ grid: p.grid.map((x) => (x.id === id ? { ...x, ...c } : x)) })

  return (
    <Page title={`@${shownUsername}`} back="/tiktok" backLabel="TikTok">
      <ScreenPreview font="var(--font-tt)" s={p.screen} t={t} filename={`${shownUsername} tiktok profile.png`}>
        {() => <ProfileView p={p} people={people} t={t} />}
      </ScreenPreview>

      <Section header="Seen on whose phone?" footer={own ? 'The owner sees Edit profile and Share profile.' : 'Someone else sees Follow / Message.'}>
        <CharChips people={people} value={p.viewerId} onChange={(v) => v && set({ viewerId: v })} />
      </Section>

      <Section header="Account" footer="The username is shared with the character (Story Info) and Instagram.">
        <Row icon={<Avatar assetId={people.user(p.characterId).avatarAssetId} name={shownUsername} size={32} />} label="Change Profile Photo" tone="action" onClick={changePhoto} />
        {people.user(p.characterId).character?.apps?.tiktok?.avatarAssetId && <Row label="Use Character Photo" onClick={() => setAppIdentity(p.characterId, 'tiktok', { avatarAssetId: null })} />}
        <Field label="Username" value={username} onChange={setUsername} />
        <Field label="Name" value={name} onChange={setName} />
        <TextArea label="Bio" value={bio} onChange={setBio} minRows={2} placeholder="Write a bio" />
        <Field label="Links" value={link} onChange={setLink} placeholder="comma separated" />
        <Row label="Verified" right={<Toggle checked={p.verified} onChange={(v) => set({ verified: v })} />} />
        <Row label="Private Account" right={<Toggle checked={p.isPrivate} onChange={(v) => set({ isPrivate: v })} />} />
      </Section>

      <Section header="Numbers" footer="Free text works, e.g. 12.4K or 1.2M.">
        <Field label="Following" value={following} onChange={setFollowing} />
        <Field label="Followers" value={followers} onChange={setFollowers} />
        <Field label="Likes" value={likes} onChange={setLikes} />
      </Section>

      {!own && (
        <Section>
          <Choice label="Button" value={p.followState} options={[['follow', 'Follow'], ['requested', 'Requested'], ['following', 'Following'], ['friends', 'Friends']] as const} onChange={(v) => set({ followState: v })} />
        </Section>
      )}

      <Section header="Videos" footer="Tap a video to change its views, pin it or remove it.">
        <div className="grid grid-cols-4 gap-1 px-4 py-3">
          {p.grid.map((x) => (
            <button key={x.id} type="button" onClick={() => setItem(x.id)} className="relative aspect-[3/4] overflow-hidden rounded-[6px]">
              <Photo assetId={x.assetId} className="h-full w-full" />
              <span className="absolute bottom-0.5 left-1 text-[11px] font-semibold text-white" style={{ textShadow: '0 1px 2px #0008' }}>▷ {x.views}</span>
              {x.pinned && <span className="absolute left-1 top-1 rounded bg-[#fe2c55] px-1 text-[9px] font-bold text-white">Pinned</span>}
            </button>
          ))}
        </div>
        <Row
          label="Add Videos (cover photos)"
          tone="action"
          onClick={async () => {
            const files = await pickFiles('image/*')
            const added = []
            for (const f of files) added.push({ id: newId(), assetId: await saveImage(f, undefined, 900), views: `${(Math.random() * 90 + 5).toFixed(1)}K` })
            if (added.length) set({ grid: [...p.grid, ...added] })
          }}
        />
      </Section>

      <ScreenSection s={p.screen} onChange={(c) => updateTtScreen('ttProfiles', p.id, c)} />

      <Section>
        <Row label="Delete Profile" tone="danger" onClick={async () => { if (!confirm('Delete this TikTok profile?')) return; await deleteTt('ttProfiles', p.id); navigate('/tiktok', { replace: true }) }} />
      </Section>

      <ActionSheet
        open={!!g}
        onClose={() => setItem(null)}
        title="Video"
        actions={g ? [
          { label: `Views: ${g.views}`, onClick: () => { const v = ask('Views', g.views); if (v) patch(g.id, { views: v }) } },
          { label: g.pinned ? 'Unpin' : 'Pin', onClick: () => patch(g.id, { pinned: !g.pinned }) },
          { label: 'Move to Front', onClick: () => set({ grid: [g, ...p.grid.filter((x) => x.id !== g.id)] }) },
          { label: 'Remove', tone: 'danger', onClick: async () => { await db.assets.delete(g.assetId); set({ grid: p.grid.filter((x) => x.id !== g.id) }) } },
        ] : []}
      />
    </Page>
  )
}
