import { afterAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { PrismaClient } from '@prisma/client'
import { app } from './index'

const testPrisma = new PrismaClient()

afterAll(async () => {
  await testPrisma.$disconnect()
})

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

  it('rejects invalid assistant messages before calling the AI provider', async () => {
    const response = await request(app).post('/api/v1/assistant/messages').send({ message: '' })
    expect(response.status).toBe(400)
    expect(response.body.error).toContain('message')
  })

  it('returns paginated public reviews', async () => {
    const response = await request(app).get('/api/v1/reviews?page=1&pageSize=2')
    expect(response.status).toBe(200)
    expect(Array.isArray(response.body.data)).toBe(true)
    expect(response.body.pagination.pageSize).toBe(2)
  })

  it('returns public review details and supports search', async () => {
    const booking = await testPrisma.booking.findFirst({ include: { user: true, service: true } })
    if (!booking) throw new Error('Review test requires the seeded booking')
    await testPrisma.review.upsert({
      where: { bookingId: booking.id },
      create: {
        bookingId: booking.id,
        userId: booking.userId,
        serviceId: booking.serviceId,
        rating: 5,
        comment: 'Codex review marker: careful attention to detail.',
      },
      update: { rating: 5, comment: 'Codex review marker: careful attention to detail.' },
    })

    const response = await request(app).get('/api/v1/reviews?search=Codex%20review%20marker')
    expect(response.status).toBe(200)
    expect(response.body.data).toHaveLength(1)
    expect(response.body.data[0].user.name).toBe(booking.user.name)
    expect(response.body.data[0].service.name).toBe(booking.service.name)
  })

  it('rejects invalid review filters', async () => {
    const response = await request(app).get('/api/v1/reviews?rating=6')
    expect(response.status).toBe(400)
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

  it('returns the authenticated user from a valid access token', async () => {
    const loginResponse = await login('user@khedma.demo')
    const response = await request(app).get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
    expect(response.status).toBe(200)
    expect(response.body.user.email).toBe('user@khedma.demo')
  })

  it('issues a rotating refresh cookie at login', async () => {
    const response = await login('user@khedma.demo')
    expect(response.status).toBe(200)
    expect(response.headers['set-cookie']?.[0]).toContain('khedma_refresh=')
  })

  it('paginates administrator user listings', async () => {
    const loginResponse = await login('admin@khedma.demo')
    const response = await request(app).get('/api/v1/admin/users?page=1&pageSize=2')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
    expect(response.status).toBe(200)
    expect(response.body.data.length).toBeLessThanOrEqual(2)
    expect(response.body.pagination.pageSize).toBe(2)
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

  it('routes unassigned requests to matching providers and lets them claim the request', async () => {
    const customerLogin = await login('user@khedma.demo')
    const providerLogin = await login('provider@khedma.demo')
    const providerUser = await testPrisma.user.findUnique({ where: { email: 'provider@khedma.demo' } })
    const provider = providerUser ? await testPrisma.staffProfile.findUnique({ where: { userId: providerUser.id }, include: { services: true } }) : null
    const service = provider?.services[0]
    if (!service) throw new Error('Provider test requires a service assignment')
    const scheduledAt = new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString()
    const created = await request(app).post('/api/v1/bookings')
      .set('Authorization', `Bearer ${customerLogin.body.accessToken}`)
      .send({ serviceId: service.id, scheduledAt, address: '99 Provider Queue Street' })
    expect(created.status).toBe(201)
    const providerNotifications = await request(app).get('/api/v1/notifications')
      .set('Authorization', `Bearer ${providerLogin.body.accessToken}`)
    expect(providerNotifications.body.data.some((notification: { title: string }) => notification.title === 'New service request')).toBe(true)
    const providerBookings = await request(app).get('/api/v1/bookings')
      .set('Authorization', `Bearer ${providerLogin.body.accessToken}`)
    expect(providerBookings.body.data.some((booking: { id: string }) => booking.id === created.body.data.id)).toBe(true)
    const claimed = await request(app).patch(`/api/v1/bookings/${created.body.data.id}/status`)
      .set('Authorization', `Bearer ${providerLogin.body.accessToken}`)
      .send({ status: 'CONFIRMED' })
    expect(claimed.status).toBe(200)
    expect(claimed.body.data.staffId).toBe(provider.id)
  }, 30000)
})
