/**
 * Make the app fill the whole screen in an iPhone Home Screen app.
 *
 * With the see-through status bar, some iOS versions make the page area shorter than the
 * screen by the height of the status bar area, while the page still starts at the very top.
 * That leaves an empty band at the bottom. When the page is shorter than the screen we
 * stretch the app to the real screen height, so it fits every iPhone on its own.
 */
const standalone = () =>
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  matchMedia('(display-mode: standalone)').matches

function fit() {
  const root = document.documentElement
  const portrait = innerHeight >= innerWidth
  // iOS keeps screen.width/height in portrait terms
  const screenH = portrait ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width)
  if (standalone() && screenH > innerHeight + 1 && screenH - innerHeight < 120) {
    root.style.setProperty('--app-h', `${screenH}px`)
  } else {
    root.style.removeProperty('--app-h')
  }
}

export function startViewportFit() {
  fit()
  addEventListener('resize', fit)
  addEventListener('orientationchange', () => setTimeout(fit, 300))
  addEventListener('pageshow', fit)
}
