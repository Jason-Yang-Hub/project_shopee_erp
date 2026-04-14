import { beforeEach, describe, expect, it, vi } from 'vitest'

const { queryRawMock, pingMock } = vi.hoisted(() => ({
  queryRawMock: vi.fn(),
  pingMock: vi.fn(),
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    $queryRaw: queryRawMock,
  },
}))

vi.mock('@/lib/redis', () => ({
  redis: {
    ping: pingMock,
  },
}))

import { GET } from '@/app/api/health/route'

describe('GET /api/health', () => {
  beforeEach(() => {
    queryRawMock.mockReset()
    pingMock.mockReset()
  })

  it('returns a healthy service response', async () => {
    queryRawMock.mockResolvedValue([{ '?column?': 1 }])
    pingMock.mockResolvedValue('PONG')

    const response = await GET()
    const body = await response.json()

    expect(body).toEqual({
      success: true,
      data: {
        status: 'ok',
        database: 'up',
        redis: 'up',
      },
      error: null,
    })
  })
})
