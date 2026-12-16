import { Menu, Search, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import './site.css'

export function Navbar() {
  const [open, setOpen] = useState(false)
  return (
    <header className="nav-shell">
      <Link className="brand" to="/" aria-label="Khedma home">
        <span className="brand-mark">K</span>
        <span>Khedma</span>
      </Link>
      <nav className={open ? 'nav-links open' : 'nav-links'} aria-label="Main navigation">
        <NavLink to="/" onClick={() => setOpen(false)}>Home</NavLink>
        <NavLink to="/services" onClick={() => setOpen(false)}>Services</NavLink>
        <a href="/#how-it-works" onClick={() => setOpen(false)}>How it works</a>
        <a href="/#reviews" onClick={() => setOpen(false)}>Reviews</a>
      </nav>
      <div className="nav-actions">
        <button className="icon-button" aria-label="Search"><Search size={18} /></button>
        <Link className="login-link" to="/login">Log in</Link>
        <Link className="primary-small" to="/services">Book a service</Link>
        <button className="menu-button" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  )
}
