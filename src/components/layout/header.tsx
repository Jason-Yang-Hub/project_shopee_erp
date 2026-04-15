'use client'

import { useState } from 'react'
import { signOut } from 'next-auth/react'

type HeaderProps = {
  userName: string
}

export function Header({ userName }: HeaderProps) {
  const [isPending, setIsPending] = useState(false)

  async function handleSignOut() {
    setIsPending(true)

    try {
      await signOut({
        callbackUrl: '/login',
        redirect: true,
      })
    } finally {
      setIsPending(false)
    }
  }

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
      <div>
        <p className="text-sm text-slate-500">当前用户</p>
        <p className="text-base font-medium text-slate-900">{userName}</p>
      </div>

      <button
        type="button"
        onClick={handleSignOut}
        disabled={isPending}
        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? '退出中...' : '退出登录'}
      </button>
    </header>
  )
}
