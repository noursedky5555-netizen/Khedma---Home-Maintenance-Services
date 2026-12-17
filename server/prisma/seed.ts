import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()
const Role = { ADMIN: 'ADMIN', USER: 'USER', STAFF: 'STAFF' } as const
const BookingStatus = { CONFIRMED: 'CONFIRMED', COMPLETED: 'COMPLETED' } as const

async function main() {
  const passwordHash = await bcrypt.hash('password123', 12)

  const categories = [
    { name: 'Cleaning', slug: 'cleaning' },
    { name: 'AC & Cooling', slug: 'ac-cooling' },
    { name: 'Electrical', slug: 'electrical' },
    { name: 'Plumbing', slug: 'plumbing' },
    { name: 'Painting', slug: 'painting' },
    { name: 'Handyman', slug: 'handyman' },
  ]
  await prisma.category.createMany({ data: categories, skipDuplicates: true })

  const admin = await prisma.user.upsert({
    where: { email: 'admin@khedma.demo' },
    update: { name: 'Khedma Admin', role: Role.ADMIN },
    create: { name: 'Khedma Admin', email: 'admin@khedma.demo', passwordHash, role: Role.ADMIN },
  })
  const customer = await prisma.user.upsert({
    where: { email: 'user@khedma.demo' },
    update: { name: 'Sarah Johnson', role: Role.USER },
    create: { name: 'Sarah Johnson', email: 'user@khedma.demo', passwordHash, role: Role.USER },
  })
  const providerUser = await prisma.user.upsert({
    where: { email: 'provider@khedma.demo' },
    update: { name: 'Rami Khaled', role: Role.STAFF },
    create: { name: 'Rami Khaled', email: 'provider@khedma.demo', passwordHash, role: Role.STAFF },
  })

  const provider = await prisma.staffProfile.upsert({
    where: { userId: providerUser.id },
    update: { bio: 'Certified home maintenance professional with 8 years of experience.', experience: 8, isVerified: true, rating: 4.9 },
    create: { userId: providerUser.id, bio: 'Certified home maintenance professional with 8 years of experience.', experience: 8, isVerified: true, rating: 4.9 },
  })

  const categoryMap = await prisma.category.findMany()
  const bySlug = new Map(categoryMap.map((category) => [category.slug, category]))

  const services = [
    { name: 'Deep home cleaning', description: 'Room-by-room cleaning with kitchen and bathroom detailing.', basePrice: 45, duration: 180, categoryId: bySlug.get('cleaning')!.id },
    { name: 'Move-in and move-out cleaning', description: 'Detailed cleaning for empty homes before moving in or handing over keys.', basePrice: 75, duration: 240, categoryId: bySlug.get('cleaning')!.id },
    { name: 'Sofa and carpet cleaning', description: 'Deep extraction cleaning for sofas, rugs and high-traffic carpets.', basePrice: 60, duration: 120, categoryId: bySlug.get('cleaning')!.id },
    { name: 'AC repair & maintenance', description: 'Diagnosis, filter cleaning, gas check and performance tune-up.', basePrice: 38, duration: 120, categoryId: bySlug.get('ac-cooling')!.id },
    { name: 'AC installation', description: 'Professional split-unit installation with alignment, testing and cleanup.', basePrice: 350, duration: 180, categoryId: bySlug.get('ac-cooling')!.id },
    { name: 'Electrical repairs', description: 'Safe repairs for outlets, switches, fixtures and circuit issues.', basePrice: 32, duration: 90, categoryId: bySlug.get('electrical')!.id },
    { name: 'Lighting and switch installation', description: 'Install ceiling lights, wall fixtures, dimmers and replacement switches.', basePrice: 45, duration: 90, categoryId: bySlug.get('electrical')!.id },
    { name: 'Plumbing services', description: 'Leak repairs, fixture fitting, unclogging and water pressure fixes.', basePrice: 35, duration: 120, categoryId: bySlug.get('plumbing')!.id },
    { name: 'Water heater repair', description: 'Inspection and repair for common electric water-heater faults and leaks.', basePrice: 80, duration: 120, categoryId: bySlug.get('plumbing')!.id },
    { name: 'Interior painting', description: 'Clean wall preparation and premium interior painting.', basePrice: 140, duration: 480, categoryId: bySlug.get('painting')!.id },
    { name: 'Wall repair and painting', description: 'Patch cracks, smooth damaged surfaces and refresh a single room.', basePrice: 95, duration: 300, categoryId: bySlug.get('painting')!.id },
    { name: 'Handyman services', description: 'Furniture assembly, mounting, minor repairs and odd jobs.', basePrice: 28, duration: 180, categoryId: bySlug.get('handyman')!.id },
    { name: 'Furniture assembly and mounting', description: 'Assemble flat-pack furniture and securely mount shelves, mirrors and TVs.', basePrice: 55, duration: 120, categoryId: bySlug.get('handyman')!.id },
  ]
  for (const service of services) {
    const existing = await prisma.service.findFirst({ where: { name: service.name, categoryId: service.categoryId } })
    if (!existing) await prisma.service.create({ data: service })
  }

  const catalogServices = await prisma.service.findMany({ where: { name: { in: services.map((service) => service.name) } }, select: { id: true, name: true, basePrice: true } })
  const cleaning = catalogServices.find((service) => service.name === 'Deep home cleaning')
  if (catalogServices.length) {
    await prisma.staffProfile.update({
      where: { id: provider.id },
      data: { services: { connect: catalogServices.map((service) => ({ id: service.id })) } },
    })
  }

  const existingBooking = await prisma.booking.findFirst({ where: { userId: customer.id } })
  if (!existingBooking && cleaning) {
    const booking = await prisma.booking.create({
      data: {
        userId: customer.id,
        serviceId: cleaning.id,
        staffId: provider.id,
        status: BookingStatus.CONFIRMED,
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        address: '14 Palm Street, Cairo',
        notes: 'Please call before arrival.',
        total: cleaning.basePrice,
      },
    })
    await prisma.notification.create({
      data: { userId: customer.id, title: 'Booking confirmed', body: 'Rami Khaled has confirmed your deep home cleaning.' },
    })
    await prisma.notification.create({
      data: { userId: providerUser.id, title: 'New confirmed booking', body: 'Sarah Johnson has a confirmed deep home cleaning booking.' },
    })
    await prisma.message.create({
      data: { roomId: `booking:${booking.id}`, senderId: providerUser.id, body: 'Hello Sarah, I am confirmed for tomorrow. Please share any specific cleaning priorities.' },
    })
  }

  if (cleaning && !process.env.CI) {
    const completedBooking = await prisma.booking.findFirst({
      where: { userId: customer.id, serviceId: cleaning.id, status: BookingStatus.COMPLETED },
    })
    if (!completedBooking) {
      const reviewBooking = await prisma.booking.create({
        data: {
          userId: customer.id,
          serviceId: cleaning.id,
          staffId: provider.id,
          status: BookingStatus.COMPLETED,
          scheduledAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
          address: '14 Palm Street, Cairo',
          notes: 'Completed demo booking for review content.',
          total: cleaning.basePrice,
        },
      })
      await prisma.review.create({
        data: {
          bookingId: reviewBooking.id,
          userId: customer.id,
          serviceId: cleaning.id,
          rating: 5,
          comment: 'Excellent, on-time service with careful attention to detail.',
        },
      })
    }
  }

  await prisma.notification.createMany({
    data: [
      { userId: admin.id, title: 'Provider verification', body: 'Rami Khaled is registered and pending review.' },
    ],
    skipDuplicates: false,
  }).catch(() => undefined)

  console.log('Khedma demo data is ready')
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
