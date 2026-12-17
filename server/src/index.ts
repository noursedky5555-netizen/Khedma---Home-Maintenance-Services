import 'dotenv/config'
import express, { NextFunction, Request, Response } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import { z } from 'zod'
import { createServer } from 'http'
import { Server as SocketServer } from 'socket.io'
import { PrismaClient, Role, BookingStatus } from '@prisma/client'
import { GoogleGenAI } from '@google/genai'

const prisma = new PrismaClient()
const app = express()
const httpServer = createServer(app)
const io = new SocketServer(httpServer, {
  cors: { origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true },
})

const allowedOrigins = [...new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...(process.env.FRONTEND_URL || '').split(',').map((origin) => origin.trim()).filter(Boolean),
])]

app.use(helmet())
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
    callback(new Error('Origin not allowed by CORS'))
  },
  credentials: true,
}))
app.use(express.json({ limit: '1mb' }))

const generalBuckets = new Map<string, { count: number; resetAt: number }>()
app.use('/api', (req, res, next) => {
  const key = req.ip || 'unknown'
  const now = Date.now()
  const bucket = generalBuckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    generalBuckets.set(key, { count: 1, resetAt: now + 15 * 60_000 })
    return next()
  }
  bucket.count += 1
  if (bucket.count > 300) return res.status(429).json({ error: 'Too many requests, please try again later' })
  next()
})

type AuthUser = { id: string; name: string; email: string; role: Role }

declare global {
  namespace Express {
    interface Request {
      auth?: AuthUser
    }
  }
}

const jwtSecret = process.env.JWT_SECRET
if (!jwtSecret && process.env.NODE_ENV === 'production') {
  throw new Error('JWT_SECRET is required in production')
}
const signingSecret = jwtSecret || 'development-only-change-me'

const rateBuckets = new Map<string, { count: number; resetAt: number }>()
app.use('/api/v1/auth', (req, res, next) => {
  const key = req.ip || 'unknown'
  const now = Date.now()
  const bucket = rateBuckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + 60_000 })
    return next()
  }
  bucket.count += 1
  if (bucket.count > 20) return res.status(429).json({ error: 'Too many requests, please try again later' })
  next()
})

const assistantBuckets = new Map<string, { count: number; resetAt: number }>()
const assistantMessageSchema = z.object({
  message: z.string().trim().min(1).max(1200),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().trim().min(1).max(2000),
  })).max(20).default([]),
})

function sanitizeAssistantText(value: string) {
  return [...value].filter((character) => {
    const code = character.charCodeAt(0)
    return code >= 32 && code !== 127
  }).join('').trim()
}

function assistantRateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || 'unknown'
  const now = Date.now()
  const bucket = assistantBuckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    assistantBuckets.set(key, { count: 1, resetAt: now + 60_000 })
    return next()
  }
  bucket.count += 1
  if (bucket.count > 12) return res.status(429).json({ error: 'The assistant is receiving many requests. Please try again in a minute.' })
  next()
}

function signToken(user: AuthUser) {
  return jwt.sign(
    { sub: user.id, role: user.role, name: user.name, email: user.email },
    signingSecret,
    { expiresIn: '15m' },
  )
}

function readCookie(header: string | undefined, name: string) {
  if (!header) return undefined
  const part = header.split(';').map((item) => item.trim()).find((item) => item.startsWith(`${name}=`))
  return part ? decodeURIComponent(part.slice(name.length + 1)) : undefined
}

async function issueRefreshToken(userId: string, res: Response) {
  const refreshToken = crypto.randomBytes(48).toString('base64url')
  const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex')
  await prisma.refreshToken.create({
    data: {
      tokenHash,
      userId,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60_000),
    },
  })
  res.cookie('khedma_refresh', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60_000,
    path: '/api/v1/auth',
  })
  return refreshToken
}

async function revokeRefreshToken(refreshToken: string) {
  const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex')
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'Authentication required' })
  try {
    const payload = jwt.verify(header.slice(7), signingSecret) as jwt.JwtPayload
    req.auth = {
      id: String(payload.sub),
      name: String(payload.name),
      email: String(payload.email),
      role: payload.role as Role,
    }
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' })
  }
}

function authorize(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' })
    }
    next()
  }
}

async function notifyUsers(userIds: string[], title: string, body: string) {
  const uniqueUserIds = [...new Set(userIds)]
  if (!uniqueUserIds.length) return
  await prisma.notification.createMany({
    data: uniqueUserIds.map((userId) => ({ userId, title, body })),
  })
  uniqueUserIds.forEach((userId) => io.to(`user:${userId}`).emit('notification-created', { title, body }))
}

function routeParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || '' : value || ''
}

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.json({ status: 'ok', service: 'khedma-api', database: 'connected', timestamp: new Date().toISOString() })
  } catch {
    res.status(503).json({ status: 'degraded', service: 'khedma-api', database: 'disconnected', timestamp: new Date().toISOString() })
  }
})

app.post('/api/v1/auth/register', async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(160),
    password: z.string().min(8).max(72),
  })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid registration data', details: parsed.error.flatten() })
  const email = parsed.data.email.toLowerCase()
  if (await prisma.user.findUnique({ where: { email } })) {
    return res.status(409).json({ error: 'Email already registered' })
  }
  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      passwordHash: await bcrypt.hash(parsed.data.password, 12),
      role: Role.USER,
    },
  })
  const safeUser: AuthUser = { id: user.id, name: user.name, email: user.email, role: user.role }
  await issueRefreshToken(user.id, res)
  res.status(201).json({ user: safeUser, accessToken: signToken(safeUser) })
})

app.post('/api/v1/auth/login', async (req, res) => {
  const schema = z.object({ email: z.string().email(), password: z.string().min(1).max(72) })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid login data' })
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } })
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }
  const safeUser: AuthUser = { id: user.id, name: user.name, email: user.email, role: user.role }
  await issueRefreshToken(user.id, res)
  res.json({ user: safeUser, accessToken: signToken(safeUser) })
})

app.get('/api/v1/auth/me', authenticate, (req, res) => {
  res.json({ user: req.auth })
})

app.post('/api/v1/auth/refresh', async (req, res) => {
  const refreshToken = readCookie(req.headers.cookie, 'khedma_refresh')
  if (!refreshToken) return res.status(401).json({ error: 'Refresh session required' })
  const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex')
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash }, include: { user: true } })
  if (!stored || stored.revokedAt || stored.expiresAt <= new Date()) {
    return res.status(401).json({ error: 'Refresh session expired' })
  }
  await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } })
  const safeUser: AuthUser = { id: stored.user.id, name: stored.user.name, email: stored.user.email, role: stored.user.role }
  await issueRefreshToken(stored.user.id, res)
  res.json({ user: safeUser, accessToken: signToken(safeUser) })
})

app.post('/api/v1/auth/logout', async (req, res) => {
  const refreshToken = readCookie(req.headers.cookie, 'khedma_refresh')
  if (refreshToken) await revokeRefreshToken(refreshToken)
  res.clearCookie('khedma_refresh', { httpOnly: true, sameSite: 'lax', path: '/api/v1/auth' })
  res.status(204).send()
})

app.get('/api/v1/services', async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1))
  const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize || 12)))
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
  const category = typeof req.query.category === 'string' ? req.query.category : undefined
  const where = {
    isActive: true,
    ...(search ? { OR: [{ name: { contains: search, mode: 'insensitive' as const } }, { description: { contains: search, mode: 'insensitive' as const } }] } : {}),
    ...(category ? { category: { slug: category } } : {}),
  }
  const [data, total] = await Promise.all([
    prisma.service.findMany({
      where,
      include: { category: true, staff: { where: { isVerified: true }, select: { id: true, bio: true, experience: true, isVerified: true, rating: true, user: { select: { id: true, name: true } } } } },
      orderBy: { name: 'asc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.service.count({ where }),
  ])
  res.json({ data, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } })
})

app.get('/api/v1/services/:id', async (req, res) => {
  const service = await prisma.service.findUnique({
    where: { id: routeParam(req.params.id) },
    include: {
      category: true,
      staff: { where: { isVerified: true }, select: { id: true, bio: true, experience: true, isVerified: true, rating: true, user: { select: { id: true, name: true } } } },
    },
  })
  if (!service) return res.status(404).json({ error: 'Service not found' })
  res.json({ data: service })
})

app.post('/api/v1/assistant/messages', assistantRateLimit, async (req, res) => {
  const parsed = assistantMessageSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Send a message up to 1200 characters.' })
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'The assistant is temporarily unavailable. Please browse our services instead.' })

  const message = sanitizeAssistantText(parsed.data.message)
  const history = parsed.data.history.map((item) => ({ ...item, content: sanitizeAssistantText(item.content) })).filter((item) => item.content)
  const services = await prisma.service.findMany({
    where: { isActive: true },
    select: { id: true, name: true, description: true, basePrice: true, duration: true, category: { select: { name: true } } },
    orderBy: { name: 'asc' },
    take: 100,
  })
  const catalog = services.map((service) => ({
    id: service.id,
    name: service.name,
    description: service.description,
    startingPrice: Number(service.basePrice),
    durationMinutes: service.duration,
    category: service.category.name,
  }))
  const catalogIds = new Set(catalog.map((service) => service.id))
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  const systemInstruction = `You are Khedma Assistant, a concise and friendly home-maintenance advisor for Egypt. Understand English, Arabic, and Egyptian Arabic naturally. Help the customer identify a service from the supplied catalog only. Ask one useful follow-up question if the issue is unclear. Never invent services, prices, availability, technicians, booking confirmations, or guarantees. Explain services simply. Mention that prices are starting estimates when relevant. Return JSON only with this shape: {"reply":"string","recommendedServiceIds":["catalog-id"]}. Use at most 3 IDs and only IDs from the catalog. If there is no clear match, return an empty array. Catalog: ${JSON.stringify(catalog)}`
  const contents = [
    ...history.map((item) => ({ role: item.role === 'assistant' ? 'model' as const : 'user' as const, parts: [{ text: item.content }] })),
    { role: 'user' as const, parts: [{ text: message }] },
  ]

  try {
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      contents,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseJsonSchema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            recommendedServiceIds: { type: 'array', items: { type: 'string' }, maxItems: 3 },
          },
          required: ['reply', 'recommendedServiceIds'],
          propertyOrdering: ['reply', 'recommendedServiceIds'],
        },
        httpOptions: { timeout: 20_000 },
      },
    })
    const result = JSON.parse(response.text || '{}') as { reply?: unknown; recommendedServiceIds?: unknown }
    const reply = typeof result.reply === 'string' ? sanitizeAssistantText(result.reply) : ''
    const recommendedServiceIds = Array.isArray(result.recommendedServiceIds)
      ? result.recommendedServiceIds.filter((id): id is string => typeof id === 'string' && catalogIds.has(id)).slice(0, 3)
      : []
    if (!reply) throw new Error('Assistant returned an empty response')
    res.json({ data: { reply, recommendations: catalog.filter((service) => recommendedServiceIds.includes(service.id)) } })
  } catch (error: unknown) {
    const status = typeof error === 'object' && error !== null && 'status' in error ? Number((error as { status?: unknown }).status) : 0
    if (status === 429) return res.status(429).json({ error: 'The assistant is busy right now. Please try again shortly.' })
    if (status === 408 || status === 504 || error instanceof Error && /timeout|timed out/i.test(error.message)) return res.status(504).json({ error: 'The assistant took too long to respond. Please try again.' })
    console.error('Assistant request failed', error instanceof Error ? error.message : 'Unknown assistant error')
    res.status(502).json({ error: 'The assistant could not respond right now. Please browse our services instead.' })
  }
})

app.get('/api/v1/providers', async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
  const data = await prisma.staffProfile.findMany({
    where: {
      isVerified: true,
      ...(search ? { OR: [{ bio: { contains: search, mode: 'insensitive' } }, { user: { name: { contains: search, mode: 'insensitive' } } }] } : {}),
    },
    include: { user: { select: { id: true, name: true } }, services: { include: { category: true } } },
    orderBy: { rating: 'desc' },
  })
  res.json({ data })
})

app.get('/api/v1/providers/:id', async (req, res) => {
  const providerId = routeParam(req.params.id)
  const provider = await prisma.staffProfile.findUnique({
    where: { id: providerId },
    include: {
      user: { select: { id: true, name: true } },
      services: { include: { category: true } },
      bookings: { select: { id: true, status: true } },
    },
  })
  if (!provider) return res.status(404).json({ error: 'Provider not found' })
  res.json({ data: provider })
})

app.get('/api/v1/reviews', async (req, res) => {
  const querySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(10),
    rating: z.coerce.number().int().min(1).max(5).optional(),
    search: z.string().trim().max(120).optional(),
  })
  const parsed = querySchema.safeParse(req.query)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid review filters' })
  const { page, pageSize, rating, search } = parsed.data
  const where = {
    ...(rating ? { rating } : {}),
    ...(search ? {
      OR: [
        { comment: { contains: search, mode: 'insensitive' as const } },
        { service: { name: { contains: search, mode: 'insensitive' as const } } },
        { user: { name: { contains: search, mode: 'insensitive' as const } } },
      ],
    } : {}),
  }
  const [data, total] = await Promise.all([
    prisma.review.findMany({
      where,
      include: {
        user: { select: { name: true } },
        service: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.review.count({ where }),
  ])
  res.json({ data, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } })
})

app.post('/api/v1/bookings', authenticate, authorize('USER', 'ADMIN'), async (req, res) => {
  const schema = z.object({
    serviceId: z.string().cuid(),
    providerId: z.string().cuid().optional(),
    scheduledAt: z.string().datetime(),
    address: z.string().trim().min(5).max(240),
    notes: z.string().trim().max(1000).optional(),
  })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid booking data', details: parsed.error.flatten() })
  const scheduledAt = new Date(parsed.data.scheduledAt)
  if (scheduledAt <= new Date()) return res.status(400).json({ error: 'Scheduled time must be in the future' })
  const service = await prisma.service.findUnique({ where: { id: parsed.data.serviceId } })
  if (!service) return res.status(404).json({ error: 'Service not found' })
  if (parsed.data.providerId) {
    const provider = await prisma.staffProfile.findFirst({
      where: { id: parsed.data.providerId, isVerified: true, services: { some: { id: service.id } } },
    })
    if (!provider) return res.status(400).json({ error: 'Selected provider is not available for this service' })
    const conflict = await prisma.booking.findFirst({
      where: {
        staffId: parsed.data.providerId,
        status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS] },
        scheduledAt: {
          gte: new Date(scheduledAt.getTime() - service.duration * 60_000),
          lte: new Date(scheduledAt.getTime() + service.duration * 60_000),
        },
      },
    })
    if (conflict) return res.status(409).json({ error: 'Provider is unavailable at this time' })
  }
  const booking = await prisma.booking.create({
    data: {
      userId: req.auth!.id,
      serviceId: service.id,
      staffId: parsed.data.providerId,
      scheduledAt,
      address: parsed.data.address,
      notes: parsed.data.notes,
      total: service.basePrice,
      status: BookingStatus.PENDING,
    },
    include: { service: true, staff: { include: { user: true } }, user: true },
  })
  await notifyUsers([req.auth!.id], 'Booking requested', `Your ${service.name} booking is awaiting confirmation.`)
  const matchingProviders = await prisma.staffProfile.findMany({
    where: {
      isVerified: true,
      services: { some: { id: service.id } },
      ...(parsed.data.providerId ? { id: parsed.data.providerId } : {}),
    },
    select: { userId: true },
  })
  await notifyUsers(
    matchingProviders.map((provider) => provider.userId),
    'New service request',
    `${req.auth!.name} requested ${service.name}. Review the request and respond when you can.`,
  )
  const administrators = await prisma.user.findMany({ where: { role: Role.ADMIN }, select: { id: true } })
  await notifyUsers(administrators.map((administrator) => administrator.id), 'New booking to review', `${service.name} has a new customer request.`)
  io.to(`user:${req.auth!.id}`).emit('booking-created', booking)
  res.status(201).json({ data: booking })
})

app.get('/api/v1/bookings', authenticate, async (req, res) => {
  const where = req.auth!.role === Role.ADMIN
    ? {}
    : req.auth!.role === Role.STAFF
      ? { OR: [{ staff: { userId: req.auth!.id } }, { staffId: null, service: { staff: { some: { userId: req.auth!.id, isVerified: true } } } }] }
      : { userId: req.auth!.id }
  const data = await prisma.booking.findMany({
    where,
    include: { service: true, user: { select: { id: true, name: true } }, staff: { include: { user: { select: { id: true, name: true } } } } },
    orderBy: { scheduledAt: 'desc' },
  })
  res.json({ data })
})

app.patch('/api/v1/bookings/:id/status', authenticate, authorize(Role.STAFF, Role.ADMIN), async (req, res) => {
  const bookingId = routeParam(req.params.id)
  const schema = z.object({ status: z.enum(['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']) })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid booking status' })
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { service: true } })
  if (!booking) return res.status(404).json({ error: 'Booking not found' })
  if (req.auth!.role === Role.STAFF) {
    const staff = await prisma.staffProfile.findFirst({ where: { userId: req.auth!.id, isVerified: true, services: { some: { id: booking.serviceId } } } })
    if (!staff) return res.status(403).json({ error: 'You are not verified for this service' })
    if (booking.staffId && booking.staffId !== staff.id) return res.status(403).json({ error: 'Booking is assigned to another provider' })
    if (!booking.staffId && !['CONFIRMED', 'CANCELLED'].includes(parsed.data.status)) return res.status(409).json({ error: 'Claim this request by confirming or cancelling it' })
    const updated = await prisma.booking.update({ where: { id: booking.id }, data: { status: parsed.data.status as BookingStatus, staffId: staff.id } })
    await notifyUsers([booking.userId], 'Booking updated', `Your ${booking.service.name} booking is now ${parsed.data.status.toLowerCase().replace('_', ' ')}.`)
    io.to(`user:${booking.userId}`).emit('booking-updated', updated)
    return res.json({ data: updated })
  }
  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: { status: parsed.data.status as BookingStatus },
  })
  await notifyUsers([booking.userId], 'Booking updated', `Your ${booking.service.name} booking is now ${parsed.data.status.toLowerCase().replace('_', ' ')}.`)
  io.to(`user:${booking.userId}`).emit('booking-updated', updated)
  res.json({ data: updated })
})

app.get('/api/v1/notifications', authenticate, async (req, res) => {
  const data = await prisma.notification.findMany({
    where: { userId: req.auth!.id },
    orderBy: { createdAt: 'desc' },
  })
  res.json({ data })
})

app.patch('/api/v1/notifications/:id/read', authenticate, async (req, res) => {
  const notification = await prisma.notification.findUnique({ where: { id: routeParam(req.params.id) } })
  if (!notification || notification.userId !== req.auth!.id) return res.status(404).json({ error: 'Notification not found' })
  res.json({ data: await prisma.notification.update({ where: { id: notification.id }, data: { isRead: true } }) })
})

app.get('/api/v1/messages/:roomId', authenticate, async (req, res) => {
  const roomId = routeParam(req.params.roomId)
  const data = await prisma.message.findMany({
    where: { roomId },
    include: { sender: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'asc' },
  })
  res.json({ data })
})

app.post('/api/v1/messages/:roomId', authenticate, async (req, res) => {
  const roomId = routeParam(req.params.roomId)
  const schema = z.object({ body: z.string().trim().min(1).max(2000) })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Message cannot be empty' })
  const message = await prisma.message.create({
    data: { roomId, senderId: req.auth!.id, body: parsed.data.body },
    include: { sender: { select: { id: true, name: true } } },
  })
  io.to(roomId).emit('message-created', message)
  res.status(201).json({ data: message })
})

app.post('/api/v1/bookings/:id/reviews', authenticate, async (req, res) => {
  const bookingId = routeParam(req.params.id)
  const schema = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(1000).optional() })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Rating must be between 1 and 5' })
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { review: true } })
  if (!booking || booking.userId !== req.auth!.id) return res.status(404).json({ error: 'Booking not found' })
  if (booking.status !== BookingStatus.COMPLETED) return res.status(409).json({ error: 'Only completed bookings can be reviewed' })
  if (booking.review) return res.status(409).json({ error: 'Booking has already been reviewed' })
  const review = await prisma.review.create({
    data: {
      userId: req.auth!.id,
      serviceId: booking.serviceId,
      bookingId: booking.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    },
  })
  if (booking.staffId) {
    const aggregate = await prisma.review.aggregate({
      where: { booking: { staffId: booking.staffId } },
      _avg: { rating: true },
    })
    await prisma.staffProfile.update({ where: { id: booking.staffId }, data: { rating: aggregate._avg.rating || 0 } })
  }
  res.status(201).json({ data: review })
})

app.get('/api/v1/dashboard/insights', authenticate, async (req, res) => {
  if (req.auth!.role === Role.ADMIN) {
    const [revenue, cancelled, completed, providers, unassigned, averageRating] = await Promise.all([
      prisma.booking.aggregate({ _sum: { total: true } }),
      prisma.booking.count({ where: { status: BookingStatus.CANCELLED } }),
      prisma.booking.count({ where: { status: BookingStatus.COMPLETED } }),
      prisma.staffProfile.count({ where: { isVerified: true } }),
      prisma.booking.count({ where: { staffId: null, status: BookingStatus.PENDING } }),
      prisma.staffProfile.aggregate({ where: { isVerified: true }, _avg: { rating: true } }),
    ])
    const total = await prisma.booking.count()
    return res.json({ data: { role: 'ADMIN', totalRevenue: Number(revenue._sum.total || 0), completionRate: total ? Math.round((completed / total) * 100) : 0, cancellationRate: total ? Math.round((cancelled / total) * 100) : 0, verifiedProviders: providers, unassignedRequests: unassigned, averageProviderRating: Number(averageRating._avg.rating || 0) } })
  }

  if (req.auth!.role === Role.STAFF) {
    const staff = await prisma.staffProfile.findUnique({ where: { userId: req.auth!.id }, select: { id: true, rating: true, experience: true, services: { select: { name: true } } } })
    if (!staff) return res.status(404).json({ error: 'Provider profile not found' })
    const [assigned, pending, completed, revenue] = await Promise.all([
      prisma.booking.count({ where: { staffId: staff.id } }),
      prisma.booking.count({ where: { status: BookingStatus.PENDING, OR: [{ staffId: staff.id }, { staffId: null, service: { staff: { some: { id: staff.id } } } }] } }),
      prisma.booking.count({ where: { staffId: staff.id, status: BookingStatus.COMPLETED } }),
      prisma.booking.aggregate({ where: { staffId: staff.id, status: BookingStatus.COMPLETED }, _sum: { total: true } }),
    ])
    return res.json({ data: { role: 'STAFF', assignedRequests: assigned, pendingRequests: pending, completedJobs: completed, earnings: Number(revenue._sum.total || 0), rating: Number(staff.rating), experience: staff.experience, serviceCount: staff.services.length } })
  }

  const [total, completed, pending, spend, favorite] = await Promise.all([
    prisma.booking.count({ where: { userId: req.auth!.id } }),
    prisma.booking.count({ where: { userId: req.auth!.id, status: BookingStatus.COMPLETED } }),
    prisma.booking.count({ where: { userId: req.auth!.id, status: BookingStatus.PENDING } }),
    prisma.booking.aggregate({ where: { userId: req.auth!.id, status: BookingStatus.COMPLETED }, _sum: { total: true } }),
    prisma.booking.groupBy({ by: ['serviceId'], where: { userId: req.auth!.id }, _count: { serviceId: true }, orderBy: { _count: { serviceId: 'desc' } }, take: 1 }),
  ])
  const favoriteService = favorite[0] ? await prisma.service.findUnique({ where: { id: favorite[0].serviceId }, select: { name: true } }) : null
  res.json({ data: { role: 'USER', totalBookings: total, completedServices: completed, pendingRequests: pending, totalSpent: Number(spend._sum.total || 0), favoriteService: favoriteService?.name || 'No service yet' } })
})

app.get('/api/v1/admin/dashboard', authenticate, authorize(Role.ADMIN), async (_req, res) => {
  const [users, bookings, activeBookings, pendingProviders, reviews] = await Promise.all([
    prisma.user.count(),
    prisma.booking.count(),
    prisma.booking.count({ where: { status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS] } } }),
    prisma.staffProfile.count({ where: { isVerified: false } }),
    prisma.review.count(),
  ])
  const recentBookings = await prisma.booking.findMany({
    take: 8,
    orderBy: { createdAt: 'desc' },
    include: { service: true, user: { select: { id: true, name: true } }, staff: { include: { user: { select: { name: true } } } } },
  })
  const weekStart = new Date()
  weekStart.setHours(0, 0, 0, 0)
  weekStart.setDate(weekStart.getDate() - 6)
  const weeklyBookings = await prisma.booking.findMany({
    where: { createdAt: { gte: weekStart } },
    select: { createdAt: true },
  })
  res.json({
    metrics: { users, bookings, activeBookings, pendingProviders, reviews },
    recentBookings,
    weeklyBookings,
  })
})

app.get('/api/v1/admin/users', authenticate, authorize(Role.ADMIN), async (_req, res) => {
  const page = Math.max(1, Number(_req.query.page || 1))
  const pageSize = Math.min(100, Math.max(1, Number(_req.query.pageSize || 25)))
  const role = typeof _req.query.role === 'string' ? _req.query.role : undefined
  const search = typeof _req.query.search === 'string' ? _req.query.search.trim() : ''
  const roleValue = role && ['USER', 'STAFF', 'ADMIN'].includes(role) ? role as Role : undefined
  const where = {
    ...(roleValue ? { role: roleValue } : {}),
    ...(search ? { OR: [{ name: { contains: search, mode: 'insensitive' as const } }, { email: { contains: search, mode: 'insensitive' as const } }] } : {}),
  }
  const [data, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.user.count({ where }),
  ])
  res.json({ data, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } })
})

app.patch('/api/v1/admin/providers/:id/verification', authenticate, authorize(Role.ADMIN), async (req, res) => {
  const providerId = routeParam(req.params.id)
  const schema = z.object({ isVerified: z.boolean() })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'isVerified must be a boolean' })
  const provider = await prisma.staffProfile.findUnique({ where: { id: providerId } })
  if (!provider) return res.status(404).json({ error: 'Provider not found' })
  res.json({ data: await prisma.staffProfile.update({ where: { id: provider.id }, data: { isVerified: parsed.data.isVerified } }) })
})

app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }))

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error)
  res.status(500).json({ error: 'An unexpected server error occurred' })
})

io.on('connection', (socket) => {
  socket.on('join-user', (token: string) => {
    try {
      const payload = jwt.verify(token, signingSecret) as jwt.JwtPayload
      socket.join(`user:${String(payload.sub)}`)
    } catch {
      socket.disconnect(true)
    }
  })
})

export { app, httpServer, prisma }

if (process.env.VERCEL !== '1') {
  const port = Number(process.env.PORT || 4000)
  httpServer.listen(port, () => console.log(`Khedma API listening on port ${port}`))
}
