import { Role } from '@prisma/client'
import { describe, expect, it } from 'vitest'

import { canAccessShop, hasRole, requireRole } from '@/lib/auth/permissions'

describe('hasRole', () => {
  it('returns true for allowed roles and false for disallowed roles', () => {
    expect(hasRole(Role.ADMIN, [Role.ADMIN, Role.MANAGER])).toBe(true)
    expect(hasRole(Role.OPERATOR, [Role.ADMIN, Role.MANAGER])).toBe(false)
  })
})

describe('canAccessShop', () => {
  it('allows ADMIN and MANAGER for any shop and OPERATOR only for assigned shops', () => {
    expect(canAccessShop(Role.ADMIN, 'shop-1', [])).toBe(true)
    expect(canAccessShop(Role.MANAGER, 'shop-1', [])).toBe(true)
    expect(canAccessShop(Role.OPERATOR, 'shop-1', ['shop-1', 'shop-2'])).toBe(true)
    expect(canAccessShop(Role.OPERATOR, 'shop-3', ['shop-1', 'shop-2'])).toBe(false)
  })
})

describe('requireRole', () => {
  it('throws FORBIDDEN when the role is not allowed', () => {
    expect(() => requireRole(Role.OPERATOR, [Role.ADMIN])).toThrow('FORBIDDEN')
  })
})
