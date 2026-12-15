import { useAssetUrl } from '../lib/useAssetUrl'

const COLORS = ['#a2845e', '#5e8aa2', '#8a5ea2', '#5ea27a', '#a25e6a', '#6a6fa2']

/** Round avatar: photo if set, otherwise initials on a tinted gradient (like iOS Contacts). */
export default function Avatar({ assetId, name, size = 40 }: { assetId?: string; name: string; size?: number }) {
  const url = useAssetUrl(assetId)
  const initials = name
    .split(/\s+/)
    .map((w) => w.match(/[\p{L}\p{N}]/u)?.[0] ?? '')
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
  const color = COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white"
      style={{
        width: size, height: size, fontSize: size * 0.4,
        background: url ? undefined : `linear-gradient(180deg, ${color}cc, ${color})`,
      }}
    >
      {url ? <img src={url} alt="" className="h-full w-full rounded-full object-cover" style={{ borderRadius: '50%' }} draggable={false} /> : initials || '?'}
    </span>
  )
}
