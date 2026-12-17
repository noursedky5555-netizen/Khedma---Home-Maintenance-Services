import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import '../components/site.css'

export function Login() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [showPassword, setShowPassword] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!email.includes('@') || (mode === 'register' && name.trim().length < 2) || password.length < (mode === 'register' ? 8 : 1)) {
      setError(mode === 'register'
        ? 'Enter your name, a valid email, and a password of at least 8 characters.'
        : 'Enter a valid email and password.')
      return
    }
    try {
      setError('')
      const response = await api<{ accessToken: string; user: { name: string; role: string; email: string } }>(
        mode === 'register' ? '/api/v1/auth/register' : '/api/v1/auth/login',
        {
        method: 'POST',
        body: JSON.stringify(mode === 'register' ? { name: name.trim(), email, password } : { email, password }),
        },
      )
      localStorage.setItem('khedma_token', response.accessToken)
      localStorage.setItem('khedma_user', JSON.stringify(response.user))
      navigate('/dashboard')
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
          <div className="auth-heading"><span className="section-kicker">{mode === 'register' ? 'Join Khedma' : 'Welcome back'}</span><h1>{mode === 'register' ? 'Create your account' : 'Log in to Khedma'}</h1><p>Manage your bookings and home services.</p></div>
          <form onSubmit={submit} noValidate>
            {mode === 'register' && <label htmlFor="auth-name">Your name<input id="auth-name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" aria-describedby={error ? 'auth-error' : undefined} /></label>}
            <label htmlFor="auth-email">Email address<input id="auth-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" aria-describedby={error ? 'auth-error' : undefined} /></label>
            <label>Password
              <div className="password-wrap"><input id="auth-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} aria-describedby={error ? 'auth-error' : undefined} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}</button></div>
            </label>
            {error && <p id="auth-error" className="form-error" role="alert">{error}</p>}
            <button className="auth-submit" type="submit">{mode === 'register' ? 'Create account' : 'Log in'} <ArrowRight size={18} /></button>
          </form>
          <p className="auth-switch">
            {mode === 'register' ? 'Already have an account?' : 'New to Khedma?'}{' '}
            <button type="button" onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setError('') }}>
              {mode === 'register' ? 'Log in' : 'Create an account'}
            </button>
          </p>
        </div>
      </section>
    </main>
  )
}
