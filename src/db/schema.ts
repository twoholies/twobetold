import { Dexie, type EntityTable } from 'dexie'

/* ---------- Drafting Kit ---------- */
export type ProjectStatus = 'draft' | 'ongoing' | 'completed'
export interface Project {
  id: string
  title: string
  synopsis: string
  genre: string
  tags: string[]
  status: ProjectStatus
  coverAssetId?: string
  createdAt: number
  updatedAt: number
}
export type AppKey = 'messages' | 'instagram' | 'tiktok' | 'bereal' | 'facetime' | 'lockscreen' | 'x' | 'whatsapp'
export interface Character {
  id: string
  projectId: string
  name: string
  contactName: string
  username?: string // Instagram username, shared with the IG profile
  avatarAssetId?: string
  chatWallpaperAssetId?: string // background of chats on this character's phone
  /** per-app name (username on IG/TikTok/BeReal) and photo, instead of the ones above */
  apps?: Partial<Record<AppKey, { name?: string; avatarAssetId?: string }>>
  /** WhatsApp profile: About line and phone number */
  wa?: { about?: string; phone?: string }
  age?: string
  description: string
  relations: { characterId: string; label: string }[]
  createdAt: number
}
export interface ChapterBlueprint {
  title: string
  plot: string
  characterIds: string[]
}
export interface Chapter {
  id: string
  projectId: string
  order: number
  title: string
  blueprint: ChapterBlueprint
  narration: string // rich text (html: b / i / s)
  notes: string // rich text
  createdAt: number
  updatedAt: number
}
export interface Beat {
  id: string
  chapterId: string
  order: number
  text: string
  done: boolean
}
export interface DialogueLine {
  id: string
  chapterId: string
  order: number
  characterId: string // '' = no speaker picked yet
  html: string // rich text
}

/* ---------- Messages simulator ---------- */
/* ---------- Lockscreen UI ---------- */
export type LockApp = 'imessage' | 'whatsapp' | 'instagram' | 'x' | 'tiktok' | 'bereal'
export interface LockNotif {
  id: string
  app: LockApp
  senderId?: string // character: avatar + default title
  avatarAssetId?: string // custom photo instead of the character's
  title: string // '' = sender's name (or the app name)
  text: string
  time: string // "now", "2m ago"
}
/** A font file the user added (Settings → Fonts). */
export interface UserFont {
  id: string
  slot: 'ios' | 'instagram' | 'tiktok' | 'x'
  name: string // file name
  weight: number // 100–900
  italic: boolean
  display?: boolean // SF Pro Display (large text such as the lock screen clock)
  blob: Blob
  createdAt: number
}

/** A finished image waiting in Batch Export. */
export interface BatchItem {
  id: string
  filename: string
  blob: Blob
  w: number // pixels
  h: number
  app: string // route key, e.g. "messages"
  createdAt: number
}

export interface LockScreen {
  id: string
  projectId: string
  ownerId: string // whose phone
  mode: 'lock' | 'reply' | 'banner' // reply = notification + Message field + keyboard; banner = pop-up over any screenshot
  bannerTop?: number // banner: distance from the top of the image
  bannerStyle?: 'light' | 'dark'
  bannerChatId?: string // banner over a chat from Messages / Instagram / TikTok instead of an image
  bgAssetId?: string
  carrier: string
  date: string
  clock: string
  clockStyle: 'classic' | 'glass' | 'white' // classic = iOS clock with widgets under it; glass/white = the tall clock
  worldClock?: string // "SFO 9:41 AM" after the date (classic)
  weather?: { temp: string; condition: string; high: string; low: string } // weather widget (classic)
  notifs: LockNotif[]
  replyId?: string // notification shown in reply mode ('' = the first)
  draft: string // typed text in the Message field
  widgets: boolean
  deviceName: string
  temp: string
  low: string
  high: string
  sunset: string
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}

/* ---------- BeReal ---------- */
/** Someone on BeReal: a character, or just a name (+ photo) for extras. */
export interface BrPerson { authorId?: string; name?: string; avatarAssetId?: string }
export interface BrMoji extends BrPerson { id: string; emoji: string }
export interface BrComment extends BrPerson { id: string; text: string; time: string }
export interface BrActivity extends BrPerson { id: string; text: string; time: string }
export interface BrPost {
  id: string
  projectId: string
  authorId: string
  layout: 'compose' | 'buttons' | 'logo' | 'logoSoft' | 'feed' | 'detail' | 'profile' | 'activity'
  backAssetId?: string // main (back camera) photo
  frontAssetId?: string // the small selfie
  caption: string
  audience: 'friends' | 'everyone'
  location: string // '' = Off
  music: boolean
  wordmark: string // "BeReal."
  // app screens (feed / detail / profile / activity)
  time?: string // "21:14:04", "15m ago"
  song?: { title: string; artist: string; coverAssetId?: string }
  feedLine?: 'time' | 'location' | 'song' // under the name in the feed
  friendsWith?: string // "jeancarlos" → "Friends with jeancarlos"
  tab?: 'friends' | 'fof'
  viewerId?: string // avatar in the tab bar
  next?: { authorId?: string; line: string; backAssetId?: string; frontAssetId?: string } // the next post peeking under the tab bar
  mojis?: BrMoji[]
  comments?: BrComment[]
  late?: string // "3m late"
  profile?: { coverAssetId?: string; name?: string; bio: string; zodiac: string; friends: string; followers: string; following: string }
  requests?: string // friend requests line
  activity?: BrActivity[]
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}

/* ---------- X ---------- */
/** Someone on X: a character, or an extra with a typed name / handle / photo. */
export interface XPerson { authorId?: string; name?: string; handle?: string; avatarAssetId?: string; verified?: boolean }
export interface XPost {
  id: string
  who: XPerson
  text: string
  time: string // "13.52" on a post page, "8h" in a list
  date?: string // "16/12/26"
  views?: string
  replies?: string
  reposts?: string
  likes?: string
  bookmarks?: string
  liked?: boolean
  reposted?: boolean
  bookmarked?: boolean
  assetIds: string[]
  quote?: { who: XPerson; text: string; time: string; assetIds: string[] }
  translation?: boolean // "Show translation"
  pinned?: boolean
}
export interface XNotif {
  id: string
  type: 'like' | 'repost' | 'follow' | 'reply' | 'mention'
  people: XPerson[]
  others?: string // "28" → "and 28 others"
  action: string // "liked your post"
  time: string
  snippet?: string
  thumbAssetId?: string
}
export interface XProfile {
  id: string
  projectId: string
  characterId: string
  name: string
  bio: string
  location: string
  link: string
  joined: string // "January 2024"
  following: string
  followers: string
  verified: boolean
  locked: boolean
  bannerAssetId?: string
  birth?: string
  work?: string
  followingIds?: string[] // characters this account follows (live mode)
  drafts?: XDraft[]
  createdAt: number
  updatedAt: number
}
/** A post made inside the X app (live mode): the story's own timeline. */
export interface XLivePost {
  id: string
  projectId: string
  authorId: string
  text: string
  assetIds: string[]
  replyToId?: string // a reply under another post
  quoteId?: string // quoting another post
  repostOfId?: string // a plain repost
  likedBy: string[] // character ids
  repostedBy: string[]
  bookmarkedBy: string[]
  pinned?: boolean
  // extra numbers on top of the characters' own likes (e.g. "1,8K")
  baseLikes?: string
  baseReposts?: string
  baseViews?: string
  createdAt: number
}
export interface XDraft { id: string; authorId: string; text: string; assetIds: string[]; createdAt: number }

export interface XScreen {
  id: string
  projectId: string
  kind: 'post' | 'profile' | 'notifications' | 'compose' | 'drawer'
  viewerId: string // whose phone
  ownerId: string // the post's author / the profile shown
  post?: XPost // post page
  replies?: XPost[]
  viewQuotes?: boolean
  xcom?: boolean // "X.com" label on the post page
  posts?: XPost[] // profile timeline
  tab?: 'all' | 'priority' | 'mentions'
  notifs?: XNotif[]
  composeText?: string
  composeAssetIds?: string[]
  otherAccountId?: string // drawer: the small second account
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}

/* ---------- TikTok ---------- */
export interface TtProfile {
  id: string
  projectId: string
  characterId: string
  username: string
  name: string
  bio: string
  link?: string
  following: string
  followers: string
  likes: string
  verified: boolean
  isPrivate: boolean
  followState: 'follow' | 'following' | 'friends' | 'requested'
  grid: { id: string; assetId: string; views: string; pinned?: boolean }[]
  viewerId: string
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}
export interface TtComment {
  id: string
  authorId?: string
  name?: string
  text: string
  time: string
  likes: string
  liked: boolean
  likedByCreator: boolean
  replyToId?: string
}
export interface TtVideo {
  id: string
  projectId: string
  authorId: string
  assetId?: string // the video's frame
  caption: string
  sound: string // "original sound - name"
  time: string // "2d ago"
  likes: string
  comments: string
  saves: string
  shares: string
  liked: boolean
  saved: boolean
  following: boolean // hides the + under the avatar
  tab: 'foryou' | 'following'
  thread: TtComment[]
  showComments: boolean
  commentCount?: string // header of the comments sheet
  viewerId: string
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}
export interface TtLiveComment {
  id: string
  authorId?: string
  name?: string
  text: string
  kind: 'comment' | 'joined' | 'gift'
}
export interface TtLive {
  id: string
  projectId: string
  authorId: string
  assetId?: string
  viewers: string
  likes: string
  hearts: boolean
  comments: TtLiveComment[]
  viewerId: string
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}
export interface TtInboxRow {
  id: string
  characterId?: string
  name: string
  text: string
  time?: string
  unread: number // 0 = read
  online: boolean
}
export interface TtInbox {
  id: string
  projectId: string
  viewerId: string
  followers: { text: string; badge: number }
  activity: { text: string; badge: number }
  system: { text: string; badge: number }
  rows: TtInboxRow[]
  tabBadge?: number
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}

/** One subtitle line in a call. */
export interface CallLine {
  id: string
  speakerId?: string
  text: string
}
/** A FaceTime voice or video call screen. */
export interface Call {
  id: string
  projectId: string
  kind: 'voice' | 'video'
  ownerId: string // whose phone
  otherId?: string // who they're talking to
  name?: string // shown name (defaults to the character's contact name)
  status: string // voice: the timer ("00:20"); video: "FaceTime Video"
  remoteAssetId?: string // video: their camera
  selfAssetId?: string // video: your own camera (small window)
  speaker: boolean
  camera: boolean
  mute: boolean
  bright: 'them' | 'me' // whose subtitles are white (the other side is dimmed)
  lines: CallLine[]
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}
export interface ScreenSettings {
  time: string // status bar clock, e.g. "9:41"
  battery: number // 0–100
  showBatteryPercent?: boolean
  charging?: boolean
  signal: number // 0–4 bars
  wifi: boolean
  darkMode: boolean
  statusIcon?: 'none' | 'moon' | 'location' // next to the clock (Focus / Location in use)
  unreadCount?: number // badge on the back button
  cellular?: string // e.g. "4G", "5G", "LTE": shown when Wi-Fi is off
  device?: 'pro' | 'max' // screen size of the preview / export (393×852 or 430×932)
  scroll?: number // chats: how far the conversation is scrolled back from the newest message
}
export interface Chat {
  id: string
  projectId: string
  title: string
  isGroup: boolean
  groupName?: string
  groupAvatarAssetId?: string
  povCharacterId: string
  participantIds: string[] // everyone except the POV
  app?: 'imessage' | 'instagram' | 'tiktok' | 'x' | 'whatsapp' // which app the chat lives in (default iMessage)
  chapterId?: string // Drafting Kit chapter this chat belongs to
  /** Instagram DM header / intro: "Active 4m ago", avatar ring, the line under the follower count, bubble color */
  ig?: { active?: string; ring?: 'none' | 'story' | 'active'; note?: string; recv?: 'dark' | 'gray' }
  tt?: { active?: string; online?: boolean; note?: string; sent?: 'blue' | 'gray' }
  /** WhatsApp: list state, header status line and the chat's own theme / wallpaper (per account for pinned / muted / ...) */
  wa?: WaChatPrefs
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}
export type MessageKind =
  | 'text' | 'photo' | 'sticker' | 'voice' | 'link' | 'typing' | 'timestamp' | 'unsent'
  | 'file' | 'music' | 'location' | 'system'
  | 'video' | 'story' // Instagram DMs
  | 'poll' | 'contact' | 'call' | 'unread' // WhatsApp
export interface Message {
  id: string
  chatId: string
  order: number
  senderId: string
  kind: MessageKind
  text?: string
  assetIds?: string[]
  photoIndex?: number // 4+ photos: which one is on top of the deck
  voiceDuration?: number
  link?: { title: string; domain: string; imageAssetId?: string }
  file?: { name: string; detail: string } // e.g. "Audio Message.caf", "Audio Recording · 17 KB"
  music?: { title: string; artist: string; artAssetId?: string }
  /** live = "sharing location" card with a timer pill; pin = someone's location with a directions button */
  location?: { mode: 'live' | 'pin'; badge: string }
  systemIcon?: 'location' | 'moon' | 'none' // for kind 'system'
  /** Instagram: a story shared into the DM (image in assetIds[0]; emoji or reply in text) */
  story?: { mode: 'reacted' | 'replied' | 'mention' }
  replyToId?: string
  edited: boolean
  reactions: { characterId: string; emoji: string }[]
  status?: 'delivered' | 'read'
  statusTime?: string
  at?: number // when it was sent (X / WhatsApp)
  starred?: boolean // WhatsApp
  forwarded?: boolean // WhatsApp: "Forwarded" label
  poll?: { question: string; options: string[]; votes: number[]; multi?: boolean } // WhatsApp poll
  contactId?: string // WhatsApp: a shared contact card (character id)
  call?: { video?: boolean; missed?: boolean; length?: string } // WhatsApp: a call in the chat ("49 min")
}

export interface WaChatPrefs {
  desc?: string // group description
  status?: string // header line under the name: "online", "last seen today at 09:41", "typing…"
  theme?: 'default' | 'light' | 'dark'
  wallpaper?: string // 'doodle' (default), 'none', a #hex color, or an asset id
  doodle?: boolean // show the doodle pattern over a color wallpaper
  pinnedBy?: string[]
  mutedBy?: string[]
  favBy?: string[]
  archivedBy?: string[]
  unreadBy?: string[] // marked as unread by hand
}

/* ---------- Instagram simulator ---------- */
/** A character's Instagram account, and how their profile page looks in a screenshot. */
export interface IgProfile {
  id: string
  projectId: string
  characterId: string
  username: string
  name: string
  pronouns?: string
  bio: string
  link?: string
  postsCount?: string // empty: count the account's posts
  followers: string // free text, e.g. "12.4K"
  following: string
  verified: boolean
  isPrivate: boolean
  followedBy?: string // "Followed by …" line when someone else looks at the profile
  followState: 'follow' | 'following' | 'requested'
  highlights: { id: string; title: string; assetId?: string }[]
  gridAssetIds: string[] // extra photos in the grid, after the account's posts
  hasStory?: boolean // colored ring around the profile photo
  closeFriends?: boolean // the story ring is green (Close Friends)
  live?: boolean // live now: pink ring + LIVE badge
  viewerId: string // whose phone shows the profile
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}
export interface IgComment {
  id: string
  authorId: string
  text: string
  time: string // "2h"
  likes: number
  liked: boolean // liked by the viewer
  likedByAuthor: boolean // the post's author liked it
  replyToId?: string
}
export interface IgPost {
  id: string
  projectId: string
  authorId: string
  assetIds: string[]
  caption: string
  location?: string
  music?: { title: string; artist: string }
  likes: string
  commentCount?: string // shown next to the comment icon; empty: count the comments
  reposts?: string
  shares?: string
  seeTranslation?: boolean
  likedById?: string // "Liked by … and others"
  time: string // "2 days ago"
  liked: boolean
  saved: boolean
  comments: IgComment[]
  showComments: boolean // screenshot the comments sheet instead of the post
  viewerId: string
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}
export type IgTextStyle = 'classic' | 'modern' | 'typewriter' | 'strong'
export interface IgStoryText {
  id: string
  text: string
  y: number // 0–1, vertical position on the story
  size: number // px
  color: string
  style: IgTextStyle
  highlight: boolean
}
export interface IgLiveComment {
  id: string
  authorId?: string // a character, or someone else by name
  name?: string
  text: string
  joined?: boolean // "username joined" line instead of a comment
}
/** An Instagram Live broadcast. */
export interface IgLive {
  id: string
  projectId: string
  authorId: string
  assetId?: string // the host's camera
  guestId?: string // live with someone: split screen
  guestAssetId?: string
  viewers: string // "1,204" or "12.4K"
  hearts: boolean // floating hearts on the right
  comments: IgLiveComment[]
  viewerId: string
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}
export interface IgStory {
  id: string
  projectId: string
  authorId: string
  assetId?: string
  bg: string
  texts: IgStoryText[]
  time: string // "3h"
  segments: number
  current: number // 1-based
  music?: { title: string; artist: string }
  closeFriends?: boolean // green Close Friends badge
  viewerId: string
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}

/** Instagram home feed or DM inbox, as one screenshot. */
export interface IgInboxRow {
  id: string
  characterId?: string // avatar + name from a character, or a free name
  name: string
  text: string // "3 new messages", "Sent Friday", "Seen"
  time?: string // "6d"
  unread: boolean
  ring: boolean // story ring
  camera: boolean
}
export interface IgScreen {
  id: string
  projectId: string
  kind: 'feed' | 'inbox'
  viewerId: string
  // feed
  storyIds: string[] // characters in the stories row (after "Your story")
  postId?: string
  activityDot: boolean
  // both
  dmBadge?: number
  // inbox
  notes: { characterId: string; text: string }[]
  myNote?: string
  rows: IgInboxRow[]
  screen: ScreenSettings
  createdAt: number
  updatedAt: number
}

/* ---------- Shared ---------- */
export interface Asset {
  id: string
  blob: Blob
  mime: string
  width: number
  height: number
  createdAt: number
}
export interface AppIconOverride {
  appKey: string
  assetId: string
}
export interface MetaEntry {
  key: string
  value: unknown
}

export class TwoBeToldDB extends Dexie {
  projects!: EntityTable<Project, 'id'>
  characters!: EntityTable<Character, 'id'>
  chapters!: EntityTable<Chapter, 'id'>
  beats!: EntityTable<Beat, 'id'>
  dialogue!: EntityTable<DialogueLine, 'id'>
  chats!: EntityTable<Chat, 'id'>
  messages!: EntityTable<Message, 'id'>
  igProfiles!: EntityTable<IgProfile, 'id'>
  igPosts!: EntityTable<IgPost, 'id'>
  igStories!: EntityTable<IgStory, 'id'>
  igLives!: EntityTable<IgLive, 'id'>
  igScreens!: EntityTable<IgScreen, 'id'>
  calls!: EntityTable<Call, 'id'>
  ttProfiles!: EntityTable<TtProfile, 'id'>
  ttVideos!: EntityTable<TtVideo, 'id'>
  ttLives!: EntityTable<TtLive, 'id'>
  ttInboxes!: EntityTable<TtInbox, 'id'>
  brPosts!: EntityTable<BrPost, 'id'>
  lockScreens!: EntityTable<LockScreen, 'id'>
  batch!: EntityTable<BatchItem, 'id'>
  fonts!: EntityTable<UserFont, 'id'>
  xProfiles!: EntityTable<XProfile, 'id'>
  xScreens!: EntityTable<XScreen, 'id'>
  xPosts!: EntityTable<XLivePost, 'id'>
  assets!: EntityTable<Asset, 'id'>
  appIcons!: EntityTable<AppIconOverride, 'appKey'>
  meta!: EntityTable<MetaEntry, 'key'>

  constructor() {
    super('twobetold')
    this.version(1).stores({
      projects: 'id, updatedAt',
      characters: 'id, projectId',
      parts: 'id, projectId, [projectId+order]',
      blocks: 'id, partId, [partId+order], chatId',
      notes: 'id, projectId',
      plotPoints: 'id, projectId, [projectId+order]',
      timeline: 'id, projectId',
      chats: 'id, projectId, updatedAt',
      messages: 'id, chatId, [chatId+order]',
      assets: 'id',
      appIcons: 'appKey',
      meta: 'key',
    })
    // v2: Drafting Kit reshaped into Story → Chapter (Dialogue / Narration / Blueprint / Notes)
    this.version(2).stores({
      parts: null,
      blocks: null,
      notes: null,
      plotPoints: null,
      timeline: null,
      chapters: 'id, projectId, [projectId+order]',
      beats: 'id, chapterId, [chapterId+order]',
      dialogue: 'id, chapterId, [chapterId+order], characterId',
    })
    // v3: Instagram simulator
    this.version(3).stores({
      igProfiles: 'id, projectId, characterId',
      igPosts: 'id, projectId, authorId, updatedAt',
      igStories: 'id, projectId, authorId, updatedAt',
    })
    // v4: Instagram home feed + DM inbox screens
    this.version(4).stores({
      igScreens: 'id, projectId, updatedAt',
    })
    // v5: FaceTime calls
    this.version(5).stores({
      calls: 'id, projectId, updatedAt',
    })
    // v6: Instagram Live
    this.version(6).stores({
      igLives: 'id, projectId, updatedAt',
    })
    // v7: TikTok
    this.version(7).stores({
      ttProfiles: 'id, projectId, characterId',
      ttVideos: 'id, projectId, authorId, updatedAt',
      ttLives: 'id, projectId, updatedAt',
      ttInboxes: 'id, projectId, updatedAt',
    })
    // v8: BeReal
    this.version(8).stores({
      brPosts: 'id, projectId, updatedAt',
    })
    this.version(9).stores({
      lockScreens: 'id, projectId, updatedAt',
    })
    // v10: images waiting in Batch Export (not part of backups)
    this.version(10).stores({
      batch: 'id, createdAt',
    })
    // v11: the user's own font files (saved in backups under fonts/)
    this.version(11).stores({
      fonts: 'id, slot',
    })
    // v12: X
    this.version(12).stores({
      xProfiles: 'id, projectId, characterId',
      xScreens: 'id, projectId, updatedAt',
    })
    // v13: posts made inside the X app
    this.version(13).stores({
      xPosts: 'id, projectId, authorId, replyToId, createdAt',
    })
  }
}

export const db = new TwoBeToldDB()

/** Tables in backup order. Assets are handled separately (binary). */
export const DATA_TABLES = [
  'projects', 'characters', 'chapters', 'beats', 'dialogue',
  'chats', 'messages', 'igProfiles', 'igPosts', 'igStories', 'igScreens', 'igLives', 'calls', 'ttProfiles', 'ttVideos', 'ttLives', 'ttInboxes', 'brPosts', 'lockScreens', 'xProfiles', 'xScreens', 'xPosts', 'appIcons', 'meta',
] as const

export const newId = () => crypto.randomUUID()

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined
}
export async function setMeta(key: string, value: unknown) {
  await db.meta.put({ key, value })
}
