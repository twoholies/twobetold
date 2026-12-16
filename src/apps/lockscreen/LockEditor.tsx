import { asApp } from '../../lib/appIdentity'
import { useDateTime } from '../../lib/datetime'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Character, type LockScreen } from '../../db/schema'
import { addNotif, deleteLock, removeNotif, updateLock, updateLockScreen } from '../../db/lockscreen'
import { saveImage } from '../../db/drafting'
import { pickFile } from '../../lib/files'
import { useDraft } from '../../lib/useDraft'
import { Field, Page, Row, Section, Toggle } from '../../ui/ios'
import { ScreenSection } from '../../ui/ScreenSection'
import { MiniPhone, PhonePreview } from '../../ui/PhonePreview'
import { DeleteButton, DragHandle, SortableList } from '../../ui/Sortable'
import { Missing, displayName } from '../drafting/common'
import { Photo } from '../instagram/common'
import { Choice } from '../instagram/editor'
import { LockView, notifTitle, useLockSize } from './LockView'
import { AppTile } from './icons'
import { chatTitle } from '../messages/names'

export default function LockEditor() {
  const { id = '' } = useParams()
  const l = useLiveQuery(() => db.lockScreens.get(id).then((x) => x ?? null), [id])
  const chars = useLiveQuery(async () => (l ? (await db.characters.where({ projectId: l.projectId }).sortBy('createdAt')).map((c) => asApp(c, 'lockscreen')) : undefined), [l?.projectId])
  if (l === null) return <Missing what="Lock Screen" />
  if (!l || !chars) return null
  return <Form l={l} chars={chars} />
}

function Form({ l, chars }: { l: LockScreen; chars: Character[] }) {
  const navigate = useNavigate()
  const set = (c: Partial<LockScreen>) => updateLock(l.id, c)
  const draft = (key: 'carrier' | 'date' | 'clock' | 'draft' | 'deviceName' | 'temp' | 'low' | 'high' | 'sunset') =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useDraft(l[key], (v) => set({ [key]: v }))
  const [carrier, setCarrier] = draft('carrier')
  const [date, setDate] = draft('date')
  const [clock, setClock] = draft('clock')
  const dt = useDateTime()
  const [typed, setTyped] = draft('draft')
  const [deviceName, setDeviceName] = draft('deviceName')
  const [temp, setTemp] = draft('temp')
  const [low, setLow] = draft('low')
  const [high, setHigh] = draft('high')
  const [sunset, setSunset] = draft('sunset')
  const [open, setOpen] = useState(false)
  const classic = l.clockStyle === 'classic'
  const [world, setWorld] = useDraft(l.worldClock ?? '', (v) => set({ worldClock: v }))
  const wx = l.weather ?? { temp: '72', condition: 'Partly Cloudy', high: '88', low: '64' }
  const [wTemp, setWTemp] = useDraft(wx.temp, (v) => set({ weather: { ...wx, temp: v } }))
  const [wCond, setWCond] = useDraft(wx.condition, (v) => set({ weather: { ...wx, condition: v } }))
  const [wHigh, setWHigh] = useDraft(wx.high, (v) => set({ weather: { ...wx, high: v } }))
  const [wLow, setWLow] = useDraft(wx.low, (v) => set({ weather: { ...wx, low: v } }))
  const { w, h } = useLockSize(l)
  const banner = l.mode === 'banner'
  const chats = useLiveQuery(() => db.chats.where({ projectId: l.projectId }).reverse().sortBy('updatedAt'), [l.projectId])
  const charMap = new Map(chars.map((c) => [c.id, c]))
  const owner = chars.find((c) => c.id === l.ownerId)
  const screen = <LockView l={l} chars={chars} />
  const replyTo = l.notifs.find((n) => n.id === l.replyId) ?? l.notifs[0]
  const base = `/lockscreen/screen/${l.id}`

  return (
    <Page title={banner ? "Pop-up Banner" : "Lock Screen"} subtitle={displayName(owner)} back="/lockscreen" backLabel="Lockscreen & Notification">
      <div className="mb-7">
        <MiniPhone w={w} h={h} onOpen={() => setOpen(true)}>{screen}</MiniPhone>
        {open && <PhonePreview w={w} h={h} filename={`${displayName(owner)} ${banner ? 'notification' : 'lock screen'}.png`} onClose={() => setOpen(false)}>{screen}</PhonePreview>}
      </div>

      <Section footer="Reply shows one notification with the keyboard. Pop-up puts the notification at the top of any screenshot, like a chat.">
        <Choice label="View" value={l.mode} options={[['lock', 'Lock'], ['reply', 'Reply'], ['banner', 'Pop-up']] as const} onChange={(v) => set({ mode: v })} />
      </Section>

      {banner && (
        <Section header="Screen" footer={chats?.length === 0 && l.bannerChatId === undefined ? "Image: any screenshot at any size; the export keeps its shape. This story has no chats yet." : "Chat: a room chat from Messages, Instagram or TikTok, exactly as its Preview Screen (edit it there). Image: any screenshot at any size; the export keeps its shape."}>
          <Choice
            label="Background"
            value={l.bannerChatId ? 'chat' : 'image'}
            options={[['chat', 'Chat'], ['image', 'Image']] as const}
            onChange={(v) => set({ bannerChatId: v === 'chat' ? chats?.[0]?.id : undefined })}
          />
          {l.bannerChatId ? (
            chats?.map((c) => (
              <Row
                key={c.id}
                icon={<AppTile app={c.app === 'instagram' ? 'instagram' : c.app === 'tiktok' ? 'tiktok' : 'imessage'} size={28} />}
                label={<span>{chatTitle(c, charMap) || 'Chat'}<span className="ml-2 text-[15px] text-black/40">{c.app === 'instagram' ? 'Instagram' : c.app === 'tiktok' ? 'TikTok' : 'iMessage'}</span></span>}
                right={l.bannerChatId === c.id ? <span className="text-[var(--ui-ink)]">✓</span> : undefined}
                onClick={() => set({ bannerChatId: c.id })}
              />
            ))
          ) : (
            <Row
              icon={<Photo assetId={l.bgAssetId} className="h-[44px] w-[22px] rounded-[5px] object-top" />}
              label={l.bgAssetId ? 'Change Screen Image' : 'Choose Screen Image'}
              tone="action"
              onClick={async () => { const f = await pickFile('image/*'); if (f) set({ bgAssetId: await saveImage(f, l.bgAssetId, 3000) }) }}
            />
          )}
          <Choice label="Banner" value={l.bannerStyle ?? 'light'} options={[['light', 'Light'], ['dark', 'Dark']] as const} onChange={(v) => set({ bannerStyle: v })} />
          <div className="flex min-h-[50px] items-center gap-3 px-4">
            <span className="w-[104px] shrink-0 text-[17px]">Position</span>
            <input type="range" min={0} max={160} value={l.bannerTop ?? 9} onChange={(e) => set({ bannerTop: Number(e.target.value) })} className="flex-1 accent-[var(--ui-ink)]" />
            <span className="w-10 text-right text-[15px] text-black/50">{l.bannerTop ?? 9}</span>
          </div>
          {!l.bannerChatId && <Choice label="Width" value={l.screen.device ?? 'pro'} options={[['pro', 'iPhone Pro'], ['max', 'Pro Max']] as const} onChange={(v) => updateLockScreen(l.id, { device: v })} />}
        </Section>
      )}

      {!banner && <Section header="Wallpaper">
        <Row
          icon={<Photo assetId={l.bgAssetId} className="h-[44px] w-[22px] rounded-[5px]" />}
          label={l.bgAssetId ? 'Change Wallpaper' : 'Choose Wallpaper'}
          tone="action"
          onClick={async () => { const f = await pickFile('image/*'); if (f) set({ bgAssetId: await saveImage(f, l.bgAssetId, 1800) }) }}
        />
        {l.bgAssetId && <Row label="Remove Wallpaper" tone="danger" onClick={async () => { await db.assets.delete(l.bgAssetId!); set({ bgAssetId: undefined }) }} />}
      </Section>}

      {!banner && <Section header="Clock" footer={classic ? "World Clock shows after the date with a globe, e.g. “SFO 9:41 AM”. Carrier empty = none." : "The tall clock draws digits 0–9 and “:”."}>
        <Field label="Carrier" value={carrier} onChange={setCarrier} placeholder="none" />
        {dt.auto ? <Row label="Date" detail={`Automatic · ${dt.date(l.date)}`} to="/settings" /> : <Field label="Date" value={date} onChange={setDate} placeholder="Apr 1" />}
        {classic && <Field label="World Clock" value={world} onChange={setWorld} placeholder="none" />}
        {dt.auto ? <Row label="Time" detail={`Automatic · ${dt.time(l.clock)}`} to="/settings" /> : <Field label="Time" value={clock} onChange={setClock} placeholder="9:41" inputMode="numeric" />}
        <Choice label="Style" value={l.clockStyle} options={[['classic', 'Classic'], ['glass', 'Tall Glass'], ['white', 'Tall White']] as const} onChange={(v) => set({ clockStyle: v })} />
      </Section>}

      <Section header="Notifications" footer="Top to bottom, as on the screen. Drag to reorder.">
        <SortableList
          items={l.notifs}
          onReorder={(ids) => set({ notifs: ids.map((i) => l.notifs.find((n) => n.id === i)!) })}
          render={(n, handle) => (
            <div className="flex items-center gap-3 border-t border-black/[0.08] bg-white py-2 pl-4 pr-2">
              <DeleteButton onClick={() => removeNotif(l.id, n.id)} />
              <AppTile app={n.app} size={28} />
              <button type="button" onClick={() => navigate(`${base}/n/${n.id}`)} className="min-w-0 flex-1 py-1 text-left leading-snug">
                <span className="block truncate text-[16px] font-semibold">{notifTitle(n, chars)}</span>
                <span className="block truncate text-[15px] text-black/50">{n.text || 'No message'}</span>
              </button>
              <DragHandle {...handle} />
            </div>
          )}
        />
        <div className="border-t border-black/[0.08]">
          <Row label="Add Notification" tone="action" onClick={async () => navigate(`${base}/n/${await addNotif(l.id)}`)} />
        </div>
      </Section>

      {l.mode === 'reply' && (
        <Section header="Reply" footer="Leave empty for the gray “Message”.">
          {l.notifs.map((n) => (
            <Row key={n.id} icon={<AppTile app={n.app} size={28} />} label={<span className="block truncate">{notifTitle(n, chars)}: {n.text}</span>} right={replyTo?.id === n.id ? <span className="text-[var(--ui-ink)]">✓</span> : undefined} onClick={() => set({ replyId: n.id })} />
          ))}
          <Field label="Typed Text" value={typed} onChange={setTyped} placeholder="Message" />
        </Section>
      )}

      {!banner && (l.mode === 'lock' || classic) && (
        <Section header="Widgets">
          <Row label="Show Widgets" right={<Toggle checked={l.widgets} onChange={(v) => set({ widgets: v })} />} />
          {l.widgets && (
            <>
              {classic ? (
                <>
                  <Field label="Weather" value={wTemp} onChange={setWTemp} placeholder="72" inputMode="numeric" />
                  <Field label="Condition" value={wCond} onChange={setWCond} placeholder="Partly Cloudy" />
                  <Field label="Weather High" value={wHigh} onChange={setWHigh} placeholder="88" inputMode="numeric" />
                  <Field label="Weather Low" value={wLow} onChange={setWLow} placeholder="64" inputMode="numeric" />
                </>
              ) : (
                <Field label="Device Name" value={deviceName} onChange={setDeviceName} placeholder="Name's iPhone" />
              )}
              <Field label="Gauge" value={temp} onChange={setTemp} placeholder="67" inputMode="numeric" />
              <Field label="Gauge Low" value={low} onChange={setLow} placeholder="50" inputMode="numeric" />
              <Field label="Gauge High" value={high} onChange={setHigh} placeholder="78" inputMode="numeric" />
              <Field label="Sunset" value={sunset} onChange={setSunset} placeholder="8:29" />
            </>
          )}
        </Section>
      )}

      {!banner && <ScreenSection s={l.screen} onChange={(c) => updateLockScreen(l.id, c)} noDark noTime footer="Battery is also used by the battery widget." />}

      <Section>
        <Row label="Delete Lock Screen" tone="danger" onClick={async () => { if (!confirm('Delete this lock screen?')) return; await deleteLock(l.id); navigate('/lockscreen', { replace: true }) }} />
      </Section>
    </Page>
  )
}
