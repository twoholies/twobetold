import { pickAvatar } from '../../ui/AvatarCrop'
import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Character } from '../../db/schema'
import { deleteCharacter, saveImage, updateCharacter } from '../../db/drafting'
import { setCharacterUsername, suggestUsername } from '../../db/instagram'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, TextArea } from '../../ui/ios'
import { ActionSheet } from '../../ui/sheets'
import Avatar from '../../ui/Avatar'
import { DeleteButton } from '../../ui/Sortable'
import { displayName, Missing } from './common'

export default function CharacterPage() {
  const { characterId = '' } = useParams()
  const c = useLiveQuery(() => db.characters.get(characterId).then((x) => x ?? null), [characterId])
  if (c === null) return <Missing what="Character" />
  if (!c) return null
  return <CharacterForm c={c} />
}

function RelationRow({ c, index, others }: { c: Character; index: number; others: Character[] }) {
  const rel = c.relations[index]
  const other = others.find((o) => o.id === rel.characterId)
  const [label, setLabel] = useDraft(rel.label, (v) =>
    updateCharacter(c.id, { relations: c.relations.map((r, i) => (i === index ? { ...r, label: v } : r)) }),
  )
  return (
    <div className="flex min-h-[54px] items-center gap-3 px-4">
      <DeleteButton onClick={() => updateCharacter(c.id, { relations: c.relations.filter((_, i) => i !== index) })} />
      <Avatar assetId={other?.avatarAssetId} name={displayName(other)} size={32} />
      <span className="w-24 shrink-0 truncate text-[17px]">{displayName(other)}</span>
      <input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="best friend, ex, sister…"
        className="min-w-0 flex-1 bg-transparent py-3 text-[17px] text-black/70 outline-none placeholder:text-black/25"
      />
    </div>
  )
}

function CharacterForm({ c }: { c: Character }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const isNew = params.get('new') === '1'
  const [name, setName] = useDraft(c.name, (v) => updateCharacter(c.id, { name: v }))
  const [contact, setContact] = useDraft(c.contactName, (v) => updateCharacter(c.id, { contactName: v }))
  const [username, setUsername] = useDraft(c.username ?? '', (v) => setCharacterUsername(c.id, v))
  const [age, setAge] = useDraft(c.age ?? '', (v) => updateCharacter(c.id, { age: v }))
  const [desc, setDesc] = useDraft(c.description, (v) => updateCharacter(c.id, { description: v }))
  const [photoSheet, setPhotoSheet] = useState(false)
  const [relSheet, setRelSheet] = useState(false)
  const others = useLiveQuery(
    () => db.characters.where({ projectId: c.projectId }).filter((o) => o.id !== c.id).sortBy('createdAt'),
    [c.id, c.projectId],
  ) ?? []

  const choosePhoto = async () => {
    const file = await pickAvatar(c.avatarAssetId)
    if (file) updateCharacter(c.id, { avatarAssetId: await saveImage(file, c.avatarAssetId, 512) })
  }
  const removePhoto = async () => {
    if (c.avatarAssetId) await db.assets.delete(c.avatarAssetId)
    updateCharacter(c.id, { avatarAssetId: undefined })
  }
  const remove = async () => {
    if (!confirm(`Delete ${displayName(c)}?\n\nTheir dialogue lines will be kept without a speaker.`)) return
    await deleteCharacter(c.id)
    navigate(`/drafting/${c.projectId}/info?section=characters`, { replace: true })
  }

  return (
    <Page title={name || contact || (isNew ? 'New Character' : 'Unnamed')} back={`/drafting/${c.projectId}/info?section=characters`} backLabel="Story Info">
      <div className="mb-6 flex flex-col items-center">
        <button onClick={() => (c.avatarAssetId ? setPhotoSheet(true) : choosePhoto())} className="active:opacity-70">
          <Avatar assetId={c.avatarAssetId} name={name || contact} size={110} />
        </button>
        <button onClick={() => (c.avatarAssetId ? setPhotoSheet(true) : choosePhoto())} className="mt-2 text-[15px] text-[var(--ui-ink)]">
          {c.avatarAssetId ? 'Edit Photo' : 'Add Photo'}
        </button>
      </div>

      <Section footer="Contact Name is how this character is saved in the POV's phone (shown in Messages). Username is their Instagram handle, used everywhere in the Instagram app.">
        <Field label="Name" value={name} onChange={setName} placeholder="Cayden" />
        <Field label="Contact Name" value={contact} onChange={setContact} placeholder="cay 🐯" />
        <Field label="Username" value={username} onChange={setUsername} placeholder={suggestUsername({ ...c, username: undefined })} />
        <Field label="Age" value={age} onChange={setAge} placeholder="21" />
      </Section>

      <Section header="Description">
        <TextArea value={desc} onChange={setDesc} placeholder="Personality, looks, backstory…" minRows={4} />
      </Section>

      <Section header="Relations">
        {c.relations.map((r, i) => (
          <RelationRow key={`${r.characterId}-${i}`} c={c} index={i} others={others} />
        ))}
        <Row
          label="Add Relation"
          tone="action"
          disabled={!others.length}
          onClick={() => setRelSheet(true)}
          detail={others.length ? undefined : <span className="text-[13px]">add more characters first</span>}
        />
      </Section>

      <Section>
        <Row label="Delete Character" tone="danger" onClick={remove} />
      </Section>

      <ActionSheet
        open={photoSheet}
        onClose={() => setPhotoSheet(false)}
        actions={[
          { label: 'Move & Scale or Replace', onClick: choosePhoto },
          { label: 'Remove Photo', tone: 'danger', onClick: removePhoto },
        ]}
      />
      <ActionSheet
        open={relSheet}
        onClose={() => setRelSheet(false)}
        title="Relation with…"
        actions={others.map((o) => ({
          label: displayName(o),
          icon: <Avatar assetId={o.avatarAssetId} name={displayName(o)} size={32} />,
          onClick: () => updateCharacter(c.id, { relations: [...c.relations, { characterId: o.id, label: '' }] }),
        }))}
      />
    </Page>
  )
}
