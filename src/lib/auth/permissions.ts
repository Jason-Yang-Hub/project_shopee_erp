import { Role } from '@prisma/client'

export function hasRole(role: Role, allowedRoles: Role[]) {
  return allowedRoles.includes(role)
}

export function requireRole(role: Role, allowedRoles: Role[]) {
  if (!hasRole(role, allowedRoles)) {
    throw new Error('FORBIDDEN')
  }
}

export function canAccessShop(role: Role, shopId: string, assignedShopIds: string[]) {
  if (role === Role.ADMIN || role === Role.MANAGER) {
    return true
  }

  return assignedShopIds.includes(shopId)
}
