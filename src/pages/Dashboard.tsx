import { Bell, CalendarDays, ChevronRight, LogOut, Settings, Star, Wrench, X } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import '../components/site.css'

type Booking = {
  id: string
  status: string
  scheduledAt: string
  address: string
  notes?: string | null
  total: number | string
  service: { name: string }
  staff?: { user: { name: string } } | null
}
type Notification = { id: string; title: string; body: string; isRead: boolean; createdAt: string }
type User = { id?: string; name: string; role: string; email?: string }
type DashboardView = 'overview' | 'bookings' | 'settings'

function readStoredUser(): User {
  try { return JSON.parse(localStorage.getItem('khedma_user') || '{}') } catch { return { name: 'Khedma user', role: 'USER' } }
}

export function Dashboard() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [user] = useState<User>(readStoredUser)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [metrics, setMetrics] = useState({ users: 0, bookings: 0, activeBookings: 0, reviews: 0 })
  const [chartData, setChartData] = useState<Array<{ name: string; bookings: number }>>([])
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [selectedBookingId, setSelectedBookingId] = useState('')
  const [settingsName, setSettingsName] = useState(user.name)
  const [emailAlerts, setEmailAlerts] = useState(() => localStorage.getItem('khedma_email_alerts') !== 'false')
  const [settingsSaved, setSettingsSaved] = useState(false)
  const view = (searchParams.get('view') as DashboardView | null) || 'overview'
  const selectedBooking = bookings.find((booking) => booking.id === selectedBookingId)
  const unreadCount = notifications.filter((notification) => !notification.isRead).length

  const setView = (nextView: DashboardView) => {
    setNotificationsOpen(false)
    setSettingsSaved(false)
    if (nextView === 'overview') searchParams.delete('view')
    else searchParams.set('view', nextView)
    setSearchParams(searchParams)
  }

  useEffect(() => {
    api<{ data: Booking[] }>('/api/v1/bookings')
      .then((response) => {
        setBookings(response.data)
        setChartData(Array.from({ length: 7 }, (_, index) => {
          const date = new Date()
          date.setHours(0, 0, 0, 0)
          date.setDate(date.getDate() - (6 - index))
          const next = new Date(date)
          next.setDate(next.getDate() + 1)
          return { name: date.toLocaleDateString(undefined, { weekday: 'short' }), bookings: response.data.filter((booking) => { const scheduled = new Date(booking.scheduledAt); return scheduled >= date && scheduled < next }).length }
        }))
      })
      .catch(() => setBookings([]))
    api<{ data: Notification[] }>('/api/v1/notifications').then((response) => setNotifications(response.data)).catch(() => setNotifications([]))
    if (user.role === 'ADMIN') api<{ metrics: typeof metrics; weeklyBookings: Array<{ createdAt: string }> }>('/api/v1/admin/dashboard').then((response) => setMetrics(response.metrics)).catch(() => undefined)
  }, [user.role])

  const heading = useMemo(() => ({
    overview: { eyebrow: 'Khedma workspace', title: `Good morning, ${user.name}` },
    bookings: { eyebrow: 'Your activity', title: user.role === 'STAFF' ? 'Incoming requests' : 'My bookings' },
    settings: { eyebrow: 'Account preferences', title: 'Settings' },
  }[view]), [user.name, user.role, view])

  const logout = () => {
    api('/api/v1/auth/logout', { method: 'POST' }).catch(() => undefined)
    localStorage.removeItem('khedma_token')
    localStorage.removeItem('khedma_user')
    navigate('/')
  }

  const markNotificationRead = async (notification: Notification) => {
    if (notification.isRead) return
    try {
      await api(`/api/v1/notifications/${notification.id}/read`, { method: 'PATCH' })
      setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, isRead: true } : item))
    } catch { /* keep it unread when the acknowledgement fails */ }
  }

  const saveSettings = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextName = settingsName.trim() || user.name
    localStorage.setItem('khedma_email_alerts', String(emailAlerts))
    localStorage.setItem('khedma_user', JSON.stringify({ ...user, name: nextName }))
    setSettingsName(nextName)
    setSettingsSaved(true)
  }

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <Link className="brand" to="/" aria-label="Khedma home"><span className="brand-mark">K</span><span>Khedma</span></Link>
        <nav aria-label="Dashboard navigation">
          <button className={view === 'overview' ? 'active' : ''} onClick={() => setView('overview')}><CalendarDays size={18} aria-hidden="true" />Overview</button>
          <button className={view === 'bookings' ? 'active' : ''} onClick={() => setView('bookings')}><Wrench size={18} aria-hidden="true" />{user.role === 'STAFF' ? 'Incoming requests' : 'My bookings'}</button>
          <Link className="dashboard-nav-link" to="/reviews"><Star size={18} aria-hidden="true" />Reviews</Link>
          <button className={view === 'settings' ? 'active' : ''} onClick={() => setView('settings')}><Settings size={18} aria-hidden="true" />Settings</button>
        </nav>
        <button className="logout" onClick={logout}><LogOut size={18} aria-hidden="true" />Log out</button>
      </aside>
      <section className="dashboard-content">
        <header className="dashboard-header">
          <div><span>{heading.eyebrow}</span><h1>{heading.title}</h1></div>
          <div className="notification-wrap">
            <button className="notification-button" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(!notificationsOpen)}><Bell size={20} aria-hidden="true" />{unreadCount > 0 && <span aria-hidden="true" />}</button>
            {notificationsOpen && <aside className="notification-popover" aria-label="Notifications"><div className="notification-popover-heading"><strong>Notifications</strong><button aria-label="Close notifications" onClick={() => setNotificationsOpen(false)}><X size={16} /></button></div>{notifications.length === 0 ? <p className="notification-empty">You’re all caught up.</p> : notifications.map((notification) => <button className={notification.isRead ? 'notification-item read' : 'notification-item'} key={notification.id} onClick={() => markNotificationRead(notification)}><strong>{notification.title}</strong><span>{notification.body}</span><small>{new Date(notification.createdAt).toLocaleString()}</small></button>)}</aside>}
          </div>
        </header>

        {view === 'overview' && <><div className="metric-grid"><article><span>{user.role === 'ADMIN' ? 'Registered users' : 'Active bookings'}</span><strong>{user.role === 'ADMIN' ? metrics.users : bookings.filter((booking) => booking.status !== 'COMPLETED').length}</strong><small>{user.role === 'ADMIN' ? 'live accounts' : 'current requests'}</small></article><article><span>{user.role === 'ADMIN' ? 'All bookings' : 'Completed services'}</span><strong>{user.role === 'ADMIN' ? metrics.bookings : bookings.filter((booking) => booking.status === 'COMPLETED').length}</strong><small>{user.role === 'ADMIN' ? 'across the platform' : 'verified jobs'}</small></article><article><span>{user.role === 'ADMIN' ? 'Active bookings' : 'Next booking'}</span><strong>{user.role === 'ADMIN' ? metrics.activeBookings : bookings.length}</strong><small>{user.role === 'ADMIN' ? 'needs attention' : 'in your schedule'}</small></article></div><div className="dashboard-grid"><section className="chart-card"><div className="card-heading"><div><span>Booking activity</span><h2>Weekly overview</h2></div><span className="card-period">Last 7 days</span></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="bookingFill" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#1f6b57" stopOpacity={0.28}/><stop offset="95%" stopColor="#1f6b57" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0e9" /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#849087', fontSize: 12 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#849087', fontSize: 12 }} /><Tooltip /><Area type="monotone" dataKey="bookings" stroke="#1f6b57" strokeWidth={3} fill="url(#bookingFill)" /></AreaChart></ResponsiveContainer></div></section><section className="next-card"><div className="card-heading"><div><span>Up next</span><h2>Nearest booking</h2></div></div>{bookings[0] ? <><div className="booking-person"><div className="person-avatar">{(bookings[0].staff?.user.name || 'KH').slice(0, 2).toUpperCase()}</div><div><strong>{bookings[0].staff?.user.name || 'Khedma provider'}</strong><small>{bookings[0].status}</small></div><span className="rating"><Star size={13} fill="currentColor" /> 4.9</span></div><div className="booking-detail"><span>Service</span><strong>{bookings[0].service.name}</strong></div><div className="booking-detail"><span>Time</span><strong>{new Date(bookings[0].scheduledAt).toLocaleString()}</strong></div><button className="booking-action" onClick={() => { setSelectedBookingId(bookings[0].id); setView('bookings') }}>View booking <ChevronRight size={16} /></button></> : <div className="booking-detail"><strong>No bookings yet</strong><small>Browse services to create your first booking.</small><Link className="inline-dashboard-link" to="/services">Browse services</Link></div>}</section></div></>}

        {view === 'bookings' && <section className="dashboard-panel"><div className="panel-heading"><div><span>BOOKING HISTORY</span><h2>{user.role === 'STAFF' ? 'Requests assigned to you' : 'Your bookings'}</h2></div><Link className="panel-action" to="/services">Book a service</Link></div>{bookings.length === 0 ? <div className="dashboard-empty"><Wrench size={26} /><strong>No bookings yet</strong><p>When you request a service, it will appear here.</p><Link className="panel-action" to="/services">Explore services</Link></div> : <div className="booking-list">{bookings.map((booking) => <button className={booking.id === selectedBookingId ? 'booking-list-item selected' : 'booking-list-item'} key={booking.id} onClick={() => setSelectedBookingId(booking.id)}><span className="booking-list-icon"><CalendarDays size={18} /></span><span><strong>{booking.service.name}</strong><small>{new Date(booking.scheduledAt).toLocaleString()}</small></span><span className={`status-pill status-${booking.status.toLowerCase()}`}>{booking.status.replace('_', ' ')}</span><ChevronRight size={17} /></button>)}</div>}{selectedBooking && <div className="booking-detail-panel"><div className="panel-heading"><div><span>BOOKING DETAILS</span><h2>{selectedBooking.service.name}</h2></div><button className="close-panel" onClick={() => setSelectedBookingId('')} aria-label="Close booking details"><X size={17} /></button></div><div className="detail-grid"><div><span>Status</span><strong>{selectedBooking.status.replace('_', ' ')}</strong></div><div><span>Date and time</span><strong>{new Date(selectedBooking.scheduledAt).toLocaleString()}</strong></div><div><span>Address</span><strong>{selectedBooking.address}</strong></div><div><span>Provider</span><strong>{selectedBooking.staff?.user.name || 'Awaiting assignment'}</strong></div></div>{selectedBooking.notes && <p className="booking-notes">{selectedBooking.notes}</p>}</div>}</section>}

        {view === 'settings' && <section className="dashboard-panel settings-panel"><div className="panel-heading"><div><span>ACCOUNT PREFERENCES</span><h2>Make Khedma work for you</h2></div></div><form className="settings-form" onSubmit={saveSettings}><label htmlFor="settings-name">Display name<input id="settings-name" value={settingsName} onChange={(event) => setSettingsName(event.target.value)} minLength={2} /></label><label htmlFor="settings-email">Email address<input id="settings-email" value={user.email || ''} readOnly /></label><label className="settings-toggle" htmlFor="settings-alerts"><input id="settings-alerts" type="checkbox" checked={emailAlerts} onChange={(event) => setEmailAlerts(event.target.checked)} /><span><strong>Email notifications</strong><small>Keep me updated about booking changes.</small></span></label>{settingsSaved && <p className="settings-saved" role="status">Settings saved on this device.</p>}<button className="panel-action settings-submit" type="submit">Save settings</button></form></section>}
      </section>
    </main>
  )
}
