import { useAssetUrl } from '../lib/useAssetUrl'


/** Round avatar: photo if set, otherwise initials on a gray gradient (like iOS Contacts). */
export default function Avatar({ assetId, name, size = 40 }: { assetId?: string; name: string; size?: number }) {
  const url = useAssetUrl(assetId)
  const initials = name
    .split(/\s+/)
    .map((w) => w.match(/[\p{L}\p{N}]/u)?.[0] ?? '')
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white"
      style={{
        width: size, height: size, fontSize: size * 0.4,
        background: url ? undefined : 'linear-gradient(180deg, #a9a9af, #85858b)',
      }}
    >
      {url ? <img src={url} alt="" className="h-full w-full rounded-full object-cover" style={{ borderRadius: '50%' }} draggable={false} /> : initials || '?'}
    </span>
  )
}
