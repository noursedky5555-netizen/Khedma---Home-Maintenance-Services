export type Service = {
  id: number
  name: string
  category: string
  description: string
  price: number
  rating: number
  reviews: number
  image: string
  duration: string
}

export const services: Service[] = [
  { id: 1, name: 'Deep home cleaning', category: 'Cleaning', description: 'Room-by-room cleaning with kitchen and bathroom detailing.', price: 45, rating: 4.9, reviews: 218, duration: '3-4 hours', image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=85' },
  { id: 2, name: 'AC repair & maintenance', category: 'AC & Cooling', description: 'Diagnosis, filter cleaning, gas check and performance tune-up.', price: 38, rating: 4.8, reviews: 164, duration: '1-2 hours', image: 'https://images.unsplash.com/photo-1631545806609-303b7b2a4c0d?auto=format&fit=crop&w=900&q=85' },
  { id: 3, name: 'Electrical repairs', category: 'Electrical', description: 'Safe repairs for outlets, switches, fixtures and circuit issues.', price: 32, rating: 4.9, reviews: 196, duration: '1-3 hours', image: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=900&q=85' },
  { id: 4, name: 'Plumbing services', category: 'Plumbing', description: 'Leak repairs, fixture fitting, unclogging and water pressure fixes.', price: 35, rating: 4.7, reviews: 143, duration: '1-2 hours', image: 'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=900&q=85' },
  { id: 5, name: 'Interior painting', category: 'Painting', description: 'Clean, careful wall preparation and premium interior painting.', price: 140, rating: 4.8, reviews: 121, duration: '1-2 days', image: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=900&q=85' },
  { id: 6, name: 'Handyman services', category: 'Handyman', description: 'Furniture assembly, mounting, minor repairs and odd jobs.', price: 28, rating: 4.9, reviews: 207, duration: '1-3 hours', image: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=85' },
]
