import { useActiveStory } from '../../lib/activeStory'
import { AppIdentitySection } from '../../ui/AppIdentity'
import { useEffect, useState } from 'react'
import { AppModeButton } from '../../ui/AppMode'
import { Link, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { createLock } from '../../db/lockscreen'
import { Note, Page, Row, Section } from '../../ui/ios'
import { ActionSheet } from '../../ui/sheets'
import Avatar from '../../ui/Avatar'
import { displayName } from '../drafting/common'
import { Photo } from '../instagram/common'
import { AppTile } from './icons'
import { Li } from '../../ui/lineIcons'


export default function LockHome() {
  const navigate = useNavigate()
  const { stories, storyId, setStoryId } = useActiveStory()
  const [pickStory, setPickStory] = useState(false)
  const [pickOwner, setPickOwner] = useState<null | 'lock' | 'banner'>(null)
  const chars = useLiveQuery(() => (storyId ? db.characters.where({ projectId: storyId }).sortBy('createdAt') : []), [storyId])
  const posts = useLiveQuery(() => (storyId ? db.lockScreens.where({ projectId: storyId }).reverse().sortBy('updatedAt') : []), [storyId]) ?? []
  const story = stories?.find((s) => s.id === storyId)

  if (stories?.length === 0) {
    return (
      <Page app="lockscreen" title="Lockscreen & Notification" back="/home" backLabel="Home" right={<AppModeButton app="lockscreen" />}>
        <div className="mx-4 rounded-[22px] bg-white px-6 py-8 text-center">
          <p className="text-[16px] text-black/60">Lockscreen & Notification uses the characters from a story. Create a story and add characters first.</p>
          <Link to="/drafting" className="mt-4 inline-block rounded-full bg-[var(--ui-ink)] px-5 py-2.5 font-semibold text-[var(--ui-on-ink)]">Open Drafting Kit</Link>
        </div>
      </Page>
    )
  }

  return (
    <Page app="lockscreen" title="Lockscreen & Notification" back="/home" backLabel="Home" right={<AppModeButton app="lockscreen" />}>
      <Section header="Story">
        <Row icon={Li.sparkle()} label={story?.title || 'Untitled Story'} detail={stories && stories.length > 1 ? 'Change' : undefined} onClick={stories && stories.length > 1 ? () => setPickStory(true) : undefined} />
      </Section>
      <AppIdentitySection projectId={storyId} app="lockscreen" />
      {chars && chars.length === 0 && (
        <div className="mx-4 mb-7 rounded-[18px] bg-[var(--ui-ink)]/10 px-4 py-3 text-[15px] text-black/70">
          This story has no characters yet.{' '}
          <Link to={`/drafting/${storyId}/info?section=characters`} className="font-semibold text-[var(--ui-ink)]">Add characters</Link>
        </div>
      )}
      {chars && chars.length > 0 && (
        <><Section header="Lock Screens">
          {posts.map((p) => {
            const c = chars.find((x) => x.id === p.ownerId)
            return (
              <Row
                key={p.id}
                icon={<Photo assetId={p.bgAssetId} className="h-[40px] w-[20px] rounded-[5px]" />}
                label={
                  <span className="flex items-center gap-2">
                    {displayName(c)}
                    <span className="text-[15px] text-black/40">{p.mode === 'banner' ? 'Pop-up' : p.clock}</span>
                    <span className="flex gap-0.5">{p.notifs.slice(0, 4).map((n) => <AppTile key={n.id} app={n.app} size={16} />)}</span>
                  </span>
                }
                to={`/lockscreen/screen/${p.id}`}
              />
            )
          })}
          <Row label="New Lock Screen" tone="action" onClick={() => setPickOwner('lock')} />
          <Row label="New Pop-up Banner" icon={Li.banner(20)} tone="action" onClick={() => setPickOwner('banner')} />
        </Section>
        <Note>Notifications from iMessage, WhatsApp, Instagram, X and more: on the lock screen, with the reply keyboard, or popping up over any screenshot.</Note></>
      )}
      <ActionSheet
        open={pickStory}
        onClose={() => setPickStory(false)}
        title="Story"
        actions={(stories ?? []).map((s) => ({ label: s.title || 'Untitled Story', selected: s.id === storyId, onClick: () => setStoryId(s.id) }))}
      />
      <ActionSheet
        open={!!pickOwner}
        onClose={() => setPickOwner(null)}
        title="Whose phone?"
        actions={(chars ?? []).map((c) => ({
          label: displayName(c),
          icon: <Avatar assetId={c.avatarAssetId} name={displayName(c)} size={30} />,
          onClick: async () => storyId && navigate(`/lockscreen/screen/${await createLock(storyId, c.id, pickOwner ?? 'lock')}`),
        }))}
      />
    </Page>
  )
}
