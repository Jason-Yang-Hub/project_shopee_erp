import { NextResponse } from 'next/server'

type ErrorPayload = {
  code: string
  message: string
}

type SuccessPayload<T> = {
  success: true
  data: T
  error: null
}

type FailurePayload = {
  success: false
  data: null
  error: ErrorPayload
}

export function successResponse<T>(data: T, status = 200) {
  return NextResponse.json<SuccessPayload<T>>(
    {
      success: true,
      data,
      error: null,
    },
    { status },
  )
}

export function errorResponse(code: string, message: string, status = 400) {
  return NextResponse.json<FailurePayload>(
    {
      success: false,
      data: null,
      error: {
        code,
        message,
      },
    },
    { status },
  )
}
