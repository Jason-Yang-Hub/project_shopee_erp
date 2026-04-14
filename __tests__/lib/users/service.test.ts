import { Role, UserStatus } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const {
  findManyMock,
  createMock,
  deleteManyMock,
  createManyMock,
  hashPasswordMock,
} = vi.hoisted(() => ({
  findManyMock: vi.fn(),
  createMock: vi.fn(),
  deleteManyMock: vi.fn(),
  createManyMock: vi.fn(),
  hashPasswordMock: vi.fn(),
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findMany: findManyMock,
      create: createMock,
    },
    userShopAssignment: {
      deleteMany: deleteManyMock,
      createMany: createManyMock,
    },
  },
}))

vi.mock('@/lib/auth/hash', () => ({
  hashPassword: hashPasswordMock,
}))

import { assignUserShops, createUser, listUsers } from '@/lib/users/service'

describe('user service', () => {
  beforeEach(() => {
    findManyMock.mockReset()
    createMock.mockReset()
    deleteManyMock.mockReset()
    createManyMock.mockReset()
    hashPasswordMock.mockReset()
  })

  it('listUsers returns users ordered by createdAt desc', async () => {
    const users = [
      { id: 'user-2', email: 'b@example.com' },
      { id: 'user-1', email: 'a@example.com' },
    ]
    findManyMock.mockResolvedValue(users)

    await expect(listUsers()).resolves.toEqual(users)
    expect(findManyMock).toHaveBeenCalledWith({
      orderBy: { createdAt: 'desc' },
      include: {
        shopAssignments: {
          include: {
            shop: true,
          },
        },
      },
    })
  })

  it('createUser hashes password, creates the user, and returns exposed fields', async () => {
    hashPasswordMock.mockResolvedValue('hashed-password')
    createMock.mockResolvedValue({
      id: 'user-1',
      email: 'manager@example.com',
      name: 'Manager',
      role: Role.MANAGER,
      status: UserStatus.ACTIVE,
    })

    await expect(
      createUser({
        email: 'manager@example.com',
        password: 'plain-password',
        name: 'Manager',
        role: Role.MANAGER,
      }),
    ).resolves.toEqual({
      id: 'user-1',
      email: 'manager@example.com',
      name: 'Manager',
      role: Role.MANAGER,
      status: UserStatus.ACTIVE,
    })

    expect(hashPasswordMock).toHaveBeenCalledWith('plain-password')
    expect(createMock).toHaveBeenCalledWith({
      data: {
        email: 'manager@example.com',
        password: 'hashed-password',
        name: 'Manager',
        role: Role.MANAGER,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
      },
    })
  })

  it('assignUserShops deletes existing assignments before recreating them', async () => {
    deleteManyMock.mockResolvedValue({ count: 2 })
    createManyMock.mockResolvedValue({ count: 2 })

    await assignUserShops('user-1', ['shop-1', 'shop-2'])

    expect(deleteManyMock).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
    })
    expect(createManyMock).toHaveBeenCalledWith({
      data: [
        { userId: 'user-1', shopId: 'shop-1' },
        { userId: 'user-1', shopId: 'shop-2' },
      ],
    })
  })
})
