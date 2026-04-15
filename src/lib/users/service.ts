import { Role } from '@prisma/client'
import { z } from 'zod'

import { hashPassword } from '@/lib/auth/hash'
import { prisma } from '@/lib/prisma'

const createUserSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
  name: z.string().trim().min(1),
  role: z.enum(Role),
})

const assignUserShopsSchema = z.object({
  userId: z.string().trim().min(1),
  shopIds: z
    .array(z.string().trim().min(1))
    .refine((shopIds) => new Set(shopIds).size === shopIds.length, {
      message: 'shopIds must be unique',
    }),
})

export async function listUsers() {
  return prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      createdAt: true,
      shopAssignments: {
        select: {
          shopId: true,
          shop: {
            select: {
              id: true,
              name: true,
              region: true,
              currency: true,
              status: true,
            },
          },
        },
      },
    },
  })
}

export async function createUser(input: z.input<typeof createUserSchema>) {
  const data = createUserSchema.parse(input)
  const password = await hashPassword(data.password)

  return prisma.user.create({
    data: {
      email: data.email,
      password,
      name: data.name,
      role: data.role,
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
    },
  })
}

export async function assignUserShops(userId: string, shopIds: string[]) {
  const data = assignUserShopsSchema.parse({ userId, shopIds })

  await prisma.$transaction(async (tx) => {
    await tx.userShopAssignment.deleteMany({
      where: { userId: data.userId },
    })

    if (data.shopIds.length === 0) {
      return
    }

    await tx.userShopAssignment.createMany({
      data: data.shopIds.map((shopId) => ({
        userId: data.userId,
        shopId,
      })),
    })
  })
}
