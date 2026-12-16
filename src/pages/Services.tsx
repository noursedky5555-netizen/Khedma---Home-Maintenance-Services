import { SlidersHorizontal, Star } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Navbar } from '../components/Navbar'
import '../components/site.css'
import { api } from '../lib/api'

type CatalogService = {
  id: string
  name: string
  description: string
  basePrice: number | string
  category: { name: string; slug: string }
  duration: number
}

export function Services() {
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [apiServices, setApiServices] = useState<CatalogService[]>([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    api<{ data: CatalogService[] }>('/api/v1/services?pageSize=50')
      .then((response) => setApiServices(response.data))
      .catch(() => setApiServices([]))
      .finally(() => setLoading(false))
  }, [])
  const categories = ['All', ...Array.from(new Set(apiServices.map((service) => service.category.name)))]
  const filtered = useMemo(() => apiServices.filter((service) =>
    (category === 'All' || service.category.name === category) &&
    `${service.name} ${service.description}`.toLowerCase().includes(query.toLowerCase())
  ), [apiServices, category, query])

  return (
    <div className="page">
      <Navbar />
      <main className="catalog">
        <header className="catalog-header">
          <span className="section-kicker">Explore services</span>
          <h1>Expert help for every corner of your home.</h1>
          <div className="catalog-controls">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search services" aria-label="Search services" />
            <button aria-label="Filter services"><SlidersHorizontal size={18} /> Filters</button>
          </div>
        </header>
        <div className="category-tabs" role="list" aria-label="Service categories">
          {categories.map((item) => (
            <button role="listitem" className={item === category ? 'active' : ''} onClick={() => setCategory(item)} key={item}>{item}</button>
          ))}
        </div>
        <div className="catalog-grid">
          {loading && <p>Loading services...</p>}
          {filtered.map((service) => (
            <article className="catalog-card" key={service.id}>
              <img src="https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=900&q=85" alt={service.name} />
              <div>
                <span className="catalog-category">{service.category.name}</span>
                <h2>{service.name}</h2>
                <p>{service.description}</p>
                <div className="catalog-meta"><strong>From ${Number(service.basePrice).toFixed(0)}</strong><span><Star size={14} fill="currentColor" /> 4.9</span></div>
                <button onClick={() => alert(`Booking request started for ${service.name}`)}>Select service</button>
              </div>
            </article>
          ))}
        </div>
        {filtered.length === 0 && <div className="empty-state"><h2>No services found</h2><p>Try another category or search phrase.</p></div>}
      </main>
    </div>
  )
}
