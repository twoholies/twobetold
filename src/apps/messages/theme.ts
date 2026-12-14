export type Theme = ReturnType<typeof theme>

/** iMessage (iOS 26) colors for light / dark mode. */
export function theme(dark: boolean) {
  return dark
    ? {
        dark, bg: '#000000', text: '#ffffff', sub: 'rgb(235 235 245 / 0.55)',
        sent: '#0a84ff', sentText: '#ffffff', recv: '#262629', recvText: '#ffffff',
        sentSub: 'rgb(255 255 255 / 0.65)', recvSub: 'rgb(235 235 245 / 0.55)',
        card: '#d9dce1', cardText: '#000000', cardSub: 'rgb(60 60 67 / 0.65)',
        glass: 'rgb(38 38 40 / 0.62)', glassBorder: 'rgb(255 255 255 / 0.12)', icon: '#ffffff',
        badgeBg: '#ffffff', badgeText: '#000000', separator: 'rgb(84 84 88 / 0.55)',
        fade: 'rgb(0 0 0)', fadeClear: 'rgb(0 0 0 / 0)',
        map: { bg: '#34445a', block: '#3c4d64', road: '#6b7d96', minor: '#4f6178', water: '#22405f', label: '#a9b8cc' },
      }
    : {
        dark, bg: '#ffffff', text: '#000000', sub: 'rgb(60 60 67 / 0.6)',
        sent: '#0a84ff', sentText: '#ffffff', recv: '#e9e9eb', recvText: '#000000',
        sentSub: 'rgb(255 255 255 / 0.7)', recvSub: 'rgb(60 60 67 / 0.6)',
        card: '#dde1e6', cardText: '#000000', cardSub: 'rgb(60 60 67 / 0.65)',
        glass: 'rgb(255 255 255 / 0.72)', glassBorder: 'rgb(255 255 255 / 0.85)', icon: '#000000',
        badgeBg: '#000000', badgeText: '#ffffff', separator: 'rgb(60 60 67 / 0.16)',
        fade: 'rgb(255 255 255)', fadeClear: 'rgb(255 255 255 / 0)',
        map: { bg: '#efebe3', block: '#ebe7df', road: '#ffffff', minor: '#fdfcfa', water: '#b5d7ef', label: '#8d8a84' },
      }
}
