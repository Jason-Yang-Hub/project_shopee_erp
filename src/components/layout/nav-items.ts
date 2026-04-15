import { Role } from '@prisma/client'

export type NavItem = {
  href: string
  label: string
  roles: Role[]
}

export const navItems: NavItem[] = [
  {
    href: '/',
    label: '数据总览',
    roles: [Role.ADMIN, Role.MANAGER, Role.OPERATOR],
  },
  {
    href: '/settings/team',
    label: '团队管理',
    roles: [Role.ADMIN, Role.MANAGER],
  },
  {
    href: '/settings/shops',
    label: '店铺管理',
    roles: [Role.ADMIN],
  },
]
