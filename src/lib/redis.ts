import Redis from 'ioredis'

const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379'

const globalForRedis = globalThis as typeof globalThis & {
  redis?: Redis
}

export const redis =
  globalForRedis.redis ??
  new Redis(redisUrl, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    connectTimeout: 1000,
  })

if (process.env.NODE_ENV !== 'production') {
  globalForRedis.redis = redis
}
