import { SlidersHorizontal } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import '../components/site.css'
import { api } from '../lib/api'
import { formatEgp } from '../lib/currency'
import { getServiceImage, handleServiceImageError } from '../lib/images'

type CatalogService = {
  id: string
  name: string
  description: string
  basePrice: number | string
  category: { name: string; slug: string }
  duration: number
}

export function Services() {
  const [searchParams] = useSearchParams()
  const searchFromUrl = searchParams.get('search') || ''
  const serviceFromUrl = searchParams.get('service') || ''
  const [category, setCategory] = useState('All')
  const [queryState, setQueryState] = useState(() => ({ source: searchFromUrl, value: searchFromUrl }))
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [sortBy, setSortBy] = useState('name')
  const [maxPrice, setMaxPrice] = useState('')
  const [apiServices, setApiServices] = useState<CatalogService[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selectedService, setSelectedService] = useState<CatalogService | null>(null)
  const [scheduledAt, setScheduledAt] = useState('')
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [bookingError, setBookingError] = useState('')
  const [bookingStatus, setBookingStatus] = useState('')
  const [bookingPending, setBookingPending] = useState(false)
  const query = queryState.source === searchFromUrl ? queryState.value : searchFromUrl

  useEffect(() => {
    api<{ data: CatalogService[] }>('/api/v1/services?pageSize=50')
      .then((response) => {
        if (!Array.isArray(response.data)) throw new Error('Invalid services response')
        const uniqueServices = new Map<string, CatalogService>()
        for (const service of response.data) {
          const current = uniqueServices.get(service.name)
          if (!current || Number(service.basePrice) < Number(current.basePrice)) uniqueServices.set(service.name, service)
        }
        setApiServices(Array.from(uniqueServices.values()))
      })
      .catch((error: unknown) => {
        setLoadError(error instanceof Error ? error.message : 'Unable to load services')
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!serviceFromUrl) return
    const requestedService = apiServices.find((service) => service.id === serviceFromUrl)
    if (requestedService) {
      setSelectedService(requestedService)
      setBookingError('')
      setBookingStatus('')
    }
  }, [apiServices, serviceFromUrl])
  const categories = ['All', ...Array.from(new Set(apiServices.map((service) => service.category.name)))]
  const filtered = useMemo(() => {
    const matches = apiServices.filter((service) =>
      (category === 'All' || service.category.name === category) &&
      `${service.name} ${service.description}`.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!maxPrice || Number(service.basePrice) <= Number(maxPrice))
    )
    return matches.sort((first, second) => {
      if (sortBy === 'price-ascending') return Number(first.basePrice) - Number(second.basePrice)
      if (sortBy === 'price-descending') return Number(second.basePrice) - Number(first.basePrice)
      if (sortBy === 'duration') return first.duration - second.duration
      return first.name.localeCompare(second.name)
    })
  }, [apiServices, category, maxPrice, query, sortBy])

  const submitBooking = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedService) return
    if (!localStorage.getItem('khedma_token')) {
      setBookingError('Please log in or create an account before requesting a booking.')
      return
    }
    const requestedDate = new Date(scheduledAt)
    if (!Number.isFinite(requestedDate.getTime()) || requestedDate <= new Date()) {
      setBookingError('Choose a future date and time for your booking.')
      return
    }

    setBookingError('')
    setBookingStatus('')
    setBookingPending(true)
    try {
      await api('/api/v1/bookings', {
        method: 'POST',
        body: JSON.stringify({
          serviceId: selectedService.id,
          scheduledAt: requestedDate.toISOString(),
          address,
          notes,
        }),
      })
      setBookingStatus('Your booking request was sent. Payment is not collected online.')
      setSelectedService(null)
      setScheduledAt('')
      setAddress('')
      setNotes('')
    } catch (error) {
      setBookingError(error instanceof Error ? error.message : 'Unable to request this booking')
    } finally {
      setBookingPending(false)
    }
  }

  return (
    <div className="page">
      <Navbar />
      <main className="catalog">
        <header className="catalog-header">
          <span className="section-kicker">Explore services</span>
          <h1>Expert help for every corner of your home.</h1>
          <p className="price-disclaimer">Prices are illustrative EGP starting estimates and may change after assessment.</p>
          <div className="catalog-controls">
            <input type="search" value={query} onChange={(event) => setQueryState({ source: searchFromUrl, value: event.target.value })} placeholder="Search services" aria-label="Search services" />
            <button type="button" aria-label="Filter services" aria-expanded={filtersOpen} aria-controls="service-filter-options" onClick={() => setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={18} /> Filters</button>
          </div>
          <section id="service-filter-options" className="catalog-filters" aria-label="Service filter options" hidden={!filtersOpen}>
            <label htmlFor="filter-category">Category
              <select id="filter-category" value={category} onChange={(event) => setCategory(event.target.value)}>
                {['All', ...Array.from(new Set(apiServices.map((service) => service.category.name)))].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label htmlFor="filter-price">Maximum starting price (EGP)
              <input id="filter-price" type="number" min="0" inputMode="decimal" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} />
            </label>
            <label htmlFor="filter-sort">Sort services
              <select id="filter-sort" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                <option value="name">Name</option>
                <option value="price-ascending">Price: low to high</option>
                <option value="price-descending">Price: high to low</option>
                <option value="duration">Shortest duration</option>
              </select>
            </label>
          </section>
        </header>
        <div className="category-tabs" aria-label="Filter by service category">
          {categories.map((item) => (
            <button type="button" aria-pressed={item === category} className={item === category ? 'active' : ''} onClick={() => setCategory(item)} key={item}>{item}</button>
          ))}
        </div>
        {bookingStatus && <p className="booking-status" role="status">{bookingStatus} <Link to="/dashboard">View dashboard</Link></p>}
        {selectedService && (
          <section className="booking-form-card" aria-labelledby="booking-form-title">
            <div className="booking-form-heading">
              <div><span className="section-kicker">Booking request</span><h2 id="booking-form-title">{selectedService.name}</h2></div>
              <button type="button" className="booking-close" onClick={() => setSelectedService(null)}>Cancel</button>
            </div>
            {!localStorage.getItem('khedma_token') ? (
              <p>Please <Link to="/login">log in or create an account</Link> before requesting a booking.</p>
            ) : (
              <form className="booking-form" onSubmit={submitBooking}>
                <label>Preferred date and time
                  <input type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} required />
                </label>
                <label>Service address
                  <input value={address} onChange={(event) => setAddress(event.target.value)} minLength={5} maxLength={240} required />
                </label>
                <label>Additional notes (optional)
                  <textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} rows={3} />
                </label>
                {bookingError && <p className="form-error" role="alert">{bookingError}</p>}
                <button className="booking-submit" type="submit" disabled={bookingPending}>
                  {bookingPending ? 'Sending request...' : 'Request booking'}
                </button>
              </form>
            )}
            {bookingError && !localStorage.getItem('khedma_token') && <p className="form-error" role="alert">{bookingError}</p>}
          </section>
        )}
        <div className="catalog-grid">
          {loading && <p role="status">Loading services...</p>}
          {loadError && <p className="form-error" role="alert">{loadError}</p>}
          {filtered.map((service) => (
            <article className="catalog-card" key={service.id}>
              <Link className="catalog-card-image-link" to={`/services/${service.id}`} aria-label={`View details for ${service.name}`}>
                <img {...getServiceImage(service.category.slug, service.name)} width="600" height="400" loading="lazy" decoding="async" onError={handleServiceImageError} />
              </Link>
              <div>
                <span className="catalog-category">{service.category.name}</span>
                <h2><Link className="catalog-card-title-link" to={`/services/${service.id}`}>{service.name}</Link></h2>
                <p>{service.description}</p>
                <div className="catalog-meta"><strong>From {formatEgp(service.basePrice)}</strong><span>{service.duration} min</span></div>
                <button onClick={() => {
                  setSelectedService(service)
                  setBookingError('')
                  setBookingStatus('')
                }}>Request this service</button>
              </div>
            </article>
          ))}
        </div>
        {!loading && !loadError && filtered.length === 0 && <div className="empty-state" role="status"><h2>No services found</h2><p>Try another category or search phrase.</p></div>}
      </main>
    </div>
  )
}
