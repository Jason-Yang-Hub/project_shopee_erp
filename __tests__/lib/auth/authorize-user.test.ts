import { Role, UserStatus } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { findUniqueMock, verifyPasswordMock } = vi.hoisted(() => ({
  findUniqueMock: vi.fn(),
  verifyPasswordMock: vi.fn(),
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: findUniqueMock,
    },
  },
}))

vi.mock('@/lib/auth/hash', () => ({
  verifyPassword: verifyPasswordMock,
}))

import { authorizeUser } from '@/lib/auth/authorize-user'

describe('authorizeUser', () => {
  beforeEach(() => {
    findUniqueMock.mockReset()
    verifyPasswordMock.mockReset()
  })

  it('returns null when the user does not exist', async () => {
    findUniqueMock.mockResolvedValue(null)

    await expect(authorizeUser('missing@example.com', 'password')).resolves.toBeNull()
    expect(findUniqueMock).toHaveBeenCalledWith({
      where: { email: 'missing@example.com' },
      include: { shopAssignments: true },
    })
    expect(verifyPasswordMock).not.toHaveBeenCalled()
  })

  it('returns null when the user is disabled', async () => {
    findUniqueMock.mockResolvedValue({
      id: 'user-1',
      email: 'disabled@example.com',
      password: 'hashed-password',
      name: 'Disabled User',
      role: Role.MANAGER,
      status: UserStatus.DISABLED,
      shopAssignments: [{ shopId: 'shop-1' }],
    })

    await expect(authorizeUser('disabled@example.com', 'password')).resolves.toBeNull()
    expect(verifyPasswordMock).not.toHaveBeenCalled()
  })

  it('returns null when the password is incorrect', async () => {
    findUniqueMock.mockResolvedValue({
      id: 'user-1',
      email: 'active@example.com',
      password: 'hashed-password',
      name: 'Active User',
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
      shopAssignments: [{ shopId: 'shop-1' }],
    })
    verifyPasswordMock.mockResolvedValue(false)

    await expect(authorizeUser('active@example.com', 'wrong-password')).resolves.toBeNull()
    expect(verifyPasswordMock).toHaveBeenCalledWith('wrong-password', 'hashed-password')
  })

  it('returns the session payload for a valid user with the correct password', async () => {
    findUniqueMock.mockResolvedValue({
      id: 'user-1',
      email: 'active@example.com',
      password: 'hashed-password',
      name: 'Active User',
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
      shopAssignments: [{ shopId: 'shop-1' }, { shopId: 'shop-2' }],
    })
    verifyPasswordMock.mockResolvedValue(true)

    await expect(authorizeUser('active@example.com', 'correct-password')).resolves.toEqual({
      id: 'user-1',
      email: 'active@example.com',
      name: 'Active User',
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
      assignedShopIds: ['shop-1', 'shop-2'],
    })
    expect(verifyPasswordMock).toHaveBeenCalledWith('correct-password', 'hashed-password')
  })
})
