import { Role, UserStatus } from '@prisma/client'
import { describe, expect, it } from 'vitest'

import { authOptions } from '@/lib/auth/auth-options'

describe('authOptions callbacks', () => {
  it('writes custom user fields into the jwt token', async () => {
    const jwt = authOptions.callbacks?.jwt

    expect(jwt).toBeDefined()

    const token = await jwt!({
      token: { email: 'active@example.com' },
      user: {
        id: 'user-1',
        email: 'active@example.com',
        name: 'Active User',
        role: Role.ADMIN,
        status: UserStatus.ACTIVE,
        assignedShopIds: ['shop-1', 'shop-2'],
      },
      account: null,
      profile: undefined,
      trigger: 'signIn',
      isNewUser: false,
      session: undefined,
    })

    expect(token).toMatchObject({
      id: 'user-1',
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
      assignedShopIds: ['shop-1', 'shop-2'],
    })
  })

  it('syncs custom token fields into session.user when all fields are present', async () => {
    const sessionCallback = authOptions.callbacks?.session

    expect(sessionCallback).toBeDefined()

    const session = await sessionCallback!({
      session: {
        user: {
          name: 'Active User',
          email: 'active@example.com',
          image: null,
        },
        expires: '2099-01-01T00:00:00.000Z',
      },
      token: {
        id: 'user-1',
        role: Role.MANAGER,
        status: UserStatus.ACTIVE,
        assignedShopIds: ['shop-9'],
      },
      user: undefined,
      newSession: undefined,
      trigger: 'update',
    })

    expect(session.user).toMatchObject({
      id: 'user-1',
      role: Role.MANAGER,
      status: UserStatus.ACTIVE,
      assignedShopIds: ['shop-9'],
    })
  })

  it('throws a clear error when the token is missing required custom fields', async () => {
    const sessionCallback = authOptions.callbacks?.session

    expect(sessionCallback).toBeDefined()

    await expect(
      sessionCallback!({
        session: {
          user: {
            name: 'Active User',
            email: 'active@example.com',
            image: null,
          },
          expires: '2099-01-01T00:00:00.000Z',
        },
        token: {
          role: Role.MANAGER,
          status: UserStatus.ACTIVE,
          assignedShopIds: ['shop-9'],
        },
        user: undefined,
        newSession: undefined,
        trigger: 'update',
      }),
    ).rejects.toThrow('Invalid auth token payload')
  })
})
