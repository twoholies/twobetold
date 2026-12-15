import type { TtInbox } from '../../db/schema'
import Avatar from '../../ui/Avatar'
import { IgAvatar } from '../instagram/common'
import type { IgTheme } from '../instagram/theme'
import { Tt } from './icons'
import { TtTabBar, type TtPeople } from './common'
import { TT_RED } from './theme'

const Badge = ({ n }: { n: number }) => (
  <span className="flex h-[20px] min-w-[20px] items-center justify-center rounded-full px-[6px] text-[12px] font-semibold text-white" style={{ background: TT_RED }}>
    {n > 99 ? '99+' : n}
  </span>
)

function SystemRow({ icon, bg, title, text, badge, t }: { icon: React.ReactNode; bg: string; title: string; text: string; badge: number; t: IgTheme }) {
  return (
    <div className="flex h-[72px] items-center gap-[12px] px-[16px]">
      <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full" style={{ background: bg }}>{icon}</span>
      <div className="min-w-0 flex-1 leading-[20px]">
        <div className="text-[16px] font-semibold">{title}</div>
        <div className="truncate text-[14px]" style={{ color: t.sub }}>{text}</div>
      </div>
      {badge > 0 && <Badge n={badge} />}
    </div>
  )
}

/** The Inbox tab: followers, activity, system notifications, then chats. */
export function InboxView({ sc, people, t }: { sc: TtInbox; people: TtPeople; t: IgTheme }) {
  return (
    <>
      <div className="absolute inset-x-0 top-[50px] flex h-[44px] items-center px-[16px]">
        <Tt.addPerson c={t.text} s={25} />
        <div className="flex flex-1 items-center justify-center gap-[6px] text-[17.5px] font-bold">
          Inbox
          <span className="h-[8px] w-[8px] rounded-full bg-[#1fc94e]" />
        </div>
        <Tt.search c={t.text} s={25} />
      </div>
      <div className="absolute inset-x-0 top-[100px]">
        <SystemRow t={t} bg="#20d5ec" icon={<Tt.friends c="#fff" s={26} filled />} title="New followers" text={sc.followers.text} badge={sc.followers.badge} />
        <SystemRow t={t} bg={TT_RED} icon={<Tt.bell c="#fff" s={25} />} title="Activity" text={sc.activity.text} badge={sc.activity.badge} />
        <SystemRow t={t} bg={t.dark ? '#2a2a2c' : '#161823'} icon={<Tt.inbox c="#fff" s={24} filled />} title="System notifications" text={sc.system.text} badge={sc.system.badge} />
        {sc.rows.map((r) => {
          const u = r.characterId ? people.user(r.characterId) : undefined
          const name = r.name || u?.name || u?.username || 'Someone'
          return (
            <div key={r.id} className="flex h-[72px] items-center gap-[12px] px-[16px]">
              <span className="relative shrink-0">
                {u ? <IgAvatar user={u} size={52} /> : <Avatar name={name} size={52} />}
                {r.online && <span className="absolute bottom-[1px] right-[1px] h-[13px] w-[13px] rounded-full bg-[#1fc94e]" style={{ boxShadow: `0 0 0 2.5px ${t.bg}` }} />}
              </span>
              <div className="min-w-0 flex-1 leading-[20px]">
                <div className="truncate text-[16px] font-semibold">{name}</div>
                <div className="flex text-[14px]" style={{ color: r.unread ? t.text : t.sub }}>
                  <span className={`truncate ${r.unread ? 'font-semibold' : ''}`}>{r.text}</span>
                  {r.time && <span className="shrink-0" style={{ color: t.sub }}>&nbsp;· {r.time}</span>}
                </div>
              </div>
              {r.unread > 0 && <Badge n={r.unread} />}
            </div>
          )
        })}
      </div>
      <TtTabBar t={t} active="inbox" badge={sc.tabBadge} />
    </>
  )
}
