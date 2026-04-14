import { UserStatus } from '@prisma/client'

import { verifyPassword } from '@/lib/auth/hash'
import { prisma } from '@/lib/prisma'

export async function authorizeUser(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { shopAssignments: true },
  })

  if (!user || user.status !== UserStatus.ACTIVE) {
    return null
  }

  const isValidPassword = await verifyPassword(password, user.password)

  if (!isValidPassword) {
    return null
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    assignedShopIds: user.shopAssignments.map((assignment) => assignment.shopId),
  }
}
