# PLAN — two be told'

Web app pribadi untuk menulis **socmed fiction** (AU / chat-story): kumpulan **simulator aplikasi**
(dimulai dari chat bergaya **iMessage iOS — Liquid Glass**) dan **Drafting Kit** untuk menulis
narasi, dialog, karakter, dan alur cerita.

| Hal | Keputusan |
|---|---|
| Nama app | **two be told'** (dengan tanda kutip satu di akhir) |
| Repo | `twobetold` (GitHub) |
| Ikon app | Ikon milik sendiri (`public/icons`), splash di `src/assets/splash.webp` |
| Warna brand | Cream `#F6F3E4` · Maroon `#4D0C12` · Dark `#1E100F` |
| Backend | **Tidak ada** — semua data di browser (IndexedDB) |
| Hosting | **GitHub Pages**, deploy otomatis lewat GitHub Actions |
| Perangkat utama | **iPhone** — mobile-first, bisa di-install ke Home Screen (PWA) |
| Bahasa UI | **English** (isi cerita/chat bebas bahasa apa pun) |
| Pemakai | Single user, tanpa login |

---

## 1. Alur Tampilan

```
Loading page  →  tombol Start  →  Home (grid ikon app)  →  buka fitur
```

1. **Loading page** — ikon/logo two be told', tulisan nama app, progress bar/animasi singkat
   (sekaligus memuat data dari IndexedDB). Setelah selesai muncul tombol **Start**.
2. **Home** — ikon-ikon app tersusun dalam **grid kotak** seperti home screen iPhone
   (gaya Liquid Glass). Tiap ikon bisa ditekan → masuk ke fiturnya. Isi awal:
   - **Messages** (simulator chat gaya iMessage)
   - **Drafting Kit**
   - **Settings** (backup/restore, tema, ganti ikon)
   - Slot ikon untuk simulator berikutnya (tampil "coming soon" atau disembunyikan).
3. **Ikon dapat diganti**: setiap ikon di Home bisa diganti dengan gambar upload sendiri
   (app tidak menyertakan file ikon/logo resmi Apple; tampilan bawaannya ikon yang mirip).
4. Navigasi kembali ke Home dengan gestur/tombol home ala iOS.

---

## 2. Simulator: Messages (gaya iMessage iOS, Liquid Glass)

### 2.1 Tampilan
- Meniru iMessage iOS versi terbaru: header kontak transparan/blur (Liquid Glass), avatar & nama
  di tengah atas, tombol back, kolom ketik kapsul kaca di bawah, bubble biru (kirim) & abu (terima).
- **Status bar** bisa diatur: jam, baterai (% & ikon), sinyal, Wi-Fi, mode terang/gelap.
- Font: memakai font sistem (di iPhone otomatis tampil seperti aslinya) — font Apple tidak di-bundel.
- Tanpa logo/aset resmi Apple.

### 2.2 Cara menulis (seperti app asli)
- Menulis lewat **kolom ketik** di bawah, persis seperti mengetik di iMessage.
- **Pemilih pengirim** (tombol/strip avatar di atas keyboard) untuk menentukan siapa yang mengirim
  pesan berikutnya — POV (bubble kanan/biru) atau karakter lain (kiri/abu).
- Tekan lama sebuah bubble → menu: **Edit, Delete, Change sender, Change time, Add reaction, Reply,
  Duplicate**.
- **Mode Arrange**: drag bubble untuk memindah urutan.
- Undo / Redo.

### 2.3 Fitur versi pertama
**Dasar & status**
- Chat 1-on-1 dan **grup** (nama + avatar pengirim di grup, nama grup & foto grup).
- Pemisah tanggal/jam ("Today 23.47", "Yesterday", dll.), bisa diatur manual.
- **Delivered / Read (jam)** di bawah pesan terakhir.
- **Typing indicator** (bubble "...").

**Reaksi & reply**
- **Tapback**: ❤️ 👍 👎 😂 ‼️ ❓ + emoji bebas, bisa banyak reaksi dari beberapa orang.
- **Reply / thread** (garis penghubung & kutipan pesan).
- Pesan **Edited** (label "Edited").
- **Unsend** ("X unsent a message").

**Media**
- **Foto** (satu atau beberapa), **sticker**, **voice note** (visual: durasi + gelombang),
  **link preview** (judul, domain, gambar — diisi manual).

### 2.4 Output
- **Export PNG** layar iPhone (tampilan chat saat ini), resolusi tinggi (2x / 3x).
- Pilihan: dengan/tanpa status bar, dengan/tanpa kolom ketik.
- Di iPhone, hasil export bisa langsung **Save to Photos** lewat menu share.

### 2.5 Ditunda (setelah versi pertama)
- Bubble hijau (SMS), "Not Delivered".
- Auto-split chat panjang jadi beberapa PNG.
- Rekaman/animasi pesan muncul.

---

## 3. Drafting Kit

> *All-in-one workspace for dialogue, narration, blueprint, and notes.*

### 3.1 Struktur
```
Drafting Kit → daftar Story → halaman Story → daftar Chapter → Chapter (4 tab)
```

### 3.2 Story
- **Daftar Story**: kartu tiap cerita (cover, judul, status, jumlah chapter), tombol **+ New Story**.
- **Story info**: judul, sinopsis, genre, tag, status (Draft / Ongoing / Completed), cover.
- **Characters (Bank Karakter)** — bagian dari Story info: nama, nama kontak, foto profil, umur,
  deskripsi, relasi dengan karakter lain. Dipakai di Dialogue, Blueprint, dan nanti di Messages.
- **Chapters**: daftar chapter, tambah / ganti nama / hapus / ubah urutan.

### 3.3 Chapter — 4 tab
| Tab | Isi |
|---|---|
| **Dialogue** | Baris `Karakter: kalimat`. Pembicara dipilih dari Bank Karakter. **+ Add dialogue**, edit langsung, hapus, ubah urutan (drag). |
| **Narration** | Teks narasi bebas (terpisah dari dialog). |
| **Blueprint** | *Chapter Blueprint*: **Title**, **Plot**, **Beats** (checklist + *Add beat*), **Characters** (dipilih dari Bank Karakter). |
| **Notes** | Catatan bebas untuk chapter itu. |

- **Toolbar format teks (Aa)** di Dialogue, Narration, dan Notes: **bold**, *italic*, ~~coret~~.
- Tersimpan otomatis saat mengetik.

### 3.4 Dihapus dari rencana
- Timeline cerita dan catatan tingkat cerita (tidak dipilih).
- Blok "screenshot" di naskah (Dialogue & Narration sekarang terpisah).

---

## 4. Data, Backup & Settings

- Simpan otomatis ke **IndexedDB**; minta `navigator.storage.persist()` agar tidak mudah terhapus.
- **Backup**: export semua data (termasuk gambar) ke satu file `.zip`; **Restore** dari file tersebut.
- **Pengingat backup** berkala (data hanya ada di browser/HP itu, tidak tersinkron).
- Gambar dikompres saat upload (maks ~1080px) agar hemat ruang.
- Settings: tema app (light/dark), ganti ikon Home, kelola penyimpanan, backup/restore.

> ⚠️ Di iPhone, app sebaiknya dipakai dari **Add to Home Screen** (PWA). Safari dapat menghapus data
> situs yang lama tidak dibuka, jadi backup rutin tetap penting.

---

## 5. Teknologi

| Bagian | Pilihan |
|---|---|
| Build | **Vite** |
| UI | **React + TypeScript** |
| Styling | **Tailwind CSS** + CSS khusus untuk efek Liquid Glass (backdrop-filter, highlight, gradient) |
| State | **Zustand** |
| Database lokal | **Dexie.js** (IndexedDB) |
| Routing | **React Router** (hash router — aman untuk GitHub Pages) |
| Export PNG | **html-to-image** |
| Drag & drop | **dnd-kit** (mendukung sentuhan di iPhone) |
| Backup zip | **JSZip** |
| PWA | **vite-plugin-pwa** (offline + installable, ikon & splash dari ikon milikmu) |
| Deploy | **GitHub Actions → GitHub Pages** |

---

## 6. Model Data (ringkas)

```ts
Project    { id, title, synopsis, genre, tags[], status, coverAssetId?, createdAt, updatedAt }
Character  { id, projectId, name, contactName, avatarAssetId, age, description, relations[] }
Chapter    { id, projectId, order, title, blueprint: { title, plot, characterIds[] },
             narration (html), notes (html), updatedAt }
Beat       { id, chapterId, order, text, done }
Dialogue   { id, chapterId, order, characterId, html }

Chat       { id, projectId, title, isGroup, groupName?, groupAvatarAssetId?,
             povCharacterId, participantIds[],
             screen: { time, battery, signal, wifi, darkMode } }
Message    { id, chatId, order, senderId, kind: 'text'|'photo'|'sticker'|'voice'|'link'
                                         |'typing'|'timestamp'|'unsent',
             text?, assetIds?, voiceDuration?, link?: { title, domain, imageAssetId },
             replyToId?, edited, reactions: [{ characterId, emoji }],
             status?: 'delivered'|'read', statusTime? }

Asset      { id, blob, mime, width, height }     // avatar, foto, sticker
AppIcon    { appKey, assetId }                    // ikon Home kustom
```

---

## 7. Struktur Folder

```
src/
  app/              # router, layout, transisi
  screens/
    Loading/        # loading page + tombol Start
    Home/           # grid ikon app
  apps/
    messages/       # simulator iMessage-style
      components/   # Bubble, Tapback, ReplyThread, Composer, SenderPicker, StatusBar, ...
    drafting/       # projects, parts & blocks, characters, notes, timeline
    settings/
  ui/               # komponen Liquid Glass bersama (GlassPanel, GlassButton, Sheet, ContextMenu)
  db/               # skema Dexie, backup/restore
  store/
  lib/              # export png, kompres gambar, format waktu
public/
  icons/            # ikon app two be told' (PWA, favicon)
```

---

## 8. Tahapan Pengerjaan

### Fase 0 — Setup
- [x] Repo `twobetold`, Vite + React + TS + Tailwind
- [x] GitHub Actions → GitHub Pages
- [x] PWA dasar dengan ikon two be told'

### Fase 1 — Kerangka & Home
- [x] Loading page (logo + nama + progress) → tombol Start
- [x] Home: grid ikon Liquid Glass, navigasi ke tiap app, ganti ikon
- [x] Komponen UI Liquid Glass bersama
- [x] Skema database + Settings (backup/restore .zip)

### Fase 2 — Drafting Kit
- [x] Daftar Story + Story info (cover, status, tag)
- [x] Bank Karakter di Story info (foto profil, relasi)
- [x] Daftar Chapter (tambah, ganti nama, hapus, urutkan)
- [x] Chapter: tab Dialogue, Narration, Blueprint, Notes
- [x] Toolbar format teks (bold / italic / coret)

### Fase 3 — Messages (inti)
- [x] Layar chat iMessage-style + status bar yang bisa diatur
- [x] Composer + pemilih pengirim, chat grup
- [x] Edit / delete / ubah pengirim / ubah jam, drag untuk urutkan, undo/redo
- [x] Pemisah waktu, Delivered/Read, typing indicator

### Fase 4 — Messages (lanjutan)
- [x] Tampilan iOS 26 sesuai mockup (light & dark): header back+badge, avatar+nama, video; composer "Message"; daftar chat (Edit, filter story, Search, compose)
- [x] Status bar: ikon Focus/Location di samping jam, baterai bergaya iOS 26
- [x] Foto (tunggal dengan ekor, stack zig-zag), voice note, file audio, kartu musik, lokasi (live + pin/arah), notifikasi sistem, divider 2 baris
- [x] Export PNG 3x (1179×2556, atau 1290×2796 untuk Pro Max) dari Preview → share sheet / download
- [x] Bubble bentuk iOS 26 (ekor "tetesan"), biru bergradasi, bubble terima berupa kaca di atas wallpaper
- [x] Chat Backgrounds di Story Info: wallpaper per karakter, chat memakai wallpaper milik pemilik HP (POV)
- [x] Status bar seluler (LTE/4G/5G), ukuran layar iPhone Pro / Pro Max, divider "iMessage · Encrypted"
- [x] Tapback (6 klasik + emoji bebas, per karakter) dan reply (kutipan + garis thread + "N Reply")
- [ ] Sticker, link preview

### Fase 4b — Instagram
- [x] App Instagram (ikon orisinal) dengan pemilih story; tampilan light & dark; "dilihat di HP siapa" untuk tiap layar
- [x] Profil: username, nama, pronoun, bio, link, centang biru, akun privat, angka posts/followers/following, highlight, grid 3:4, tombol Follow/Following/Requested + Message, "Followed by"
- [x] Post: carousel, lokasi, like/komentar/share/save, "Liked by", caption dengan #tag/@mention, mode lembar komentar (balasan, like, "by author")
- [x] Story: foto/warna latar, teks (Classic/Modern/Typewriter/Strong, highlight, ukuran, posisi), segmen progres, musik, bar balas vs Activity
- [x] DM: editor yang sama dengan Messages (pengirim, foto, voice, reaksi emoji, reply, Seen) dengan tampilan Instagram
- [x] Export PNG 3x dari setiap layar
- [x] Disesuaikan dengan screenshot asli: warna gelap #0b1014, bubble ungu #6a42ff, header DM (Active, ring/titik hijau), intro, story reaction/reply/mention, video
- [x] Layar baru: Home Feed (baris story + post) dan Inbox DM (Notes, daftar percakapan, badge)
- [x] Story Close Friends (badge bintang hijau, ring hijau) dan Live (layar live dengan komentar, hati, jumlah penonton, tamu split-screen; ring + badge LIVE)

### Fase 4c — FaceTime
- [x] App FaceTime (ikon orisinal) dengan pemilih story: panggilan suara dan video, "di HP siapa" dan "bicara dengan siapa"
- [x] Suara: latar abu gradasi, avatar + timer + nama, tombol Speaker/FaceTime/Mute/Add/Keypad/End, Dynamic Island dengan titik oranye
- [x] Video: kamera lawan bicara penuh layar, jendela kecil kamera sendiri, tombol Speaker/Camera/Mute/Share/End, tombol potret, titik hijau
- [x] Subtitle dialog dua karakter (putih rata kanan dan kuning rata kiri; di video kecil di kiri bawah), urut ulang dengan drag, impor dari dialog chapter
- [x] Export PNG 3x

### Fase 4d — TikTok
- [x] App TikTok (ikon orisinal) dengan pemilih story; username sama dengan karakter dan Instagram
- [x] For You: frame video, tab Explore/Following/For You, rail like/komentar/save/share + piringan sound, caption dengan #tag/@mention, tab bar
- [x] Lembar komentar: Creator tag, balasan, like, "Liked by creator", baris emoji, kolom komentar
- [x] Profil: @username, Following/Followers/Likes, Follow/Requested/Message/Friends, bio, link, tab, grid video dengan views dan Pinned, akun privat
- [x] Inbox: New followers, Activity, System notifications dengan badge, daftar chat (unread, online)
- [x] DM: editor yang sama dengan Messages, gelembung biru/abu, avatar di kedua sisi, intro profil
- [x] LIVE: penonton, likes, Follow, komentar, joined, gift, hati melayang, tampilan host vs penonton

### Fase 4e — BeReal
- [x] App BeReal (ikon orisinal) dengan pemilih story
- [x] Layar posting: judul, caption, kartu foto + selfie, tombol X, pill Audience/Location/Music, SEND
- [x] Foto 3:4 dengan pill (Everyone/My Friends, lokasi, musik)
- [x] Foto 4:5 dengan teks logo putih, dan foto 3:4 dengan logo samar (teks bisa diubah)
- [x] Foto utama + selfie bisa ditukar
- [x] Layar app: Home feed (tab, “Friends with”, caption, ikon samping, tab bar, post berikutnya), Post + RealMojis (emoji bisa diganti) + Comments (@mention biru), lagu dengan foto cover, Profile (foto besar, zodiak, jumlah teman, Today’s BeReal), Activity

### Fase 4f — X
- [x] App X dengan pemilih story aktif; nama/@handle & foto per app
- [x] Profil X per karakter (nama, bio, lokasi, link, Joined, following/followers, header, centang biru, gembok)
- [x] Layar: Post + replies (quote, foto carousel, Show translation, X.com), Profile, Notifications, New post (dengan keyboard), Side menu — dark (default) & light
- [x] Open X: app yang bisa dipakai langsung (splash, For you/Following, post/reply/quote/repost/like/bookmark, profil + Follow, Edit profile, compose + Drafts, menu samping + ganti akun, Notifications otomatis, Search) — semua tersimpan ke story
- [x] Chat + DM di Open X: chat list (All ▾, Unread, Direct, Groups, Mark All Read, search), DM dengan intro profil, pembatas tanggal, bubble biru/abu, Seen, long-press (emoji + Reply/Edit/Copy/Delete), mode reply, foto, dialogue dari story

### Fase 4f — Lockscreen UI
- [x] App Lockscreen UI (ikon orisinal) dengan pemilih story dan pemilik HP
- [x] Lock screen gaya Classic (default): tanggal + world clock, jam iOS glass, widget cuaca/gauge/sunset di bawah jam
- [x] Gaya jam tinggi (Tall Glass / Tall White, angka digambar sendiri) dengan carrier dan widget baterai di bawah; wallpaper bisa diganti
- [x] Notifikasi sebanyak apa pun (urut dengan drag): app iMessage/WhatsApp/Instagram/X/TikTok/BeReal, pengirim atau foto sendiri, judul, pesan, waktu
- [x] Widget baterai, suhu, sunset; tombol senter dan kamera; efek kaca buram yang ikut ter-export
- [x] Tampilan Reply + Keyboard: notifikasi putih, kolom Message (bisa diisi teks), keyboard iOS
- [x] Pop-up Banner: notifikasi muncul di atas room chat (iMessage/Instagram/TikTok langsung dari data app) atau screenshot apa pun (ukuran bebas), gaya Light/Dark, posisi bisa digeser

### Fase 4h — WhatsApp (live app)
- [x] Langsung masuk app: splash, tab Updates / Calls / Contacts / Chats / You (tab bar kaca mengambang)
- [x] Chats: filter All / Unread / Favourites / Groups, Archived, pin / mute / tandai belum dibaca (tekan lama)
- [x] Chat room: wallpaper doodle, bubble + centang, reply, reaksi, typing, kirim sebagai karakter lain, foto, dialog dari story
- [x] Header: pintasan Search / Contact info / Media / Theme / Mute; Contact & Group info; Chat theme & wallpaper
- [x] Edit pesan (teks, pengirim, jam, tanggal, centang), duplikat, hapus; buat grup; ganti / tambah akun
- [x] Save image chat (4:5 / Screen / 1:1 / Fit, jumlah pesan)
- [x] Dihidupkan lagi & disamakan dengan screenshot asli (iOS, dark): bubble + ekor, doodle rapat, header & kolom ketik kaca, bubble Voice/Video call (+ missed), garis "N unread message", quote biru "You", jam ikut bahasa HP (07.03)
- [x] Wallpaper chat otomatis ikut Chat wallpaper di Character info akun yang dipakai (kecuali chat punya tema sendiri)

### Fase 4g — Light / Dark Mode
- [x] Settings → Appearance Light/Dark: berlaku ke semua app (halaman editor + semua layar: chat, post, profil, inbox)
- [x] Tiap app punya tombol bulan/matahari sendiri di halaman pertamanya (editor + layar app itu)
- [x] Tiap layar tetap punya toggle Dark Mode sendiri; layar baru mengikuti mode app-nya
- [x] Preview & export layar tidak ikut tema editor
- [x] Preview chat (iMessage/Instagram/TikTok) bisa di-scroll: drag di layar atau slider Oldest–Newest; posisi disimpan per chat
- [x] Settings → Date & Time: Automatic (jam & tanggal device, real-time, opsi 24-Hour Time) atau Manual (diisi per layar); berlaku ke status bar & jam/tanggal lock screen
- [x] Ekspor kualitas terbaik (hingga 4×, di bawah batas kanvas Safari) + ukuran 4:5 / Screen / 1:1 (layar tersusun ulang sesuai ukuran)
- [x] Batch Export: tombol + Add to Batch di setiap preview semua app; Save All (share sheet → Photos) atau Download ZIP
- [x] Settings → Fonts: unggah font sendiri (SF Pro untuk layar iOS, Instagram Sans, TikTok Sans); ikut terekspor di device apa pun dan ikut backup

### Fase 5 — Integrasi
- [x] Hitung kata per chapter & story (dialog + narasi)
- [x] Hubungkan chat (Messages, Instagram DM, TikTok DM) ke chapter: dari Blueprint chapter atau Chat Settings

### Fase 4i — Cloud Backup & Data Health
- [x] Cloud Backup ke repo GitHub privat (token fine-grained): otomatis ~15 detik setelah perubahan, hanya gambar baru yang di-upload, satu commit per backup
- [x] Restore di device lain; peringatan bila cloud diubah device lain (tidak saling menimpa); backup kosong tidak menimpa cloud
- [x] Data Health: ruang per cerita, gambar tak terpakai, gambar terlalu besar (kecilkan ke 1600 px), foto hilang, font berat, antrean Batch, proteksi storage, status backup

### Fase 6 — Polish
- [x] Uji menyeluruh di iPhone (Safari & mode Home Screen), safe area, keyboard
- [x] Light/dark, animasi transisi ala iOS (buka app: zoom, halaman baru: geser dari kanan, kembali: dari kiri), pengingat backup
- [x] Loading lebih cepat: tiap app dimuat saat dibuka; Batch Export bisa diurutkan ulang

**→ Rilis versi pertama ✅ (Desember 2026)**

### Berikutnya (setelah rilis)
- Bubble hijau/SMS, auto-split chat panjang, animasi/rekaman chat
- Simulator lain: lock screen & notifikasi, timeline gaya X, story/feed, panggilan, dll.

---

## 9. Risiko & Catatan

- **Data hilang** jika data Safari terhapus → PWA + persist storage + pengingat backup.
- **Efek Liquid Glass** (blur/refraksi) tidak selalu ikut ter-render sempurna saat export PNG →
  sediakan versi "flat" yang mirip untuk export bila perlu; uji di iPhone.
- **Font & emoji** di hasil export bergantung perangkat → export paling akurat dilakukan di iPhone.
- **Etika & merek**: dipakai untuk karya fiksi; tidak menyertakan logo/ikon resmi Apple.

---

## 10. Yang Dibutuhkan dari Kamu

1. File **ikon two be told'** (PNG persegi, idealnya ≥ 1024×1024).
2. Nama/username akun GitHub untuk membuat repo `twobetold` (atau buat repo kosong lalu beri akses).
