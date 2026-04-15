import { Currency, Region, type Prisma } from '@prisma/client'
import { z } from 'zod'

import { prisma } from '@/lib/prisma'

const shopSelect = {
  id: true,
  shopId: true,
  name: true,
  region: true,
  currency: true,
  status: true,
  lastSyncAt: true,
  tokenExpiresAt: true,
} satisfies Prisma.ShopSelect

const createShopSchema = z.object({
  shopId: z.string().trim().regex(/^\d+$/),
  name: z.string().trim().min(1),
  region: z.enum(Region),
})

const currencyByRegion: Record<Region, Currency> = {
  ID: Currency.IDR,
  MY: Currency.MYR,
}

type ShopRecord = {
  id: string
  shopId: bigint
  name: string
  region: Region
  currency: Currency
  status: Prisma.ShopGetPayload<{ select: typeof shopSelect }>['status']
  lastSyncAt: Date | null
  tokenExpiresAt: Date | null
}

export type ShopDto = {
  id: string
  shopId: string
  name: string
  region: Region
  currency: Currency
  status: ShopRecord['status']
  lastSyncAt: Date | null
  tokenExpiresAt: Date | null
}

function serializeShop(shop: ShopRecord): ShopDto {
  return {
    id: shop.id,
    shopId: shop.shopId.toString(),
    name: shop.name,
    region: shop.region,
    currency: shop.currency,
    status: shop.status,
    lastSyncAt: shop.lastSyncAt,
    tokenExpiresAt: shop.tokenExpiresAt,
  }
}

export async function listShops() {
  const shops = await prisma.shop.findMany({
    orderBy: { createdAt: 'desc' },
    select: shopSelect,
  })

  return shops.map(serializeShop)
}

export async function createShop(input: z.input<typeof createShopSchema>) {
  const data = createShopSchema.parse(input)
  const shop = await prisma.shop.create({
    data: {
      shopId: BigInt(data.shopId),
      name: data.name,
      region: data.region,
      currency: currencyByRegion[data.region],
    },
    select: shopSelect,
  })

  return serializeShop(shop)
}
