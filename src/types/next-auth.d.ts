import type { Role, UserStatus } from '@prisma/client'
import type { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: DefaultSession['user'] & {
      id: string
      role: Role
      status: UserStatus
      assignedShopIds: string[]
    }
  }

  interface User {
    id: string
    role: Role
    status: UserStatus
    assignedShopIds: string[]
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string
    role?: Role
    status?: UserStatus
    assignedShopIds?: string[]
  }
}
