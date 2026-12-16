import { Bell, CalendarDays, ChevronRight, LogOut, Settings, Star, Wrench } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import '../components/site.css'

export function Dashboard() {
  const navigate = useNavigate()
  const [user] = useState<{ name: string; role: string }>(() => {
    try { return JSON.parse(localStorage.getItem('khedma_user') || '{}') } catch { return { name: 'Khedma user', role: 'USER' } }
  })
  const [bookings, setBookings] = useState<Array<{ id: string; status: string; scheduledAt: string; service: { name: string }; staff?: { user: { name: string } } }>>([])
  const [metrics, setMetrics] = useState({ users: 0, bookings: 0, activeBookings: 0, reviews: 0 })
  const [chartData, setChartData] = useState<Array<{ name: string; bookings: number }>>([])
  useEffect(() => {
    api<{ data: typeof bookings }>('/api/v1/bookings')
      .then((response) => {
        setBookings(response.data)
        const buckets = Array.from({ length: 7 }, (_, index) => {
          const date = new Date()
          date.setHours(0, 0, 0, 0)
          date.setDate(date.getDate() - (6 - index))
          const next = new Date(date)
          next.setDate(next.getDate() + 1)
          return {
            name: date.toLocaleDateString(undefined, { weekday: 'short' }),
            bookings: response.data.filter((booking) => {
              const created = new Date(booking.scheduledAt)
              return created >= date && created < next
            }).length,
          }
        })
        setChartData(buckets)
      })
      .catch(() => setBookings([]))
    if (user.role === 'ADMIN') {
      api<{ metrics: typeof metrics; weeklyBookings: Array<{ createdAt: string }> }>('/api/v1/admin/dashboard')
        .then((response) => {
          setMetrics(response.metrics)
          const buckets = Array.from({ length: 7 }, (_, index) => {
            const date = new Date()
            date.setHours(0, 0, 0, 0)
            date.setDate(date.getDate() - (6 - index))
            const next = new Date(date)
            next.setDate(next.getDate() + 1)
            return {
              name: date.toLocaleDateString(undefined, { weekday: 'short' }),
              bookings: response.weeklyBookings.filter((booking) => {
                const created = new Date(booking.createdAt)
                return created >= date && created < next
              }).length,
            }
          })
          setChartData(buckets)
        })
        .catch(() => undefined)
    }
  }, [user.role])
  const logout = () => {
    api('/api/v1/auth/logout', { method: 'POST' }).catch(() => undefined)
    localStorage.removeItem('khedma_token')
    localStorage.removeItem('khedma_user')
    navigate('/')
  }
  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <div className="brand"><span className="brand-mark">K</span><span>Khedma</span></div>
        <nav aria-label="Dashboard navigation">
          <button className="active"><CalendarDays size={18} />Overview</button>
          <button><Wrench size={18} />{user.role === 'STAFF' ? 'Incoming requests' : 'My bookings'}</button>
          <Link className="dashboard-nav-link" to="/reviews"><Star size={18} />Reviews</Link>
          <button><Settings size={18} />Settings</button>
        </nav>
        <button className="logout" onClick={logout}><LogOut size={18} />Log out</button>
      </aside>
      <section className="dashboard-content">
        <header className="dashboard-header">
          <div><span>Khedma workspace</span><h1>Good morning, {user.name}</h1></div>
          <button className="notification-button" aria-label="Notifications"><Bell size={20} /><span /></button>
        </header>
        <div className="metric-grid">
          <article><span>{user.role === 'ADMIN' ? 'Registered users' : 'Active bookings'}</span><strong>{user.role === 'ADMIN' ? metrics.users : bookings.filter((booking) => booking.status !== 'COMPLETED').length}</strong><small>{user.role === 'ADMIN' ? 'live accounts' : 'current requests'}</small></article>
          <article><span>{user.role === 'ADMIN' ? 'All bookings' : 'Completed services'}</span><strong>{user.role === 'ADMIN' ? metrics.bookings : bookings.filter((booking) => booking.status === 'COMPLETED').length}</strong><small>{user.role === 'ADMIN' ? 'across the platform' : 'verified jobs'}</small></article>
          <article><span>{user.role === 'ADMIN' ? 'Active bookings' : 'Next booking'}</span><strong>{user.role === 'ADMIN' ? metrics.activeBookings : bookings.length}</strong><small>{user.role === 'ADMIN' ? 'needs attention' : 'in your schedule'}</small></article>
        </div>
        <div className="dashboard-grid">
          <section className="chart-card">
            <div className="card-heading"><div><span>Booking activity</span><h2>Weekly overview</h2></div><button>Last 7 days</button></div>
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs><linearGradient id="bookingFill" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#1f6b57" stopOpacity={0.28}/><stop offset="95%" stopColor="#1f6b57" stopOpacity={0}/></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0e9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#849087', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#849087', fontSize: 12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="bookings" stroke="#1f6b57" strokeWidth={3} fill="url(#bookingFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="next-card">
            <div className="card-heading"><div><span>Up next</span><h2>Nearest booking</h2></div></div>
            {bookings[0] ? (
              <>
                <div className="booking-person"><div className="person-avatar">{(bookings[0].staff?.user.name || 'KH').slice(0, 2).toUpperCase()}</div><div><strong>{bookings[0].staff?.user.name || 'Khedma provider'}</strong><small>{bookings[0].status}</small></div><span className="rating"><Star size={13} fill="currentColor" /> 4.9</span></div>
                <div className="booking-detail"><span>Service</span><strong>{bookings[0].service.name}</strong></div>
                <div className="booking-detail"><span>Time</span><strong>{new Date(bookings[0].scheduledAt).toLocaleString()}</strong></div>
                <button className="booking-action">View booking <ChevronRight size={16} /></button>
              </>
            ) : <div className="booking-detail"><strong>No bookings yet</strong><small>Browse services to create your first booking.</small></div>}
          </section>
        </div>
      </section>
    </main>
  )
}
