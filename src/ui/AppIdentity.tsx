import { pickAvatar } from './AvatarCrop'
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type AppKey, type Character } from '../db/schema'
import { saveImage } from '../db/drafting'
import { suggestUsername } from '../db/instagram'
import { appAvatar, appNameOverride, setAppIdentity } from '../lib/appIdentity'
import Avatar from './Avatar'
import { Row, Section } from './ios'
import { ActionSheet } from './sheets'

const USERNAME_APPS: AppKey[] = ['instagram', 'tiktok', 'bereal', 'x']

/** The name a character has in an app when nothing is set for that app. */
export function defaultAppName(c: Character, app: AppKey) {
  return USERNAME_APPS.includes(app) ? suggestUsername(c) : c.contactName.trim() || c.name.trim() || 'Unnamed'
}

/** Per-app name and photo for every character of a story, without touching the character info. */
export function AppIdentitySection({ projectId, app, ids, header = 'Names & Photos in This App' }: { projectId?: string; app: AppKey; ids?: string[]; header?: string }) {
  const chars = useLiveQuery(() => (projectId ? db.characters.where({ projectId }).sortBy('createdAt') : []), [projectId]) ?? []
  const [open, setOpen] = useState<Character | null>(null)
  const list = ids ? chars.filter((c) => ids.includes(c.id)) : chars
  if (!list.length) return null
  const isUser = USERNAME_APPS.includes(app)
  const cur = open ? chars.find((c) => c.id === open.id) : undefined
  return (
    <Section header={header} footer={`Only used in this app. ${isUser ? 'Usernames' : 'Names'} and photos you set here don’t change the character info.`}>
      {list.map((c) => {
        const name = appNameOverride(c, app)
        const custom = c.apps?.[app]
        return (
          <Row
            key={c.id}
            icon={<Avatar assetId={appAvatar(c, app)} name={name ?? defaultAppName(c, app)} size={32} />}
            label={<span>{name ?? defaultAppName(c, app)}{custom && <span className="ml-2 text-[13px] text-[var(--ui-ink)]">custom</span>}</span>}
            detail={c.name}
            onClick={() => setOpen(c)}
          />
        )
      })}
      <ActionSheet
        open={!!cur}
        onClose={() => setOpen(null)}
        title={cur?.name}
        actions={cur ? [
          {
            label: isUser ? 'Change Username…' : 'Change Name…',
            onClick: () => {
              const v = prompt(isUser ? 'Username' : 'Name', appNameOverride(cur, app) ?? defaultAppName(cur, app))
              if (v !== null) setAppIdentity(cur.id, app, { name: isUser ? v.trim().replace(/^@+/, '').replace(/\s+/g, '') : v })
            },
          },
          {
            label: 'Change Photo…',
            onClick: async () => {
              const f = await pickAvatar(appAvatar(cur, app))
              if (f) setAppIdentity(cur.id, app, { avatarAssetId: await saveImage(f, undefined, 600) })
            },
          },
          ...(cur.apps?.[app]?.name ? [{ label: isUser ? 'Use Default Username' : 'Use Character Name', onClick: () => setAppIdentity(cur.id, app, { name: '' }) }] : []),
          ...(cur.apps?.[app]?.avatarAssetId ? [{ label: 'Use Character Photo', onClick: () => setAppIdentity(cur.id, app, { avatarAssetId: null }) }] : []),
        ] : []}
      />
    </Section>
  )
}
