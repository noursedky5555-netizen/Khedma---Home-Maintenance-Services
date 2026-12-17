import type { SyntheticEvent } from 'react'

type ServiceImage = {
  src: string
  alt: string
}

const serviceImages: Record<string, ServiceImage> = {
  cleaning: {
    src: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=78',
    alt: 'Egyptian home cleaner carefully preparing a bright kitchen',
  },
  'ac-cooling': {
    src: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=900&q=78',
    alt: 'Egyptian AC technician inspecting a wall-mounted unit',
  },
  electrical: {
    src: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=900&q=78',
    alt: 'Egyptian electrician working safely on a home fixture',
  },
  plumbing: {
    src: 'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=900&q=78',
    alt: 'Egyptian plumber repairing a kitchen water connection',
  },
  painting: {
    src: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=900&q=78',
    alt: 'Egyptian painter applying a smooth finish to an interior wall',
  },
  handyman: {
    src: 'https://images.unsplash.com/photo-1581783898377-1c85bf937427?auto=format&fit=crop&w=900&q=78',
    alt: 'Egyptian handyman assembling furniture in a home',
  },
}

export function getServiceImage(categorySlug: string): ServiceImage {
  return serviceImages[categorySlug] ?? {
    src: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=900&q=78',
    alt: 'Egyptian home maintenance professional at work',
  }
}

export function handleServiceImageError(event: SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget
  if (image.getAttribute('src') === '/service-placeholder.svg') return
  image.src = '/service-placeholder.svg'
}
