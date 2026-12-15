import type { TtProfile } from '../../db/schema'
import { IgAvatar, Photo } from '../instagram/common'
import type { IgTheme } from '../instagram/theme'
import { Tt } from './icons'
import { TAB_H, TtCaption, TtTabBar, type TtPeople } from './common'
import { TT_RED } from './theme'

function Stat({ n, label, t }: { n: string; label: string; t: IgTheme }) {
  return (
    <div className="flex w-[86px] flex-col items-center">
      <span className="text-[17.5px] font-bold leading-[22px]">{n}</span>
      <span className="text-[13.5px] leading-[17px]" style={{ color: t.sub }}>{label}</span>
    </div>
  )
}

function Button({ t, children, red, w, icon }: { t: IgTheme; children?: React.ReactNode; red?: boolean; w?: number; icon?: boolean }) {
  return (
    <span
      className={`flex h-[42px] items-center justify-center rounded-[6px] text-[15.5px] font-semibold ${icon ? 'w-[42px]' : 'px-[12px]'}`}
      style={{ background: red ? TT_RED : t.button, color: red ? '#fff' : t.buttonText, width: w }}
    >
      {children}
    </span>
  )
}

/** A TikTok profile, as the owner or someone else sees it. */
export function ProfileView({ p, people, t }: { p: TtProfile; people: TtPeople; t: IgTheme }) {
  const user = people.user(p.characterId)
  const own = p.viewerId === p.characterId
  const tabs = own ? [Tt.grid, Tt.repost, Tt.lock, Tt.bookmarkLine, Tt.likedLine] : [Tt.grid, Tt.repost, Tt.likedLine]
  const links = (p.link ?? '').split(',').map((x) => x.trim()).filter(Boolean)
  const locked = p.isPrivate && !own && p.followState !== 'following' && p.followState !== 'friends'
  return (
    <>
      {/* top bar */}
      <div className="absolute inset-x-0 top-[50px] flex h-[44px] items-center px-[14px]">
        {own ? <Tt.addPerson c={t.text} s={25} /> : <Tt.back c={t.text} s={26} />}
        <div className="flex flex-1 items-center justify-center gap-[4px] text-[17.5px] font-bold">
          <span className="truncate">{user.name || user.username}</span>
          {own && <Tt.chevronDown c={t.text} s={14} />}
        </div>
        {own ? (
          <span className="flex items-center gap-[16px]"><Tt.eye c={t.text} s={24} /><Tt.menu c={t.text} s={26} /></span>
        ) : (
          <span className="flex items-center gap-[18px]"><Tt.bell c={t.text} s={25} /><Tt.shareLine c={t.text} s={25} /></span>
        )}
      </div>

      <div className="absolute inset-x-0 top-[102px] flex flex-col items-center">
        <IgAvatar user={user} size={96} />
        <div className="mt-[12px] flex items-center gap-[4px] text-[17px] font-semibold">
          @{user.username}
          {user.verified && <Tt.verified s={15} />}
        </div>
        <div className="mt-[14px] flex items-center">
          <Stat n={p.following} label="Following" t={t} />
          <span className="h-[12px] w-px" style={{ background: t.line }} />
          <Stat n={p.followers} label="Followers" t={t} />
          <span className="h-[12px] w-px" style={{ background: t.line }} />
          <Stat n={p.likes} label="Likes" t={t} />
        </div>
        <div className="mt-[16px] flex gap-[5px]">
          {own ? (
            <>
              <Button t={t} w={150}>Edit profile</Button>
              <Button t={t} w={150}>Share profile</Button>
              <Button t={t} icon><Tt.addPerson c={t.text} s={21} /></Button>
            </>
          ) : p.followState === 'follow' || p.followState === 'requested' ? (
            <>
              {p.followState === 'follow' ? <Button t={t} red w={208}>Follow</Button> : <Button t={t} w={208}>Requested</Button>}
              <Button t={t} icon><Tt.message c={t.text} s={20} /></Button>
              <Button t={t} icon><Tt.chevronDown c={t.text} s={15} /></Button>
            </>
          ) : (
            <>
              <Button t={t} w={208}>Message</Button>
              <Button t={t} icon>{p.followState === 'friends' ? <Tt.friends c={t.text} s={22} /> : <Tt.check c={t.text} s={18} />}</Button>
              <Button t={t} icon><Tt.chevronDown c={t.text} s={15} /></Button>
            </>
          )}
        </div>
        {p.bio && <div className="mt-[12px] max-w-[300px] text-center text-[14.5px] leading-[19px]"><TtCaption text={p.bio} /></div>}
        {links.length > 0 && (
          <div className="mt-[6px] flex items-center gap-[4px] text-[14.5px] font-semibold">
            <Tt.link c={t.text} s={15} />
            {links[0]}{links.length > 1 && <span className="font-normal" style={{ color: t.sub }}>&nbsp;and {links.length - 1} more</span>}
          </div>
        )}

        {/* tabs */}
        <div className="mt-[14px] flex w-full border-b" style={{ borderColor: t.line }}>
          {tabs.map((Icon, i) => (
            <span key={i} className="relative flex h-[44px] flex-1 items-center justify-center">
              <Icon c={i === 0 ? t.text : t.sub} s={22} />
              {i === 0 && <span className="absolute bottom-0 h-[2px] w-[44px]" style={{ background: t.text }} />}
            </span>
          ))}
        </div>

        {locked ? (
          <div className="flex flex-col items-center px-[40px] pt-[60px] text-center">
            <Tt.lock c={t.text} s={40} />
            <div className="mt-[12px] text-[17px] font-semibold">This account is private</div>
            <div className="mt-[6px] text-[14.5px]" style={{ color: t.sub }}>Follow this account to see their videos and likes.</div>
          </div>
        ) : (
          <div className="grid w-full grid-cols-3 gap-[1px]" style={{ paddingBottom: TAB_H }}>
            {p.grid.map((g) => (
              <div key={g.id} className="relative aspect-[3/4] overflow-hidden" style={{ background: t.field }}>
                <Photo assetId={g.assetId} className="h-full w-full" />
                {g.pinned && <span className="absolute left-[6px] top-[6px] rounded-[3px] px-[5px] py-[2px] text-[11px] font-semibold text-white" style={{ background: TT_RED }}>Pinned</span>}
                <span className="absolute bottom-[5px] left-[6px] flex items-center gap-[3px] text-[13px] font-semibold text-white" style={{ textShadow: '0 1px 2px rgb(0 0 0 / 0.5)' }}>
                  <Tt.play s={13} /> {g.views}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      <TtTabBar t={t} active={own ? 'profile' : undefined} />
    </>
  )
}
