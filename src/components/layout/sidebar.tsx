import Link from 'next/link'
import { getServerSession } from 'next-auth'

import { authOptions } from '@/lib/auth/auth-options'

import { navItems } from './nav-items'

export async function Sidebar() {
  const session = await getServerSession(authOptions)
  const role = session?.user.role
  const visibleItems = role
    ? navItems.filter((item) => item.roles.includes(role))
    : []

  return (
    <aside className="flex min-h-screen w-64 flex-col border-r border-slate-200 bg-slate-900 px-4 py-6 text-slate-100">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Shopee ERP</p>
        <h1 className="mt-2 text-xl font-semibold">后台管理</h1>
      </div>

      <nav className="flex flex-1 flex-col gap-2">
        {visibleItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-lg px-3 py-2 text-sm text-slate-200 transition hover:bg-slate-800 hover:text-white"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  )
}
