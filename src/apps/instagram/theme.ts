export type IgTheme = ReturnType<typeof igTheme>

/** Instagram-style colors for light / dark mode. */
export function igTheme(dark: boolean) {
  return dark
    ? {
        dark, bg: '#000000', text: '#f5f5f5', sub: '#a8a8a8', line: '#262626', field: '#262626',
        button: '#363636', buttonText: '#f5f5f5', blue: '#0095f6', link: '#e0f1ff', recv: '#262626', recvText: '#f5f5f5',
        sheet: '#262626', sheetLine: '#3a3a3a', like: '#ff3040',
      }
    : {
        dark, bg: '#ffffff', text: '#000000', sub: '#737373', line: '#dbdbdb', field: '#efefef',
        button: '#efefef', buttonText: '#000000', blue: '#0095f6', link: '#00376b', recv: '#efefef', recvText: '#000000',
        sheet: '#ffffff', sheetLine: '#dbdbdb', like: '#ff3040',
      }
}

/** Sent DM bubbles: Instagram's purple → blue. */
export const DM_GRADIENT = 'linear-gradient(180deg, #8a3ffc 0%, #5b51f5 45%, #2f7bf6 100%)'
