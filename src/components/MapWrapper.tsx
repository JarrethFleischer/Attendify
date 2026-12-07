import type { ReactNode } from 'react'

type MapWrapperProps = {
  children?: ReactNode
  className?: string
}

export function MapWrapper({ children, className = '' }: MapWrapperProps) {
  return (
    <div className={`map-wrapper ${className}`.trim()} role="region" aria-label="Map area">
      {children ?? <span>Map view placeholder</span>}
    </div>
  )
}
