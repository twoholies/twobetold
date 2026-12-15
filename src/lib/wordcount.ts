/** Words in plain text or the app's rich-text html (tags and entities are ignored). */
export function countWords(text: string) {
  const plain = text
    .replace(/<br\s*\/?>|<\/(p|div|li)>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, '')
  return plain.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’_-]*/gu)?.length ?? 0
}

export const formatWords = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'word' : 'words'}`
