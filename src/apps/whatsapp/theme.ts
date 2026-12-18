/** WhatsApp for iOS colors (2025–26 look). */
export function waTheme(dark: boolean) {
  return dark
    ? {
        dark: true,
        bg: '#000000',
        card: '#1c1c1e',
        text: '#ffffff',
        sub: '#8e8e93',
        line: 'rgb(84 84 88 / 0.55)',
        field: '#1c1c1e',
        chip: '#1f1f21',
        chipOn: '#103529',
        chipOnText: '#d9fdd3',
        green: '#21c063',
        greenText: '#21c063',
        glass: 'rgb(38 38 40 / 0.52)',
        glassLine: 'rgb(255 255 255 / 0.10)',
        wall: '#0a0a0a',
        doodle: 'rgb(255 255 255 / 0.095)',
        inBg: '#242626',
        outBg: '#144d37',
        meta: 'rgb(255 255 255 / 0.55)',
        tick: '#53bdeb',
        pill: '#161717',
        bar: 'rgb(18 19 19 / 0.96)',
        quote: 'rgb(0 0 0 / 0.18)',
        quoteOut: 'rgb(0 0 0 / 0.22)',
        quoteText: 'rgb(255 255 255 / 0.75)',
        you: '#6aa2e8',
        sub2: 'rgb(255 255 255 / 0.55)',
        missed: '#f15c6d',
      }
    : {
        dark: false,
        bg: '#ffffff',
        card: '#ffffff',
        text: '#000000',
        sub: '#86868b',
        line: 'rgb(60 60 67 / 0.18)',
        field: '#f2f2f4',
        chip: '#f1f1f1',
        chipOn: '#d9fdd3',
        chipOnText: '#15603e',
        green: '#25d366',
        greenText: '#1daa61',
        glass: 'rgb(255 255 255 / 0.5)',
        glassLine: 'rgb(0 0 0 / 0.06)',
        wall: '#faf6f0',
        doodle: 'rgb(90 70 40 / 0.125)',
        inBg: '#ffffff',
        outBg: '#d9fdd3',
        meta: 'rgb(0 0 0 / 0.5)',
        tick: '#3e7fc6',
        pill: '#ffffff',
        bar: 'rgb(247 247 247 / 0.96)',
        quote: 'rgb(0 0 0 / 0.04)',
        quoteOut: 'rgb(0 0 0 / 0.05)',
        quoteText: 'rgb(0 0 0 / 0.75)',
        you: '#7c5b40',
        sub2: 'rgb(0 0 0 / 0.6)',
        missed: '#dc2941',
      }
}
export type WaTheme = ReturnType<typeof waTheme>

/** Sender name colours (group names, quotes): [light mode, dark mode], softer in dark like WhatsApp. */
export const NAME_COLORS: [string, string][] = [
  ['#8a6240', '#c6ac8c'], // tan
  ['#1f74d4', '#6aa2e8'], // blue
  ['#c4387a', '#f27ab0'], // pink
  ['#6f53d1', '#a991f7'], // purple
  ['#1b8f50', '#5fd38f'], // green
  ['#c4561d', '#ff9a62'], // orange
  ['#0e8a82', '#4fd1c5'], // teal
  ['#b8352a', '#ff7b6b'], // red
]
export const nameColor = (id: string, dark = false) => NAME_COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % NAME_COLORS.length][dark ? 1 : 0]

/** Solid wallpaper colors offered in Chat theme. */
export const WALL_COLORS = ['#faf6f0', '#dfeee4', '#d9e6f2', '#efe0ea', '#f6ead2', '#e5e5e5', '#1d2a32', '#0b1014', '#3b2f2a', '#20302a']
