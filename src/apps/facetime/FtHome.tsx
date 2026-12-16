import { AppIdentitySection } from '../../ui/AppIdentity'
import { useEffect, useState } from 'react'
import { AppModeButton } from '../../ui/AppMode'
import { Link, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Call } from '../../db/schema'
import { createCall } from '../../db/facetime'
import { Page, Row, Section } from '../../ui/ios'
import { ActionSheet } from '../../ui/sheets'
import Avatar from '../../ui/Avatar'
import { displayName } from '../drafting/common'
import { callName } from './CallScreen'

const KEY = 'ft.story'

export default function FtHome() {
  const navigate = useNavigate()
  const stories = useLiveQuery(() => db.projects.orderBy('updatedAt').reverse().toArray())
  const [storyId, setStoryId] = useState(() => localStorage.getItem(KEY) ?? localStorage.getItem('ig.story') ?? '')
  const [pickStory, setPickStory] = useState(false)
  const [newKind, setNewKind] = useState<Call['kind'] | null>(null)
  useEffect(() => {
    if (stories?.length && !stories.some((s) => s.id === storyId)) setStoryId(stories[0].id)
  }, [stories, storyId])
  useEffect(() => {
    if (storyId) localStorage.setItem(KEY, storyId)
  }, [storyId])

  const chars = useLiveQuery(() => (storyId ? db.characters.where({ projectId: storyId }).sortBy('createdAt') : []), [storyId])
  const calls = useLiveQuery(() => (storyId ? db.calls.where({ projectId: storyId }).reverse().sortBy('updatedAt') : []), [storyId]) ?? []
  const story = stories?.find((s) => s.id === storyId)
  const char = (id?: string) => chars?.find((c) => c.id === id)

  const create = async (ownerId: string) => {
    if (!storyId || !newKind) return
    const other = chars?.find((c) => c.id !== ownerId)
    navigate(`/facetime/call/${await createCall(storyId, newKind, ownerId, other?.id)}`)
  }

  if (stories?.length === 0) {
    return (
      <Page title="FaceTime" back="/home" backLabel="Home" right={<AppModeButton app="facetime" />}>
        <div className="mx-4 rounded-[22px] bg-white px-6 py-8 text-center">
          <p className="text-[16px] text-black/60">FaceTime uses the characters from a story. Create a story and add characters first.</p>
          <Link to="/drafting" className="mt-4 inline-block rounded-full bg-maroon px-5 py-2.5 font-semibold text-cream">Open Drafting Kit</Link>
        </div>
      </Page>
    )
  }

  return (
    <Page title="FaceTime" back="/home" backLabel="Home" right={<AppModeButton app="facetime" />}>
      <Section header="Story">
        <Row label={story?.title || 'Untitled Story'} detail={stories && stories.length > 1 ? 'Change' : undefined} onClick={stories && stories.length > 1 ? () => setPickStory(true) : undefined} />
      </Section>
      <AppIdentitySection projectId={storyId} app="facetime" />

      {chars && chars.length === 0 && (
        <div className="mx-4 mb-7 rounded-[18px] bg-[#007aff]/10 px-4 py-3 text-[15px] text-black/70">
          This story has no characters yet.{' '}
          <Link to={`/drafting/${storyId}/info?section=characters`} className="font-semibold text-[#007aff]">Add characters</Link>
        </div>
      )}

      {chars && chars.length > 0 && (
        <Section header="Calls" footer="Voice and video calls with subtitles for what both characters say.">
          {calls.map((c) => {
            const other = char(c.otherId)
            return (
              <Row
                key={c.id}
                icon={<Avatar assetId={other?.avatarAssetId} name={callName(c, other)} size={34} />}
                label={
                  <span>
                    {callName(c, other)}
                    <span className="ml-2 text-[15px] text-black/40">{c.kind === 'voice' ? 'Voice' : 'Video'} · on {displayName(char(c.ownerId))}'s phone</span>
                  </span>
                }
                to={`/facetime/call/${c.id}`}
              />
            )
          })}
          <Row label="New Voice Call" tone="action" onClick={() => setNewKind('voice')} />
          <Row label="New Video Call" tone="action" onClick={() => setNewKind('video')} />
        </Section>
      )}

      <ActionSheet
        open={pickStory}
        onClose={() => setPickStory(false)}
        title="Story"
        actions={(stories ?? []).map((s) => ({ label: s.title || 'Untitled Story', selected: s.id === storyId, onClick: () => setStoryId(s.id) }))}
      />
      <ActionSheet
        open={!!newKind}
        onClose={() => setNewKind(null)}
        title="Whose phone?"
        actions={(chars ?? []).map((c) => ({ label: displayName(c), icon: <Avatar assetId={c.avatarAssetId} name={displayName(c)} size={30} />, onClick: () => create(c.id) }))}
      />
    </Page>
  )
}
