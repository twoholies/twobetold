import type { IgPost, IgProfile } from '../../db/schema'
import { Ig } from './icons'
import { IgAvatar, Photo, TabBar, formatCount, type IgUser, type People } from './common'
import type { IgTheme } from './theme'

function Stat({ n, label }: { n: string; label: string }) {
  return (
    <div className="flex flex-col items-center leading-tight">
      <span className="text-[17px] font-semibold">{formatCount(n)}</span>
      <span className="text-[14px]">{label}</span>
    </div>
  )
}

const Button = ({ t, children, blue, grow = true }: { t: IgTheme; children: React.ReactNode; blue?: boolean; grow?: boolean }) => (
  <span
    className={`flex h-[34px] items-center justify-center gap-[4px] rounded-[9px] px-[12px] text-[14px] font-semibold ${grow ? 'flex-1' : 'w-[34px] px-0'}`}
    style={blue ? { background: t.blue, color: '#fff' } : { background: t.button, color: t.buttonText }}
  >
    {children}
  </span>
)

/** A profile page as it looks on the viewer's phone. */
export function ProfileView({ p, posts, people, t }: { p: IgProfile; posts: IgPost[]; people: People; t: IgTheme }) {
  const own = p.viewerId === p.characterId
  const user: IgUser = { ...people.user(p.characterId), username: p.username, name: p.name, verified: p.verified }
  const viewer = people.user(p.viewerId)
  const locked = p.isPrivate && !own && p.followState !== 'following'
  const grid = [...posts.map((x) => x.assetIds[0]), ...p.gridAssetIds]
  const count = p.postsCount?.trim() || String(posts.length + p.gridAssetIds.length)
  const followedBy = p.followedBy?.split(',').map((s) => s.trim()).filter(Boolean) ?? []
  const followedUsers = followedBy.map((name) => people.chars.find((c) => c.name.toLowerCase() === name.toLowerCase() || people.user(c.id).username === name)).map((c) => (c ? people.user(c.id) : undefined))

  return (
    <>
      {/* top bar */}
      <div className="absolute inset-x-0 top-[50px] z-10 flex h-[46px] items-center gap-[14px] px-[14px]" style={{ background: t.bg }}>
        {own ? (
          <>
            <Ig.plus c={t.text} s={26} />
            <span className="flex min-w-0 flex-1 items-center justify-center gap-[5px] text-[20px] font-bold tracking-tight">
              {p.isPrivate && <Ig.lock c={t.text} s={16} />}
              <span className="truncate">{p.username}</span>
              {p.verified && <Ig.verified s={16} />}
              <Ig.chevronDown c={t.text} s={13} />
            </span>
            <Ig.menu c={t.text} s={26} />
          </>
        ) : (
          <>
            <Ig.back c={t.text} s={26} />
            <span className="flex min-w-0 flex-1 items-center justify-center gap-[5px] text-[17px] font-bold">
              <span className="truncate">{p.username}</span>
              {p.verified && <Ig.verified s={15} />}
            </span>
            <Ig.bell c={t.text} s={25} />
            <Ig.more c={t.text} s={24} />
          </>
        )}
      </div>

      <div className="absolute inset-x-0 bottom-[80px] top-[96px] overflow-hidden">
        <div className="flex items-center gap-[20px] px-[16px] pt-[8px]">
          <IgAvatar user={user} size={86} />
          <div className="flex flex-1 justify-around">
            <Stat n={count} label="posts" />
            <Stat n={p.followers} label="followers" />
            <Stat n={p.following} label="following" />
          </div>
        </div>
        <div className="px-[16px] pt-[10px] text-[14px] leading-[19px]">
          <div className="flex items-baseline gap-[6px]">
            <span className="font-semibold">{p.name}</span>
            {p.pronouns && <span style={{ color: t.sub }}>{p.pronouns}</span>}
          </div>
          {p.bio && <div className="whitespace-pre-wrap">{p.bio}</div>}
          {p.link && (
            <div className="flex items-center gap-[4px] font-semibold" style={{ color: t.link }}>
              <Ig.link c={t.link} s={13} />
              <span className="truncate">{p.link}</span>
            </div>
          )}
          {!own && followedBy.length > 0 && (
            <div className="mt-[8px] flex items-center gap-[8px] text-[13px] leading-[17px]">
              <span className="flex shrink-0">
                {followedUsers.slice(0, 3).map((u, i) => (
                  <span key={i} className="rounded-full" style={{ marginLeft: i ? -8 : 0, boxShadow: `0 0 0 2px ${t.bg}` }}><IgAvatar user={u} size={20} /></span>
                ))}
              </span>
              <span>
                Followed by <b className="font-semibold">{followedBy.slice(0, 2).join(', ')}</b>
                {followedBy.length > 2 && <> and <b className="font-semibold">{followedBy.length - 2} {followedBy.length - 2 === 1 ? 'other' : 'others'}</b></>}
              </span>
            </div>
          )}
        </div>

        <div className="flex gap-[6px] px-[16px] pt-[14px]">
          {own ? (
            <>
              <Button t={t}>Edit profile</Button>
              <Button t={t}>Share profile</Button>
            </>
          ) : (
            <>
              {p.followState === 'follow' && <Button t={t} blue>Follow</Button>}
              {p.followState === 'following' && <Button t={t}>Following <Ig.chevronDown c={t.buttonText} s={12} /></Button>}
              {p.followState === 'requested' && <Button t={t}>Requested</Button>}
              <Button t={t}>Message</Button>
            </>
          )}
          <Button t={t} grow={false}><Ig.addPerson c={t.buttonText} s={16} /></Button>
        </div>

        {!locked && (p.highlights.length > 0 || own) && (
          <div className="flex gap-[18px] overflow-hidden px-[16px] pt-[16px]">
            {p.highlights.map((h) => (
              <div key={h.id} className="flex w-[66px] shrink-0 flex-col items-center gap-[5px]">
                <span className="rounded-full p-[3px]" style={{ boxShadow: `inset 0 0 0 1px ${t.line}` }}>
                  <Photo assetId={h.assetId} dark={t.dark} className="h-[58px] w-[58px] rounded-full" />
                </span>
                <span className="w-full truncate text-center text-[12px]">{h.title}</span>
              </div>
            ))}
            {own && (
              <div className="flex w-[66px] shrink-0 flex-col items-center gap-[5px]">
                <span className="flex h-[64px] w-[64px] items-center justify-center rounded-full" style={{ boxShadow: `inset 0 0 0 1px ${t.line}` }}>
                  <Ig.plus c={t.text} s={26} />
                </span>
                <span className="text-[12px]">New</span>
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
                <span key={k} className="relative flex flex-1 items-center justify-center" style={{ opacity: i ? 0.55 : 1 }}>
                  {Ig[k]({ c: t.text, s: 24 })}
                  {i === 0 && <span className="absolute inset-x-[22%] bottom-0 h-[1.5px] rounded-full" style={{ background: t.text }} />}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-[1.5px]">
              {grid.map((id, i) => (
                <Photo key={i} assetId={id} dark={t.dark} className="aspect-[3/4] w-full" />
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
