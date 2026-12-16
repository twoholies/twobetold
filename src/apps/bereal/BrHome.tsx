import { useActiveStory } from '../../lib/activeStory'
import { AppIdentitySection } from '../../ui/AppIdentity'
import { useEffect, useState } from 'react'
import { AppModeButton } from '../../ui/AppMode'
import { Link, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type BrPost } from '../../db/schema'
import { createBr } from '../../db/bereal'
import { Note, Page, Row, Section, Tiles } from '../../ui/ios'
import { ActionSheet } from '../../ui/sheets'
import Avatar from '../../ui/Avatar'
import { displayName } from '../drafting/common'
import { Photo } from '../instagram/common'
import { LAYOUTS } from './BrEditor'
import { Li } from '../../ui/lineIcons'


const ICONS = { compose: Li.phone(), buttons: Li.image(), logo: Li.image(), logoSoft: Li.frame(), feed: Li.home(), detail: Li.bubble(), profile: Li.person(), activity: Li.activity() }

export default function BrHome() {
  const navigate = useNavigate()
  const { stories, storyId, setStoryId } = useActiveStory()
  const [pickStory, setPickStory] = useState(false)
  const [layout, setLayout] = useState<BrPost['layout'] | null>(null)
  const chars = useLiveQuery(() => (storyId ? db.characters.where({ projectId: storyId }).sortBy('createdAt') : []), [storyId])
  const posts = useLiveQuery(() => (storyId ? db.brPosts.where({ projectId: storyId }).reverse().sortBy('updatedAt') : []), [storyId]) ?? []
  const story = stories?.find((s) => s.id === storyId)

  if (stories?.length === 0) {
    return (
      <Page app="bereal" title="BeReal" back="/home" backLabel="Home" right={<AppModeButton app="bereal" />}>
        <div className="mx-4 rounded-[22px] bg-white px-6 py-8 text-center">
          <p className="text-[16px] text-black/60">BeReal uses the characters from a story. Create a story and add characters first.</p>
          <Link to="/drafting" className="mt-4 inline-block rounded-full bg-[var(--ui-ink)] px-5 py-2.5 font-semibold text-[var(--ui-on-ink)]">Open Drafting Kit</Link>
        </div>
      </Page>
    )
  }

  return (
    <Page app="bereal" title="BeReal" back="/home" backLabel="Home" right={<AppModeButton app="bereal" />}>
      <Section header="Story">
        <Row icon={Li.sparkle()} label={story?.title || 'Untitled Story'} detail={stories && stories.length > 1 ? 'Change' : undefined} onClick={stories && stories.length > 1 ? () => setPickStory(true) : undefined} />
      </Section>
      <AppIdentitySection projectId={storyId} app="bereal" />
      {chars && chars.length === 0 && (
        <div className="mx-4 mb-7 rounded-[18px] bg-[var(--ui-ink)]/10 px-4 py-3 text-[15px] text-black/70">
          This story has no characters yet.{' '}
          <Link to={`/drafting/${storyId}/info?section=characters`} className="font-semibold text-[var(--ui-ink)]">Add characters</Link>
        </div>
      )}
      {chars && chars.length > 0 && (
        <>{posts.length > 0 && <Section header="BeReals">
          {posts.map((p) => {
            const c = chars.find((x) => x.id === p.authorId)
            return (
              <Row
                key={p.id}
                icon={<Photo assetId={p.backAssetId} className="h-[40px] w-[30px] rounded-[6px]" />}
                label={<span>{displayName(c)}<span className="ml-2 text-[15px] text-black/40">{LAYOUTS.find(([k]) => k === p.layout)?.[1]}</span></span>}
                to={`/bereal/post/${p.id}`}
              />
            )
          })}
        </Section>}
        <h2 className="px-6 pb-2 text-[17px] font-semibold tracking-tight">New BeReal</h2>
        <Tiles items={LAYOUTS.map(([k, label]) => ({ icon: ICONS[k], label, onClick: () => setLayout(k) }))} />
        <Note>A main photo with a selfie in the corner, in 4 looks, plus the app screens: home feed, post with RealMojis and comments, profile, and activity.</Note></>
      )}
      <ActionSheet
        open={pickStory}
        onClose={() => setPickStory(false)}
        title="Story"
        actions={(stories ?? []).map((s) => ({ label: s.title || 'Untitled Story', selected: s.id === storyId, onClick: () => setStoryId(s.id) }))}
      />
      <ActionSheet
        open={!!layout}
        onClose={() => setLayout(null)}
        title="Whose BeReal?"
        actions={(chars ?? []).map((c) => ({
          label: displayName(c),
          icon: <Avatar assetId={c.avatarAssetId} name={displayName(c)} size={30} />,
          onClick: async () => layout && storyId && navigate(`/bereal/post/${await createBr(storyId, c.id, layout)}`),
        }))}
      />
    </Page>
  )
}
