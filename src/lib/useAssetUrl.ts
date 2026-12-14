import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'

/** Object URL for a stored asset; revoked automatically. */
export function useAssetUrl(assetId: string | undefined) {
  const asset = useLiveQuery(() => (assetId ? db.assets.get(assetId) : undefined), [assetId])
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!asset) return setUrl(undefined)
    const u = URL.createObjectURL(asset.blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [asset])
  return url
}

/** Object URL plus the stored pixel size of an asset. */
export function useAsset(assetId: string | undefined) {
  const asset = useLiveQuery(() => (assetId ? db.assets.get(assetId) : undefined), [assetId])
  const url = useAssetUrl(assetId)
  return asset && url ? { url, width: asset.width, height: asset.height } : undefined
}
