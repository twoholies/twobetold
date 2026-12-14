import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Chat } from '../../db/schema'
import { deleteChat, updateChat, updateScreen } from '../../db/messages'
import { saveImage } from '../../db/drafting'
import { pickFile } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, Toggle } from '../../ui/ios'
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
  const chars = new Map(characters.map((c) => [c.id, c]))
  const [groupName, setGroupName] = useDraft(chat.groupName ?? '', (v) => updateChat(chat.id, { groupName: v.trim() || undefined }))
  const [time, setTime] = useDraft(chat.screen.time, (v) => updateScreen(chat.id, { time: v }))
  const [photoSheet, setPhotoSheet] = useState(false)
  const s = chat.screen

  const toggleMember = (id: string) => {
    const on = chat.participantIds.includes(id)
    const next = on ? chat.participantIds.filter((x) => x !== id) : [...chat.participantIds, id]
    if (next.length === 0) return
    updateChat(chat.id, { participantIds: next, isGroup: next.length > 1 })
  }
  const choosePhoto = async () => {
    const file = await pickFile('image/*')
    if (file) updateChat(chat.id, { groupAvatarAssetId: await saveImage(file, chat.groupAvatarAssetId, 512) })
  }
  const remove = async () => {
    if (!confirm('Delete this chat and all its messages?')) return
    await deleteChat(chat.id)
    navigate('/messages', { replace: true })
  }

  return (
    <Page title="Chat Settings" back={`/messages/${chat.id}`} backLabel="Chat">
      <div className="mb-6 flex flex-col items-center gap-2">
        <button onClick={() => chat.isGroup && (chat.groupAvatarAssetId ? setPhotoSheet(true) : choosePhoto())} disabled={!chat.isGroup}>
          <ChatAvatar chat={chat} chars={chars} size={88} />
        </button>
        <div className="text-[20px] font-semibold">{chatTitle(chat, chars)}</div>
        {chat.isGroup && (
          <button onClick={() => (chat.groupAvatarAssetId ? setPhotoSheet(true) : choosePhoto())} className="text-[15px] text-[#007aff]">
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
            right={chat.povCharacterId === c.id ? <span className="text-[#007aff]">✓</span> : undefined}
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
            right={chat.participantIds.includes(c.id) ? <span className="text-[#007aff]">✓</span> : undefined}
          />
        ))}
      </Section>

      <Section header="Screen" footer="Used for the status bar and the back-button badge in the preview and in exported screenshots.">
        <Field label="Time" value={time} onChange={setTime} placeholder="9:41" />
        <div className="flex min-h-[50px] items-center gap-3 px-4">
          <span className="w-[104px] shrink-0 text-[17px]">Battery</span>
          <input type="range" min={1} max={100} value={s.battery} onChange={(e) => updateScreen(chat.id, { battery: Number(e.target.value) })} className="flex-1 accent-[#34c759]" />
          <span className="w-10 text-right text-[15px] text-black/50">{s.battery}%</span>
        </div>
        <Row label="Battery %" right={<Toggle checked={!!s.showBatteryPercent} onChange={(v) => updateScreen(chat.id, { showBatteryPercent: v })} />} />
        <Row label="Charging" right={<Toggle checked={!!s.charging} onChange={(v) => updateScreen(chat.id, { charging: v })} />} />
        <div className="flex min-h-[50px] items-center gap-3 px-4">
          <span className="w-[104px] shrink-0 text-[17px]">Signal</span>
          <div className="flex flex-1 gap-1">
            {[0, 1, 2, 3, 4].map((n) => (
              <button key={n} onClick={() => updateScreen(chat.id, { signal: n })} className={`h-8 flex-1 rounded-full text-[14px] ${s.signal === n ? 'bg-[#007aff] text-white' : 'bg-black/[0.06]'}`}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <Row label="Wi-Fi" right={<Toggle checked={s.wifi} onChange={(v) => updateScreen(chat.id, { wifi: v })} />} />
        {!s.wifi && (
          <div className="flex min-h-[50px] items-center gap-3 px-4">
            <span className="w-[104px] shrink-0 text-[17px]">Cellular</span>
            <div className="flex flex-1 gap-1">
              {['', 'LTE', '4G', '5G'].map((v) => (
                <button key={v} onClick={() => updateScreen(chat.id, { cellular: v || undefined })} className={`h-8 flex-1 rounded-full text-[14px] ${(s.cellular ?? '') === v ? 'bg-[#007aff] text-white' : 'bg-black/[0.06]'}`}>
                  {v || 'None'}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="flex min-h-[50px] items-center gap-3 px-4">
          <span className="w-[104px] shrink-0 text-[17px]">Next to Time</span>
          <div className="flex flex-1 gap-1">
            {([['none', 'None'], ['moon', 'Focus'], ['location', 'Location']] as const).map(([v, label]) => (
              <button key={v} onClick={() => updateScreen(chat.id, { statusIcon: v })} className={`h-8 flex-1 rounded-full text-[14px] ${(s.statusIcon ?? 'none') === v ? 'bg-[#007aff] text-white' : 'bg-black/[0.06]'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex min-h-[50px] items-center gap-3 px-4">
          <span className="w-[104px] shrink-0 text-[17px]">Unread Badge</span>
          <input
            type="number" inputMode="numeric" min={0} max={9999} placeholder="none"
            value={s.unreadCount || ''}
            onChange={(e) => updateScreen(chat.id, { unreadCount: Math.max(0, Math.min(9999, Number(e.target.value) || 0)) || undefined })}
            className="min-w-0 flex-1 bg-transparent text-right text-[17px] outline-none"
          />
        </div>
        <Row label="Dark Mode" right={<Toggle checked={s.darkMode} onChange={(v) => updateScreen(chat.id, { darkMode: v })} />} />
        <div className="flex min-h-[50px] items-center gap-3 px-4">
          <span className="w-[104px] shrink-0 text-[17px]">Screen Size</span>
          <div className="flex flex-1 gap-1">
            {([['pro', 'iPhone Pro'], ['max', 'Pro Max']] as const).map(([v, label]) => (
              <button key={v} onClick={() => updateScreen(chat.id, { device: v })} className={`h-8 flex-1 rounded-full text-[14px] ${(s.device ?? 'pro') === v ? 'bg-[#007aff] text-white' : 'bg-black/[0.06]'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </Section>

      <Section>
        <Row label="Delete Chat" tone="danger" onClick={remove} />
      </Section>

      <ActionSheet
        open={photoSheet}
        onClose={() => setPhotoSheet(false)}
        actions={[
          { label: 'Choose New Photo', onClick: choosePhoto },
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
