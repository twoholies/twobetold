import { useActiveStory } from '../../lib/activeStory'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { createChat } from '../../db/messages'
import { Field, NavButton, Page, Section } from '../../ui/ios'
import Avatar from '../../ui/Avatar'
import { displayName } from '../drafting/common'

const Check = ({ on, round }: { on: boolean; round?: boolean }) => (
  <span className={`flex h-[24px] w-[24px] shrink-0 items-center justify-center ${round ? 'rounded-full' : 'rounded-[7px]'} border-2 ${on ? 'border-[#0b84fe] bg-[#0b84fe] text-white' : 'border-black/20'}`}>
    {on && <svg width="12" height="10" viewBox="0 0 12 10"><path d="M1 5l3.5 3.5L11 1" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
  </span>
)

export default function NewChat() {
  const navigate = useNavigate()
  const path = useLocation().pathname
  const app = path.startsWith('/instagram') ? 'instagram' : path.startsWith('/tiktok') ? 'tiktok' : 'imessage'
  const ig = app !== 'imessage'
  const home = app === 'imessage' ? '/messages' : `/${app}`
  const stories = useLiveQuery(() => db.projects.orderBy('updatedAt').reverse().toArray())
  const active = useActiveStory().storyId
  const [storyId, setStoryId] = useState('')
  const [pov, setPov] = useState('')
  const [others, setOthers] = useState<string[]>([])
  const [groupName, setGroupName] = useState('')
  const characters = useLiveQuery(() => (storyId ? db.characters.where({ projectId: storyId }).sortBy('createdAt') : []), [storyId]) ?? []

  useEffect(() => {
    if (!storyId && stories?.length) setStoryId(stories.some((x) => x.id === active) ? active : stories[0].id)
  }, [stories, storyId, active])
  useEffect(() => {
    setPov('')
    setOthers([])
  }, [storyId])

  const canCreate = storyId && pov && others.length > 0
  const create = async () => {
    if (!canCreate) return
    const id = await createChat({ projectId: storyId, povCharacterId: pov, participantIds: others, groupName, app })
    navigate(`${ig ? `${home}/dm` : '/messages'}/${id}`, { replace: true })
  }

  if (stories?.length === 0) {
    return (
      <Page title={ig ? 'New Message' : 'New Chat'} back={home} backLabel={app === 'instagram' ? 'Instagram' : app === 'tiktok' ? 'TikTok' : 'Messages'}>
        <div className="mx-4 rounded-[22px] bg-white px-6 py-8 text-center">
          <p className="text-[16px] text-black/60">Chats use the characters from a story. Create a story and add characters first.</p>
          <Link to="/drafting" className="mt-4 inline-block rounded-full bg-[var(--ui-ink)] px-5 py-2.5 font-semibold text-[var(--ui-on-ink)]">Open Drafting Kit</Link>
        </div>
      </Page>
    )
  }

  return (
    <Page title={ig ? 'New Message' : 'New Chat'} back={home} backLabel="Cancel" right={<NavButton onClick={create} bold label="Create">{canCreate ? 'Create' : <span className="opacity-40">Create</span>}</NavButton>}>
      <Section header="Story">
        {stories?.map((s) => (
          <button key={s.id} onClick={() => setStoryId(s.id)} className="flex min-h-[50px] w-full items-center gap-3 px-4 text-left text-[17px] active:bg-black/[0.05]">
            <Check on={storyId === s.id} round />
            <span className="truncate">{s.title || 'Untitled Story'}</span>
          </button>
        ))}
      </Section>

      {storyId && characters.length < 2 && (
        <div className="mx-4 mb-7 rounded-[18px] bg-[var(--ui-ink)]/10 px-4 py-3 text-[15px] text-black/70">
          This story needs at least two characters.{' '}
          <Link to={`/drafting/${storyId}/info?section=characters`} className="font-semibold text-[var(--ui-ink)]">Add characters</Link>
        </div>
      )}

      {characters.length >= 2 && (
        <>
          <Section header="Whose phone is this?" footer={app === 'tiktok' ? "The POV character's messages are on the right." : ig ? "The POV character's messages are the purple bubbles on the right." : "The POV character's messages are the blue bubbles on the right."}>
            {characters.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setPov(c.id)
                  setOthers((o) => o.filter((x) => x !== c.id))
                }}
                className="flex min-h-[54px] w-full items-center gap-3 px-4 text-left text-[17px] active:bg-black/[0.05]"
              >
                <Check on={pov === c.id} round />
                <Avatar assetId={c.avatarAssetId} name={displayName(c)} size={34} />
                <span className="truncate">{displayName(c)}</span>
              </button>
            ))}
          </Section>

          <Section header="Chatting with" footer="Pick one person for a 1-on-1 chat, or several for a group chat.">
            {characters.filter((c) => c.id !== pov).map((c) => {
              const on = others.includes(c.id)
              return (
                <button
                  key={c.id}
                  disabled={!pov}
                  onClick={() => setOthers((o) => (on ? o.filter((x) => x !== c.id) : [...o, c.id]))}
                  className="flex min-h-[54px] w-full items-center gap-3 px-4 text-left text-[17px] active:bg-black/[0.05] disabled:opacity-40"
                >
                  <Check on={on} />
                  <Avatar assetId={c.avatarAssetId} name={displayName(c)} size={34} />
                  <span className="min-w-0 flex-1 truncate">{displayName(c)}</span>
                  {c.contactName && <span className="truncate text-[14px] text-black/40">{c.contactName}</span>}
                </button>
              )
            })}
          </Section>

          {others.length > 1 && (
            <Section header="Group">
              <Field label="Group Name" value={groupName} onChange={setGroupName} placeholder="optional" />
            </Section>
          )}
        </>
      )}
    </Page>
  )
}
