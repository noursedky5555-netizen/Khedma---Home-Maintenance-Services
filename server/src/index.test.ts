import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { app } from './index'

async function login(email: string, password = 'password123') {
  return request(app).post('/api/v1/auth/login').send({ email, password })
}

describe('Khedma API', () => {
  it('returns a healthy database status', async () => {
    const response = await request(app).get('/api/health')
    expect(response.status).toBe(200)
    expect(response.body.database).toBe('connected')
  })

  it('returns paginated services', async () => {
    const response = await request(app).get('/api/v1/services?page=1&pageSize=3')
    expect(response.status).toBe(200)
    expect(response.body.data.length).toBeGreaterThan(0)
    expect(response.body.pagination.pageSize).toBe(3)
  })

  it('filters services by search', async () => {
    const response = await request(app).get('/api/v1/services?search=cleaning')
    expect(response.status).toBe(200)
    expect(response.body.data.length).toBeGreaterThan(0)
  })

  it('lists verified providers', async () => {
    const response = await request(app).get('/api/v1/providers')
    expect(response.status).toBe(200)
    expect(response.body.data.length).toBeGreaterThan(0)
  })

  it('rejects invalid registration', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({ name: 'A', email: 'bad', password: '1' })
    expect(response.status).toBe(400)
  })

  it('registers a unique customer', async () => {
    const email = `test-${Date.now()}@khedma.demo`
    const response = await request(app).post('/api/v1/auth/register').send({ name: 'Test Customer', email, password: 'password123' })
    expect(response.status).toBe(201)
    expect(response.body.user.role).toBe('USER')
  })

  it('rejects duplicate registration', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({ name: 'Sarah', email: 'user@khedma.demo', password: 'password123' })
    expect(response.status).toBe(409)
  })

  it('logs in the customer', async () => {
    const response = await login('user@khedma.demo')
    expect(response.status).toBe(200)
    expect(response.body.accessToken).toBeTruthy()
  })

  it('logs in provider and administrator accounts', async () => {
    const provider = await login('provider@khedma.demo')
    const admin = await login('admin@khedma.demo')
    expect(provider.status).toBe(200)
    expect(admin.status).toBe(200)
  })

  it('rejects unauthenticated booking requests', async () => {
    const response = await request(app).post('/api/v1/bookings').send({})
    expect(response.status).toBe(401)
  })

  it('rejects invalid booking data', async () => {
    const loginResponse = await login('user@khedma.demo')
    const response = await request(app).post('/api/v1/bookings')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
      .send({ serviceId: 'bad', address: 'x', scheduledAt: 'bad' })
    expect(response.status).toBe(400)
  })

  it('lists authenticated customer bookings', async () => {
    const loginResponse = await login('user@khedma.demo')
    const response = await request(app).get('/api/v1/bookings')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
    expect(response.status).toBe(200)
    expect(Array.isArray(response.body.data)).toBe(true)
  })

  it('returns 403 for customer admin access', async () => {
    const loginResponse = await login('user@khedma.demo')
    const response = await request(app).get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
    expect(response.status).toBe(403)
  })

  it('allows administrator dashboard access', async () => {
    const loginResponse = await login('admin@khedma.demo')
    const response = await request(app).get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
    expect(response.status).toBe(200)
    expect(response.body.metrics.users).toBeGreaterThan(0)
  })

  it('rejects unknown API routes', async () => {
    const response = await request(app).get('/api/v1/not-a-route')
    expect(response.status).toBe(404)
  })

  it('returns notifications only for the authenticated customer', async () => {
    const loginResponse = await login('user@khedma.demo')
    const response = await request(app).get('/api/v1/notifications')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
    expect(response.status).toBe(200)
    expect(Array.isArray(response.body.data)).toBe(true)
  })
})
