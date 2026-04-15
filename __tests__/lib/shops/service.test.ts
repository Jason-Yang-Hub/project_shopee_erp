import {
  Currency,
  Region,
  ShopStatus,
} from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { findManyMock, createMock } = vi.hoisted(() => ({
  findManyMock: vi.fn(),
  createMock: vi.fn(),
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    shop: {
      findMany: findManyMock,
      create: createMock,
    },
  },
}))

import { createShop, listShops } from '@/lib/shops/service'

describe('shop service', () => {
  beforeEach(() => {
    findManyMock.mockReset()
    createMock.mockReset()
  })

  it('listShops queries by createdAt desc and returns safe dto fields', async () => {
    const shops = [
      {
        id: 'shop-2',
        shopId: BigInt('2002'),
        name: 'Beta Shop',
        region: Region.MY,
        currency: Currency.MYR,
        status: ShopStatus.ACTIVE,
        lastSyncAt: new Date('2026-04-14T10:00:00.000Z'),
        tokenExpiresAt: new Date('2026-04-15T10:00:00.000Z'),
      },
      {
        id: 'shop-1',
        shopId: BigInt('1001'),
        name: 'Alpha Shop',
        region: Region.ID,
        currency: Currency.IDR,
        status: ShopStatus.TOKEN_EXPIRED,
        lastSyncAt: null,
        tokenExpiresAt: null,
      },
    ]

    findManyMock.mockResolvedValue(shops)

    await expect(listShops()).resolves.toEqual([
      {
        id: 'shop-2',
        shopId: '2002',
        name: 'Beta Shop',
        region: Region.MY,
        currency: Currency.MYR,
        status: ShopStatus.ACTIVE,
        lastSyncAt: new Date('2026-04-14T10:00:00.000Z'),
        tokenExpiresAt: new Date('2026-04-15T10:00:00.000Z'),
      },
      {
        id: 'shop-1',
        shopId: '1001',
        name: 'Alpha Shop',
        region: Region.ID,
        currency: Currency.IDR,
        status: ShopStatus.TOKEN_EXPIRED,
        lastSyncAt: null,
        tokenExpiresAt: null,
      },
    ])

    expect(findManyMock).toHaveBeenCalledWith({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        shopId: true,
        name: true,
        region: true,
        currency: true,
        status: true,
        lastSyncAt: true,
        tokenExpiresAt: true,
      },
    })
  })

  it('createShop maps ID to IDR and returns serialized dto', async () => {
    createMock.mockResolvedValue({
      id: 'shop-id',
      shopId: BigInt('123456789'),
      name: 'Indonesia Shop',
      region: Region.ID,
      currency: Currency.IDR,
      status: ShopStatus.ACTIVE,
      lastSyncAt: null,
      tokenExpiresAt: null,
    })

    await expect(
      createShop({
        shopId: '123456789',
        name: 'Indonesia Shop',
        region: Region.ID,
      }),
    ).resolves.toEqual({
      id: 'shop-id',
      shopId: '123456789',
      name: 'Indonesia Shop',
      region: Region.ID,
      currency: Currency.IDR,
      status: ShopStatus.ACTIVE,
      lastSyncAt: null,
      tokenExpiresAt: null,
    })

    expect(createMock).toHaveBeenCalledWith({
      data: {
        shopId: BigInt('123456789'),
        name: 'Indonesia Shop',
        region: Region.ID,
        currency: Currency.IDR,
      },
      select: {
        id: true,
        shopId: true,
        name: true,
        region: true,
        currency: true,
        status: true,
        lastSyncAt: true,
        tokenExpiresAt: true,
      },
    })
  })

  it('createShop maps MY to MYR and persists shopId as BigInt', async () => {
    createMock.mockResolvedValue({
      id: 'shop-my',
      shopId: BigInt('987654321'),
      name: 'Malaysia Shop',
      region: Region.MY,
      currency: Currency.MYR,
      status: ShopStatus.ACTIVE,
      lastSyncAt: null,
      tokenExpiresAt: null,
    })

    await expect(
      createShop({
        shopId: '987654321',
        name: 'Malaysia Shop',
        region: Region.MY,
      }),
    ).resolves.toMatchObject({
      id: 'shop-my',
      shopId: '987654321',
      region: Region.MY,
      currency: Currency.MYR,
    })

    expect(createMock).toHaveBeenCalledWith({
      data: {
        shopId: BigInt('987654321'),
        name: 'Malaysia Shop',
        region: Region.MY,
        currency: Currency.MYR,
      },
      select: {
        id: true,
        shopId: true,
        name: true,
        region: true,
        currency: true,
        status: true,
        lastSyncAt: true,
        tokenExpiresAt: true,
      },
    })
  })
})
