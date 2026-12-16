import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const catalog = [
  {
    category: { name: 'Cleaning', slug: 'cleaning' },
    name: 'Deep home cleaning',
    description: 'Room-by-room cleaning with kitchen and bathroom detailing.',
    basePrice: 800,
    duration: 180,
  },
  {
    category: { name: 'AC & Cooling', slug: 'ac-cooling' },
    name: 'AC repair & maintenance',
    description: 'Diagnosis, filter cleaning, gas check and performance tune-up.',
    basePrice: 650,
    duration: 120,
  },
  {
    category: { name: 'Electrical', slug: 'electrical' },
    name: 'Electrical repairs',
    description: 'Safe repairs for outlets, switches, fixtures and circuit issues.',
    basePrice: 450,
    duration: 90,
  },
  {
    category: { name: 'Plumbing', slug: 'plumbing' },
    name: 'Plumbing services',
    description: 'Leak repairs, fixture fitting, unclogging and water pressure fixes.',
    basePrice: 450,
    duration: 120,
  },
  {
    category: { name: 'Painting', slug: 'painting' },
    name: 'Interior painting',
    description: 'Interior wall preparation and painting; final price depends on the area.',
    basePrice: 2500,
    duration: 480,
  },
  {
    category: { name: 'Handyman', slug: 'handyman' },
    name: 'Handyman services',
    description: 'Furniture assembly, mounting, minor repairs and odd jobs.',
    basePrice: 400,
    duration: 180,
  },
]

async function main() {
  for (const service of catalog) {
    const category = await prisma.category.upsert({
      where: { slug: service.category.slug },
      update: { name: service.category.name },
      create: service.category,
    })
    const existing = await prisma.service.findFirst({
      where: { name: service.name, categoryId: category.id },
    })
    if (!existing) {
      await prisma.service.create({
        data: {
          name: service.name,
          description: service.description,
          basePrice: service.basePrice,
          duration: service.duration,
          categoryId: category.id,
        },
      })
    }
  }
  console.log('Catalog ready. Prices are illustrative EGP starting estimates and should be reviewed.')
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
