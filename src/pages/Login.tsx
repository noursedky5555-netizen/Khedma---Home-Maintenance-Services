import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import '../components/site.css'

export function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!email.includes('@') || password.length < 6) {
      setError('Enter a valid email and a password of at least 6 characters.')
      return
    }
    try {
      setError('')
      const response = await api<{ accessToken: string; user: { name: string; role: string; email: string } }>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      localStorage.setItem('khedma_token', response.accessToken)
      localStorage.setItem('khedma_user', JSON.stringify(response.user))
      navigate(response.user.role === 'USER' ? '/dashboard' : '/dashboard')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to log in')
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <Link className="brand auth-brand" to="/"><span className="brand-mark">K</span><span>Khedma</span></Link>
        <div className="auth-quote"><span>“</span><blockquote>My cleaner was on time, thoughtful and incredibly thorough.</blockquote><small>— Maya, Khedma customer</small></div>
      </section>
      <section className="auth-form-section">
        <div className="auth-form-wrap">
          <div className="auth-heading"><span className="section-kicker">Welcome back</span><h1>Log in to Khedma</h1><p>Manage your bookings and home services.</p></div>
          <form onSubmit={submit} noValidate>
            <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
            <label>Password
              <div className="password-wrap"><input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="auth-submit" type="submit">Log in <ArrowRight size={18} /></button>
          </form>
          <p className="auth-switch">New to Khedma? <Link to="/login">Create an account</Link></p>
        </div>
      </section>
    </main>
  )
}
