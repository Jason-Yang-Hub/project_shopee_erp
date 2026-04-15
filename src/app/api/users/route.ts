import { Prisma, Role } from '@prisma/client'
import { getServerSession } from 'next-auth'
import { ZodError } from 'zod'

import { errorResponse, successResponse } from '@/lib/api/response'
import { authOptions } from '@/lib/auth/auth-options'
import { requireRole } from '@/lib/auth/permissions'
import { createUser, listUsers } from '@/lib/users/service'

const allowedRoles = [Role.ADMIN, Role.MANAGER]

function getSession() {
  return getServerSession(authOptions)
}

function isBadRequestError(error: unknown) {
  return (
    error instanceof ZodError ||
    error instanceof SyntaxError ||
    error instanceof Prisma.PrismaClientKnownRequestError
  )
}

export async function GET() {
  try {
    const session = await getSession()

    if (!session?.user) {
      return errorResponse('UNAUTHORIZED', '请先登录', 401)
    }

    requireRole(session.user.role, allowedRoles)

    const users = await listUsers()

    return successResponse(users)
  } catch (error) {
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return errorResponse('FORBIDDEN', '无权限', 403)
    }

    return errorResponse('INTERNAL_SERVER_ERROR', '服务器内部错误', 500)
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession()

    if (!session?.user) {
      return errorResponse('UNAUTHORIZED', '请先登录', 401)
    }

    requireRole(session.user.role, allowedRoles)

    const user = await createUser(await request.json())

    return successResponse(user, 201)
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
