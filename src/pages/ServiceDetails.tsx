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
  const [requestOpen, setRequestOpen] = useState(false)
  const [fullName, setFullName] = useState(() => {
    try { return JSON.parse(localStorage.getItem('khedma_user') || '{}').name || '' } catch { return '' }
  })
  const [email, setEmail] = useState(() => {
    try { return JSON.parse(localStorage.getItem('khedma_user') || '{}').email || '' } catch { return '' }
  })
  const [phone, setPhone] = useState('')
  const [scheduledAt, setScheduledAt] = useState('')
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [bookingError, setBookingError] = useState('')
  const [bookingStatus, setBookingStatus] = useState('')
  const [bookingPending, setBookingPending] = useState(false)
  const [selectedProviderId, setSelectedProviderId] = useState('')

  useEffect(() => {
    if (!id) return
    api<{ data: ServiceDetail }>(`/api/v1/services/${id}`)
      .then((response) => setService(response.data))
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to load service details'))
      .finally(() => setLoading(false))
  }, [id])

  const submitRequest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!service) return
    if (!localStorage.getItem('khedma_token')) {
      setBookingError('Please log in or create an account before submitting a booking request.')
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
        body: JSON.stringify({ serviceId: service.id, ...(selectedProviderId ? { providerId: selectedProviderId } : {}), scheduledAt: requestedDate.toISOString(), address, notes: `${fullName} | ${email} | ${phone}${notes ? ` | ${notes}` : ''}` }),
      })
      setBookingStatus('Your request was submitted successfully. We will contact you to confirm the appointment.')
      setRequestOpen(false)
      setScheduledAt('')
      setAddress('')
      setNotes('')
    } catch (reason) {
      setBookingError(reason instanceof Error ? reason.message : 'Unable to submit this booking request')
    } finally {
      setBookingPending(false)
    }
  }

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
            <div className="service-detail-actions"><button className="booking-submit" type="button" onClick={() => { setRequestOpen(true); setBookingError(''); setBookingStatus('') }}><CalendarCheck size={18} /> Request this service</button></div>
            {bookingStatus && <p className="booking-status" role="status">{bookingStatus}</p>}
            {requestOpen && <section className="booking-form-card service-detail-request" aria-labelledby="service-request-title">
              <div className="booking-form-heading"><div><span className="section-kicker">Request details</span><h2 id="service-request-title">Book {service.name}</h2></div><button className="booking-close" type="button" onClick={() => setRequestOpen(false)}>Close</button></div>
              {!localStorage.getItem('khedma_token') && <p className="booking-login-hint">You can fill out the request, but you must <Link to="/login">log in or create an account</Link> before submitting.</p>}
              <form className="booking-form" onSubmit={submitRequest}>
                <label>Full name<input value={fullName} onChange={(event) => setFullName(event.target.value)} minLength={2} required /></label>
                <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
                <label>Phone number<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} minLength={7} required /></label>
                <label>Preferred date and time<input type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} required /></label>
                <label>Service address<input value={address} onChange={(event) => setAddress(event.target.value)} minLength={5} maxLength={240} required /></label>
                <label>Additional notes (optional)<textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} rows={3} /></label>
                {service.staff.length > 0 && <label>Preferred provider<select value={selectedProviderId || service.staff[0].id} onChange={(event) => setSelectedProviderId(event.target.value)}><option value="">Any verified provider</option>{service.staff.map((staff) => <option key={staff.id} value={staff.id}>{staff.user.name} · {Number(staff.rating).toFixed(1)} rating</option>)}</select></label>}
                {bookingError && <p className="form-error" role="alert">{bookingError}</p>}
                <button className="booking-submit" type="submit" disabled={bookingPending}>{bookingPending ? 'Submitting request...' : 'Submit request'}</button>
              </form>
            </section>}
          </section>
        </div>
      </main>
    </div>
  )
}
