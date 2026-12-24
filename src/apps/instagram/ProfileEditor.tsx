import { pickAvatar } from '../../ui/AvatarCrop'
import Avatar from '../../ui/Avatar'
import { setAppIdentity } from '../../lib/appIdentity'
import { useState } from 'react'
import { useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, type IgProfile } from '../../db/schema'
import { cleanUsername, updateIgScreen, updateProfile } from '../../db/instagram'
import { saveImage } from '../../db/drafting'
import { pickFile, pickFiles } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, TextArea, Toggle } from '../../ui/ios'
import { ActionSheet } from '../../ui/sheets'
import { ScreenSection } from '../../ui/ScreenSection'
import { Missing } from '../drafting/common'
import { Photo, usePeople, type People } from './common'
import { CharChips, Choice, ScreenPreview, ask } from './editor'
import { ProfileView } from './ProfileScreen'
import { igTheme } from './theme'

export default function ProfileEditor() {
  const { id = '' } = useParams()
  const p = useLiveQuery(() => db.igProfiles.get(id).then((x) => x ?? null), [id])
  const people = usePeople(p?.projectId)
  if (p === null) return <Missing what="Profile" />
  if (!p || !people) return null
  return <Form p={p} people={people} />
}

function Form({ p, people }: { p: IgProfile; people: People }) {
  const t = igTheme(p.screen.darkMode)
  const posts = useLiveQuery(() => db.igPosts.where({ authorId: p.characterId }).reverse().sortBy('createdAt'), [p.characterId]) ?? []
  const set = (c: Partial<IgProfile>) => updateProfile(p.id, c)
  const shownUsername = people.user(p.characterId).username
  const [username, setUsername] = useDraft(shownUsername, (v) => { if (cleanUsername(v)) setAppIdentity(p.characterId, 'instagram', { name: cleanUsername(v) }) })
  const changePhoto = async () => {
    const f = await pickAvatar(people.user(p.characterId).avatarAssetId)
    if (f) setAppIdentity(p.characterId, 'instagram', { avatarAssetId: await saveImage(f, undefined, 600) })
  }
  const [name, setName] = useDraft(p.name, (v) => set({ name: v }))
  const [pronouns, setPronouns] = useDraft(p.pronouns ?? '', (v) => set({ pronouns: v.trim() || undefined }))
  const [bio, setBio] = useDraft(p.bio, (v) => set({ bio: v }))
  const [link, setLink] = useDraft(p.link ?? '', (v) => set({ link: v.trim() || undefined }))
  const [postsCount, setPostsCount] = useDraft(p.postsCount ?? '', (v) => set({ postsCount: v.trim() || undefined }))
  const [followers, setFollowers] = useDraft(p.followers, (v) => set({ followers: v.trim() || '0' }))
  const [following, setFollowing] = useDraft(p.following, (v) => set({ following: v.trim() || '0' }))
  const [followedBy, setFollowedBy] = useDraft(p.followedBy ?? '', (v) => set({ followedBy: v.trim() || undefined }))
  const [hl, setHl] = useState<string | null>(null)
  const own = p.viewerId === p.characterId

  const addHighlight = async () => {
    const title = ask('Highlight name', '')
    if (title === null) return
    const file = await pickFile('image/*')
    const assetId = file ? await saveImage(file, undefined, 400) : undefined
    set({ highlights: [...p.highlights, { id: newId(), title: title || 'Highlight', assetId }] })
  }
  const highlight = p.highlights.find((h) => h.id === hl)

  return (
    <Page title={shownUsername} back="/instagram" backLabel="Instagram">
      <ScreenPreview s={p.screen} t={t} filename={`${shownUsername} profile.png`}>
        {() => <ProfileView p={p} posts={posts} people={people} t={t} />}
      </ScreenPreview>

      <Section header="Seen on whose phone?" footer={own ? 'The owner sees Edit profile and Share profile.' : 'Someone else sees Follow / Following and Message.'}>
        <CharChips people={people} value={p.viewerId} onChange={(v) => v && set({ viewerId: v })} />
      </Section>

      <Section header="Account">
        <Row icon={<Avatar assetId={people.user(p.characterId).avatarAssetId} name={shownUsername} size={32} />} label="Change Profile Photo" tone="action" onClick={changePhoto} />
        {people.user(p.characterId).character?.apps?.instagram?.avatarAssetId && <Row label="Use Character Photo" onClick={() => setAppIdentity(p.characterId, 'instagram', { avatarAssetId: null })} />}
        <Field label="Username" value={username} onChange={setUsername} />
        <Field label="Name" value={name} onChange={setName} />
        <Field label="Pronouns" value={pronouns} onChange={setPronouns} placeholder="optional" />
        <TextArea label="Bio" value={bio} onChange={setBio} minRows={2} placeholder="Write a bio" />
        <Field label="Links" value={link} onChange={setLink} placeholder="optional, comma-separated" />
        <Row label="Verified" right={<Toggle checked={p.verified} onChange={(v) => set({ verified: v })} />} />
        <Row label="Private Account" right={<Toggle checked={p.isPrivate} onChange={(v) => set({ isPrivate: v })} />} />
        <Row label="Has a Story (ring)" right={<Toggle checked={!!p.hasStory} onChange={(v) => set({ hasStory: v })} />} />
        {p.hasStory && <Row label="Close Friends (green ring)" right={<Toggle checked={!!p.closeFriends} onChange={(v) => set({ closeFriends: v })} />} />}
        <Row label="Live Now (LIVE badge)" right={<Toggle checked={!!p.live} onChange={(v) => set({ live: v })} />} />
      </Section>

      <Section header="Numbers" footer="Leave Posts empty to count the posts and grid photos. Free text works too, e.g. 12.4K or 1.2M.">
        <Field label="Posts" value={postsCount} onChange={setPostsCount} placeholder={String(posts.length + p.gridAssetIds.length)} />
        <Field label="Followers" value={followers} onChange={setFollowers} />
        <Field label="Following" value={following} onChange={setFollowing} />
      </Section>

      {!own && (
        <Section header="As seen by someone else" footer="Followed by: names or usernames separated by commas. End with a number for “and 90 others”, e.g. Mia, jun.seo, 90.">
          <Choice label="Button" value={p.followState} options={[['follow', 'Follow'], ['following', 'Following'], ['requested', 'Requested']] as const} onChange={(v) => set({ followState: v })} />
          <Field label="Followed by" value={followedBy} onChange={setFollowedBy} placeholder="optional" />
        </Section>
      )}

      <Section header="Highlights">
        {p.highlights.map((h) => (
          <Row key={h.id} icon={<Photo assetId={h.assetId} className="h-[36px] w-[36px] rounded-full" />} label={h.title} onClick={() => setHl(h.id)} chevron />
        ))}
        <Row label="Add Highlight" tone="action" onClick={addHighlight} />
      </Section>

      <Section header="Photo Grid" footer="This account's posts come first, then these extra photos.">
        {p.gridAssetIds.length > 0 && (
          <div className="grid grid-cols-4 gap-1 p-2">
            {p.gridAssetIds.map((a, i) => (
              <button
                key={a}
                type="button"
                aria-label={`Remove grid photo ${i + 1}`}
                onClick={async () => {
                  if (!confirm('Remove this photo from the grid?')) return
                  await db.assets.delete(a)
                  set({ gridAssetIds: p.gridAssetIds.filter((x) => x !== a) })
                }}
              >
                <Photo assetId={a} className="aspect-[3/4] w-full rounded-[6px]" />
              </button>
            ))}
          </div>
        )}
        <Row
          label="Add Photos"
          tone="action"
          onClick={async () => {
            const files = await pickFiles('image/*')
            if (!files.length) return
            const ids = await Promise.all(files.map((f) => saveImage(f, undefined, 1080)))
            set({ gridAssetIds: [...p.gridAssetIds, ...ids] })
          }}
        />
      </Section>

      <ScreenSection s={p.screen} onChange={(c) => updateIgScreen('igProfiles', p.id, c)} />

      <ActionSheet
        open={!!highlight}
        onClose={() => setHl(null)}
        title={highlight?.title}
        actions={highlight ? [
          { label: 'Rename', onClick: () => { const v = ask('Highlight name', highlight.title); if (v) set({ highlights: p.highlights.map((h) => (h.id === highlight.id ? { ...h, title: v } : h)) }) } },
          {
            label: 'Change Cover',
            onClick: async () => {
              const f = await pickFile('image/*')
              if (f) { const assetId = await saveImage(f, highlight.assetId, 400); set({ highlights: p.highlights.map((h) => (h.id === highlight.id ? { ...h, assetId } : h)) }) }
            },
          },
          {
            label: 'Move to Front',
            onClick: () => set({ highlights: [highlight, ...p.highlights.filter((h) => h.id !== highlight.id)] }),
          },
          {
            label: 'Delete', tone: 'danger',
            onClick: async () => {
              if (highlight.assetId) await db.assets.delete(highlight.assetId)
              set({ highlights: p.highlights.filter((h) => h.id !== highlight.id) })
            },
          },
        ] : []}
      />
    </Page>
  )
}
