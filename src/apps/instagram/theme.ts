export type IgTheme = ReturnType<typeof igTheme>

/** Instagram colors, sampled from real screenshots (iOS, 2025). */
export function igTheme(dark: boolean) {
  const shared = {
    dark, sent: '#6a42ff', sentText: '#ffffff', blue: '#0095f6', camera: '#0a8eff', dot: '#5274fe', like: '#ff3040', badge: '#ff3040',
    recvDark: '#23282f',
  }
  return dark
    ? {
        ...shared, bg: '#0b1014', text: '#f5f5f5', sub: '#a8aeb4', line: '#1f252b', field: '#1d2126',
        button: '#2b3036', buttonText: '#f5f5f5', link: '#e0f1ff', recvGray: '#23282f', recvGrayText: '#ffffff',
        sheet: '#1d2126', sheetLine: '#2b3036', outline: '#3d4349',
      }
    : {
        ...shared, bg: '#ffffff', text: '#000000', sub: '#6d7681', line: '#e5e7eb', field: '#f4f4f4',
        button: '#efefef', buttonText: '#000000', link: '#00376b', recvGray: '#efefef', recvGrayText: '#000000',
        sheet: '#ffffff', sheetLine: '#dbdbdb', outline: '#000000',
      }
}
