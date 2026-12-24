import { pickAvatar } from '../../ui/AvatarCrop'
import { asApp } from '../../lib/appIdentity'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Character, type LockNotif, type LockScreen } from '../../db/schema'
import { removeNotif, updateNotif } from '../../db/lockscreen'
import { saveImage } from '../../db/drafting'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, TextArea } from '../../ui/ios'
import Avatar from '../../ui/Avatar'
import { Missing, displayName } from '../drafting/common'
import { Photo } from '../instagram/common'
import { AppTile, LOCK_APPS, lockAppName } from './icons'

export default function NotifEditor() {
  const { id = '', nid = '' } = useParams()
  const l = useLiveQuery(() => db.lockScreens.get(id).then((x) => x ?? null), [id])
  const chars = useLiveQuery(async () => (l ? (await db.characters.where({ projectId: l.projectId }).sortBy('createdAt')).map((c) => asApp(c, 'lockscreen')) : undefined), [l?.projectId])
  if (l === null) return <Missing what="Lock Screen" />
  if (!l || !chars) return null
  const n = l.notifs.find((x) => x.id === nid)
  if (!n) return <Missing what="Notification" />
  return <Form key={n.id} l={l} n={n} chars={chars} />
}

function Form({ l, n, chars }: { l: LockScreen; n: LockNotif; chars: Character[] }) {
  const navigate = useNavigate()
  const set = (c: Partial<LockNotif>) => updateNotif(l.id, n.id, c)
  const [title, setTitle] = useDraft(n.title, (v) => set({ title: v }))
  const [text, setText] = useDraft(n.text, (v) => set({ text: v }))
  const [time, setTime] = useDraft(n.time, (v) => set({ time: v }))
  const sender = chars.find((c) => c.id === n.senderId)
  const back = `/lockscreen/screen/${l.id}`
  const chip = (on: boolean) => `flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[14px] font-medium ${on ? 'bg-[var(--ui-ink)] text-[var(--ui-on-ink)]' : 'bg-black/[0.06]'}`

  return (
    <Page title="Notification" back={back} backLabel="Lock Screen">
      <Section header="App">
        <div className="grid grid-cols-3 gap-2 px-3 py-3">
          {LOCK_APPS.map((a) => (
            <button
              key={a.key}
              type="button"
              aria-pressed={n.app === a.key}
              onClick={() => set({ app: a.key })}
              className={`flex flex-col items-center gap-1.5 rounded-[14px] py-2.5 text-[13px] ${n.app === a.key ? 'bg-[var(--ui-ink)]/12 font-semibold text-[var(--ui-ink)] ring-2 ring-[var(--ui-ink)]' : 'bg-black/[0.04]'}`}
            >
              <AppTile app={a.key} size={40} />
              {a.name}
            </button>
          ))}
        </div>
      </Section>

      <Section header="From" footer="The photo shows with a small app icon. With no one picked, the big app icon is shown.">
        <div className="flex gap-1.5 overflow-x-auto px-4 py-3">
          <button type="button" onClick={() => set({ senderId: undefined })} className={chip(!n.senderId)}>
            <span className="pl-2">App only</span>
          </button>
          {chars.filter((c) => c.id !== l.ownerId).concat(chars.filter((c) => c.id === l.ownerId)).map((c) => (
            <button key={c.id} type="button" aria-pressed={n.senderId === c.id} onClick={() => set({ senderId: c.id })} className={chip(n.senderId === c.id)}>
              <Avatar assetId={c.avatarAssetId} name={displayName(c)} size={26} />
              {displayName(c)}
            </button>
          ))}
        </div>
        <Row
          icon={<Photo assetId={n.avatarAssetId} className="h-[34px] w-[34px] rounded-full" />}
          label={n.avatarAssetId ? 'Change Photo' : 'Custom Photo'}
          tone="action"
          onClick={async () => { const f = await pickAvatar(n.avatarAssetId); if (f) set({ avatarAssetId: await saveImage(f, n.avatarAssetId, 400) }) }}
        />
        {n.avatarAssetId && <Row label="Remove Custom Photo" tone="danger" onClick={async () => { await db.assets.delete(n.avatarAssetId!); set({ avatarAssetId: undefined }) }} />}
      </Section>

      <Section footer="Title empty = the sender’s name (or the app name).">
        <Field label="Title" value={title} onChange={setTitle} placeholder={sender ? displayName(sender) : lockAppName(n.app)} />
        <Field label="Time" value={time} onChange={setTime} placeholder="now" />
      </Section>
      <Section header="Message">
        <TextArea value={text} onChange={setText} placeholder="Message" minRows={2} />
      </Section>

      <Section>
        <Row label="Delete Notification" tone="danger" onClick={async () => { await removeNotif(l.id, n.id); navigate(back, { replace: true }) }} />
      </Section>
    </Page>
  )
}
