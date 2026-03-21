# Plan 1: 基础设施 + 认证权限

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 搭建 Shopee ERP 项目基础架构，包含数据库、认证系统、权限管理和基础 UI 布局，使后续功能模块可以在此基础上快速开发。

**Architecture:** Next.js 14 App Router 全栈应用，Prisma ORM 连接 PostgreSQL，NextAuth.js 处理邮箱/密码认证，中间件层实现三级角色权限校验（ADMIN/MANAGER/OPERATOR）。前端使用 TailwindCSS + shadcn/ui 组件库，侧边栏布局。

**Tech Stack:** Next.js 14, TypeScript, PostgreSQL, Prisma, NextAuth.js, TailwindCSS, shadcn/ui, bcryptjs, Redis (ioredis)

**Spec:** `docs/superpowers/specs/2026-03-21-shopee-erp-design.md`

**Related Plans:**
- Plan 2: 数据同步 + 数据看板
- Plan 3: 价格监督 + AI 素材分析
- Plan 4: 通知系统 + 部署上线

---

## File Structure

```
shopee-erp/
├── .env                              # 环境变量（DB URL, NextAuth secret 等）
├── .env.example                      # 环境变量示例
├── package.json
├── tsconfig.json
├── next.config.ts
├── tailwind.config.ts
├── postcss.config.mjs
├── prisma/
│   ├── schema.prisma                 # 数据模型定义（Plan 1 范围：User, Shop, UserShopAssignment）
│   └── seed.ts                       # 种子数据：默认 ADMIN 账号
├── src/
│   ├── app/
│   │   ├── layout.tsx                # 根布局
│   │   ├── globals.css               # 全局样式
│   │   ├── (auth)/
│   │   │   ├── layout.tsx            # 认证页面布局（居中卡片）
│   │   │   └── login/
│   │   │       └── page.tsx          # 登录页
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx            # 仪表盘布局（侧边栏 + 顶栏）
│   │   │   ├── page.tsx              # 首页（Plan 1 先放占位）
│   │   │   └── settings/
│   │   │       ├── team/
│   │   │       │   └── page.tsx      # 团队管理页
│   │   │       └── shops/
│   │   │           └── page.tsx      # 店铺管理页（基础 CRUD）
│   │   └── api/
│   │       ├── auth/
│   │       │   └── [...nextauth]/
│   │       │       └── route.ts      # NextAuth 路由处理
│   │       ├── users/
│   │       │   ├── route.ts          # GET（列表）/ POST（创建）
│   │       │   └── [id]/
│   │       │       ├── route.ts      # GET / PUT / DELETE
│   │       │       └── shops/
│   │       │           └── route.ts  # PUT（分配店铺）
│   │       ├── shops/
│   │       │   ├── route.ts          # GET（列表）/ POST（创建）
│   │       │   └── [id]/
│   │       │       └── route.ts      # GET / PUT / DELETE
│   │       └── health/
│   │           └── route.ts          # 健康检查
│   ├── components/
│   │   ├── ui/                       # shadcn/ui 组件（按需安装）
│   │   ├── providers/
│   │   │   └── session-provider.tsx  # NextAuth SessionProvider 包装
│   │   ├── layout/
│   │   │   ├── sidebar.tsx           # 侧边栏导航
│   │   │   ├── header.tsx            # 顶栏（用户信息、通知铃铛占位）
│   │   │   └── nav-items.ts          # 导航菜单配置
│   │   └── data-table/
│   │       └── data-table.tsx        # 通用数据表格组件
│   ├── lib/
│   │   ├── prisma.ts                 # Prisma 客户端单例
│   │   ├── redis.ts                  # Redis 客户端
│   │   ├── auth/
│   │   │   ├── auth-options.ts       # NextAuth 配置
│   │   │   ├── hash.ts              # 密码哈希/验证
│   │   │   └── permissions.ts        # 权限检查工具函数
│   │   └── api/
│   │       ├── response.ts           # 统一 API 响应格式
│   │       └── middleware.ts          # API 中间件（认证、权限、分页）
│   └── types/
│       ├── next-auth.d.ts            # NextAuth 类型扩展
│       └── api.ts                    # API 通用类型
├── __tests__/
│   ├── lib/
│   │   ├── auth/
│   │   │   ├── hash.test.ts          # 密码哈希测试
│   │   │   └── permissions.test.ts   # 权限检查测试
│   │   └── api/
│   │       ├── response.test.ts      # API 响应格式测试
│   │       └── middleware.test.ts     # 中间件测试
│   └── api/
│       ├── health.test.ts            # 健康检查测试
│       ├── users.test.ts             # 用户 API 测试
│       └── shops.test.ts             # 店铺 API 测试
└── docker-compose.dev.yml            # 开发环境 PostgreSQL + Redis
```

---

## Task 1: 项目初始化 + 开发环境

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `.env`, `.env.example`, `.gitignore`, `docker-compose.dev.yml`

- [ ] **Step 1: 创建 Next.js 项目**

```bash
cd H:/AiProject/test3
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
```

选择默认配置。此命令在当前目录创建 Next.js 14 项目。创建后在 `package.json` 中将 `next` 版本固定为 `"^14.0.0"`。

- [ ] **Step 2: 安装核心依赖**

```bash
npm install prisma @prisma/client next-auth@4 bcryptjs ioredis zod lucide-react
npm install -D @types/bcryptjs vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom
```

- [ ] **Step 3: 创建 docker-compose.dev.yml**

```yaml
# docker-compose.dev.yml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: shopee_erp
      POSTGRES_PASSWORD: shopee_erp_dev
      POSTGRES_DB: shopee_erp
    ports:
      - '5432:5432'
    volumes:
      - pgdata:/var/lib/postgresql/data
  redis:
    image: redis:7-alpine
    ports:
      - '6379:6379'
    volumes:
      - redisdata:/data
volumes:
  pgdata:
  redisdata:
```

- [ ] **Step 4: 创建环境变量文件**

```bash
# .env
DATABASE_URL="postgresql://shopee_erp:shopee_erp_dev@localhost:5432/shopee_erp"
NEXTAUTH_SECRET="dev-secret-change-in-production-min-32-chars!!"
NEXTAUTH_URL="http://localhost:3000"
REDIS_URL="redis://localhost:6379"
```

```bash
# .env.example
DATABASE_URL="postgresql://user:password@localhost:5432/shopee_erp"
NEXTAUTH_SECRET="generate-a-secure-random-string"
NEXTAUTH_URL="http://localhost:3000"
REDIS_URL="redis://localhost:6379"
```

- [ ] **Step 5: 配置 Vitest**

创建 `vitest.config.ts`：

```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: [],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
```

在 `package.json` 中添加 test 脚本：

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 6: 启动开发环境数据库**

```bash
docker compose -f docker-compose.dev.yml up -d
```

验证数据库连通性：

```bash
docker compose -f docker-compose.dev.yml ps
```

Expected: postgres 和 redis 容器状态为 running。

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: initialize Next.js 14 project with dev dependencies"
```

---

## Task 2: Prisma Schema + 数据库迁移

**Files:**
- Create: `prisma/schema.prisma`, `prisma/seed.ts`
- Create: `src/lib/prisma.ts`

- [ ] **Step 1: 初始化 Prisma**

```bash
npx prisma init
```

- [ ] **Step 2: 编写 schema.prisma（Plan 1 范围的模型）**

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  ADMIN
  MANAGER
  OPERATOR
}

enum UserStatus {
  ACTIVE
  DISABLED
}

enum Region {
  ID
  MY
}

enum Currency {
  IDR
  MYR
}

enum ShopStatus {
  ACTIVE
  TOKEN_EXPIRED
  DISABLED
}

model User {
  id          String     @id @default(cuid())
  email       String     @unique
  password    String
  name        String
  role        Role       @default(OPERATOR)
  permissions Json       @default("{}") // Reserved for future fine-grained permissions beyond role-based access
  status      UserStatus @default(ACTIVE)
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  shopAssignments UserShopAssignment[]

  @@map("users")
}

model Shop {
  id             String     @id @default(cuid())
  shopId         BigInt     @unique
  name           String
  region         Region
  currency       Currency
  accessToken    String     @default("")
  refreshToken   String     @default("")
  tokenExpiresAt DateTime?
  lastSyncAt     DateTime?
  status         ShopStatus @default(ACTIVE)
  createdAt      DateTime   @default(now())
  updatedAt      DateTime   @updatedAt

  userAssignments UserShopAssignment[]

  @@map("shops")
}

model UserShopAssignment {
  id        String   @id @default(cuid())
  userId    String
  shopId    String
  createdAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  shop Shop @relation(fields: [shopId], references: [id], onDelete: Cascade)

  @@unique([userId, shopId])
  @@map("user_shop_assignments")
}
```

- [ ] **Step 3: 运行数据库迁移**

```bash
npx prisma migrate dev --name init-users-shops
```

Expected: Migration 成功创建，生成 SQL 文件。

- [ ] **Step 4: 创建 Prisma 客户端单例**

```typescript
// src/lib/prisma.ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

- [ ] **Step 5: 创建种子脚本**

```typescript
// prisma/seed.ts
import { PrismaClient, Role, UserStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const hashedPassword = await bcrypt.hash('admin123456', 12)

  await prisma.user.upsert({
    where: { email: 'admin@shopee-erp.com' },
    update: {},
    create: {
      email: 'admin@shopee-erp.com',
      password: hashedPassword,
      name: 'Admin',
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
    },
  })

  console.log('Seed completed: default admin user created')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
```

在 `package.json` 中添加：

```json
{
  "prisma": {
    "seed": "npx tsx prisma/seed.ts"
  }
}
```

安装 tsx：

```bash
npm install -D tsx
```

- [ ] **Step 6: 运行种子**

```bash
npx prisma db seed
```

Expected: "Seed completed: default admin user created"

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add Prisma schema with User, Shop, UserShopAssignment models"
```

---

## Task 3: 密码哈希工具 (TDD)

**Files:**
- Create: `src/lib/auth/hash.ts`
- Create: `__tests__/lib/auth/hash.test.ts`

- [ ] **Step 1: 编写失败测试**

```typescript
// __tests__/lib/auth/hash.test.ts
import { describe, it, expect } from 'vitest'
import { hashPassword, verifyPassword } from '@/lib/auth/hash'

describe('hashPassword', () => {
  it('returns a bcrypt hash different from the input', async () => {
    const hash = await hashPassword('mypassword')
    expect(hash).not.toBe('mypassword')
    expect(hash).toMatch(/^\$2[aby]?\$/)
  })
})

describe('verifyPassword', () => {
  it('returns true for matching password', async () => {
    const hash = await hashPassword('mypassword')
    const result = await verifyPassword('mypassword', hash)
    expect(result).toBe(true)
  })

  it('returns false for wrong password', async () => {
    const hash = await hashPassword('mypassword')
    const result = await verifyPassword('wrongpassword', hash)
    expect(result).toBe(false)
  })
})
```

- [ ] **Step 2: 运行测试验证失败**

```bash
npx vitest run __tests__/lib/auth/hash.test.ts
```

Expected: FAIL — module not found

- [ ] **Step 3: 编写实现**

```typescript
// src/lib/auth/hash.ts
import bcrypt from 'bcryptjs'

const SALT_ROUNDS = 12

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS)
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash)
}
```

- [ ] **Step 4: 运行测试验证通过**

```bash
npx vitest run __tests__/lib/auth/hash.test.ts
```

Expected: 3 tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/auth/hash.ts __tests__/lib/auth/hash.test.ts
git commit -m "feat: add password hashing utilities with tests"
```

---

## Task 4: API 响应格式工具 (TDD)

**Files:**
- Create: `src/lib/api/response.ts`
- Create: `src/types/api.ts`
- Create: `__tests__/lib/api/response.test.ts`

- [ ] **Step 1: 创建 API 类型定义**

```typescript
// src/types/api.ts
export interface ApiResponse<T = unknown> {
  success: boolean
  data: T | null
  pagination?: {
    page: number
    pageSize: number
    total: number
  }
  error: {
    code: string
    message: string
  } | null
}

export interface PaginationParams {
  page: number
  pageSize: number
}
```

- [ ] **Step 2: 编写失败测试**

```typescript
// __tests__/lib/api/response.test.ts
import { describe, it, expect } from 'vitest'
import { successResponse, errorResponse, paginatedResponse } from '@/lib/api/response'

describe('successResponse', () => {
  it('returns success JSON response with data', async () => {
    const res = successResponse({ id: '1', name: 'test' })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(body.data).toEqual({ id: '1', name: 'test' })
    expect(body.error).toBeNull()
  })
})

describe('errorResponse', () => {
  it('returns error JSON response with code and message', async () => {
    const res = errorResponse('NOT_FOUND', 'Resource not found', 404)
    expect(res.status).toBe(404)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.data).toBeNull()
    expect(body.error).toEqual({ code: 'NOT_FOUND', message: 'Resource not found' })
  })
})

describe('paginatedResponse', () => {
  it('returns paginated JSON response', async () => {
    const res = paginatedResponse([{ id: '1' }], { page: 1, pageSize: 20, total: 1 })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(body.data).toEqual([{ id: '1' }])
    expect(body.pagination).toEqual({ page: 1, pageSize: 20, total: 1 })
  })
})
```

- [ ] **Step 3: 运行测试验证失败**

```bash
npx vitest run __tests__/lib/api/response.test.ts
```

Expected: FAIL — module not found

- [ ] **Step 4: 编写实现**

```typescript
// src/lib/api/response.ts
import { NextResponse } from 'next/server'

export function successResponse<T>(data: T, status = 200) {
  return NextResponse.json(
    { success: true, data, error: null },
    { status }
  )
}

export function errorResponse(code: string, message: string, status = 400) {
  return NextResponse.json(
    { success: false, data: null, error: { code, message } },
    { status }
  )
}

export function paginatedResponse<T>(
  data: T[],
  pagination: { page: number; pageSize: number; total: number }
) {
  return NextResponse.json(
    { success: true, data, pagination, error: null },
    { status: 200 }
  )
}
```

- [ ] **Step 5: 运行测试验证通过**

```bash
npx vitest run __tests__/lib/api/response.test.ts
```

Expected: 3 tests PASS

- [ ] **Step 6: Commit**

```bash
git add src/lib/api/response.ts src/types/api.ts __tests__/lib/api/response.test.ts
git commit -m "feat: add API response helpers with tests"
```

---

## Task 5: 权限检查工具 (TDD)

**Files:**
- Create: `src/lib/auth/permissions.ts`
- Create: `__tests__/lib/auth/permissions.test.ts`

- [ ] **Step 1: 编写失败测试**

```typescript
// __tests__/lib/auth/permissions.test.ts
import { describe, it, expect } from 'vitest'
import { canAccessShop, hasRole, requireRole } from '@/lib/auth/permissions'
import { Role } from '@prisma/client'

describe('hasRole', () => {
  it('returns true when user has the required role', () => {
    expect(hasRole(Role.ADMIN, [Role.ADMIN, Role.MANAGER])).toBe(true)
  })

  it('returns false when user lacks the required role', () => {
    expect(hasRole(Role.OPERATOR, [Role.ADMIN])).toBe(false)
  })
})

describe('canAccessShop', () => {
  it('ADMIN can access any shop', () => {
    expect(canAccessShop(Role.ADMIN, 'shop-1', [])).toBe(true)
  })

  it('MANAGER can access any shop', () => {
    expect(canAccessShop(Role.MANAGER, 'shop-1', [])).toBe(true)
  })

  it('OPERATOR can access assigned shop', () => {
    expect(canAccessShop(Role.OPERATOR, 'shop-1', ['shop-1', 'shop-2'])).toBe(true)
  })

  it('OPERATOR cannot access unassigned shop', () => {
    expect(canAccessShop(Role.OPERATOR, 'shop-3', ['shop-1', 'shop-2'])).toBe(false)
  })
})

describe('requireRole', () => {
  it('throws for insufficient role', () => {
    expect(() => requireRole(Role.OPERATOR, [Role.ADMIN])).toThrow('FORBIDDEN')
  })

  it('does not throw for sufficient role', () => {
    expect(() => requireRole(Role.ADMIN, [Role.ADMIN])).not.toThrow()
  })
})
```

- [ ] **Step 2: 运行测试验证失败**

```bash
npx vitest run __tests__/lib/auth/permissions.test.ts
```

Expected: FAIL — module not found

- [ ] **Step 3: 编写实现**

```typescript
// src/lib/auth/permissions.ts
import { Role } from '@prisma/client'

export function hasRole(userRole: Role, allowedRoles: Role[]): boolean {
  return allowedRoles.includes(userRole)
}

export function canAccessShop(
  userRole: Role,
  shopId: string,
  assignedShopIds: string[]
): boolean {
  if (userRole === Role.ADMIN || userRole === Role.MANAGER) {
    return true
  }
  return assignedShopIds.includes(shopId)
}

export function requireRole(userRole: Role, allowedRoles: Role[]): void {
  if (!hasRole(userRole, allowedRoles)) {
    throw new Error('FORBIDDEN')
  }
}
```

- [ ] **Step 4: 运行测试验证通过**

```bash
npx vitest run __tests__/lib/auth/permissions.test.ts
```

Expected: 6 tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/auth/permissions.ts __tests__/lib/auth/permissions.test.ts
git commit -m "feat: add role-based permission utilities with tests"
```

---

## Task 6: NextAuth.js 配置 + 登录 API

**Files:**
- Create: `src/lib/auth/auth-options.ts`
- Create: `src/app/api/auth/[...nextauth]/route.ts`
- Create: `src/types/next-auth.d.ts`

- [ ] **Step 1: 创建 NextAuth 类型扩展**

```typescript
// src/types/next-auth.d.ts
import { Role, UserStatus } from '@prisma/client'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      email: string
      name: string
      role: Role
      status: UserStatus
      assignedShopIds: string[]
    }
  }

  interface User {
    id: string
    email: string
    name: string
    role: Role
    status: UserStatus
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    role: Role
    status: UserStatus
    assignedShopIds: string[]
  }
}
```

- [ ] **Step 2: 创建 NextAuth 配置**

```typescript
// src/lib/auth/auth-options.ts
import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { prisma } from '@/lib/prisma'
import { verifyPassword } from '@/lib/auth/hash'
import { UserStatus } from '@prisma/client'

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        })

        if (!user || user.status !== UserStatus.ACTIVE) {
          return null
        }

        const isValid = await verifyPassword(credentials.password, user.password)
        if (!isValid) {
          return null
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          status: user.status,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = user.role
        token.status = user.status

        // Only fetch shop assignments on sign-in, not on every request
        const assignments = await prisma.userShopAssignment.findMany({
          where: { userId: user.id },
          select: { shopId: true },
        })
        token.assignedShopIds = assignments.map((a) => a.shopId)
      }

      return token
    },
    async session({ session, token }) {
      session.user.id = token.id
      session.user.role = token.role
      session.user.status = token.status
      session.user.assignedShopIds = token.assignedShopIds
      return session
    },
  },
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
  },
}
```

- [ ] **Step 3: 创建 NextAuth 路由处理器**

```typescript
// src/app/api/auth/[...nextauth]/route.ts
import NextAuth from 'next-auth'
import { authOptions } from '@/lib/auth/auth-options'

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }
```

- [ ] **Step 4: 验证 NextAuth 路由正常**

```bash
npm run dev
```

访问 `http://localhost:3000/api/auth/providers`，确认返回 JSON 包含 credentials provider。

- [ ] **Step 5: Commit**

```bash
git add src/lib/auth/auth-options.ts src/app/api/auth src/types/next-auth.d.ts
git commit -m "feat: configure NextAuth.js with credentials provider"
```

---

## Task 7: API 中间件（认证 + 权限 + 分页）

**Files:**
- Create: `src/lib/api/middleware.ts`
- Create: `__tests__/lib/api/middleware.test.ts`

- [ ] **Step 1: 编写失败测试**

```typescript
// __tests__/lib/api/middleware.test.ts
import { describe, it, expect } from 'vitest'
import { parsePagination } from '@/lib/api/middleware'

describe('parsePagination', () => {
  it('returns default values when no params provided', () => {
    const url = new URL('http://localhost/api/test')
    const result = parsePagination(url.searchParams)
    expect(result).toEqual({ page: 1, pageSize: 20, skip: 0 })
  })

  it('parses page and pageSize from params', () => {
    const url = new URL('http://localhost/api/test?page=3&pageSize=50')
    const result = parsePagination(url.searchParams)
    expect(result).toEqual({ page: 3, pageSize: 50, skip: 100 })
  })

  it('caps pageSize at 100', () => {
    const url = new URL('http://localhost/api/test?pageSize=500')
    const result = parsePagination(url.searchParams)
    expect(result.pageSize).toBe(100)
  })

  it('enforces minimum page of 1', () => {
    const url = new URL('http://localhost/api/test?page=-1')
    const result = parsePagination(url.searchParams)
    expect(result.page).toBe(1)
  })
})
```

- [ ] **Step 2: 运行测试验证失败**

```bash
npx vitest run __tests__/lib/api/middleware.test.ts
```

Expected: FAIL

- [ ] **Step 3: 编写实现**

```typescript
// src/lib/api/middleware.ts
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/auth-options'
import { errorResponse } from '@/lib/api/response'
import { Role } from '@prisma/client'

export function parsePagination(searchParams: URLSearchParams) {
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1)
  const pageSize = Math.min(
    100,
    Math.max(1, parseInt(searchParams.get('pageSize') || '20', 10) || 20)
  )
  const skip = (page - 1) * pageSize
  return { page, pageSize, skip }
}

export async function getAuthSession() {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return null
  }
  return session
}

export async function requireAuth() {
  const session = await getAuthSession()
  if (!session) {
    return { error: errorResponse('UNAUTHORIZED', '请先登录', 401), session: null }
  }
  return { error: null, session }
}

export async function requireRoles(...roles: Role[]) {
  const { error, session } = await requireAuth()
  if (error) return { error, session: null }
  if (!roles.includes(session!.user.role)) {
    return { error: errorResponse('FORBIDDEN', '权限不足', 403), session: null }
  }
  return { error: null, session: session! }
}

export function parseSort(searchParams: URLSearchParams, allowedFields: string[]) {
  const sortBy = searchParams.get('sortBy') || ''
  const sortOrder = searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc'
  if (!allowedFields.includes(sortBy)) {
    return undefined
  }
  return { [sortBy]: sortOrder }
}
```

- [ ] **Step 4: 运行测试验证通过**

```bash
npx vitest run __tests__/lib/api/middleware.test.ts
```

Expected: 4 tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/api/middleware.ts __tests__/lib/api/middleware.test.ts
git commit -m "feat: add API middleware for auth, pagination, sorting"
```

---

## Task 8: Redis 客户端

**Files:**
- Create: `src/lib/redis.ts`

- [ ] **Step 1: 创建 Redis 客户端单例**

```typescript
// src/lib/redis.ts
import Redis from 'ioredis'

const globalForRedis = globalThis as unknown as { redis: Redis }

export const redis =
  globalForRedis.redis ??
  new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
  })

if (process.env.NODE_ENV !== 'production') globalForRedis.redis = redis
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/redis.ts
git commit -m "feat: add Redis client singleton"
```

---

## Task 9: 健康检查 API

**Files:**
- Create: `src/app/api/health/route.ts`

- [ ] **Step 1: 编写健康检查端点**

```typescript
// src/app/api/health/route.ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { redis } from '@/lib/redis'

export async function GET() {
  const checks: Record<string, string> = {}

  try {
    await prisma.$queryRaw`SELECT 1`
    checks.database = 'ok'
  } catch {
    checks.database = 'error'
  }

  try {
    await redis.ping()
    checks.redis = 'ok'
  } catch {
    checks.redis = 'error'
  }

  const healthy = Object.values(checks).every((v) => v === 'ok')

  return NextResponse.json(
    { status: healthy ? 'healthy' : 'unhealthy', checks },
    { status: healthy ? 200 : 503 }
  )
}
```

- [ ] **Step 2: 手动验证**

```bash
npm run dev
# 在另一个终端:
curl http://localhost:3000/api/health
```

Expected: `{"status":"healthy","checks":{"database":"ok","redis":"ok"}}`

- [ ] **Step 3: Commit**

```bash
git add src/app/api/health/route.ts
git commit -m "feat: add health check endpoint"
```

---

## Task 10: 用户管理 API

**Files:**
- Create: `src/app/api/users/route.ts`
- Create: `src/app/api/users/[id]/route.ts`
- Create: `src/app/api/users/[id]/shops/route.ts`

- [ ] **Step 1: 用户列表 + 创建 API**

```typescript
// src/app/api/users/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { successResponse, errorResponse, paginatedResponse } from '@/lib/api/response'
import { requireRoles, parsePagination } from '@/lib/api/middleware'
import { hashPassword } from '@/lib/auth/hash'
import { Role } from '@prisma/client'

export async function GET(request: NextRequest) {
  const { error, session } = await requireRoles(Role.ADMIN, Role.MANAGER)
  if (error) return error

  try {
    const { page, pageSize, skip } = parsePagination(request.nextUrl.searchParams)

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: pageSize,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true,
          createdAt: true,
          shopAssignments: {
            select: { shopId: true, shop: { select: { name: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
    ])

    return paginatedResponse(users, { page, pageSize, total })
  } catch {
    return errorResponse('INTERNAL_ERROR', '服务器错误', 500)
  }
}

export async function POST(request: NextRequest) {
  const { error } = await requireRoles(Role.ADMIN, Role.MANAGER)
  if (error) return error

  try {
    const body = await request.json()
    const { email, password, name, role } = body

    if (!email || !password || !name || !role) {
      return errorResponse('VALIDATION_ERROR', '请填写所有必填字段')
    }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return errorResponse('DUPLICATE', '该邮箱已被注册')
    }

    const hashedPassword = await hashPassword(password)
    const user = await prisma.user.create({
      data: { email, password: hashedPassword, name, role },
      select: { id: true, email: true, name: true, role: true, status: true },
    })

    return successResponse(user, 201)
  } catch {
    return errorResponse('INTERNAL_ERROR', '服务器错误', 500)
  }
}
```

- [ ] **Step 2: 用户详情 / 更新 / 删除 API**

```typescript
// src/app/api/users/[id]/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { successResponse, errorResponse } from '@/lib/api/response'
import { requireRoles } from '@/lib/api/middleware'
import { Role, UserStatus } from '@prisma/client'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await requireRoles(Role.ADMIN, Role.MANAGER)
  if (error) return error

  try {
    const user = await prisma.user.findUnique({
      where: { id: params.id },
      select: {
        id: true, email: true, name: true, role: true, status: true,
        createdAt: true, updatedAt: true,
        shopAssignments: {
          select: { shopId: true, shop: { select: { id: true, name: true, region: true } } },
        },
      },
    })

    if (!user) {
      return errorResponse('NOT_FOUND', '用户不存在', 404)
    }

    return successResponse(user)
  } catch {
    return errorResponse('INTERNAL_ERROR', '服务器错误', 500)
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await requireRoles(Role.ADMIN, Role.MANAGER)
  if (error) return error

  try {
    const body = await request.json()
    const { name, role, status } = body

    const user = await prisma.user.update({
      where: { id: params.id },
      data: {
        ...(name && { name }),
        ...(role && { role }),
        ...(status && { status }),
      },
      select: { id: true, email: true, name: true, role: true, status: true },
    })

    return successResponse(user)
  } catch {
    return errorResponse('INTERNAL_ERROR', '服务器错误', 500)
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await requireRoles(Role.ADMIN, Role.MANAGER)
  if (error) return error

  try {
    await prisma.user.update({
      where: { id: params.id },
      data: { status: UserStatus.DISABLED },
    })

    return successResponse({ message: '用户已禁用' })
  } catch {
    return errorResponse('INTERNAL_ERROR', '服务器错误', 500)
  }
}
```

- [ ] **Step 3: 店铺分配 API**

```typescript
// src/app/api/users/[id]/shops/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { successResponse, errorResponse } from '@/lib/api/response'
import { requireRoles } from '@/lib/api/middleware'
import { Role } from '@prisma/client'

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await requireRoles(Role.ADMIN, Role.MANAGER)
  if (error) return error

  try {
    const { shopIds } = await request.json() as { shopIds: string[] }

    if (!Array.isArray(shopIds)) {
      return errorResponse('VALIDATION_ERROR', 'shopIds 必须为数组')
    }

    // Delete existing assignments and create new ones
    await prisma.$transaction([
      prisma.userShopAssignment.deleteMany({ where: { userId: params.id } }),
      ...shopIds.map((shopId) =>
        prisma.userShopAssignment.create({
          data: { userId: params.id, shopId },
        })
      ),
    ])

    const assignments = await prisma.userShopAssignment.findMany({
      where: { userId: params.id },
      include: { shop: { select: { id: true, name: true, region: true } } },
    })

    return successResponse(assignments)
  } catch {
    return errorResponse('INTERNAL_ERROR', '服务器错误', 500)
  }
}
```

- [ ] **Step 4: 手动验证用户 API**

```bash
npm run dev
# 用 curl 测试创建用户（需要先获取登录 session，或暂时跳过认证测试）
```

- [ ] **Step 5: Commit**

```bash
git add src/app/api/users/
git commit -m "feat: add user management API (CRUD + shop assignment)"
```

---

## Task 11: 店铺管理 API

**Files:**
- Create: `src/app/api/shops/route.ts`
- Create: `src/app/api/shops/[id]/route.ts`

- [ ] **Step 1: 店铺列表 + 创建 API**

```typescript
// src/app/api/shops/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { successResponse, errorResponse, paginatedResponse } from '@/lib/api/response'
import { requireAuth, parsePagination } from '@/lib/api/middleware'
import { Role } from '@prisma/client'

export async function GET(request: NextRequest) {
  const { error, session } = await requireAuth()
  if (error) return error

  try {
    const { page, pageSize, skip } = parsePagination(request.nextUrl.searchParams)

    const regionFilter = request.nextUrl.searchParams.get('region')

    // OPERATOR can only see assigned shops
    const where: Record<string, unknown> = {}
    if (session!.user.role === Role.OPERATOR) {
      where.id = { in: session!.user.assignedShopIds }
    }
    if (regionFilter) {
      where.region = regionFilter
    }

    const [shops, total] = await Promise.all([
      prisma.shop.findMany({
        where,
        skip,
        take: pageSize,
        select: {
          id: true, shopId: true, name: true, region: true, currency: true,
          status: true, lastSyncAt: true, tokenExpiresAt: true, createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.shop.count({ where }),
    ])

    // Serialize BigInt shopId to string
    const serialized = shops.map((s) => ({ ...s, shopId: s.shopId.toString() }))

    return paginatedResponse(serialized, { page, pageSize, total })
  } catch {
    return errorResponse('INTERNAL_ERROR', '服务器错误', 500)
  }
}

export async function POST(request: NextRequest) {
  // Shop creation is ADMIN-only (per spec section 7.2)
  const { error } = await requireRoles(Role.ADMIN)
  if (error) return error

  try {
    const body = await request.json()
    const { shopId, name, region } = body

    if (!shopId || !name || !region) {
      return errorResponse('VALIDATION_ERROR', '请填写所有必填字段')
    }

    const currency = region === 'ID' ? 'IDR' : 'MYR'

    const shop = await prisma.shop.create({
      data: { shopId: BigInt(shopId), name, region, currency },
      select: { id: true, shopId: true, name: true, region: true, currency: true, status: true },
    })

    // BigInt serialization
    return successResponse({ ...shop, shopId: shop.shopId.toString() }, 201)
  } catch {
    return errorResponse('INTERNAL_ERROR', '服务器错误', 500)
  }
}
```

- [ ] **Step 2: 店铺详情 / 更新 / 删除 API**

```typescript
// src/app/api/shops/[id]/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { successResponse, errorResponse } from '@/lib/api/response'
import { requireAuth, requireRoles } from '@/lib/api/middleware'
import { Role } from '@prisma/client'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error, session } = await requireAuth()
  if (error) return error

  try {
    // Check OPERATOR access
    if (
      session!.user.role === Role.OPERATOR &&
      !session!.user.assignedShopIds.includes(params.id)
    ) {
      return errorResponse('FORBIDDEN', '无权访问此店铺', 403)
    }

    const shop = await prisma.shop.findUnique({
      where: { id: params.id },
      select: {
        id: true, shopId: true, name: true, region: true, currency: true,
        status: true, lastSyncAt: true, tokenExpiresAt: true,
        createdAt: true, updatedAt: true,
      },
    })

    if (!shop) {
      return errorResponse('NOT_FOUND', '店铺不存在', 404)
    }

    return successResponse({ ...shop, shopId: shop.shopId.toString() })
  } catch {
    return errorResponse('INTERNAL_ERROR', '服务器错误', 500)
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await requireRoles(Role.ADMIN)
  if (error) return error

  try {
    const body = await request.json()
    const { name, status } = body

    const shop = await prisma.shop.update({
      where: { id: params.id },
      data: {
        ...(name && { name }),
        ...(status && { status }),
      },
      select: { id: true, shopId: true, name: true, region: true, status: true },
    })

    return successResponse({ ...shop, shopId: shop.shopId.toString() })
  } catch {
    return errorResponse('INTERNAL_ERROR', '服务器错误', 500)
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await requireRoles(Role.ADMIN)
  if (error) return error

  try {
    await prisma.shop.update({
      where: { id: params.id },
      data: { status: 'DISABLED' },
    })

    return successResponse({ message: '店铺已禁用' })
  } catch {
    return errorResponse('INTERNAL_ERROR', '服务器错误', 500)
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/shops/
git commit -m "feat: add shop management API (CRUD with OPERATOR access control)"
```

---

## Task 12: shadcn/ui 初始化 + 基础组件安装

**Files:**
- Modify: `package.json`, `tailwind.config.ts`, `components.json`

- [ ] **Step 1: 初始化 shadcn/ui**

```bash
npx shadcn@latest init
```

选择：
- Style: Default
- Base color: Slate
- CSS variables: Yes

- [ ] **Step 2: 安装常用组件**

```bash
npx shadcn@latest add button input label card table badge dropdown-menu avatar separator sheet dialog form select toast
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: initialize shadcn/ui with common components"
```

---

## Task 13: 仪表盘布局（侧边栏 + 顶栏）

**Files:**
- Create: `src/components/layout/nav-items.ts`
- Create: `src/components/layout/sidebar.tsx`
- Create: `src/components/layout/header.tsx`
- Create: `src/app/(dashboard)/layout.tsx`

- [ ] **Step 1: 创建导航配置**

```typescript
// src/components/layout/nav-items.ts
import {
  BarChart3,
  TrendingUp,
  Tag,
  ClipboardList,
  Megaphone,
  Film,
  DollarSign,
  Ruler,
  Store,
  Users,
  Settings,
} from 'lucide-react'

export interface NavItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  roles?: string[] // empty = all roles
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export const navGroups: NavGroup[] = [
  {
    label: '数据分析',
    items: [
      { title: '数据总览', href: '/', icon: BarChart3 },
      { title: '店铺分析', href: '/shops', icon: TrendingUp },
      { title: 'SKU 分析', href: '/skus', icon: Tag },
      { title: '订单管理', href: '/orders', icon: ClipboardList },
    ],
  },
  {
    label: '广告中心',
    items: [
      { title: '广告概览', href: '/ads', icon: Megaphone },
      { title: '素材分析', href: '/creatives', icon: Film },
    ],
  },
  {
    label: '价格管理',
    items: [
      { title: '价格监督', href: '/prices', icon: DollarSign },
      { title: '定价规则', href: '/pricing-rules', icon: Ruler, roles: ['ADMIN', 'MANAGER'] },
    ],
  },
  {
    label: '系统设置',
    items: [
      { title: '店铺管理', href: '/settings/shops', icon: Store, roles: ['ADMIN'] },
      { title: '团队管理', href: '/settings/team', icon: Users, roles: ['ADMIN', 'MANAGER'] },
      { title: '系统配置', href: '/settings', icon: Settings, roles: ['ADMIN'] },
    ],
  },
]
```

- [ ] **Step 2: 创建侧边栏组件**

```tsx
// src/components/layout/sidebar.tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { cn } from '@/lib/utils'
import { navGroups } from './nav-items'

export function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const userRole = session?.user?.role

  return (
    <aside className="flex h-full w-60 flex-col border-r bg-card">
      <div className="flex h-14 items-center border-b px-4">
        <Link href="/" className="text-lg font-bold">
          Shopee ERP
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto p-3">
        {navGroups.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.roles || (userRole && item.roles.includes(userRole))
          )
          if (visibleItems.length === 0) return null

          return (
            <div key={group.label} className="mb-4">
              <p className="mb-1 px-2 text-xs font-medium uppercase text-muted-foreground">
                {group.label}
              </p>
              {visibleItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors',
                      isActive
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.title}
                  </Link>
                )
              })}
            </div>
          )
        })}
      </nav>
    </aside>
  )
}
```

- [ ] **Step 3: 创建顶栏组件**

```tsx
// src/components/layout/header.tsx
'use client'

import { useSession, signOut } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Bell, LogOut } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

export function Header() {
  const { data: session } = useSession()
  const user = session?.user

  return (
    <header className="flex h-14 items-center justify-between border-b bg-card px-6">
      <div />
      <div className="flex items-center gap-3">
        {/* Notification bell placeholder - implemented in Plan 4 */}
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-4 w-4" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2">
              <Avatar className="h-7 w-7">
                <AvatarFallback className="text-xs">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm">{user?.name}</span>
              <Badge variant="secondary" className="text-xs">
                {user?.role}
              </Badge>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => signOut({ callbackUrl: '/login' })}>
              <LogOut className="mr-2 h-4 w-4" />
              退出登录
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
```

- [ ] **Step 4: 创建仪表盘布局**

```tsx
// src/app/(dashboard)/layout.tsx
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/auth-options'
import { Sidebar } from '@/components/layout/sidebar'
import { Header } from '@/components/layout/header'
import { SessionProvider } from '@/components/providers/session-provider'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/login')
  }

  return (
    <SessionProvider session={session}>
      <div className="flex h-screen">
        <Sidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto p-6">{children}</main>
        </div>
      </div>
    </SessionProvider>
  )
}
```

- [ ] **Step 5: 创建 SessionProvider**

```tsx
// src/components/providers/session-provider.tsx
'use client'

import { SessionProvider as NextAuthSessionProvider } from 'next-auth/react'

export function SessionProvider({
  children,
  session,
}: {
  children: React.ReactNode
  session: any
}) {
  return (
    <NextAuthSessionProvider session={session}>
      {children}
    </NextAuthSessionProvider>
  )
}
```

- [ ] **Step 6: 创建首页占位**

```tsx
// src/app/(dashboard)/page.tsx
export default function DashboardPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">数据总览</h1>
      <p className="mt-2 text-muted-foreground">
        仪表盘功能将在 Plan 2 中实现。
      </p>
    </div>
  )
}
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add dashboard layout with sidebar navigation and header"
```

---

## Task 14: 登录页

**Files:**
- Create: `src/app/(auth)/layout.tsx`
- Create: `src/app/(auth)/login/page.tsx`

- [ ] **Step 1: 创建认证页面布局**

```tsx
// src/app/(auth)/layout.tsx
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted">
      {children}
    </div>
  )
}
```

- [ ] **Step 2: 创建登录页**

```tsx
// src/app/(auth)/login/page.tsx
'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    })

    setLoading(false)

    if (result?.error) {
      setError('邮箱或密码错误')
    } else {
      router.push('/')
      router.refresh()
    }
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-center text-xl">Shopee ERP 登录</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">邮箱</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@shopee-erp.com"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">密码</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="输入密码"
              required
            />
          </div>
          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? '登录中...' : '登录'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 3: 手动验证登录流程**

```bash
npm run dev
```

1. 访问 `http://localhost:3000` → 应重定向到 `/login`
2. 输入 `admin@shopee-erp.com` / `admin123456` → 应跳转到首页
3. 首页应显示侧边栏和顶栏

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add login page with NextAuth credentials authentication"
```

---

## Task 15: 团队管理页面

**Files:**
- Create: `src/app/(dashboard)/settings/team/page.tsx`

- [ ] **Step 1: 创建团队管理页**

```tsx
// src/app/(dashboard)/settings/team/page.tsx
'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Plus, UserCog } from 'lucide-react'

interface User {
  id: string
  email: string
  name: string
  role: string
  status: string
  shopAssignments: { shopId: string; shop: { name: string } }[]
}

export default function TeamPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', name: '', role: 'OPERATOR' })

  async function fetchUsers() {
    setLoading(true)
    const res = await fetch('/api/users')
    const data = await res.json()
    if (data.success) setUsers(data.data)
    setLoading(false)
  }

  useEffect(() => { fetchUsers() }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (data.success) {
      setDialogOpen(false)
      setForm({ email: '', password: '', name: '', role: 'OPERATOR' })
      fetchUsers()
    }
  }

  async function toggleStatus(user: User) {
    const newStatus = user.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
    await fetch(`/api/users/${user.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })
    fetchUsers()
  }

  const roleBadgeVariant = (role: string) => {
    switch (role) {
      case 'ADMIN': return 'destructive' as const
      case 'MANAGER': return 'default' as const
      default: return 'secondary' as const
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">团队管理</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" />添加成员</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>添加团队成员</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label>姓名</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>邮箱</Label>
                <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>密码</Label>
                <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>角色</Label>
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OPERATOR">运营</SelectItem>
                    <SelectItem value="MANAGER">主管</SelectItem>
                    <SelectItem value="ADMIN">管理员</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full">创建</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>姓名</TableHead>
            <TableHead>邮箱</TableHead>
            <TableHead>角色</TableHead>
            <TableHead>分配店铺</TableHead>
            <TableHead>状态</TableHead>
            <TableHead>操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow><TableCell colSpan={6} className="text-center">加载中...</TableCell></TableRow>
          ) : users.map((user) => (
            <TableRow key={user.id}>
              <TableCell className="font-medium">{user.name}</TableCell>
              <TableCell>{user.email}</TableCell>
              <TableCell><Badge variant={roleBadgeVariant(user.role)}>{user.role}</Badge></TableCell>
              <TableCell>
                {user.shopAssignments.length > 0
                  ? user.shopAssignments.map((a) => a.shop.name).join(', ')
                  : <span className="text-muted-foreground">-</span>}
              </TableCell>
              <TableCell>
                <Badge variant={user.status === 'ACTIVE' ? 'default' : 'secondary'}>
                  {user.status === 'ACTIVE' ? '启用' : '禁用'}
                </Badge>
              </TableCell>
              <TableCell>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleStatus(user)}
                >
                  {user.status === 'ACTIVE' ? '禁用' : '启用'}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
```

- [ ] **Step 2: 手动验证**

1. 登录后访问 `/settings/team`
2. 应显示用户列表（至少包含 admin 用户）
3. 点击"添加成员"应弹出表单，能成功创建新用户

- [ ] **Step 3: Commit**

```bash
git add src/app/\(dashboard\)/settings/team/
git commit -m "feat: add team management page with user CRUD"
```

---

## Task 16: 店铺管理页面

**Files:**
- Create: `src/app/(dashboard)/settings/shops/page.tsx`

- [ ] **Step 1: 创建店铺管理页**

```tsx
// src/app/(dashboard)/settings/shops/page.tsx
'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Plus } from 'lucide-react'

interface Shop {
  id: string
  shopId: string
  name: string
  region: string
  currency: string
  status: string
  lastSyncAt: string | null
  tokenExpiresAt: string | null
}

export default function ShopsPage() {
  const [shops, setShops] = useState<Shop[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState({ shopId: '', name: '', region: 'ID' })

  async function fetchShops() {
    setLoading(true)
    const res = await fetch('/api/shops')
    const data = await res.json()
    if (data.success) setShops(data.data)
    setLoading(false)
  }

  useEffect(() => { fetchShops() }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/shops', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (data.success) {
      setDialogOpen(false)
      setForm({ shopId: '', name: '', region: 'ID' })
      fetchShops()
    }
  }

  const statusLabel = (status: string) => {
    switch (status) {
      case 'ACTIVE': return { label: '正常', variant: 'default' as const }
      case 'TOKEN_EXPIRED': return { label: '授权过期', variant: 'destructive' as const }
      case 'DISABLED': return { label: '已禁用', variant: 'secondary' as const }
      default: return { label: status, variant: 'secondary' as const }
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">店铺管理</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" />添加店铺</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>添加店铺</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label>Shopee 店铺 ID</Label>
                <Input value={form.shopId} onChange={(e) => setForm({ ...form, shopId: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>店铺名称</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>站点</Label>
                <Select value={form.region} onValueChange={(v) => setForm({ ...form, region: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ID">印尼 (ID)</SelectItem>
                    <SelectItem value="MY">马来西亚 (MY)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-sm text-muted-foreground">
                注：正式环境中店铺通过 Shopee OAuth 授权添加（Plan 2 实现）。此处为手动添加用于测试。
              </p>
              <Button type="submit" className="w-full">添加</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>店铺名称</TableHead>
            <TableHead>Shopee ID</TableHead>
            <TableHead>站点</TableHead>
            <TableHead>货币</TableHead>
            <TableHead>状态</TableHead>
            <TableHead>最后同步</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow><TableCell colSpan={6} className="text-center">加载中...</TableCell></TableRow>
          ) : shops.length === 0 ? (
            <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">暂无店铺</TableCell></TableRow>
          ) : shops.map((shop) => {
            const s = statusLabel(shop.status)
            return (
              <TableRow key={shop.id}>
                <TableCell className="font-medium">{shop.name}</TableCell>
                <TableCell>{shop.shopId}</TableCell>
                <TableCell>{shop.region}</TableCell>
                <TableCell>{shop.currency}</TableCell>
                <TableCell><Badge variant={s.variant}>{s.label}</Badge></TableCell>
                <TableCell>
                  {shop.lastSyncAt
                    ? new Date(shop.lastSyncAt).toLocaleString('zh-CN')
                    : <span className="text-muted-foreground">从未同步</span>}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
```

- [ ] **Step 2: 手动验证**

1. 登录后访问 `/settings/shops`
2. 应显示空的店铺列表
3. 点击"添加店铺"应能手动创建测试店铺

- [ ] **Step 3: Commit**

```bash
git add src/app/\(dashboard\)/settings/shops/
git commit -m "feat: add shop management page with manual shop creation"
```

---

## Task 17: Next.js 中间件（路由保护）

**Files:**
- Create: `src/middleware.ts`

- [ ] **Step 1: 创建路由保护中间件**

```typescript
// src/middleware.ts
import { getToken } from 'next-auth/jwt'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(req: NextRequest) {
  const token = await getToken({ req })

  // Not authenticated → redirect to login
  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  const pathname = req.nextUrl.pathname

  // Admin-only routes
  if (pathname.startsWith('/settings/shops') && token.role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/', req.url))
  }

  // Manager+ routes
  if (
    (pathname.startsWith('/settings/team') || pathname.startsWith('/pricing-rules')) &&
    token.role !== 'ADMIN' &&
    token.role !== 'MANAGER'
  ) {
    return NextResponse.redirect(new URL('/', req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api/auth|login|_next/static|_next/image|favicon.ico).*)'],
}
```

- [ ] **Step 2: 手动验证**

1. 未登录访问 `/` → 应重定向到 `/login`
2. 以 OPERATOR 角色登录 → 访问 `/settings/shops` 应重定向到 `/`
3. 以 ADMIN 角色登录 → 可以正常访问所有页面

- [ ] **Step 3: Commit**

```bash
git add src/middleware.ts
git commit -m "feat: add Next.js middleware for route protection by role"
```

---

## Task 18: 全流程端到端验证

- [ ] **Step 1: 确保所有测试通过**

```bash
npx vitest run
```

Expected: All tests PASS

- [ ] **Step 2: 端到端功能验证**

```bash
npm run dev
```

手动测试清单：
1. ✅ 访问 `/` → 重定向到 `/login`
2. ✅ 使用 `admin@shopee-erp.com` / `admin123456` 登录
3. ✅ 登录后显示侧边栏和首页占位
4. ✅ 导航到 `/settings/team` → 显示用户列表
5. ✅ 创建新的 OPERATOR 用户
6. ✅ 导航到 `/settings/shops` → 显示店铺列表
7. ✅ 创建测试店铺
8. ✅ `/api/health` → 返回 healthy
9. ✅ 退出登录 → 回到登录页

- [ ] **Step 3: Final Commit**

```bash
git add -A
git commit -m "feat: complete Plan 1 - foundation, auth, permissions, basic UI"
```

---

## Plan 1 交付物

完成 Plan 1 后，系统具备以下能力：

| 能力 | 状态 |
|------|------|
| Next.js 14 项目框架 | ✅ |
| PostgreSQL + Redis 开发环境 | ✅ |
| User / Shop / UserShopAssignment 数据模型 | ✅ |
| 邮箱密码登录 | ✅ |
| 三级角色权限（ADMIN/MANAGER/OPERATOR） | ✅ |
| 店铺级数据隔离 | ✅ |
| 用户 CRUD API | ✅ |
| 店铺 CRUD API | ✅ |
| 健康检查 API | ✅ |
| 侧边栏 + 顶栏布局 | ✅ |
| 登录页 | ✅ |
| 团队管理页 | ✅ |
| 店铺管理页 | ✅ |
| 路由权限保护 | ✅ |

**后续 Plan 2** 将在此基础上添加 Shopee API 对接、数据同步任务和数据看板。
