import { describe, expect, it } from 'vitest'

import { hashPassword, verifyPassword } from '@/lib/auth/hash'

describe('hashPassword', () => {
  it('returns a bcrypt hash different from the input', async () => {
    const password = 'admin123456'

    const hash = await hashPassword(password)

    expect(hash).not.toBe(password)
    expect(hash).toMatch(/^\$2[aby]\$/)
  })
})

describe('verifyPassword', () => {
  it('returns true for the correct password', async () => {
    const password = 'admin123456'
    const hash = await hashPassword(password)

    await expect(verifyPassword(password, hash)).resolves.toBe(true)
  })

  it('returns false for the wrong password', async () => {
    const hash = await hashPassword('admin123456')

    await expect(verifyPassword('wrong-password', hash)).resolves.toBe(false)
  })
})
