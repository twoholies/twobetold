import { AppIdentitySection } from '../../ui/AppIdentity'
import { useEffect, useState } from 'react'
import { AppModeButton } from '../../ui/AppMode'
import { Link, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { createTtInbox, createTtLive, createTtVideo, ensureTtProfile } from '../../db/tiktok'
import { Page, Row, Section } from '../../ui/ios'
import { ActionSheet } from '../../ui/sheets'
import { IgAvatar, Photo } from '../instagram/common'
import { useTtPeople } from './common'

const KEY = 'tt.story'

export default function TtHome() {
  const navigate = useNavigate()
  const stories = useLiveQuery(() => db.projects.orderBy('updatedAt').reverse().toArray())
  const [storyId, setStoryId] = useState(() => localStorage.getItem(KEY) ?? localStorage.getItem('ig.story') ?? '')
  const [pickStory, setPickStory] = useState(false)
  const [newWhat, setNewWhat] = useState<'video' | 'live' | 'inbox' | null>(null)
  useEffect(() => {
    if (stories?.length && !stories.some((s) => s.id === storyId)) setStoryId(stories[0].id)
  }, [stories, storyId])
  useEffect(() => {
    if (storyId) localStorage.setItem(KEY, storyId)
  }, [storyId])

  const people = useTtPeople(storyId || undefined)
  const videos = useLiveQuery(() => (storyId ? db.ttVideos.where({ projectId: storyId }).reverse().sortBy('updatedAt') : []), [storyId]) ?? []
  const lives = useLiveQuery(() => (storyId ? db.ttLives.where({ projectId: storyId }).reverse().sortBy('updatedAt') : []), [storyId]) ?? []
  const inboxes = useLiveQuery(() => (storyId ? db.ttInboxes.where({ projectId: storyId }).reverse().sortBy('updatedAt') : []), [storyId]) ?? []
  const dms = useLiveQuery(() => (storyId ? db.chats.where({ projectId: storyId }).filter((c) => c.app === 'tiktok').reverse().sortBy('updatedAt') : []), [storyId]) ?? []
  const story = stories?.find((s) => s.id === storyId)
  const user = (id: string) => people?.user(id)

  const openProfile = async (charId: string) => {
    const c = people?.chars.find((x) => x.id === charId)
    if (c) navigate(`/tiktok/profile/${await ensureTtProfile(c)}`)
  }
  const create = async (charId: string) => {
    if (!storyId || !newWhat) return
    if (newWhat === 'video') navigate(`/tiktok/video/${await createTtVideo(storyId, charId)}`)
    if (newWhat === 'live') navigate(`/tiktok/live/${await createTtLive(storyId, charId)}`)
    if (newWhat === 'inbox') navigate(`/tiktok/inbox/${await createTtInbox(storyId, charId)}`)
  }

  if (stories?.length === 0) {
    return (
      <Page title="TikTok" back="/home" backLabel="Home" right={<AppModeButton app="tiktok" />}>
        <div className="mx-4 rounded-[22px] bg-white px-6 py-8 text-center">
          <p className="text-[16px] text-black/60">TikTok uses the characters from a story. Create a story and add characters first.</p>
          <Link to="/drafting" className="mt-4 inline-block rounded-full bg-maroon px-5 py-2.5 font-semibold text-cream">Open Drafting Kit</Link>
        </div>
      </Page>
    )
  }

  return (
    <Page title="TikTok" back="/home" backLabel="Home" right={<AppModeButton app="tiktok" />}>
      <Section header="Story">
        <Row label={story?.title || 'Untitled Story'} detail={stories && stories.length > 1 ? 'Change' : undefined} onClick={stories && stories.length > 1 ? () => setPickStory(true) : undefined} />
      </Section>
      <AppIdentitySection projectId={storyId} app="tiktok" />

      {people && people.chars.length === 0 && (
        <div className="mx-4 mb-7 rounded-[18px] bg-[#007aff]/10 px-4 py-3 text-[15px] text-black/70">
          This story has no characters yet.{' '}
          <Link to={`/drafting/${storyId}/info?section=characters`} className="font-semibold text-[#007aff]">Add characters</Link>
        </div>
      )}

      {people && people.chars.length > 0 && (
        <>
          <Section header="Profiles" footer="Username, name, bio, Following / Followers / Likes and the video grid.">
            {people.chars.map((c) => {
              const u = people.user(c.id)
              return <Row key={c.id} icon={<IgAvatar user={u} size={34} />} label={<span>@{u.username}<span className="ml-2 text-[15px] text-black/40">{u.name}</span></span>} chevron onClick={() => openProfile(c.id)} />
            })}
          </Section>

          <Section header="Videos" footer="The For You screen, or its comments sheet.">
            {videos.map((v) => (
              <Row
                key={v.id}
                icon={<Photo assetId={v.assetId} className="h-[40px] w-[30px] rounded-[6px]" />}
                label={<span>@{user(v.authorId)?.username}<span className="ml-2 text-[15px] text-black/40">{v.caption || 'No caption'}</span></span>}
                to={`/tiktok/video/${v.id}`}
              />
            ))}
            <Row label="New Video" tone="action" onClick={() => setNewWhat('video')} />
          </Section>

          <Section header="LIVE">
            {lives.map((l) => (
              <Row key={l.id} icon={<IgAvatar user={user(l.authorId)} size={34} />} label={<span>@{user(l.authorId)?.username}<span className="ml-2 text-[15px] text-black/40">{l.viewers} viewers</span></span>} to={`/tiktok/live/${l.id}`} />
            ))}
            <Row label="New LIVE" tone="action" onClick={() => setNewWhat('live')} />
          </Section>

          <Section header="Inbox & Messages" footer="Messages use the same editor as Messages, with TikTok's look.">
            {inboxes.map((s) => (
              <Row key={s.id} icon={<IgAvatar user={user(s.viewerId)} size={34} />} label={<span>Inbox<span className="ml-2 text-[15px] text-black/40">on @{user(s.viewerId)?.username}'s phone</span></span>} to={`/tiktok/inbox/${s.id}`} />
            ))}
            <Row label="New Inbox" tone="action" onClick={() => setNewWhat('inbox')} />
            {dms.map((c) => {
              const other = user(c.participantIds[0])
              return (
                <Row
                  key={c.id}
                  icon={<IgAvatar user={other} size={34} />}
                  label={<span>{c.isGroup ? c.groupName || 'Group' : other?.name || other?.username}<span className="ml-2 text-[15px] text-black/40">on @{user(c.povCharacterId)?.username}'s phone</span></span>}
                  to={`/tiktok/dm/${c.id}`}
                />
              )
            })}
            <Row label="New Message" tone="action" to="/tiktok/dm/new" chevron={false} />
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
        title={newWhat === 'video' ? 'Who posts it?' : newWhat === 'live' ? "Who's live?" : 'Whose phone?'}
        actions={(people?.chars ?? []).map((c) => ({ label: `@${people!.user(c.id).username}`, icon: <IgAvatar user={people!.user(c.id)} size={30} />, onClick: () => create(c.id) }))}
      />
    </Page>
  )
}
