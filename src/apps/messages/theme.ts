export type Theme = ReturnType<typeof theme>

/** iMessage colors for light / dark mode. */
export function theme(dark: boolean) {
  return dark
    ? {
        dark, bg: '#000000', text: '#ffffff', sub: 'rgb(235 235 245 / 0.6)',
        sent: '#0b84fe', sentText: '#ffffff', recv: '#262628', recvText: '#ffffff',
        glass: 'rgb(40 40 44 / 0.55)', glassBorder: 'rgb(255 255 255 / 0.14)', icon: '#ffffff',
        fade: 'rgb(0 0 0)', fadeClear: 'rgb(0 0 0 / 0)',
      }
    : {
        dark, bg: '#ffffff', text: '#000000', sub: 'rgb(60 60 67 / 0.6)',
        sent: '#0b84fe', sentText: '#ffffff', recv: '#e9e9eb', recvText: '#000000',
        glass: 'rgb(255 255 255 / 0.6)', glassBorder: 'rgb(255 255 255 / 0.7)', icon: '#000000',
        fade: 'rgb(255 255 255)', fadeClear: 'rgb(255 255 255 / 0)',
      }
}
