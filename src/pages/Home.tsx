import { ArrowRight, BadgeCheck, CalendarCheck, ShieldCheck, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { services } from '../data/services'
import '../components/site.css'

export function Home() {
  return (
    <div className="page">
      <Navbar />
      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <div className="eyebrow"><span /> Trusted home experts</div>
            <h1>Take care of your home.<br /><em>We'll handle the rest.</em></h1>
            <p>Book vetted professionals for repairs, cleaning and everyday home maintenance.</p>
            <div className="service-search">
              <button className="search-service">What do you need help with?</button>
              <Link className="search-button" to="/services" aria-label="Search services">
                <ArrowRight size={20} />
              </Link>
            </div>
            <div className="trust-row">
              <div className="avatars">
                <span>MA</span><span>JO</span><span>SK</span>
              </div>
              <div><strong>4.9 <Star size={13} fill="currentColor" /></strong><small>from 2,400+ reviews</small></div>
            </div>
          </div>
          <div className="hero-visual">
            <div className="photo-frame">
              <img src="https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=1100&q=90" alt="Professional technician working in a home" />
            </div>
            <div className="floating-card top-card">
              <span className="floating-icon"><CalendarCheck size={20} /></span>
              <div><strong>Next available</strong><small>Today, 2:30 PM</small></div>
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
            {services.slice(0, 4).map((service) => (
              <Link className="service-card" to="/services" key={service.id}>
                <div className="card-image"><img src={service.image} alt={service.name} /><span>{service.category}</span></div>
                <div className="card-body">
                  <h3>{service.name}</h3>
                  <p>{service.description}</p>
                  <div className="card-meta"><strong>From ${service.price}</strong><span><Star size={14} fill="currentColor" /> {service.rating}</span></div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="steps-section" id="how-it-works">
          <div className="steps-heading"><span className="section-kicker">Simple & reliable</span><h2>How Khedma works</h2></div>
          <div className="steps-grid">
            <article><span>01</span><BadgeCheck size={28} /><h3>Choose a service</h3><p>Tell us what needs to be fixed, cleaned or maintained.</p></article>
            <article><span>02</span><CalendarCheck size={28} /><h3>Pick a convenient time</h3><p>See real availability and book in just a few clicks.</p></article>
            <article><span>03</span><ShieldCheck size={28} /><h3>We take care of it</h3><p>A verified professional arrives ready to get the job done.</p></article>
          </div>
        </section>
      </main>
    </div>
  )
}
