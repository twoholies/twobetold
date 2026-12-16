import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type XProfile } from '../../../db/schema'
import { count, toggleFollow } from '../../../db/xlive'
import { useAsset } from '../../../lib/useAssetUrl'
import { NameLine, XAvatar, XText } from '../common'
import { X } from '../icons'
import { LivePostRow } from './LivePost'
import { SAFE_TOP, useLive } from './ctx'

function Banner({ id }: { id?: string }) {
  const a = useAsset(id)
  return (
    <div className="absolute inset-x-0 top-0 overflow-hidden" style={{ height: `calc(${SAFE_TOP} + 110px)`, background: '#333639' }}>
      {a && <img src={a.url} alt="" draggable={false} className="h-full w-full object-cover" style={{ maxWidth: 'none' }} />}
    </div>
  )
}

type PTab = 'posts' | 'replies' | 'media' | 'likes'

export function LiveProfile({ id, w }: { id: string; w: number }) {
  const L = useLive()
  const { t } = L
  const u = L.people.user(id)
  const pr = u.profile
  const mine = L.people.profile(L.me)
  const own = id === L.me
  const [tab, setTab] = useState<PTab>('posts')
  const followers = useLiveQuery(() => db.xProfiles.where({ projectId: L.projectId }).toArray(), [L.projectId]) ?? []
  const followedBy = followers.filter((p: XProfile) => p.characterId !== id && p.followingIds?.includes(id)).length
  const iFollow = !!mine?.followingIds?.includes(id)
  const theirs = L.posts.filter((p) => p.authorId === id)
  const list =
    tab === 'posts' ? theirs.filter((p) => !p.replyToId).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.createdAt - a.createdAt)
    : tab === 'replies' ? theirs.filter((p) => p.replyToId).sort((a, b) => b.createdAt - a.createdAt)
    : tab === 'media' ? theirs.filter((p) => p.assetIds.length).sort((a, b) => b.createdAt - a.createdAt)
    : L.posts.filter((p) => p.likedBy.includes(id)).sort((a, b) => b.createdAt - a.createdAt)
  const circle = 'flex h-[34px] w-[34px] items-center justify-center rounded-full'
  const btn = 'flex h-[34px] flex-1 items-center justify-center rounded-full text-[15px] font-bold'
  const tabs: [PTab, React.ReactNode][] = [
    ['posts', <span className="flex items-center gap-[7px] text-[15px] font-bold"><X.list c={tab === 'posts' ? t.text : t.sub} s={20} />Posts<X.chevronDown c={t.sub} s={12} /></span>],
    ['replies', <X.reply c={tab === 'replies' ? t.text : t.sub} s={20} />],
    ['likes', <X.repost c={tab === 'likes' ? t.text : t.sub} s={20} />],
    ['media', <X.image c={tab === 'media' ? t.text : t.sub} s={20} />],
  ]
  return (
    <div className="relative">
      <Banner id={pr?.bannerAssetId} />
      <div className="absolute inset-x-[14px] z-10 flex items-center" style={{ top: `calc(${SAFE_TOP} + 6px)` }}>
        <button type="button" aria-label="Back" onClick={L.pop} className={circle} style={{ background: 'rgb(0 0 0 / 0.45)' }}><X.back c="#fff" s={20} /></button>
        <span className="ml-auto flex gap-[9px]">
          {own && <span className={circle} style={{ background: 'rgb(0 0 0 / 0.45)' }}><X.spark c="#fff" s={18} /></span>}
          <span className={circle} style={{ background: 'rgb(0 0 0 / 0.45)' }}><X.search c="#fff" s={18} /></span>
        </span>
      </div>
      <div style={{ paddingTop: `calc(${SAFE_TOP} + 110px)` }}>
        <div className="relative h-[52px]">
          <span className="absolute left-[8.5px] -top-[26px] rounded-full" style={{ padding: 3, background: t.bg }}><XAvatar u={u} size={70} /></span>
          {!own && (
            <button type="button" onClick={() => mine && toggleFollow(mine, id)} className="absolute right-[9px] top-[10px] flex h-[33px] items-center rounded-full px-[16px] text-[15px] font-bold"
              style={iFollow ? { border: `1px solid ${t.btnBorder}`, color: t.text } : { background: t.text, color: t.bg }}>{iFollow ? 'Following' : 'Follow'}</button>
          )}
        </div>
        <div className="flex items-center gap-[8px] px-[8.5px] pt-[6px] leading-[25px]">
          <NameLine u={u} t={t} size={20} />
          {own && !u.verified && <span className="flex h-[22px] shrink-0 items-center gap-[4px] rounded-full px-[10px] text-[12.5px] font-bold" style={{ border: `1px solid ${t.btnBorder}` }}><X.verified s={14} /> Get verified</span>}
        </div>
        <div className="px-[8.5px] text-[15px] leading-[20px]" style={{ color: t.sub }}>@{u.handle}</div>
        {pr?.bio && <div className="mt-[10px] px-[8.5px] text-[15px] leading-[20px]"><XText text={pr.bio} t={t} /></div>}
        <div className="mt-[8px] flex flex-wrap items-center gap-x-[12px] gap-y-[5px] px-[8.5px] text-[14.5px] leading-[19px]" style={{ color: t.sub }}>
          {pr?.location && <span className="flex items-center gap-[3px]"><X.location c={t.sub} s={15} />{pr.location}</span>}
          {pr?.link && <span className="flex min-w-0 items-center gap-[3px]"><X.link c={t.sub} s={15} /><span className="truncate" style={{ color: t.blue }}>{pr.link.replace(/^https?:\/\//, '')}</span></span>}
          {pr?.joined && <span className="flex items-center gap-[3px]"><X.calendar c={t.sub} s={15} />Joined {pr.joined}<X.chevronRight c={t.sub} s={12} /></span>}
        </div>
        <div className="mt-[9px] flex gap-[14px] px-[8.5px] text-[14.5px]" style={{ color: t.sub }}>
          <span><b className="font-bold" style={{ color: t.text }}>{count(pr?.following, pr?.followingIds?.length ?? 0) || '0'}</b> Following</span>
          <span><b className="font-bold" style={{ color: t.text }}>{count(pr?.followers, followedBy) || '0'}</b> Followers</span>
        </div>
        {own && (
          <div className="mt-[12px] flex gap-[8.5px] px-[8.5px]">
            <span className={btn} style={{ border: `1px solid ${t.btnBorder}` }}>Share Profile</span>
            <button type="button" onClick={() => L.push({ k: 'edit' })} className={btn} style={{ border: `1px solid ${t.btnBorder}` }}>Edit Profile</button>
          </div>
        )}
        <div className="mt-[12px] flex h-[46px] items-stretch" style={{ borderBottom: `0.5px solid ${t.line}` }}>
          {tabs.map(([k, label], i) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={`relative flex items-center justify-center ${i === 0 ? 'w-[118px]' : 'flex-1'}`}>
              {label}
              {tab === k && <span className="absolute bottom-0 h-[3px] rounded-full" style={{ background: t.text, width: i === 0 ? 100 : 44 }} />}
            </button>
          ))}
        </div>
        {list.map((p) => <LivePostRow key={p.id} p={p} w={w} logo />)}
        {!list.length && (
          <div className="px-[30px] pt-[40px] text-center">
            <div className="text-[26px] font-extrabold leading-[30px]">{tab === 'posts' ? (own ? 'Say something' : `@${u.handle} hasn’t posted`) : tab === 'replies' ? 'No replies yet' : tab === 'media' ? 'No photos yet' : 'Nothing here yet'}</div>
            <div className="mt-[8px] text-[15px]" style={{ color: t.sub }}>{own ? 'When you post, it’ll show up here.' : 'When they do, it’ll show up here.'}</div>
          </div>
        )}
        <div className="h-[140px]" />
      </div>
    </div>
  )
}
