import { toSvg } from 'html-to-image'

type Context = CanvasRenderingContext2D

async function image(url: string) {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

function cover(ctx: Context, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const sw = w / scale, sh = h / scale
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h)
}

// Rasterize only the transparent foreground. Keep the browser's text shaping,
// SVG paths and attachment layouts, without depending on SVG backdrop filters.
async function foreground(ctx: Context, frame: HTMLElement, w: number, h: number) {
  const url = (await toSvg(frame, { width: w, height: h })).replace(/%(0[0-8BCEF]|1[0-9A-F])/gi, '')
  // Warm up WebKit's nested image cache without painting translucent content twice.
  if (frame.querySelector('img')) {
    const first = await image(url)
    const tiny = document.createElement('canvas')
    tiny.getContext('2d')?.drawImage(first, 0, 0, 1, 1)
    await new Promise(resolve => setTimeout(resolve, 150))
  }
  ctx.drawImage(await image(url), 0, 0, w, h)
}

async function paint(frame: HTMLElement, w: number, h: number, ratio: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.floor(w * ratio)
  canvas.height = Math.floor(h * ratio)
  try {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas unavailable')
    ctx.scale(canvas.width / w, canvas.height / h)
    ctx.fillStyle = getComputedStyle(frame).backgroundColor
    ctx.fillRect(0, 0, w, h)
    frame.style.background = 'transparent'
    const wallpaper = frame.querySelector<HTMLElement>('[data-wallpaper]')
    if (wallpaper) {
      const url = wallpaper.style.backgroundImage.slice(4, -1).replace(/^["']|["']$/g, '')
      cover(ctx, await image(url), 0, 0, w, h)
      wallpaper.remove()
    }

    const column = frame.querySelector<HTMLElement>('[data-clip]')!
    const controls = [...frame.children].filter(el => el !== column)
    controls.forEach(el => el.remove())
    const origin = frame.getBoundingClientRect()
    // Leave the measured space of offscreen rows intact without embedding their media.
    for (const row of column.querySelectorAll<HTMLElement>('[data-row]')) {
      const r = row.getBoundingClientRect()
      if (r.bottom < origin.top - 32 || r.top > origin.bottom + 32) {
        row.style.height = r.height + 'px'
        row.replaceChildren()
      }
    }
    await Promise.all([...frame.querySelectorAll('img')].map(img => img.decode()))
    for (const card of column.querySelectorAll<HTMLElement>('[data-stack-card]')) {
      const img = card.querySelector('img')
      if (!img) throw new Error('Photos are still loading. Please try again.')
      const r = card.getBoundingClientRect()
      const x = r.left - origin.left, y = r.top - origin.top
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(x, y, r.width, r.height, 16)
      ctx.shadowColor = 'rgba(0,0,0,.22)'
      ctx.shadowBlur = 14 * ratio
      ctx.shadowOffsetY = 3 * ratio
      ctx.fillStyle = '#fff'
      ctx.fill()
      ctx.shadowColor = 'transparent'
      ctx.clip()
      cover(ctx, img, x, y, r.width, r.height)
      ctx.restore()
      card.remove()
    }
    await foreground(ctx, frame, w, h)
    column.remove()
    frame.append(...controls)
    // Composite the translucent controls over the unblurred chat and avatar.
    const panes = frame.querySelectorAll<HTMLElement>('[data-glass-control]')
    for (const pane of panes) pane.style.opacity = '0'
    await foreground(ctx, frame, w, h)
    frame.style.visibility = 'hidden'
    for (const pane of panes) {
      pane.style.opacity = '1'
      pane.style.visibility = 'visible'
      const r = pane.getBoundingClientRect()
      const pill = new Path2D()
      pill.roundRect(r.left - origin.left, r.top - origin.top, r.width, r.height, r.height / 2)
      const exterior = new Path2D(pill)
      exterior.rect(0, 0, w, h)
      ctx.save()
      ctx.clip(exterior, 'evenodd')
      ctx.shadowBlur = (wallpaper ? 16 : 22) * ratio
      ctx.shadowOffsetY = (wallpaper ? 4 : 6) * ratio
      ctx.shadowColor = wallpaper ? 'rgba(0,0,0,.12)' : 'rgba(0,0,0,.1)'
      ctx.fill(pill)
      ctx.restore()
    }
    await foreground(ctx, frame, w, h)
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
    if (!blob?.size) throw new Error('Could not encode image')
    return { blob, width: canvas.width, height: canvas.height }
  } finally {
    canvas.width = canvas.height = 0
  }
}

export async function renderMessages(source: HTMLElement, w: number, h: number, ratio: number) {
  await document.fonts.ready
  // PhotoStack reads dimensions independently from its image URLs. Wait for
  // both queries, then let ResizeObserver settle the bottom-anchored column.
  const deadline = performance.now() + 8000
  while (source.matches('[data-photo-pending]') || source.querySelector('[data-photo-pending]')) {
    if (performance.now() > deadline) throw new Error('A photo could not load. Check the preview and try again.')
    await new Promise(resolve => setTimeout(resolve, 50))
  }
  for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
  const host = document.createElement('div')
  host.className = 'ui-light'
  host.inert = true
  host.style.cssText = 'position:fixed;left:-20000px;top:0;pointer-events:none'
  const snapshot = source.cloneNode(true) as HTMLElement
  document.body.append(host)
  try {
    for (const scale of [ratio, ratio * .6]) {
      const frame = snapshot.cloneNode(true) as HTMLElement
      frame.dataset.imessageExport = 'true'
      host.replaceChildren(frame)
      try {
        return await paint(frame, w, h, scale)
      } catch (error) {
        if (scale !== ratio) throw error
      }
    }
    throw new Error('Unable to export chat')
  } finally {
    host.remove()
  }
}
