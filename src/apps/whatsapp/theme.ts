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
        glass: 'rgb(30 31 32 / 0.82)',
        glassLine: 'rgb(255 255 255 / 0.10)',
        wall: '#0a0a0a',
        doodle: 'rgb(255 255 255 / 0.095)',
        inBg: '#242626',
        outBg: '#144d37',
        meta: 'rgb(255 255 255 / 0.55)',
        tick: '#53bdeb',
        pill: '#161717',
        bar: 'rgb(18 19 19 / 0.96)',
        quote: '#1d1e1e',
        quoteOut: 'rgb(0 0 0 / 0.18)',
        you: '#53a6fd',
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
        glass: 'rgb(250 250 250 / 0.72)',
        glassLine: 'rgb(0 0 0 / 0.06)',
        wall: '#faf6f0',
        doodle: 'rgb(90 70 40 / 0.125)',
        inBg: '#ffffff',
        outBg: '#d9fdd3',
        meta: 'rgb(0 0 0 / 0.45)',
        tick: '#53bdeb',
        pill: '#ffffff',
        bar: 'rgb(247 247 247 / 0.96)',
        quote: 'rgb(0 0 0 / 0.05)',
        quoteOut: 'rgb(0 0 0 / 0.06)',
        you: '#2a7de1',
      }
}
export type WaTheme = ReturnType<typeof waTheme>

/** Sender name colors in groups. */
export const NAME_COLORS = ['#1fa855', '#e5427f', '#7f66ff', '#ff6b35', '#02a698', '#d3396d', '#3b82f6', '#c27c0e']
export const nameColor = (id: string) => NAME_COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % NAME_COLORS.length]

/** Solid wallpaper colors offered in Chat theme. */
export const WALL_COLORS = ['#faf6f0', '#dfeee4', '#d9e6f2', '#efe0ea', '#f6ead2', '#e5e5e5', '#1d2a32', '#0b1014', '#3b2f2a', '#20302a']
