import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'

import { Header } from '@/components/layout/header'
import { Sidebar } from '@/components/layout/sidebar'
import { authOptions } from '@/lib/auth/auth-options'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect('/login')
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      <Sidebar />
      <div className="flex min-h-screen flex-1 flex-col">
        <Header userName={session.user.name ?? session.user.email ?? '未知用户'} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  )
}
