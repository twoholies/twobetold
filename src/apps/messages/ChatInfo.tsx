import { pickAvatar } from '../../ui/AvatarCrop'
import { AppIdentitySection } from '../../ui/AppIdentity'
import { asApp } from '../../lib/appIdentity'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Chat } from '../../db/schema'
import { deleteChat, updateChat, updateScreen } from '../../db/messages'
import { linkChat, saveImage } from '../../db/drafting'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, Toggle } from '../../ui/ios'
import { ScreenSection } from '../../ui/ScreenSection'
import { Choice } from '../instagram/editor'
import { ActionSheet } from '../../ui/sheets'
import Avatar from '../../ui/Avatar'
import { Missing } from '../drafting/common'
import { ChatAvatar } from './PhoneScreen'
import { chatTitle, contactName } from './names'

export default function ChatInfo() {
  const { chatId = '' } = useParams()
  const chat = useLiveQuery(() => db.chats.get(chatId).then((c) => c ?? null), [chatId])
  if (chat === null) return <Missing what="Chat" />
  if (!chat) return null
  return <InfoForm chat={chat} />
}

function InfoForm({ chat }: { chat: Chat }) {
  const navigate = useNavigate()
  const characters = useLiveQuery(() => db.characters.where({ projectId: chat.projectId }).sortBy('createdAt'), [chat.projectId]) ?? []
  const chars = new Map(characters.map((c) => [c.id, asApp(c, 'messages')]))
  const [groupName, setGroupName] = useDraft(chat.groupName ?? '', (v) => updateChat(chat.id, { groupName: v.trim() || undefined }))
  const [photoSheet, setPhotoSheet] = useState(false)
  const ig = chat.ig ?? {}
  const setIg = (c: Partial<NonNullable<Chat['ig']>>) => updateChat(chat.id, { ig: { ...chat.ig, ...c } })
  const [active, setActive] = useDraft(ig.active ?? 'Active now', (v) => setIg({ active: v.trim() }))
  const [note, setNote] = useDraft(ig.note ?? "You don't follow each other on Instagram", (v) => setIg({ note: v.trim() }))
  const tt = chat.tt ?? {}
  const setTt = (c: Partial<NonNullable<Chat['tt']>>) => updateChat(chat.id, { tt: { ...chat.tt, ...c } })
  const [ttStatus, setTtStatus] = useDraft(tt.active ?? '', (v) => setTt({ active: v.trim() || undefined }))
  const [ttNote, setTtNote] = useDraft(tt.note ?? 'You are friends on TikTok', (v) => setTt({ note: v.trim() }))
  const s = chat.screen
  const chapters = useLiveQuery(() => db.chapters.where('[projectId+order]').between([chat.projectId, -Infinity], [chat.projectId, Infinity]).toArray(), [chat.projectId]) ?? []
  const [chapterSheet, setChapterSheet] = useState(false)
  const chapter = chapters.find((c) => c.id === chat.chapterId)
  const home = chat.app === 'instagram' ? '/instagram' : chat.app === 'tiktok' ? '/tiktok' : '/messages'
  const base = chat.app === 'instagram' || chat.app === 'tiktok' ? `${home}/dm` : '/messages'

  const toggleMember = (id: string) => {
    const on = chat.participantIds.includes(id)
    const next = on ? chat.participantIds.filter((x) => x !== id) : [...chat.participantIds, id]
    if (next.length === 0) return
    updateChat(chat.id, { participantIds: next, isGroup: next.length > 1 })
  }
  const choosePhoto = async () => {
    const file = await pickAvatar(chat.groupAvatarAssetId)
    if (file) updateChat(chat.id, { groupAvatarAssetId: await saveImage(file, chat.groupAvatarAssetId, 512) })
  }
  const remove = async () => {
    if (!confirm('Delete this chat and all its messages?')) return
    await deleteChat(chat.id)
    navigate(home, { replace: true })
  }

  return (
    <Page title="Chat Settings" back={`${base}/${chat.id}`} backLabel="Chat">
      <div className="mb-6 flex flex-col items-center gap-2">
        <button onClick={() => chat.isGroup && (chat.groupAvatarAssetId ? setPhotoSheet(true) : choosePhoto())} disabled={!chat.isGroup}>
          <ChatAvatar chat={chat} chars={chars} size={88} />
        </button>
        <div className="text-[20px] font-semibold">{chatTitle(chat, chars)}</div>
        {chat.isGroup && (
          <button onClick={() => (chat.groupAvatarAssetId ? setPhotoSheet(true) : choosePhoto())} className="text-[15px] text-[var(--ui-ink)]">
            {chat.groupAvatarAssetId ? 'Edit Group Photo' : 'Add Group Photo'}
          </button>
        )}
      </div>

      {chat.isGroup && (
        <Section>
          <Field label="Group Name" value={groupName} onChange={setGroupName} placeholder="names of members" />
        </Section>
      )}

      <Section header="Phone of" footer="Blue bubbles are sent from this character's phone. Names in the header use each character's Contact Name.">
        {characters.map((c) => (
          <Row
            key={c.id}
            icon={<Avatar assetId={c.avatarAssetId} name={contactName(c)} size={30} />}
            label={c.name || contactName(c)}
            onClick={() => updateChat(chat.id, { povCharacterId: c.id, participantIds: chat.participantIds.filter((x) => x !== c.id).length ? chat.participantIds.filter((x) => x !== c.id) : chat.participantIds })}
            right={chat.povCharacterId === c.id ? <span className="text-[var(--ui-ink)]">✓</span> : undefined}
          />
        ))}
      </Section>

      <Section header="Members">
        {characters.filter((c) => c.id !== chat.povCharacterId).map((c) => (
          <Row
            key={c.id}
            icon={<Avatar assetId={c.avatarAssetId} name={contactName(c)} size={30} />}
            label={contactName(c)}
            onClick={() => toggleMember(c.id)}
            right={chat.participantIds.includes(c.id) ? <span className="text-[var(--ui-ink)]">✓</span> : undefined}
          />
        ))}
      </Section>

      {chat.app === 'instagram' && (
        <Section header="Instagram" footer="Leave Status or Intro Line empty to hide them. The intro line sits under the follower count at the top of the chat.">
          <Field label="Status" value={active} onChange={setActive} placeholder="Active 4m ago" />
          <Choice label="Avatar" value={ig.ring ?? 'none'} options={[['none', 'Plain'], ['story', 'Story ring'], ['active', 'Green dot']] as const} onChange={(v) => setIg({ ring: v })} />
          <Field label="Intro Line" value={note} onChange={setNote} placeholder="optional" />
          <Choice label="Their Bubbles" value={ig.recv ?? 'dark'} options={[['dark', 'Dark'], ['gray', 'Light gray']] as const} onChange={(v) => setIg({ recv: v })} />
        </Section>
      )}

      {chat.app === 'tiktok' && (
        <Section header="TikTok" footer="Status shows under the name (empty = their @username). The intro line sits under their profile at the top of the chat.">
          <Field label="Status" value={ttStatus} onChange={setTtStatus} placeholder="Active now" />
          <Row label="Online Dot" right={<Toggle checked={!!tt.online} onChange={(v) => setTt({ online: v })} />} />
          <Field label="Intro Line" value={ttNote} onChange={setTtNote} placeholder="optional" />
          <Choice label="Your Bubbles" value={tt.sent ?? 'blue'} options={[['blue', 'Blue'], ['gray', 'Gray']] as const} onChange={(v) => setTt({ sent: v })} />
        </Section>
      )}

      {!chat.app || chat.app === 'imessage' ? <AppIdentitySection projectId={chat.projectId} app="messages" ids={[chat.povCharacterId, ...chat.participantIds]} header="Names & Photos in Messages" /> : null}
      <Section header="Story" footer="The chapter this chat happens in. It shows in that chapter's Blueprint (Drafting Kit).">
        <Row label="Chapter" detail={chapter?.title ?? 'None'} onClick={() => setChapterSheet(true)} chevron />
        {chapter && <Row label="Open Chapter" tone="action" to={`/drafting/${chat.projectId}/chapters/${chapter.id}?tab=blueprint`} />}
      </Section>
      <ActionSheet
        open={chapterSheet}
        onClose={() => setChapterSheet(false)}
        title={chapters.length ? 'Chapter' : 'This story has no chapters yet. Add them in Drafting Kit.'}
        actions={[
          { label: 'None', selected: !chat.chapterId, onClick: () => linkChat(chat.id, undefined) },
          ...chapters.map((c) => ({ label: c.title, selected: c.id === chat.chapterId, onClick: () => linkChat(chat.id, c.id) })),
        ]}
      />

      <ScreenSection s={s} onChange={(c) => updateScreen(chat.id, c)} unread footer="Used for the status bar and the back-button badge in the preview and in exported screenshots." />

      <Section>
        <Row label="Delete Chat" tone="danger" onClick={remove} />
      </Section>

      <ActionSheet
        open={photoSheet}
        onClose={() => setPhotoSheet(false)}
        actions={[
          { label: 'Move & Scale or Replace', onClick: choosePhoto },
          {
            label: 'Remove Photo', tone: 'danger',
            onClick: async () => {
              if (chat.groupAvatarAssetId) await db.assets.delete(chat.groupAvatarAssetId)
              updateChat(chat.id, { groupAvatarAssetId: undefined })
            },
          },
        ]}
      />
    </Page>
  )
}
