import type { IgPost, IgProfile } from '../../db/schema'
import { Ig } from './icons'
import { IgAvatar, Photo, TabBar, formatCount, type IgUser, type People } from './common'
import type { IgTheme } from './theme'

function Stat({ n, label }: { n: string; label: string }) {
  return (
    <div className="flex flex-col leading-[19px]">
      <span className="text-[17px] font-semibold">{formatCount(n)}</span>
      <span className="text-[15px]">{label}</span>
    </div>
  )
}

const Button = ({ t, children, blue, grow = true }: { t: IgTheme; children: React.ReactNode; blue?: boolean; grow?: boolean }) => (
  <span
    className={`flex h-[32px] items-center justify-center gap-[6px] rounded-[8px] text-[15px] font-semibold ${grow ? 'flex-1' : 'w-[30px]'}`}
    style={blue ? { background: t.blue, color: '#fff' } : { background: t.button, color: t.buttonText }}
  >
    {children}
  </span>
)

/** "Mia, jun.seo, 90" → names + "and 90 others". */
export function parseFollowedBy(v?: string) {
  const parts = v?.split(',').map((s) => s.trim()).filter(Boolean) ?? []
  const last = parts[parts.length - 1]
  const n = last && /^\d[\d.,]*[kKmM]?$/.test(last) ? parts.pop() : undefined
  const names = parts
  const others = n ?? (names.length > 2 ? String(names.length - 2) : undefined)
  return { names: names.slice(0, 2), all: names, others }
}

/** A profile page as it looks on the viewer's phone. */
export function ProfileView({ p, posts, people, t }: { p: IgProfile; posts: IgPost[]; people: People; t: IgTheme }) {
  const own = p.viewerId === p.characterId
  const user: IgUser = { ...people.user(p.characterId), username: p.username, name: p.name, verified: p.verified }
  const viewer = people.user(p.viewerId)
  const locked = p.isPrivate && !own && p.followState !== 'following'
  const grid = [...posts.map((x) => ({ id: x.assetIds[0], multi: x.assetIds.length > 1 })), ...p.gridAssetIds.map((id) => ({ id, multi: false }))]
  const count = p.postsCount?.trim() || String(posts.length + p.gridAssetIds.length)
  const fb = parseFollowedBy(p.followedBy)
  const fbUser = (name: string) => {
    const c = people.chars.find((x) => x.name.toLowerCase() === name.toLowerCase() || people.user(x.id).username === name)
    return c ? people.user(c.id) : { id: name, username: name, name, verified: false }
  }
  const links = p.link?.split(',').map((s) => s.trim()).filter(Boolean) ?? []

  return (
    <>
      {/* top bar */}
      <div className="absolute inset-x-0 top-[44px] z-10 flex h-[44px] items-center gap-[16px] pl-[18px] pr-[16px]" style={{ background: t.bg }}>
        {!own && <Ig.back c={t.text} s={26} />}
        <span className="flex min-w-0 flex-1 items-center gap-[5px] text-[22px] font-bold tracking-[-0.01em]">
          {own && p.isPrivate && <Ig.lock c={t.text} s={18} />}
          <span className="truncate">{p.username}</span>
          {p.verified && <Ig.verified s={18} />}
          {own && <Ig.chevronDown c={t.text} s={14} />}
        </span>
        {own ? (
          <>
            <Ig.plusSquare c={t.text} s={26} />
            <Ig.menu c={t.text} s={26} />
          </>
        ) : (
          <>
            <Ig.bell c={t.text} s={26} />
            <Ig.more c={t.text} s={24} />
          </>
        )}
      </div>

      <div className="absolute inset-x-0 bottom-[81px] top-[88px] overflow-hidden">
        <div className="flex items-center gap-[20px] pl-[9px] pr-[16px] pt-[3px]">
          <IgAvatar user={user} size={p.hasStory || p.live ? 84 : 92} ring={p.hasStory || p.live ? 'story' : undefined} t={t} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-[6px] text-[15px] font-semibold leading-[20px]">
              <span className="truncate">{p.name}</span>
              {p.pronouns && <span className="shrink-0 font-normal" style={{ color: t.sub }}>{p.pronouns}</span>}
            </div>
            <div className="mt-[6px] flex gap-[30px]">
              <Stat n={count} label="posts" />
              <Stat n={p.followers} label="followers" />
              <Stat n={p.following} label="following" />
            </div>
          </div>
        </div>
        <div className="px-[15px] pt-[8px] text-[15px] leading-[20px]">
          {p.bio && <div className="whitespace-pre-wrap">{p.bio}</div>}
          {links.length > 0 && (
            <div className="mt-[2px] flex items-center gap-[8px] font-semibold">
              <span className="shrink-0"><Ig.link c={t.text} s={17} /></span>
              <span className="truncate">{links[0]}{links.length > 1 && ` and ${links.length - 1} more`}</span>
            </div>
          )}
          {!own && fb.names.length > 0 && (
            <div className="mt-[18px] flex items-center gap-[10px] leading-[19px]">
              <span className="flex shrink-0">
                {fb.all.slice(0, 3).map((name, i) => (
                  <span key={i} className="rounded-full" style={{ marginLeft: i ? -10 : 0, boxShadow: `0 0 0 2px ${t.bg}` }}><IgAvatar user={fbUser(name)} size={28} /></span>
                ))}
              </span>
              <span className="min-w-0">
                Followed by <b className="font-semibold">{fb.names.join(', ')}</b>
                {fb.others && <> and <b className="font-semibold">{fb.others} {fb.others === '1' ? 'other' : 'others'}</b></>}
              </span>
            </div>
          )}
        </div>

        <div className="flex gap-[5px] px-[15px] pt-[16px]">
          {own ? (
            <>
              <Button t={t}>Edit profile</Button>
              <Button t={t}>Share profile</Button>
            </>
          ) : (
            <>
              {p.followState === 'follow' && <Button t={t} blue>Follow</Button>}
              {p.followState === 'following' && <Button t={t}>Following <Ig.chevronDown c={t.buttonText} s={13} /></Button>}
              {p.followState === 'requested' && <Button t={t}>Requested</Button>}
              <Button t={t}>Message</Button>
            </>
          )}
          <Button t={t} grow={false}><Ig.addPerson c={t.buttonText} s={17} /></Button>
        </div>

        {!locked && (p.highlights.length > 0 || own) && (
          <div className="flex gap-[16px] overflow-hidden px-[15px] pt-[18px]">
            {p.highlights.map((h) => (
              <div key={h.id} className="flex w-[68px] shrink-0 flex-col items-center gap-[5px]">
                <span className="rounded-full p-[3px]" style={{ boxShadow: `inset 0 0 0 1px ${t.dark ? '#3a4046' : '#dbdbdb'}` }}>
                  <Photo assetId={h.assetId} dark={t.dark} className="h-[60px] w-[60px] rounded-full" />
                </span>
                <span className="w-full truncate text-center text-[12.5px]">{h.title}</span>
              </div>
            ))}
            {own && (
              <div className="flex w-[68px] shrink-0 flex-col items-center gap-[5px]">
                <span className="flex h-[66px] w-[66px] items-center justify-center rounded-full" style={{ boxShadow: `inset 0 0 0 1px ${t.dark ? '#3a4046' : '#dbdbdb'}` }}>
                  <Ig.plus c={t.text} s={26} />
                </span>
                <span className="text-[12.5px]">New</span>
              </div>
            )}
          </div>
        )}

        {locked ? (
          <div className="mt-[18px] border-t px-[40px] pt-[36px] text-center" style={{ borderColor: t.line }}>
            <span className="mx-auto flex h-[62px] w-[62px] items-center justify-center rounded-full" style={{ boxShadow: `inset 0 0 0 2px ${t.text}` }}>
              <Ig.lock c={t.text} s={30} />
            </span>
            <div className="mt-[12px] text-[16px] font-semibold">This account is private</div>
            <div className="mt-[4px] text-[14px]" style={{ color: t.sub }}>Follow to see their photos and videos.</div>
          </div>
        ) : (
          <>
            <div className="mt-[14px] flex h-[44px]">
              {(['grid', 'reels', 'tagged'] as const).map((k, i) => (
                <span key={k} className="relative flex flex-1 items-center justify-center" style={{ opacity: i ? 0.7 : 1 }}>
                  {Ig[k]({ c: t.text, s: 25 })}
                  {i === 0 && <span className="absolute bottom-0 left-1/2 h-[1.5px] w-[38px] -translate-x-1/2 rounded-full" style={{ background: t.text }} />}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-[1px]">
              {grid.map((g, i) => (
                <div key={i} className="relative">
                  <Photo assetId={g.id} dark={t.dark} className="aspect-[3/4] w-full" />
                  {g.multi && <span className="absolute right-[7px] top-[7px] drop-shadow"><Ig.carousel c="#fff" s={17} /></span>}
                </div>
              ))}
              {grid.length === 0 && (
                <div className="col-span-3 pt-[40px] text-center">
                  <div className="text-[22px] font-bold">{own ? 'Share photos' : 'No posts yet'}</div>
                  {own && <div className="mt-[6px] text-[14px]" style={{ color: t.sub }}>When you share photos, they will appear on your profile.</div>}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <TabBar t={t} me={viewer} active={own ? 'profile' : undefined} />
    </>
  )
}
