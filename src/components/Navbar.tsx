import { Menu, Search, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import './site.css'

export function Navbar() {
  const [open, setOpen] = useState(false)
  const isLoggedIn = Boolean(localStorage.getItem('khedma_token'))
  return (
    <header className="nav-shell">
      <Link className="brand" to="/" aria-label="Khedma home">
        <span className="brand-mark">K</span>
        <span>Khedma</span>
      </Link>
      <nav id="main-navigation" className={open ? 'nav-links open' : 'nav-links'} aria-label="Main navigation">
        <NavLink to="/" onClick={() => setOpen(false)}>Home</NavLink>
        <NavLink to="/services" onClick={() => setOpen(false)}>Services</NavLink>
        <NavLink to="/reviews" onClick={() => setOpen(false)}>Reviews</NavLink>
        <a href="/#how-it-works" onClick={() => setOpen(false)}>How it works</a>
      </nav>
      <div className="nav-actions">
        <Link className="icon-button" to="/services" aria-label="Search services"><Search size={18} /></Link>
        <Link className="login-link" to={isLoggedIn ? '/dashboard' : '/login'}>{isLoggedIn ? 'Dashboard' : 'Log in'}</Link>
        <Link className="primary-small" to={isLoggedIn ? '/dashboard' : '/services'}>{isLoggedIn ? 'Open dashboard' : 'Book a service'}</Link>
        <button className="menu-button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  )
}
