import { AppIdentitySection } from '../../ui/AppIdentity'
import { useEffect, useState } from 'react'
import { AppModeButton } from '../../ui/AppMode'
import { Link, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { createLive, createPost, createScreenIg, createStoryIg, ensureProfile } from '../../db/instagram'
import { Page, Row, Section } from '../../ui/ios'
import { ActionSheet } from '../../ui/sheets'
import { IgAvatar, Photo, usePeople } from './common'

const KEY = 'ig.story'

export default function IgHome() {
  const navigate = useNavigate()
  const stories = useLiveQuery(() => db.projects.orderBy('updatedAt').reverse().toArray())
  const [storyId, setStoryId] = useState(() => localStorage.getItem(KEY) ?? '')
  const [pickStory, setPickStory] = useState(false)
  const [newWhat, setNewWhat] = useState<'post' | 'story' | 'live' | 'feed' | 'inbox' | null>(null)
  useEffect(() => {
    if (stories?.length && !stories.some((s) => s.id === storyId)) setStoryId(stories[0].id)
  }, [stories, storyId])
  useEffect(() => {
    if (storyId) localStorage.setItem(KEY, storyId)
  }, [storyId])

  const people = usePeople(storyId || undefined)
  const posts = useLiveQuery(() => (storyId ? db.igPosts.where({ projectId: storyId }).reverse().sortBy('updatedAt') : []), [storyId]) ?? []
  const igStories = useLiveQuery(() => (storyId ? db.igStories.where({ projectId: storyId }).reverse().sortBy('updatedAt') : []), [storyId]) ?? []
  const lives = useLiveQuery(() => (storyId ? db.igLives.where({ projectId: storyId }).reverse().sortBy('updatedAt') : []), [storyId]) ?? []
  const screens = useLiveQuery(() => (storyId ? db.igScreens.where({ projectId: storyId }).reverse().sortBy('updatedAt') : []), [storyId]) ?? []
  const dms = useLiveQuery(() => (storyId ? db.chats.where({ projectId: storyId }).filter((c) => c.app === 'instagram').reverse().sortBy('updatedAt') : []), [storyId]) ?? []
  const story = stories?.find((s) => s.id === storyId)

  const openProfile = async (charId: string) => {
    const c = people?.chars.find((x) => x.id === charId)
    if (c) navigate(`/instagram/profile/${await ensureProfile(c)}`)
  }
  const create = async (authorId: string) => {
    if (!storyId || !newWhat) return
    if (newWhat === 'feed' || newWhat === 'inbox') {
      navigate(`/instagram/screen/${await createScreenIg(storyId, newWhat, authorId)}`)
      return
    }
    if (newWhat === 'live') {
      navigate(`/instagram/live/${await createLive(storyId, authorId)}`)
      return
    }
    const id = newWhat === 'post' ? await createPost(storyId, authorId) : await createStoryIg(storyId, authorId)
    navigate(`/instagram/${newWhat}/${id}`)
  }

  if (stories?.length === 0) {
    return (
      <Page title="Instagram" back="/home" backLabel="Home" right={<AppModeButton app="instagram" />}>
        <div className="mx-4 rounded-[22px] bg-white px-6 py-8 text-center">
          <p className="text-[16px] text-black/60">Instagram uses the characters from a story. Create a story and add characters first.</p>
          <Link to="/drafting" className="mt-4 inline-block rounded-full bg-maroon px-5 py-2.5 font-semibold text-cream">Open Drafting Kit</Link>
        </div>
      </Page>
    )
  }

  const user = (id: string) => people?.user(id)
  return (
    <Page title="Instagram" back="/home" backLabel="Home" right={<AppModeButton app="instagram" />}>
      <Section header="Story">
        <Row label={story?.title || 'Untitled Story'} detail={stories && stories.length > 1 ? 'Change' : undefined} onClick={stories && stories.length > 1 ? () => setPickStory(true) : undefined} />
      </Section>
      <AppIdentitySection projectId={storyId} app="instagram" />

      {people && people.chars.length === 0 && (
        <div className="mx-4 mb-7 rounded-[18px] bg-[#007aff]/10 px-4 py-3 text-[15px] text-black/70">
          This story has no characters yet.{' '}
          <Link to={`/drafting/${storyId}/info?section=characters`} className="font-semibold text-[#007aff]">Add characters</Link>
        </div>
      )}

      {people && people.chars.length > 0 && (
        <>
          <Section header="Profiles" footer="Each character's account: username, bio, followers, highlights and the photo grid.">
            {people.chars.map((c) => {
              const u = people.user(c.id)
              return (
                <Row
                  key={c.id}
                  icon={<IgAvatar user={u} size={34} />}
                  label={<span>{u.username}<span className="ml-2 text-[15px] text-black/40">{c.name}</span></span>}
                  chevron
                  onClick={() => openProfile(c.id)}
                />
              )
            })}
          </Section>

          <Section header="Posts">
            {posts.map((p) => (
              <Row
                key={p.id}
                icon={<Photo assetId={p.assetIds[0]} className="h-[40px] w-[40px] rounded-[8px]" />}
                label={<span>{user(p.authorId)?.username}<span className="ml-2 text-[15px] text-black/40">{p.caption || 'No caption'}</span></span>}
                to={`/instagram/post/${p.id}`}
              />
            ))}
            <Row label="New Post" tone="action" onClick={() => setNewWhat('post')} />
          </Section>

          <Section header="Stories">
            {igStories.map((s) => (
              <Row
                key={s.id}
                icon={<span className="block h-[40px] w-[28px] overflow-hidden rounded-[6px]" style={{ background: s.bg }}><Photo assetId={s.assetId} className="h-full w-full" /></span>}
                label={<span>{user(s.authorId)?.username}<span className="ml-2 text-[15px] text-black/40">{s.texts[0]?.text || s.time}</span></span>}
                to={`/instagram/story/${s.id}`}
              />
            ))}
            <Row label="New Story" tone="action" onClick={() => setNewWhat('story')} />
          </Section>

          <Section header="Live">
            {lives.map((l) => (
              <Row
                key={l.id}
                icon={<IgAvatar user={user(l.authorId)} size={34} />}
                label={<span>{user(l.authorId)?.username}<span className="ml-2 text-[15px] text-black/40">{l.guestId ? `with ${user(l.guestId)?.username}` : `${l.viewers} viewers`}</span></span>}
                to={`/instagram/live/${l.id}`}
              />
            ))}
            <Row label="New Live" tone="action" onClick={() => setNewWhat('live')} />
          </Section>

          <Section header="Home & Inbox" footer="The home feed (stories row + a post) and the direct messages inbox.">
            {screens.map((s) => (
              <Row
                key={s.id}
                icon={<IgAvatar user={user(s.viewerId)} size={34} />}
                label={<span>{s.kind === 'feed' ? 'Home Feed' : 'Inbox'}<span className="ml-2 text-[15px] text-black/40">on {user(s.viewerId)?.username}'s phone</span></span>}
                to={`/instagram/screen/${s.id}`}
              />
            ))}
            <Row label="New Home Feed" tone="action" onClick={() => setNewWhat('feed')} />
            <Row label="New Inbox" tone="action" onClick={() => setNewWhat('inbox')} />
          </Section>

          <Section header="Messages" footer="Direct messages use the same editor as Messages: pick the sender, add photos, reactions and replies.">
            {dms.map((c) => {
              const other = user(c.participantIds[0])
              return (
                <Row
                  key={c.id}
                  icon={<IgAvatar user={other} size={34} />}
                  label={<span>{c.isGroup ? c.groupName || 'Group' : other?.username}<span className="ml-2 text-[15px] text-black/40">on {user(c.povCharacterId)?.username}'s phone</span></span>}
                  to={`/instagram/dm/${c.id}`}
                />
              )
            })}
            <Row label="New Message" tone="action" to="/instagram/dm/new" chevron={false} />
          </Section>
        </>
      )}

      <ActionSheet
        open={pickStory}
        onClose={() => setPickStory(false)}
        title="Story"
        actions={(stories ?? []).map((s) => ({ label: s.title || 'Untitled Story', selected: s.id === storyId, onClick: () => setStoryId(s.id) }))}
      />
      <ActionSheet
        open={!!newWhat}
        onClose={() => setNewWhat(null)}
        title={newWhat === 'post' ? 'Who posts it?' : newWhat === 'story' ? 'Whose story?' : newWhat === 'live' ? "Who's live?" : 'Whose phone?'}
        actions={(people?.chars ?? []).map((c) => ({ label: people!.user(c.id).username, icon: <IgAvatar user={people!.user(c.id)} size={30} />, onClick: () => create(c.id) }))}
      />
    </Page>
  )
}
