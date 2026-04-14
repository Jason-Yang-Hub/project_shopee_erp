import { prisma } from '@/lib/prisma'
import { redis } from '@/lib/redis'
import { errorResponse, successResponse } from '@/lib/api/response'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`
    await redis.ping()

    return successResponse({
      status: 'ok',
      database: 'up',
      redis: 'up',
    })
  } catch {
    return errorResponse('SERVICE_UNAVAILABLE', '依赖服务不可用', 503)
  }
}
