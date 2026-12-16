import type { SyntheticEvent } from 'react'

export function handleServiceImageError(event: SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget
  if (image.getAttribute('src') === '/service-placeholder.svg') return
  image.src = '/service-placeholder.svg'
}
