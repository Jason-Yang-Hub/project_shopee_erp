import { describe, expect, it } from 'vitest'

import { errorResponse, successResponse } from '@/lib/api/response'

describe('successResponse', () => {
  it('returns a wrapped success payload', async () => {
    const response = successResponse({ ok: true })
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body).toEqual({
      success: true,
      data: { ok: true },
      error: null,
    })
  })
})

describe('errorResponse', () => {
  it('returns a wrapped error payload', async () => {
    const response = errorResponse('FORBIDDEN', '无权限', 403)
    const body = await response.json()

    expect(response.status).toBe(403)
    expect(body).toEqual({
      success: false,
      data: null,
      error: {
        code: 'FORBIDDEN',
        message: '无权限',
      },
    })
  })
})
