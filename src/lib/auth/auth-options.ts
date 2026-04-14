import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import type { JWT } from 'next-auth/jwt'

import { authorizeUser } from '@/lib/auth/authorize-user'

function hasSessionUserFields(
  token: JWT,
): token is JWT & {
  id: string
  role: NonNullable<JWT['role']>
  status: NonNullable<JWT['status']>
  assignedShopIds: string[]
} {
  return (
    typeof token.id === 'string' &&
    token.role !== undefined &&
    token.status !== undefined &&
    Array.isArray(token.assignedShopIds)
  )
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
      if (session.user && hasSessionUserFields(token)) {
        session.user.id = token.id
        session.user.role = token.role
        session.user.status = token.status
        session.user.assignedShopIds = token.assignedShopIds
      }

      return session
    },
  },
}
