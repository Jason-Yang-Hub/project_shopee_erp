import { Prisma, Role } from '@prisma/client'
import { getServerSession } from 'next-auth'
import { z, ZodError } from 'zod'

import { errorResponse, successResponse } from '@/lib/api/response'
import { authOptions } from '@/lib/auth/auth-options'
import { requireRole } from '@/lib/auth/permissions'
import { assignUserShops } from '@/lib/users/service'

const allowedRoles = [Role.ADMIN, Role.MANAGER]

const bodySchema = z.object({
  shopIds: z.array(z.string().trim().min(1)),
})

function isBadRequestError(error: unknown) {
  return (
    error instanceof ZodError ||
    error instanceof SyntaxError ||
    error instanceof Prisma.PrismaClientKnownRequestError
  )
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return errorResponse('UNAUTHORIZED', '请先登录', 401)
    }

    requireRole(session.user.role, allowedRoles)

    const body = bodySchema.parse(await request.json())
    const { id } = await context.params

    await assignUserShops(id, body.shopIds)

    return successResponse({
      id,
      shopIds: body.shopIds,
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return errorResponse('FORBIDDEN', '无权限', 403)
    }

    if (isBadRequestError(error)) {
      return errorResponse('BAD_REQUEST', '请求参数不合法', 400)
    }

    return errorResponse('INTERNAL_SERVER_ERROR', '服务器内部错误', 500)
  }
}
