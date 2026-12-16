import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { api } from '../lib/api'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'authenticated' | 'anonymous'>(
    localStorage.getItem('khedma_token') ? 'loading' : 'anonymous',
  )
  useEffect(() => {
    if (!localStorage.getItem('khedma_token')) return
    api<{ user: { id: string } }>('/api/v1/auth/me')
      .then(() => setStatus('authenticated'))
      .catch(() => setStatus('anonymous'))
  }, [])
  if (status === 'loading') return <main role="status">Checking your session...</main>
  return status === 'authenticated' ? children : <Navigate to="/login" replace />
}
