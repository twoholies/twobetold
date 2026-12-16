export type XTheme = {
  dark: boolean
  bg: string
  text: string
  sub: string // gray secondary text
  line: string // dividers / card borders
  field: string // search / reply pill
  card: string // menus, received bubbles
  btnBorder: string
  blue: string
  like: string
  repost: string
}

export const xTheme = (dark: boolean): XTheme =>
  dark
    ? { dark, bg: '#000000', text: '#e7e9ea', sub: '#71767b', line: '#2f3336', field: '#202327', card: '#16181c', btnBorder: '#536471', blue: '#1d9bf0', like: '#f91880', repost: '#00ba7c' }
    : { dark, bg: '#ffffff', text: '#0f1419', sub: '#536471', line: '#eff3f4', field: '#eff3f4', card: '#f7f9f9', btnBorder: '#cfd9de', blue: '#1d9bf0', like: '#f91880', repost: '#00ba7c' }
