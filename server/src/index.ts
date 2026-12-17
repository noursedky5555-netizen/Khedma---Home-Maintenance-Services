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

const prisma = new PrismaClient()
const app = express()
const httpServer = createServer(app)
const io = new SocketServer(httpServer, {
  cors: { origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true },
})

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())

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
  await prisma.notification.create({
    data: {
      userId: req.auth!.id,
      title: 'Booking requested',
      body: `Your ${service.name} booking is awaiting confirmation.`,
    },
  })
  io.to(`user:${req.auth!.id}`).emit('booking-created', booking)
  res.status(201).json({ data: booking })
})

app.get('/api/v1/bookings', authenticate, async (req, res) => {
  const where = req.auth!.role === Role.ADMIN
    ? {}
    : req.auth!.role === Role.STAFF
      ? { staff: { userId: req.auth!.id } }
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
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } })
  if (!booking) return res.status(404).json({ error: 'Booking not found' })
  if (req.auth!.role === Role.STAFF) {
    const staff = await prisma.staffProfile.findUnique({ where: { userId: req.auth!.id } })
    if (!staff || booking.staffId !== staff.id) return res.status(403).json({ error: 'Booking is not assigned to this provider' })
  }
  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: { status: parsed.data.status as BookingStatus },
  })
  await prisma.notification.create({
    data: { userId: booking.userId, title: 'Booking updated', body: `Your booking is now ${parsed.data.status.toLowerCase().replace('_', ' ')}.` },
  })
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
