import { ArrowLeft, CalendarCheck, CheckCircle2, Clock3, ShieldCheck, UserRound } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Navbar } from '../components/Navbar'
import '../components/site.css'
import { api } from '../lib/api'
import { formatEgp } from '../lib/currency'
import { getServiceImage, handleServiceImageError } from '../lib/images'

type Publisher = {
  id: string
  bio: string | null
  experience: number | null
  isVerified: boolean
  rating: number | string
  user: { id: string; name: string }
}

type ServiceDetail = {
  id: string
  name: string
  description: string
  basePrice: number | string
  duration: number
  isActive: boolean
  category: { name: string; slug: string }
  staff: Publisher[]
}

export function ServiceDetails() {
  const { id } = useParams()
  const [service, setService] = useState<ServiceDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    api<{ data: ServiceDetail }>(`/api/v1/services/${id}`)
      .then((response) => setService(response.data))
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to load service details'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return <div className="page"><Navbar /><main className="service-detail-page"><p role="status">Loading service details...</p></main></div>
  }

  if (error || !service) {
    return <div className="page"><Navbar /><main className="service-detail-page"><p className="form-error" role="alert">{error || 'Service not found'}</p><Link className="service-detail-back" to="/services"><ArrowLeft size={16} /> Back to services</Link></main></div>
  }

  const publisher = service.staff[0]

  return (
    <div className="page">
      <Navbar />
      <main className="service-detail-page">
        <Link className="service-detail-back" to="/services"><ArrowLeft size={16} /> Back to all services</Link>
        <div className="service-detail-layout">
          <div>
            <img className="service-detail-image" {...getServiceImage(service.category.slug, service.name)} width="900" height="600" onError={handleServiceImageError} />
          </div>
          <section className="service-detail-copy" aria-labelledby="service-detail-title">
            <div className="service-detail-badges"><span className="catalog-category">{service.category.name}</span><span className={service.isActive ? 'service-status active' : 'service-status'}>{service.isActive ? 'Available' : 'Unavailable'}</span></div>
            <h1 id="service-detail-title">{service.name}</h1>
            <p className="service-detail-description">{service.description}</p>
            <div className="service-detail-meta">
              <article><strong>Starting price</strong><span>{formatEgp(service.basePrice)}</span></article>
              <article><Clock3 size={18} /><strong>Duration</strong><span>{service.duration} minutes</span></article>
              <article><CheckCircle2 size={18} /><strong>Status</strong><span>{service.isActive ? 'Active listing' : 'Currently unavailable'}</span></article>
            </div>
            <section className="service-publisher" aria-labelledby="publisher-title">
              <div className="service-publisher-heading"><UserRound size={20} /><div><span className="section-kicker">Published by</span><h2 id="publisher-title">{publisher?.user.name || 'Khedma catalog'}</h2></div></div>
              {publisher ? <><p>{publisher.bio || 'Verified home-service professional on Khedma.'}</p><div className="publisher-facts"><span><ShieldCheck size={16} /> {publisher.isVerified ? 'Verified publisher' : 'Publisher pending verification'}</span>{publisher.experience !== null && <span>{publisher.experience} years experience</span>}<span>{Number(publisher.rating).toFixed(1)} / 5 rating</span></div></> : <p>This service is available in the Khedma catalog and is awaiting a verified publisher.</p>}
            </section>
            <div className="service-detail-actions"><Link className="booking-submit" to={`/services?service=${service.id}`}><CalendarCheck size={18} /> Request this service</Link></div>
          </section>
        </div>
      </main>
    </div>
  )
}
