import type { IgTheme } from '../instagram/theme'

export const TT_RED = '#fe2c55'
export const TT_CYAN = '#25f4ee'

/** TikTok colors (iOS). Same shape as the Instagram theme so the shared editor pieces work. */
export function ttTheme(dark: boolean): IgTheme {
  const shared = {
    dark, sent: '#2f8cf6', sentText: '#ffffff', blue: '#2f8cf6', camera: '#2f8cf6', dot: '#2f8cf6', like: TT_RED, badge: TT_RED, recvDark: '#2f2f31',
  }
  return dark
    ? {
        ...shared, bg: '#000000', text: '#ffffff', sub: '#8a8b91', line: '#1f1f21', field: '#2a2a2c',
        button: '#2a2a2c', buttonText: '#ffffff', link: '#ffffff', recvGray: '#2a2a2c', recvGrayText: '#ffffff',
        sheet: '#1e1e1e', sheetLine: '#2f2f31', outline: '#3a3a3c',
      }
    : {
        ...shared, bg: '#ffffff', text: '#161823', sub: '#8a8b91', line: '#e3e3e4', field: '#f1f1f2',
        button: '#f1f1f2', buttonText: '#161823', link: '#161823', recvGray: '#f1f1f2', recvGrayText: '#161823',
        sheet: '#ffffff', sheetLine: '#e3e3e4', outline: '#e3e3e4',
      }
}
