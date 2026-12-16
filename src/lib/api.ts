const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('khedma_token')
  const headers = new Headers(options.headers)
  if (options.body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(`${API_URL}${path}`, { ...options, headers, credentials: 'include' })
  const body = await response.json().catch(() => ({}))
  if (response.status === 401 && path !== '/api/v1/auth/refresh' && path !== '/api/v1/auth/login' && path !== '/api/v1/auth/register') {
    const refreshResponse = await fetch(`${API_URL}/api/v1/auth/refresh`, { method: 'POST', credentials: 'include' })
    if (refreshResponse.ok) {
      const refreshed = await refreshResponse.json() as { accessToken: string; user: { name: string; role: string; email: string } }
      localStorage.setItem('khedma_token', refreshed.accessToken)
      localStorage.setItem('khedma_user', JSON.stringify(refreshed.user))
      headers.set('Authorization', `Bearer ${refreshed.accessToken}`)
      const retry = await fetch(`${API_URL}${path}`, { ...options, headers, credentials: 'include' })
      const retryBody = await retry.json().catch(() => ({}))
      if (!retry.ok) throw new Error(retryBody.error || 'Request failed')
      return retryBody as T
    }
  }
  if (!response.ok) throw new Error(body.error || 'Request failed')
  return body as T
}
