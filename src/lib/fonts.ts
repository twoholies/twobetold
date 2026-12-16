import { db, newId, type UserFont } from '../db/schema'

/**
 * The user's own fonts (e.g. SF Pro, Instagram Sans, TikTok Sans). They are written into a <style>
 * as data URLs, so the app draws them on any device and html-to-image embeds them
 * in exported PNGs.
 */
export type FontSlot = UserFont['slot']
export const FAMILY: Record<FontSlot, string> = { ios: 'User iOS', instagram: 'User Instagram', tiktok: 'User TikTok', x: 'User X' }
export const DISPLAY_FAMILY = 'User iOS Display'

const WEIGHTS: [RegExp, number][] = [
  [/hairline|thin/, 100],
  [/ultra-?light|extra-?light/, 200],
  [/semi-?bold|demi-?bold/, 600],
  [/extra-?bold|ultra-?bold|heavy/, 800],
  [/black/, 900],
  [/light/, 300],
  [/medium/, 500],
  [/bold/, 700],
]
export function guessWeight(name: string) {
  const n = name.toLowerCase().replace(/\.(otf|ttf|woff2?)$/, '')
  return WEIGHTS.find(([re]) => re.test(n))?.[1] ?? 400
}
const FORMAT: Record<string, string> = { woff2: 'woff2', woff: 'woff', otf: 'opentype', ttf: 'truetype' }
const ext = (name: string) => name.toLowerCase().split('.').pop() ?? ''
export const isFontFile = (name: string) => ext(name) in FORMAT

const dataUrl = (blob: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.onerror = () => rej(r.error)
    r.readAsDataURL(blob)
  })

async function faceCss(f: UserFont) {
  const url = (await dataUrl(f.blob)).replace(/^data:[^;,]*/, `data:font/${ext(f.name) === 'otf' ? 'otf' : ext(f.name)}`)
  const family = f.display ? DISPLAY_FAMILY : FAMILY[f.slot]
  return `@font-face{font-family:"${family}";src:url(${url}) format("${FORMAT[ext(f.name)] ?? 'opentype'}");font-weight:${f.weight};font-style:${f.italic ? 'italic' : 'normal'};font-display:block}`
}

/** (Re)write the user's fonts into the page. */
export async function loadUserFonts() {
  const fonts = await db.fonts.toArray()
  const css = (await Promise.all(fonts.map(faceCss))).join('\n')
  let el = document.getElementById('user-fonts') as HTMLStyleElement | null
  if (!el) {
    el = document.createElement('style')
    el.id = 'user-fonts'
    document.head.appendChild(el)
  }
  el.textContent = css
  await document.fonts.ready
}

/** Check that the browser can read the file, then store it. */
export async function addFontFiles(slot: FontSlot, files: File[]) {
  const added: string[] = []
  const failed: string[] = []
  for (const file of files) {
    if (!isFontFile(file.name)) { failed.push(file.name); continue }
    try {
      await new FontFace('font-check', await file.arrayBuffer()).load()
    } catch {
      failed.push(file.name)
      continue
    }
    const lower = file.name.toLowerCase()
    await db.fonts.add({
      id: newId(), slot, name: file.name, blob: file, createdAt: Date.now(),
      weight: guessWeight(file.name), italic: /italic|oblique/.test(lower), display: slot === 'ios' && /display/.test(lower),
    })
    added.push(file.name)
  }
  await loadUserFonts()
  return { added, failed }
}

export async function updateFont(id: string, c: Partial<UserFont>) {
  await db.fonts.update(id, c)
  await loadUserFonts()
}
export async function removeFont(id: string) {
  await db.fonts.delete(id)
  await loadUserFonts()
}
