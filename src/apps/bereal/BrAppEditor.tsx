import { pickAvatar } from '../../ui/AvatarCrop'
import { useState } from 'react'
import { db, type BrPerson, type BrPost } from '../../db/schema'
import { brId, updateBr } from '../../db/bereal'
import { saveImage } from '../../db/drafting'
import { pickFile } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { Field, Row, Section } from '../../ui/ios'
import { ActionSheet, Sheet } from '../../ui/sheets'
import Avatar from '../../ui/Avatar'
import { Photo, type People } from '../instagram/common'
import { CharChips, Choice, ask } from '../instagram/editor'

const EMOJIS = ['😍', '😂', '😲', '😃', '👍', '🔥', '😎', '🥹', '😭', '😔', '😮‍💨', '😤', '🥰', '😘', '🤭', '🙄', '😳', '💀', '❤️', '🫶']

type ListKey = 'mojis' | 'comments' | 'activity'

/** Choose who: a character, or someone else by name (with an optional photo). */
function PersonSheet({ people, open, onClose, onPick }: { people: People; open: boolean; onClose: () => void; onPick: (p: BrPerson) => void }) {
  return (
    <ActionSheet
      open={open}
      onClose={onClose}
      title="Who?"
      actions={[
        ...people.chars.map((c) => {
          const u = people.user(c.id)
          return { label: u.username, icon: <Avatar assetId={u.avatarAssetId} name={u.username} size={28} />, onClick: () => onPick({ authorId: c.id }) }
        }),
        {
          label: 'Someone else…',
          onClick: async () => {
            const name = ask('Username')
            if (!name) return
            const f = confirm('Add a photo for them?') ? await pickAvatar() : null
            onPick({ name, avatarAssetId: f ? await saveImage(f, undefined, 400) : undefined })
          },
        },
      ]}
    />
  )
}

function EmojiSheet({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (e: string) => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="RealMoji Emoji">
      <div className="grid grid-cols-5 gap-2 px-4 pb-3">
        {EMOJIS.map((e) => (
          <button key={e} type="button" aria-label={`Emoji ${e}`} onClick={() => { onPick(e); onClose() }} className="flex h-14 items-center justify-center rounded-[14px] bg-black/[0.05] text-[30px]">{e}</button>
        ))}
      </div>
      <button type="button" className="mx-4 mb-4 h-12 w-[calc(100%-2rem)] rounded-[14px] bg-black/[0.05] text-[17px] font-semibold text-[var(--ui-ink)]" onClick={() => { const v = ask('Type or paste any emoji'); if (v) { onPick(v); onClose() } }}>
        Other Emoji…
      </button>
    </Sheet>
  )
}

const label = (people: People, p: BrPerson) => (p.authorId ? people.user(p.authorId).username : p.name || 'user')
const avatarOf = (people: People, p: BrPerson) => (p.authorId ? people.user(p.authorId).avatarAssetId : p.avatarAssetId)

export function AppFields({ b, people }: { b: BrPost; people: People }) {
  const set = (c: Partial<BrPost>) => updateBr(b.id, c)
  const l = b.layout
  const [caption, setCaption] = useDraft(b.caption, (v) => set({ caption: v }))
  const [time, setTime] = useDraft(b.time ?? '', (v) => set({ time: v }))
  const [location, setLocation] = useDraft(b.location, (v) => set({ location: v }))
  const [friendsWith, setFriendsWith] = useDraft(b.friendsWith ?? '', (v) => set({ friendsWith: v }))
  const [wordmark, setWordmark] = useDraft(b.wordmark, (v) => set({ wordmark: v }))
  const [song, setSong] = useDraft(b.song?.title ?? '', (v) => set({ song: v.trim() || b.song?.coverAssetId ? { title: v.trim(), artist: b.song?.artist ?? '', coverAssetId: b.song?.coverAssetId } : undefined }))
  const [artist, setArtist] = useDraft(b.song?.artist ?? '', (v) => set({ song: { title: b.song?.title ?? '', artist: v.trim(), coverAssetId: b.song?.coverAssetId } }))
  const [late, setLate] = useDraft(b.late ?? '', (v) => set({ late: v }))
  const [requests, setRequests] = useDraft(b.requests ?? '', (v) => set({ requests: v }))
  const pr = b.profile ?? { bio: '', zodiac: '', friends: '0', followers: '0', following: '0' }
  const setPr = (c: Partial<typeof pr>) => set({ profile: { ...pr, ...c } })
  const [pname, setPname] = useDraft(pr.name ?? '', (v) => setPr({ name: v }))
  const [bio, setBio] = useDraft(pr.bio, (v) => setPr({ bio: v }))
  const [zodiac, setZodiac] = useDraft(pr.zodiac, (v) => setPr({ zodiac: v }))
  const [friends, setFriends] = useDraft(pr.friends, (v) => setPr({ friends: v }))
  const [followers, setFollowers] = useDraft(pr.followers, (v) => setPr({ followers: v }))
  const [following, setFollowing] = useDraft(pr.following, (v) => setPr({ following: v }))
  const [nextLine, setNextLine] = useDraft(b.next?.line ?? '', (v) => b.next && set({ next: { ...b.next, line: v } }))

  const [adding, setAdding] = useState<ListKey | null>(null)
  const [menu, setMenu] = useState<{ key: ListKey; id: string } | null>(null)
  const [emojiFor, setEmojiFor] = useState<string | 'new' | null>(null)
  const [pendingMoji, setPendingMoji] = useState<BrPerson | null>(null)
  const [changeWho, setChangeWho] = useState<{ key: ListKey; id: string } | null>(null)

  const list = (key: ListKey) => (b[key] ?? []) as (BrPerson & { id: string; text?: string; time?: string; emoji?: string })[]
  const setList = (key: ListKey, items: unknown[]) => set({ [key]: items } as Partial<BrPost>)
  const patch = (key: ListKey, id: string, c: object) => setList(key, list(key).map((x) => (x.id === id ? { ...x, ...c } : x)))
  const move = (key: ListKey, id: string, d: number) => {
    const xs = [...list(key)]
    const i = xs.findIndex((x) => x.id === id)
    const j = i + d
    if (j < 0 || j >= xs.length) return
    ;[xs[i], xs[j]] = [xs[j], xs[i]]
    setList(key, xs)
  }
  const photo = async (f: (id: string) => void, previous?: string, max = 1600, avatar = false) => {
    const file = avatar ? await pickAvatar(previous) : await pickFile('image/*')
    if (file) f(await saveImage(file, previous, max))
  }

  const add = (key: ListKey, p: BrPerson) => {
    if (key === 'mojis') { setPendingMoji(p); setEmojiFor('new'); return }
    if (key === 'comments') {
      const text = ask('Comment (@name turns blue)')
      if (!text) return
      setList(key, [...list(key), { id: brId(), ...p, text, time: ask('Time, e.g. 1m ago, 20m, 17:54:09', '1m ago') ?? '' }])
    } else {
      const text = ask('Activity text', 'reacted to your BeReal')
      if (!text) return
      setList(key, [...list(key), { id: brId(), ...p, text, time: ask('Time, e.g. 5m, 1h', '1h') ?? '' }])
    }
  }

  const item = menu ? list(menu.key).find((x) => x.id === menu.id) : undefined
  const photos = (
    <Section header="Photos">
      <Row icon={<Photo assetId={b.backAssetId} className="h-[44px] w-[33px] rounded-[6px]" />} label={b.backAssetId ? 'Change Main Photo' : 'Choose Main Photo'} tone="action" onClick={() => photo((id) => set({ backAssetId: id }), b.backAssetId)} />
      <Row icon={<Photo assetId={b.frontAssetId} className="h-[44px] w-[33px] rounded-[6px]" />} label={b.frontAssetId ? 'Change Selfie' : 'Choose Selfie'} tone="action" onClick={() => photo((id) => set({ frontAssetId: id }), b.frontAssetId)} />
      <Row label="Swap Photos" onClick={() => set({ backAssetId: b.frontAssetId, frontAssetId: b.backAssetId })} />
    </Section>
  )
  const people_ = (key: ListKey, title: string, footer: string) => (
    <Section header={`${title} (${list(key).length})`} footer={footer}>
      {list(key).map((x) => (
        <Row
          key={x.id}
          icon={<span className="relative"><Avatar assetId={avatarOf(people, x)} name={label(people, x)} size={32} />{x.emoji && <span className="absolute -bottom-1 -right-1 text-[15px]">{x.emoji}</span>}</span>}
          label={<span><b className="font-semibold">{label(people, x)}</b>{x.text && <span className="text-black/60"> {x.text}</span>}</span>}
          detail={x.time}
          onClick={() => setMenu({ key, id: x.id })}
        />
      ))}
      <Row label={`Add ${key === 'mojis' ? 'RealMoji' : key === 'comments' ? 'Comment' : 'Activity'}`} tone="action" onClick={() => setAdding(key)} />
    </Section>
  )

  return (
    <>
      {l !== 'activity' && <Section header="Posted by"><CharChips people={people} value={b.authorId} onChange={(v) => v && set({ authorId: v })} /></Section>}
      {l !== 'activity' && photos}

      {l === 'feed' && (
        <>
          <Section header="Top" footer="“Friends with …” shows above the post when filled.">
            <Choice label="Tab" value={b.tab ?? 'fof'} options={[['friends', 'My Friends'], ['fof', 'Friends of Fr.']] as const} onChange={(v) => set({ tab: v })} />
            <Field label="Friends with" value={friendsWith} onChange={setFriendsWith} placeholder="optional username" />
            <Field label="Logo Text" value={wordmark} onChange={setWordmark} placeholder="BeReal." />
          </Section>
          <Section header="Post" footer="Under the name: the time, the location, or the song (Artist - Title).">
            <Field label="Caption" value={caption} onChange={setCaption} placeholder="optional" />
            <Choice label="Under name" value={b.feedLine ?? 'time'} options={[['time', 'Time'], ['location', 'Location'], ['song', 'Song']] as const} onChange={(v) => set({ feedLine: v })} />
            <Field label="Time" value={time} onChange={setTime} placeholder="21:14:04" />
            <Field label="Location" value={location} onChange={setLocation} placeholder="Malang, Jawa Timur" />
            <Field label="Song" value={song} onChange={setSong} placeholder="title" />
            <Field label="Artist" value={artist} onChange={setArtist} placeholder="artist" />
          </Section>
          <Section header="Tab bar profile photo"><CharChips people={people} value={b.viewerId ?? b.authorId} onChange={(v) => v && set({ viewerId: v })} /></Section>
          <Section header="Next post" footer="Another post peeking out under the tab bar. Shows when the main post leaves room for it (no “Friends with”, short caption).">
            {b.next ? (
              <>
                <CharChips people={people} value={b.next.authorId} onChange={(v) => set({ next: { ...b.next!, authorId: v } })} />
                <Field label="Under name" value={nextLine} onChange={setNextLine} placeholder="time or place" />
                <Row icon={<Photo assetId={b.next.backAssetId} className="h-[44px] w-[33px] rounded-[6px]" />} label="Main Photo" tone="action" onClick={() => photo((id) => set({ next: { ...b.next!, backAssetId: id } }), b.next?.backAssetId)} />
                <Row icon={<Photo assetId={b.next.frontAssetId} className="h-[44px] w-[33px] rounded-[6px]" />} label="Selfie" tone="action" onClick={() => photo((id) => set({ next: { ...b.next!, frontAssetId: id } }), b.next?.frontAssetId)} />
                <Row label="Remove Next Post" tone="danger" onClick={async () => { await db.assets.bulkDelete([b.next?.backAssetId, b.next?.frontAssetId].filter(Boolean) as string[]); set({ next: undefined }) }} />
              </>
            ) : (
              <Row label="Add Next Post" tone="action" onClick={() => set({ next: { authorId: people.chars.find((c) => c.id !== b.authorId)?.id, line: '' } })} />
            )}
          </Section>
        </>
      )}

      {l === 'detail' && (
        <>
          <Section header="Post">
            <Field label="Time" value={time} onChange={setTime} placeholder="15m ago" />
            <Field label="Caption" value={caption} onChange={setCaption} placeholder="optional" />
          </Section>
          <Section header="Song" footer="Leave the title empty to hide the song.">
            <Row icon={<Photo assetId={b.song?.coverAssetId} className="h-[36px] w-[36px] rounded-[6px]" />} label={b.song?.coverAssetId ? 'Change Song Photo' : 'Choose Song Photo'} tone="action"
              onClick={() => photo((id) => set({ song: { title: b.song?.title ?? '', artist: b.song?.artist ?? '', coverAssetId: id } }), b.song?.coverAssetId, 300)} />
            <Field label="Title" value={song} onChange={setSong} placeholder="optional" />
            <Field label="Artist" value={artist} onChange={setArtist} placeholder="optional" />
          </Section>
          {people_('mojis', 'RealMojis', 'Tap one to change the emoji or the person. The section hides when empty.')}
          {people_('comments', 'Comments', 'Tap a comment to edit it. @name turns blue.')}
        </>
      )}

      {l === 'profile' && (
        <>
          <Section header="Profile" footer="Big photo: the character’s avatar unless you choose one.">
            <Row icon={<Photo assetId={pr.coverAssetId ?? people.user(b.authorId).avatarAssetId} className="h-[44px] w-[44px] rounded-[6px]" />} label="Choose Big Photo" tone="action" onClick={() => photo((id) => setPr({ coverAssetId: id }), pr.coverAssetId)} />
            <Field label="Name" value={pname} onChange={setPname} placeholder={people.user(b.authorId).name || 'name'} />
            <Field label="Bio" value={bio} onChange={setBio} placeholder="optional" />
            <Field label="Zodiac" value={zodiac} onChange={setZodiac} placeholder="Aries" />
            <Field label="Friends" value={friends} onChange={setFriends} inputMode="numeric" />
            <Field label="Followers" value={followers} onChange={setFollowers} inputMode="numeric" />
            <Field label="Following" value={following} onChange={setFollowing} inputMode="numeric" />
          </Section>
          <Section header="Today’s BeReal">
            <Field label="Caption" value={caption} onChange={setCaption} placeholder="optional" />
            <Field label="Late" value={late} onChange={setLate} placeholder="3m late" />
          </Section>
          {people_('mojis', 'RealMojis', 'Empty shows “No RealMojis yet”.')}
        </>
      )}

      {l === 'activity' && (
        <>
          <Section header="Friend requests">
            <Field label="Text" value={requests} onChange={setRequests} placeholder="You don’t have any pending requests" />
          </Section>
          {people_('activity', 'Last 7 days', 'e.g. “accepted your friend request” · 5m, or “reacted to your BeReal” · 1h.')}
        </>
      )}

      <PersonSheet people={people} open={!!adding} onClose={() => setAdding(null)} onPick={(p) => adding && add(adding, p)} />
      <PersonSheet people={people} open={!!changeWho} onClose={() => setChangeWho(null)} onPick={(p) => changeWho && patch(changeWho.key, changeWho.id, { authorId: p.authorId, name: p.name, avatarAssetId: p.avatarAssetId })} />
      <EmojiSheet
        open={!!emojiFor}
        onClose={() => { setEmojiFor(null); setPendingMoji(null) }}
        onPick={(e) => {
          if (emojiFor === 'new' && pendingMoji) setList('mojis', [...list('mojis'), { id: brId(), ...pendingMoji, emoji: e }])
          else if (emojiFor) patch('mojis', emojiFor, { emoji: e })
        }}
      />
      <ActionSheet
        open={!!item}
        onClose={() => setMenu(null)}
        title={item ? label(people, item) : undefined}
        actions={item && menu ? [
          ...(menu.key === 'mojis' ? [{ label: `Change Emoji (${item.emoji})`, onClick: () => setEmojiFor(item.id) }] : []),
          ...(item.text !== undefined ? [{ label: 'Edit Text', onClick: () => { const v = ask('Text', item.text); if (v) patch(menu.key, item.id, { text: v }) } }] : []),
          ...(item.time !== undefined ? [{ label: `Time (${item.time || 'none'})…`, onClick: () => { const v = ask('Time', item.time); if (v !== null) patch(menu.key, item.id, { time: v }) } }] : []),
          { label: 'Change Person…', onClick: () => setChangeWho(menu) },
          ...(!item.authorId ? [{ label: 'Change Photo…', onClick: () => photo((id) => patch(menu.key, item.id, { avatarAssetId: id }), item.avatarAssetId, 400, true) }] : []),
          { label: 'Move Up', onClick: () => move(menu.key, item.id, -1) },
          { label: 'Move Down', onClick: () => move(menu.key, item.id, 1) },
          { label: 'Delete', tone: 'danger' as const, onClick: () => setList(menu.key, list(menu.key).filter((x) => x.id !== item.id)) },
        ] : []}
      />
    </>
  )
}
