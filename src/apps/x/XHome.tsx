import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type XScreen } from '../../db/schema'
import { createXScreen, ensureXProfile } from '../../db/x'
import { useActiveStory } from '../../lib/activeStory'
import { AppIdentitySection } from '../../ui/AppIdentity'
import { AppModeButton } from '../../ui/AppMode'
import { Page, Row, Section } from '../../ui/ios'
import { ActionSheet } from '../../ui/sheets'
import Avatar from '../../ui/Avatar'
import { useXPeople } from './common'
import { KINDS } from './XEditor'

export default function XHome() {
  const navigate = useNavigate()
  const { stories, storyId, story, setStoryId } = useActiveStory()
  const [pickStory, setPickStory] = useState(false)
  const [kind, setKind] = useState<XScreen['kind'] | null>(null)
  const people = useXPeople(storyId)
  const screens = useLiveQuery(() => (storyId ? db.xScreens.where({ projectId: storyId }).reverse().sortBy('updatedAt') : []), [storyId]) ?? []

  if (stories?.length === 0) {
    return (
      <Page title="X" back="/home" backLabel="Home" right={<AppModeButton app="x" />}>
        <div className="mx-4 rounded-[22px] bg-white px-6 py-8 text-center">
          <p className="text-[16px] text-black/60">X uses the characters from a story. Create a story and add characters first.</p>
          <Link to="/drafting" className="mt-4 inline-block rounded-full bg-maroon px-5 py-2.5 font-semibold text-cream">Open Drafting Kit</Link>
        </div>
      </Page>
    )
  }
  const chars = people?.chars ?? []

  return (
    <Page title="X" back="/home" backLabel="Home" right={<AppModeButton app="x" />}>
      <Section header="Story">
        <Row label={story?.title || 'Untitled Story'} detail={stories && stories.length > 1 ? 'Change' : undefined} onClick={stories && stories.length > 1 ? () => setPickStory(true) : undefined} />
      </Section>
      {people && chars.length === 0 && (
        <div className="mx-4 mb-7 rounded-[18px] bg-[#007aff]/10 px-4 py-3 text-[15px] text-black/70">
          This story has no characters yet.{' '}
          <Link to={`/drafting/${storyId}/info?section=characters`} className="font-semibold text-[#007aff]">Add characters</Link>
        </div>
      )}
      {people && chars.length > 0 && (
        <>
          <Section footer="Use X like the real app: post, reply, like, repost, follow, edit profiles and switch accounts (your photo, top left). Everything saves to this story. Leave from the menu › Settings and privacy.">
            <Row label={<span className="font-semibold text-[#007aff]">Open X</span>} to="/x/app" chevron />
          </Section>
          <Section header="Screens" footer="Post page with replies, profile, notifications, the new post screen and the side menu. Dark mode is on by default (Screen › Dark Mode).">
            {screens.map((s) => {
              const u = people.user(s.kind === 'profile' ? s.ownerId : s.viewerId)
              return (
                <Row key={s.id} icon={<Avatar assetId={u.avatarAssetId} name={u.name || u.handle} size={32} />}
                  label={<span>@{u.handle}<span className="ml-2 text-[15px] text-black/40">{KINDS.find(([k]) => k === s.kind)?.[1]}</span></span>}
                  detail={s.kind === 'post' ? s.post?.text.slice(0, 18) : undefined} to={`/x/screen/${s.id}`} />
              )
            })}
            {KINDS.map(([k, label]) => <Row key={k} label={`New: ${label}`} tone="action" onClick={() => setKind(k)} />)}
          </Section>
          <Section header="Profiles" footer="Name, bio, header photo, numbers and the blue check of each character on X.">
            {chars.map((c) => {
              const u = people.user(c.id)
              return <Row key={c.id} icon={<Avatar assetId={u.avatarAssetId} name={u.name || u.handle} size={32} />} label={u.name || c.name} detail={`@${u.handle}`} to={`/x/profile/${c.id}`} />
            })}
          </Section>
          <AppIdentitySection projectId={storyId} app="x" />
        </>
      )}
      <ActionSheet open={pickStory} onClose={() => setPickStory(false)} title="Story"
        actions={(stories ?? []).map((s) => ({ label: s.title || 'Untitled Story', selected: s.id === storyId, onClick: () => setStoryId(s.id) }))} />
      <ActionSheet open={!!kind} onClose={() => setKind(null)} title={kind === 'profile' ? 'Whose profile?' : kind === 'post' ? 'Who posted it?' : 'Whose phone?'}
        actions={chars.map((c) => {
          const u = people!.user(c.id)
          return {
            label: `@${u.handle}`, icon: <Avatar assetId={u.avatarAssetId} name={u.name || u.handle} size={30} />,
            onClick: async () => { if (!kind || !storyId) return; await ensureXProfile(c); navigate(`/x/screen/${await createXScreen(storyId, kind, c.id)}`) },
          }
        })} />
    </Page>
  )
}
