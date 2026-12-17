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

const serviceNameImages: Record<string, ServiceImage> = {
  'deep home cleaning': { src: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=78', alt: 'Egyptian home cleaner carefully preparing a bright kitchen' },
  'move-in and move-out cleaning': { src: 'https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?auto=format&fit=crop&w=900&q=78', alt: 'Egyptian cleaning professional preparing a home for a new resident' },
  'sofa and carpet cleaning': { src: 'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=900&q=78', alt: 'Egyptian cleaning professional refreshing a living room sofa' },
  'ac repair & maintenance': { src: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=900&q=78', alt: 'Egyptian AC technician inspecting a wall-mounted unit' },
  'ac installation': { src: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=78', alt: 'Egyptian technician installing an air conditioning unit' },
  'electrical repairs': { src: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=900&q=78', alt: 'Egyptian electrician working safely on a home fixture' },
  'lighting and switch installation': { src: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=900&q=78', alt: 'Egyptian electrician installing home lighting fixtures' },
  'plumbing services': { src: 'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=900&q=78', alt: 'Egyptian plumber repairing a kitchen water connection' },
  'water heater repair': { src: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=900&q=78', alt: 'Egyptian plumber inspecting a residential water heater' },
  'interior painting': { src: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=900&q=78', alt: 'Egyptian painter applying a smooth finish to an interior wall' },
  'wall repair and painting': { src: 'https://images.unsplash.com/photo-1561214115-f2f134cc4912?auto=format&fit=crop&w=900&q=78', alt: 'Egyptian painter preparing a wall before applying a fresh coat' },
  'handyman services': { src: 'https://images.unsplash.com/photo-1581783898377-1c85bf937427?auto=format&fit=crop&w=900&q=78', alt: 'Egyptian handyman assembling furniture in a home' },
  'furniture assembly and mounting': { src: 'https://images.unsplash.com/photo-1556912173-3bb406ef7e77?auto=format&fit=crop&w=900&q=78', alt: 'Egyptian handyman assembling furniture in a bright room' },
}

export function getServiceImage(categorySlug: string, serviceName?: string): ServiceImage {
  const byName = serviceNameImages[serviceName?.trim().toLowerCase() || '']
  if (byName) return byName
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
