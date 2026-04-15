import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import type { JWT } from 'next-auth/jwt'

import { authorizeUser } from '@/lib/auth/authorize-user'

function getSessionUserFields(token: JWT): {
  id: string
  role: NonNullable<JWT['role']>
  status: NonNullable<JWT['status']>
  assignedShopIds: string[]
} {
  if (
    typeof token.id !== 'string' ||
    token.role === undefined ||
    token.status === undefined ||
    !Array.isArray(token.assignedShopIds)
  ) {
    throw new Error('Invalid auth token payload')
  }

  return {
    id: token.id,
    role: token.role,
    status: token.status,
    assignedShopIds: token.assignedShopIds,
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim()
        const password = credentials?.password

        if (!email || !password) {
          return null
        }

        return authorizeUser(email, password)
      },
    }),
  ],
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/login',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = user.role
        token.status = user.status
        token.assignedShopIds = user.assignedShopIds
      }

      return token
    },
    async session({ session, token }) {
      if (session.user) {
        const userFields = getSessionUserFields(token)

        session.user.id = userFields.id
        session.user.role = userFields.role
        session.user.status = userFields.status
        session.user.assignedShopIds = userFields.assignedShopIds
      }

      return session
    },
  },
}
