import 'dotenv/config'
import { PrismaClient, Role, UserStatus } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from 'bcryptjs'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL is not set')
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

async function main() {
  const password = await bcrypt.hash('admin123456', 12)

  await prisma.user.upsert({
    where: { email: 'admin@shopee-erp.com' },
    update: {},
    create: {
      email: 'admin@shopee-erp.com',
      password,
      name: '系统管理员',
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
    },
  })
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
