import { ArrowRight, BadgeCheck, CalendarCheck, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Navbar } from '../components/Navbar'
import { api } from '../lib/api'
import { formatEgp } from '../lib/currency'
import { getServiceImage, handleServiceImageError } from '../lib/images'
import '../components/site.css'

type HomeService = {
  id: string
  name: string
  description: string
  basePrice: number | string
  duration: number
  category: { name: string; slug: string }
}

export function Home() {
  const navigate = useNavigate()
  const [serviceSearch, setServiceSearch] = useState('')
  const [services, setServices] = useState<HomeService[]>([])
  const [servicesLoading, setServicesLoading] = useState(true)
  const [servicesError, setServicesError] = useState('')

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const search = serviceSearch.trim()
    navigate(search ? `/services?search=${encodeURIComponent(search)}` : '/services')
  }

  useEffect(() => {
    api<{ data: HomeService[] }>('/api/v1/services?pageSize=4')
      .then((response) => {
        if (!Array.isArray(response.data)) throw new Error('Invalid services response')
        const uniqueServices = new Map<string, HomeService>()
        for (const service of response.data) {
          const current = uniqueServices.get(service.name)
          if (!current || Number(service.basePrice) < Number(current.basePrice)) uniqueServices.set(service.name, service)
        }
        setServices(Array.from(uniqueServices.values()).slice(0, 4))
      })
      .catch((error: unknown) => {
        setServicesError(error instanceof Error ? error.message : 'Unable to load services')
      })
      .finally(() => setServicesLoading(false))
  }, [])

  return (
    <div className="page">
      <Navbar />
      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <div className="eyebrow"><span /> Trusted home experts</div>
            <h1>Take care of your home.<br /><em>We'll handle the rest.</em></h1>
            <p>Book vetted professionals for repairs, cleaning and everyday home maintenance.</p>
            <form className="service-search" role="search" onSubmit={submitSearch}>
              <input
                className="search-service"
                type="search"
                value={serviceSearch}
                onChange={(event) => setServiceSearch(event.target.value)}
                placeholder="What do you need help with?"
                aria-label="Search home services"
              />
              <button className="search-button" type="submit" aria-label="Search services">
                <ArrowRight size={20} />
              </button>
            </form>
            <div className="trust-row">
              <div className="avatars">
                <span>MA</span><span>JO</span><span>SK</span>
              </div>
              <div><strong>Verified professionals</strong><small>Identity and service checks</small></div>
            </div>
          </div>
          <div className="hero-visual">
            <div className="photo-frame">
              <img
                src="https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=900&q=75"
                alt="Professional technician working in a home"
                width="900"
                height="900"
                fetchPriority="high"
                decoding="async"
                onError={handleServiceImageError}
              />
            </div>
            <div className="floating-card top-card">
              <span className="floating-icon"><CalendarCheck size={20} /></span>
              <div><strong>Flexible scheduling</strong><small>Choose a convenient time</small></div>
            </div>
            <div className="floating-card bottom-card">
              <span className="floating-icon orange"><ShieldCheck size={20} /></span>
              <div><strong>Verified experts</strong><small>Background checked</small></div>
            </div>
          </div>
        </section>

        <section className="popular-section" id="services">
          <div className="section-heading">
            <div><span className="section-kicker">Popular services</span><h2>What can we help with?</h2></div>
            <Link to="/services">View all services <ArrowRight size={16} /></Link>
          </div>
          <div className="service-grid">
            {servicesError && <p className="form-error" role="alert">{servicesError}</p>}
            {servicesLoading && <p role="status">Loading services...</p>}
            {!servicesLoading && !servicesError && services.length === 0 && <p role="status">No services are available yet.</p>}
            {services.map((service) => (
              <Link className="service-card" to={`/services/${service.id}`} key={service.id}>
                <div className="card-image"><img {...getServiceImage(service.category.slug, service.name)} width="600" height="400" loading="lazy" decoding="async" onError={handleServiceImageError} /><span>{service.category.name}</span></div>
                <div className="card-body">
                  <h3>{service.name}</h3>
                  <p>{service.description}</p>
                  <div className="card-meta"><strong>From {formatEgp(service.basePrice)}</strong><span>{service.duration} min</span></div>
                </div>
              </Link>
            ))}
          </div>
          <p className="price-disclaimer">Prices are illustrative EGP starting estimates and may change after assessment.</p>
        </section>

        <section className="steps-section" id="how-it-works">
          <div className="steps-heading"><span className="section-kicker">Simple & reliable</span><h2>How Khedma works</h2></div>
          <div className="steps-grid">
            <article><span>01</span><BadgeCheck size={28} /><h3>Choose a service</h3><p>Tell us what needs to be fixed, cleaned or maintained.</p></article>
            <article><span>02</span><CalendarCheck size={28} /><h3>Pick a convenient time</h3><p>Choose a suitable date and book in just a few clicks.</p></article>
            <article><span>03</span><ShieldCheck size={28} /><h3>We take care of it</h3><p>A verified professional arrives ready to get the job done.</p></article>
          </div>
        </section>
      </main>
    </div>
  )
}
