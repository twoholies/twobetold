import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type BrPost } from '../../db/schema'
import { deleteBr, updateBr, updateBrScreen } from '../../db/bereal'
import { saveImage } from '../../db/drafting'
import { pickFile } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, Toggle } from '../../ui/ios'
import { ScreenSection } from '../../ui/ScreenSection'
import { MiniPhone, PhonePreview } from '../../ui/PhonePreview'
import { Missing, displayName } from '../drafting/common'
import { Photo } from '../instagram/common'
import { Choice } from '../instagram/editor'
import { BrView, brSize } from './BrScreen'
import { AppFields } from './BrAppEditor'
import { APP_LAYOUTS } from '../../db/bereal'
import { usePeople } from '../instagram/common'

export const LAYOUTS = [
  ['compose', 'Posting screen'],
  ['buttons', 'Photo + buttons'],
  ['logo', 'Photo + logo'],
  ['logoSoft', 'Photo + faded logo'],
  ['feed', 'Home feed'],
  ['detail', 'Post + comments'],
  ['profile', 'Profile'],
  ['activity', 'Activity'],
] as const

export default function BrEditor() {
  const { id = '' } = useParams()
  const b = useLiveQuery(() => db.brPosts.get(id).then((x) => x ?? null), [id])
  if (b === null) return <Missing what="BeReal" />
  if (!b) return null
  return <Form b={b} />
}

function Form({ b }: { b: BrPost }) {
  const navigate = useNavigate()
  const author = useLiveQuery(() => db.characters.get(b.authorId), [b.authorId])
  const set = (c: Partial<BrPost>) => updateBr(b.id, c)
  const [caption, setCaption] = useDraft(b.caption, (v) => set({ caption: v }))
  const [location, setLocation] = useDraft(b.location, (v) => set({ location: v }))
  const [wordmark, setWordmark] = useDraft(b.wordmark, (v) => set({ wordmark: v }))
  const [open, setOpen] = useState(false)
  const { w, h } = brSize(b)
  const screen = <BrView b={b} />
  const photo = async (key: 'backAssetId' | 'frontAssetId') => {
    const f = await pickFile('image/*')
    if (f) set({ [key]: await saveImage(f, b[key], 1600) })
  }
  const pills = b.layout === 'compose' || b.layout === 'buttons'
  const app = APP_LAYOUTS.includes(b.layout)
  const people = usePeople(b.projectId, 'bereal')
  const phone = b.layout === 'compose' || app

  return (
    <Page title="BeReal" subtitle={`${displayName(author)} · ${LAYOUTS.find(([k]) => k === b.layout)?.[1]}`} back="/bereal" backLabel="BeReal">
      <div className="mb-7">
        <MiniPhone w={w} h={h} height={phone ? 440 : 400} onOpen={() => setOpen(true)}>{screen}</MiniPhone>
        {open && <PhonePreview w={w} h={h} filename={`${displayName(author)} bereal.png`} onClose={() => setOpen(false)}>{screen}</PhonePreview>}
      </div>

      {app ? (
        <Section header="Layout">
          {LAYOUTS.filter(([k]) => APP_LAYOUTS.includes(k)).map(([k, label]) => (
            <Row key={k} label={label} right={b.layout === k ? <span className="text-[var(--ui-ink)]">✓</span> : undefined} onClick={() => set({ layout: k })} />
          ))}
        </Section>
      ) : (<>
      <Section header="Layout" footer="Posting screen is the phone screen before SEND. The others are the picture itself: 3:4 with buttons, 4:5 with the logo, or 3:4 with a faded logo.">
        {LAYOUTS.filter(([k]) => !APP_LAYOUTS.includes(k)).map(([k, label]) => (
          <Row key={k} label={label} right={b.layout === k ? <span className="text-[var(--ui-ink)]">✓</span> : undefined} onClick={() => set({ layout: k })} />
        ))}
      </Section>

      <Section header="Photos">
        <Row icon={<Photo assetId={b.backAssetId} className="h-[44px] w-[33px] rounded-[6px]" />} label={b.backAssetId ? 'Change Main Photo' : 'Choose Main Photo'} tone="action" onClick={() => photo('backAssetId')} />
        <Row icon={<Photo assetId={b.frontAssetId} className="h-[44px] w-[33px] rounded-[6px]" />} label={b.frontAssetId ? 'Change Selfie' : 'Choose Selfie'} tone="action" onClick={() => photo('frontAssetId')} />
        <Row label="Swap Photos" onClick={() => set({ backAssetId: b.frontAssetId, frontAssetId: b.backAssetId })} />
      </Section>

      {b.layout === 'compose' && (
        <Section footer="Leave empty for the gray “Add a caption...”.">
          <Field label="Caption" value={caption} onChange={setCaption} placeholder="Add a caption..." />
        </Section>
      )}
      {pills && (
        <Section header="Buttons" footer="Location empty = Off.">
          <Choice label="Audience" value={b.audience} options={[['friends', 'My Friends'], ['everyone', 'Everyone']] as const} onChange={(v) => set({ audience: v })} />
          <Field label="Location" value={location} onChange={setLocation} placeholder="Off" />
          <Row label="Music" right={<Toggle checked={b.music} onChange={(v) => set({ music: v })} />} />
        </Section>
      )}
      {b.layout !== 'buttons' && (
        <Section>
          <Field label="Logo Text" value={wordmark} onChange={setWordmark} placeholder="BeReal." />
        </Section>
      )}

      </>)}
      {app && people && <AppFields b={b} people={people} />}

      {phone && <ScreenSection s={b.screen} onChange={(c) => updateBrScreen(b.id, c)} noDark footer="Used for the status bar and the screen size." />}

      <Section>
        <Row label="Delete" tone="danger" onClick={async () => { if (!confirm('Delete this BeReal?')) return; await deleteBr(b.id); navigate('/bereal', { replace: true }) }} />
      </Section>
    </Page>
  )
}
