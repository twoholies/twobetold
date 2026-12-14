import type { ReactNode } from 'react'

export default function AppIcon({ children, size = 62 }: { children: ReactNode; size?: number }) {
  return (
    <div
      className="icon-sheen relative overflow-hidden shadow-[0_6px_16px_rgb(0_0_0/0.35)]"
      style={{ width: size, height: size, borderRadius: size * 0.235 }}
    >
      {children}
    </div>
  )
}
