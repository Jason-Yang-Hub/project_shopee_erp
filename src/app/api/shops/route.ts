import { Prisma, Role } from '@prisma/client'
import { getServerSession } from 'next-auth'
import { ZodError } from 'zod'

import { errorResponse, successResponse } from '@/lib/api/response'
import { authOptions } from '@/lib/auth/auth-options'
import { requireRole } from '@/lib/auth/permissions'
import { prisma } from '@/lib/prisma'
import { createShop, listShops } from '@/lib/shops/service'

function isBadRequestError(error: unknown) {
  return (
    error instanceof ZodError ||
    error instanceof SyntaxError ||
    error instanceof Prisma.PrismaClientKnownRequestError
  )
}

function isForbiddenError(error: unknown) {
  return error instanceof Error && error.message === 'FORBIDDEN'
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return errorResponse('UNAUTHORIZED', '请先登录', 401)
    }

    const shops = await listShops()

    if (session.user.role === Role.OPERATOR) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          shopAssignments: {
            select: {
              shopId: true,
            },
          },
        },
      })

      if (!user) {
        return successResponse([])
      }

      const assignedShopIds = user.shopAssignments.map((assignment) => assignment.shopId)

      return successResponse(
        shops.filter((shop) => assignedShopIds.includes(shop.id)),
      )
    }

    requireRole(session.user.role, [Role.ADMIN, Role.MANAGER])

    return successResponse(shops)
  } catch (error) {
    if (isForbiddenError(error)) {
      return errorResponse('FORBIDDEN', '无权限', 403)
    }

    if (isBadRequestError(error)) {
      return errorResponse('BAD_REQUEST', '请求参数不合法', 400)
    }

    return errorResponse('INTERNAL_SERVER_ERROR', '服务器内部错误', 500)
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return errorResponse('UNAUTHORIZED', '请先登录', 401)
    }

    requireRole(session.user.role, [Role.ADMIN])

    const shop = await createShop(await request.json())

    return successResponse(shop, 201)
  } catch (error) {
    if (isForbiddenError(error)) {
      return errorResponse('FORBIDDEN', '无权限', 403)
    }

    if (isBadRequestError(error)) {
      return errorResponse('BAD_REQUEST', '请求参数不合法', 400)
    }

    return errorResponse('INTERNAL_SERVER_ERROR', '服务器内部错误', 500)
  }
}
