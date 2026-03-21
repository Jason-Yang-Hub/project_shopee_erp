# Shopee ERP 系统设计文档

**日期：** 2026-03-21
**状态：** 待审核

---

## 1. 项目概述

### 1.1 目标

构建一个 Shopee 电商运营管理系统（ERP），用于自动抓取和分析 Shopee 平台的订单、广告、商品数据，帮助运营团队高效管理 50 个店铺的日常运营工作。

### 1.2 核心功能

- **数据看板：** 订单数、销售额、广告费、毛利的每日汇总和趋势分析
- **店铺 / SKU 分析：** 排行榜、多维度对比、爆款识别
- **价格监督：** 内部 50 店统一定价巡检 + 外部竞品价格监控
- **AI 素材分析：** 视频/图片/标题效果分析，AI 生成优化建议，效果追踪闭环
- **权限管理：** 三级角色（ADMIN/MANAGER/OPERATOR），店铺级数据隔离

### 1.3 用户规模

- 50 个 Shopee 店铺（印尼 + 马来西亚站）
- 10 人运营团队（主管 + 运营）
- 纯 AI 辅助开发，无专职开发人员

---

## 2. 技术架构

### 2.1 技术栈

| 层级 | 技术选型 | 说明 |
|------|---------|------|
| 前端 | Next.js 14 + React + TailwindCSS + shadcn/ui | 前后端一体化，组件库成熟 |
| 后端 | Next.js API Routes + Prisma ORM | 统一代码库，ORM 简化数据库操作 |
| 数据库 | PostgreSQL | 主数据存储 |
| 缓存/队列 | Redis + BullMQ | 会话缓存、定时任务队列 |
| 认证 | NextAuth.js | 邮箱/密码登录 |
| 定时任务 | BullMQ repeatable jobs | 持久化任务调度，支持分布式锁，防止并发执行 |
| AI | 可配置（Claude / GPT / 其他，需支持 Vision） | 素材分析、运营建议 |
| 图表 | Recharts | 数据可视化 |
| 日志/监控 | Pino（结构化日志）+ Sentry（错误追踪） | 可观测性 |
| 部署 | Docker + 云服务器 | 容器化部署，浏览器访问 |

### 2.2 系统架构

```
用户（浏览器）
    ↓
Next.js 应用（前端 + API Routes）
    ├── 数据看板模块
    ├── 价格监督模块
    ├── AI 分析模块
    ├── 权限管理模块
    └── 数据同步模块
    ↓
PostgreSQL（主库）+ Redis（缓存/BullMQ 队列）
    ↓
外部服务：Shopee Open API / AI API（多模型）
```

### 2.3 项目结构

```
src/
├── app/                      # Next.js App Router
│   ├── (auth)/               # 登录/注册页
│   ├── (dashboard)/          # 主应用布局
│   │   ├── page.tsx          # 数据总览首页
│   │   ├── shops/            # 店铺分析
│   │   ├── skus/             # SKU 分析
│   │   ├── orders/           # 订单管理
│   │   ├── ads/              # 广告概览
│   │   ├── creatives/        # 素材分析
│   │   ├── prices/           # 价格监督
│   │   ├── pricing-rules/    # 定价规则
│   │   └── settings/         # 系统设置
│   └── api/                  # API Routes
│       ├── auth/             # 认证接口
│       ├── shops/            # 店铺 CRUD
│       ├── orders/           # 订单查询
│       ├── ads/              # 广告数据
│       ├── prices/           # 价格监控
│       ├── ai/               # AI 分析
│       ├── sync/             # 同步触发
│       ├── notifications/    # 通知接口
│       ├── health/           # 健康检查
│       └── users/            # 用户管理
├── components/               # 共享组件
│   ├── ui/                   # shadcn/ui 基础组件
│   ├── charts/               # 图表组件
│   ├── layout/               # 布局（侧边栏、顶栏）
│   └── data-table/           # 数据表格
├── lib/                      # 工具库
│   ├── shopee/               # Shopee API 封装
│   ├── ai/                   # AI 服务封装（多模型适配）
│   ├── auth/                 # 权限检查
│   ├── queue/                # BullMQ 任务队列
│   ├── notifications/        # 通知服务
│   └── utils/                # 通用工具
├── prisma/                   # 数据库
│   └── schema.prisma         # 数据模型定义
└── types/                    # TypeScript 类型定义
```

---

## 3. 数据模型

### 3.1 User（用户）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| email | String (Unique) | 登录邮箱 |
| password | String | 哈希密码 |
| name | String | 姓名 |
| role | Enum: ADMIN / MANAGER / OPERATOR | 角色 |
| permissions | JSON | 细粒度权限配置 |
| status | Enum: ACTIVE / DISABLED | 账号状态 |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 更新时间 |

### 3.2 UserShopAssignment（用户-店铺分配）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| userId | String (FK → User) | 用户 |
| shopId | String (FK → Shop) | 店铺 |
| createdAt | DateTime | 分配时间 |

**索引：** `(userId, shopId)` 唯一索引

### 3.3 Shop（店铺）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| shopId | BigInt (Unique) | Shopee 店铺 ID |
| name | String | 店铺名称 |
| region | Enum: ID / MY | 站点 |
| currency | Enum: IDR / MYR | 店铺货币（由 region 决定） |
| accessToken | String | 加密存储的 Access Token |
| refreshToken | String | 加密存储的 Refresh Token |
| tokenExpiresAt | DateTime | Token 过期时间 |
| lastSyncAt | DateTime | 最后同步时间 |
| status | Enum: ACTIVE / TOKEN_EXPIRED / DISABLED | 状态 |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 更新时间 |

### 3.4 Product（商品）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| shopId | String (FK → Shop) | 所属店铺 |
| itemId | BigInt | Shopee 商品 ID |
| name | String | 商品名称 |
| category | String | 分类 |
| status | Enum: ACTIVE / INACTIVE | 在售/下架 |
| images | String[] | 图片 URL 列表 |
| standardPrice | Decimal | 统一定价标准 |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 更新时间 |

**索引：** `(shopId, itemId)` 唯一索引，`(shopId, status)`

### 3.5 SKU（规格）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| productId | String (FK → Product) | 所属商品 |
| modelId | BigInt | Shopee SKU ID |
| skuCode | String | 内部 SKU 编码 |
| name | String | 规格名称（如颜色/尺寸） |
| price | Decimal | 售价 |
| costPrice | Decimal | 采购成本价 |
| stock | Int | 库存数量 |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 更新时间 |

**索引：** `(productId, modelId)` 唯一索引

### 3.6 Order（订单）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| shopId | String (FK → Shop) | 所属店铺 |
| orderSn | String (Unique) | Shopee 订单号 |
| status | Enum: UNPAID / READY_TO_SHIP / SHIPPED / COMPLETED / CANCELLED / REFUND | 订单状态 |
| totalAmount | Decimal | 订单总额（店铺本地货币） |
| shippingFee | Decimal | 物流费用 |
| commission | Decimal | 平台佣金 |
| createdAt | DateTime | 下单时间 |
| paidAt | DateTime | 付款时间 |
| updatedAt | DateTime | 更新时间 |

**说明：** 金额以店铺本地货币存储（通过 `Shop.currency` 确定币种），聚合展示时通过汇率表转换。

**索引：** `(shopId, createdAt)`，`(shopId, status)`，`(orderSn)`

### 3.7 OrderItem（订单明细）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| orderId | String (FK → Order) | 所属订单 |
| skuId | String (FK → SKU) | 关联 SKU |
| quantity | Int | 购买数量 |
| price | Decimal | 成交单价 |
| costPrice | Decimal | 成本价快照 |
| subtotal | Decimal | 小计金额 |

**索引：** `(orderId)`

### 3.8 AdCampaign（广告活动）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| shopId | String (FK → Shop) | 所属店铺 |
| campaignId | BigInt | Shopee 广告活动 ID |
| type | Enum: SEARCH / DISCOVERY | 搜索广告/发现广告 |
| status | String | 投放状态 |
| dailyBudget | Decimal | 日预算 |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 更新时间 |

**索引：** `(shopId, campaignId)` 唯一索引

### 3.9 AdDailyStats（广告日数据）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| campaignId | String (FK → AdCampaign) | 所属广告活动 |
| date | Date | 数据日期 |
| impressions | Int | 曝光数 |
| clicks | Int | 点击数 |
| cost | Decimal | 花费（店铺本地货币） |
| conversions | Int | 转化数 |
| revenue | Decimal | 广告带来的收入 |

**索引：** `(campaignId, date)` 唯一索引

### 3.10 PriceAlert（价格告警）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| productId | String (FK → Product, Nullable) | 关联内部商品（竞品告警可为空） |
| shopId | String (FK → Shop, Nullable) | 所属店铺（竞品时为空） |
| competitorUrl | String | 竞品商品链接（COMPETITOR 类型使用） |
| competitorName | String | 竞品商品名称（COMPETITOR 类型使用） |
| sourceUrl | String | 商品链接 |
| currentPrice | Decimal | 当前检测价格 |
| standardPrice | Decimal | 定价标准 |
| currency | String | 价格货币 |
| type | Enum: INTERNAL / COMPETITOR | 内部 / 竞品 |
| status | Enum: PENDING / RESOLVED | 未处理 / 已处理 |
| detectedAt | DateTime | 发现时间 |
| resolvedAt | DateTime | 处理时间 |

**索引：** `(status, detectedAt)`，`(type, status)`

### 3.11 Creative（素材）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| productId | String (FK → Product) | 关联商品 |
| type | Enum: VIDEO / IMAGE / TITLE | 素材类型 |
| url | String | 素材地址 |
| content | String | 标题文本（TITLE 类型使用） |
| metrics | JSON | 效果指标（CTR / CVR / ROAS 等） |
| aiAnalysis | Text | AI 分析结果 |
| aiSuggestion | Text | AI 优化建议 |
| suggestionStatus | Enum: PENDING / ADOPTED / IGNORED | 建议状态 |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 更新时间 |
| analyzedAt | DateTime | 最后分析时间 |

### 3.12 ExchangeRate（汇率）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| fromCurrency | String | 源货币（如 IDR） |
| toCurrency | String | 目标货币（如 CNY） |
| rate | Decimal | 汇率 |
| effectiveDate | Date | 生效日期 |
| updatedAt | DateTime | 更新时间 |

**索引：** `(fromCurrency, toCurrency, effectiveDate)` 唯一索引

### 3.13 Notification（通知）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| userId | String (FK → User) | 接收用户 |
| type | Enum: PRICE_ALERT / SYNC_ERROR / TOKEN_EXPIRED / SYSTEM | 通知类型 |
| title | String | 通知标题 |
| content | String | 通知内容 |
| relatedUrl | String | 关联跳转链接 |
| isRead | Boolean | 是否已读 |
| createdAt | DateTime | 创建时间 |

**索引：** `(userId, isRead, createdAt)`

### 3.14 SyncLog（同步日志）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| taskType | Enum: ORDER / PRODUCT / AD / PRICE_CHECK / TOKEN_REFRESH | 任务类型 |
| status | Enum: RUNNING / SUCCESS / PARTIAL_FAILURE / FAILED | 执行状态 |
| shopCount | Int | 涉及店铺数 |
| successCount | Int | 成功数 |
| failureCount | Int | 失败数 |
| errorDetails | JSON | 错误详情 |
| startedAt | DateTime | 开始时间 |
| finishedAt | DateTime | 结束时间 |

### 3.15 AiModelConfig（AI 模型配置）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| name | String | 配置名称（如 "Claude Sonnet"） |
| provider | Enum: ANTHROPIC / OPENAI / CUSTOM | 供应商 |
| modelId | String | 模型 ID（如 "claude-sonnet-4-6"） |
| apiKey | String | 加密存储的 API Key |
| baseUrl | String | API Base URL |
| supportsVision | Boolean | 是否支持图片/视觉输入 |
| temperature | Float | Temperature 参数 |
| maxTokens | Int | 最大 Token 数 |
| isDefault | Boolean | 是否为默认模型 |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 更新时间 |

### 3.16 ScheduleConfig（任务调度配置）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| taskKey | String (Unique) | 任务标识（如 `sync_orders`） |
| taskName | String | 任务显示名称 |
| scheduleType | Enum: INTERVAL / CRON | 调度类型：固定间隔 / Cron 表达式 |
| intervalMinutes | Int | 间隔分钟数（INTERVAL 类型使用） |
| cronExpression | String | Cron 表达式（CRON 类型使用，如 `0 2 * * *`） |
| enabled | Boolean | 是否启用（默认 true） |
| lastRunAt | DateTime | 上次执行时间 |
| nextRunAt | DateTime | 下次执行时间 |
| updatedAt | DateTime | 更新时间 |

**索引：** `(taskKey)` 唯一索引

---

## 4. API 设计

### 4.1 通用约定

- **认证：** 所有 API（除 `/api/auth/*`）需要 Bearer Token
- **分页：** 使用 offset 分页，参数 `page`（默认 1）和 `pageSize`（默认 20，最大 100）
- **排序：** 参数 `sortBy`（字段名）和 `sortOrder`（asc/desc）
- **响应格式：**

```json
{
  "success": true,
  "data": { ... },
  "pagination": { "page": 1, "pageSize": 20, "total": 100 },
  "error": null
}
```

- **错误格式：**

```json
{
  "success": false,
  "data": null,
  "error": { "code": "UNAUTHORIZED", "message": "请先登录" }
}
```

### 4.2 认证接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/login` | 邮箱密码登录 |
| POST | `/api/auth/logout` | 登出 |
| GET | `/api/auth/me` | 获取当前用户信息 |

### 4.3 数据看板

| 方法 | 路径 | 说明 | 参数 |
|------|------|------|------|
| GET | `/api/dashboard/summary` | 今日/指定日期汇总 | date, shopId?, region? |
| GET | `/api/dashboard/trend` | 趋势数据 | startDate, endDate, metric, region? |
| GET | `/api/dashboard/shop-ranking` | 店铺排行 | date, sortBy, limit |

### 4.4 店铺管理

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/shops` | 店铺列表（分页） |
| GET | `/api/shops/:id` | 店铺详情 |
| GET | `/api/shops/:id/stats` | 店铺统计数据（日/周/月） |
| POST | `/api/shops/auth/callback` | Shopee OAuth 回调 |
| POST | `/api/shops/:id/reauth` | 重新授权 |

### 4.5 订单

| 方法 | 路径 | 说明 | 参数 |
|------|------|------|------|
| GET | `/api/orders` | 订单列表 | page, pageSize, shopId?, status?, startDate?, endDate? |
| GET | `/api/orders/:id` | 订单详情（含明细） | - |
| GET | `/api/orders/export` | 导出订单 CSV | shopId?, startDate, endDate |

### 4.6 SKU

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/skus` | SKU 列表（含排行） |
| GET | `/api/skus/:id` | SKU 详情（多店铺表现） |
| PUT | `/api/skus/:id/cost` | 更新成本价 |
| POST | `/api/skus/import-cost` | 批量导入成本价（CSV） |

### 4.7 广告

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/ads/campaigns` | 广告活动列表 |
| GET | `/api/ads/daily-stats` | 广告日报数据 |
| GET | `/api/ads/summary` | 广告汇总（ROI/ACOS） |

### 4.8 素材 & AI 分析

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/creatives` | 素材列表 |
| GET | `/api/creatives/:id` | 素材详情 |
| POST | `/api/ai/analyze` | 触发 AI 分析（传入素材 ID） |
| PUT | `/api/creatives/:id/suggestion` | 更新建议状态（采纳/忽略） |

### 4.9 价格监督

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/prices/alerts` | 价格告警列表 |
| PUT | `/api/prices/alerts/:id/resolve` | 标记告警已处理 |
| GET | `/api/prices/rules` | 定价规则列表 |
| PUT | `/api/prices/rules` | 批量更新定价规则 |
| POST | `/api/prices/competitors` | 添加竞品监控链接 |
| GET | `/api/prices/competitors` | 竞品监控列表 |
| DELETE | `/api/prices/competitors/:id` | 删除竞品监控 |

### 4.10 用户 & 权限

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/users` | 用户列表 |
| POST | `/api/users` | 创建用户 |
| PUT | `/api/users/:id` | 更新用户信息/角色 |
| DELETE | `/api/users/:id` | 禁用用户 |
| PUT | `/api/users/:id/shops` | 分配店铺权限 |

### 4.11 通知

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/notifications` | 通知列表（未读优先） |
| PUT | `/api/notifications/:id/read` | 标记已读 |
| PUT | `/api/notifications/read-all` | 全部已读 |

### 4.12 系统

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/health` | 健康检查（DB + Redis 连通性） |
| GET | `/api/sync/status` | 同步任务状态 |
| POST | `/api/sync/trigger` | 手动触发同步 |
| GET | `/api/settings/schedules` | 任务调度配置列表 |
| PUT | `/api/settings/schedules/:taskKey` | 更新任务调度配置（频率/启用状态） |
| GET | `/api/settings/ai-models` | AI 模型配置列表 |
| POST | `/api/settings/ai-models` | 新增 AI 模型配置 |
| PUT | `/api/settings/ai-models/:id` | 更新 AI 模型配置 |
| GET | `/api/settings/exchange-rates` | 汇率配置 |
| PUT | `/api/settings/exchange-rates` | 更新汇率 |

---

## 5. 页面结构

### 5.1 导航结构

```
侧边栏导航
├── 数据分析
│   ├── 📊 数据总览（首页仪表盘）
│   ├── 📈 店铺分析
│   ├── 🏷️ SKU 分析
│   └── 📋 订单管理
├── 广告中心
│   ├── 📢 广告概览
│   └── 🎬 素材分析
├── 价格管理
│   ├── 💲 价格监督
│   └── 📐 定价规则
└── 系统设置
    ├── 🏪 店铺管理
    ├── 👥 团队管理
    └── ⚙️ 系统配置（含 AI 模型设置、汇率、通知）
```

### 5.2 首页仪表盘

- **顶部指标卡片：** 今日订单数、销售额、广告费、毛利、价格告警数
- **趋势图：** 近 7 天销售/毛利趋势折线图
- **占比图：** 店铺销售额占比饼图
- **筛选：** 日期范围、站点、店铺
- **通知铃铛：** 顶栏显示未读通知数，点击展开通知面板

### 5.3 店铺分析

- 50 店铺数据排行榜（可按销售额/订单量/毛利率排序）
- 单店铺详情页：日/周/月趋势图，关键指标卡片
- 站点对比：印尼 vs 马来整体表现

### 5.4 SKU 分析

- SKU 排行榜（销量/销售额/毛利/毛利率）
- 爆款识别：自动标记高增长 SKU
- SKU 成本录入 / 批量导入（CSV 上传）
- 单 SKU 详情：多店铺表现对比

### 5.5 广告概览

- 广告花费 / ROI / ACOS 日报表
- 广告活动效果排行

### 5.6 素材分析

- 素材效果对比（视频/图片/标题的 CTR、CVR）
- AI 分析按钮：触发 AI 生成分析报告和优化建议
- 建议追踪：运营标记"已采纳/忽略"，追踪调整后效果

### 5.7 价格监督

- 告警列表：按未处理/已处理筛选
- 区分内部告警和竞品告警
- 一键跳转 Shopee 修改

### 5.8 定价规则

- 设置 SKU 统一定价标准（最低价 / 固定价）
- 批量设置

### 5.9 系统设置

- **店铺管理：** Shopee OAuth 授权流程、Token 状态监控、批量管理
- **团队管理：** 增删成员、分配角色、分配店铺权限
- **系统配置：** 数据同步频率（每个任务可单独配置触发时间和频率）、通知设置、汇率配置、AI 模型配置

---

## 6. 数据同步

### 6.1 任务调度架构

使用 **BullMQ**（基于 Redis）替代 node-cron，确保：
- 任务持久化：服务重启后任务不丢失
- 分布式锁：防止同一任务并发执行
- 失败重试：内置重试机制和死信队列
- 可观测性：任务状态、执行历史可查询

### 6.2 定时任务清单

所有定时任务的**触发时间和频率均可在系统设置中配置**，以下为默认值：

| 任务 | 任务 Key | 默认频率 | 说明 |
|------|---------|---------|------|
| 订单数据同步 | `sync_orders` | 每 30 分钟 | 增量拉取新增/更新订单，50 店串行约 5-10 分钟 |
| 广告数据同步 | `sync_ads` | 每天凌晨 2:00 | 拉取前一天广告投放数据，触发毛利汇总 |
| 商品数据同步 | `sync_products` | 每天凌晨 3:00 | 全量同步商品列表、价格、库存 |
| 内部价格巡检 | `check_internal_price` | 每天凌晨 4:00 | 商品同步后对比定价标准，生成告警 |
| 竞品价格监控 | `check_competitor_price` | 每 6 小时 | 手动录入竞品链接，定时抓取价格变化 |
| Token 自动刷新 | `refresh_tokens` | 每 3 小时 | 检查并刷新即将过期的店铺授权 Token |
| 数据归档 | `archive_data` | 每月 1 日 | 归档超过 12 个月的订单明细数据 |

### 6.2.1 任务调度配置

任务调度通过 `ScheduleConfig` 数据模型持久化存储，管理员可在"系统配置"页面调整：

- **频率类型：** 固定间隔（如每 N 分钟）或 Cron 表达式（如 `0 2 * * *`）
- **启用/禁用：** 可单独开关某个任务
- **手动触发：** 支持通过后台一键手动执行任何任务
- **修改生效：** 配置修改后 BullMQ 自动更新 repeatable job，无需重启服务

### 6.3 Shopee Open API 对接

- 使用 Shopee Open Platform V2 API
- 每个店铺通过 OAuth 2.0 授权获取 Access Token
- 主要使用的 API 端点：
  - `order.get_order_list` — 订单列表
  - `order.get_order_detail` — 订单详情
  - `product.get_item_list` — 商品列表
  - `product.get_item_base_info` — 商品详情
  - `ads.get_performance` — 广告效果数据
- API 频率限制：每店铺约 1 请求/秒

### 6.4 Shopee OAuth 2.0 授权流程

1. **发起授权：** 管理员在"店铺管理"页面点击"添加店铺"，系统生成 Shopee 授权 URL（含 App Key + Redirect URI）
2. **用户授权：** 跳转到 Shopee 登录页，卖家登录并授权
3. **回调处理：** Shopee 回调 `/api/shops/auth/callback`，携带 authorization code
4. **换取 Token：** 后端用 code 换取 access_token + refresh_token，加密存储
5. **Token 刷新：** Shopee access_token 有效期约 4 小时，refresh_token 约 30 天。系统每 3 小时检查并自动刷新
6. **过期处理：** 若 refresh_token 过期（30 天未使用），标记店铺为 TOKEN_EXPIRED，通知管理员重新授权
7. **批量授权：** 50 个店铺需逐一授权，系统提供授权进度追踪页面

### 6.5 竞品价格监控方案

竞品价格监控通过以下方式实现：

- **手动录入竞品链接：** 运营在系统中添加需要监控的竞品 Shopee 商品链接
- **公开 API 获取价格：** 通过 Shopee 公开的商品详情页 API（无需授权）获取价格信息
- **风险与缓解：**
  - Shopee 可能限制高频请求，采用随机延迟（2-5 秒间隔）和代理轮转
  - 如果公开 API 不可用，降级为提醒运营手动检查
  - 每次请求记录成功/失败状态，连续失败时降低频率
- **替代方案：** 如果自动抓取不稳定，系统支持运营手动录入竞品价格

### 6.6 错误处理

- **重试机制：** BullMQ 内置重试，配置 3 次重试（指数退避：1s → 2s → 4s）
- **部分失败：** 单店铺失败不影响其他店铺，记录错误日志继续执行
- **同步状态：** 每次同步写入 SyncLog 表，后台"同步状态"页面可查看执行历史
- **连续失败告警：** 同一店铺连续失败超过 3 次，创建 Notification 通知管理员
- **死信队列：** 重试耗尽的任务进入死信队列，管理员可在后台查看和重新触发

### 6.7 数据保留策略

- **订单明细数据：** 保留 12 个月，超过 12 个月的订单明细归档到 `OrderArchive` 表
- **汇总统计数据：** 永久保留（按日/月维度的聚合数据量小）
- **广告日数据：** 保留 12 个月
- **同步日志：** 保留 3 个月
- **归档任务：** 每月 1 日自动执行，将过期数据迁移到归档表

---

## 7. 权限系统

### 7.1 角色定义

| 角色 | 说明 |
|------|------|
| ADMIN | 超级管理员，全部权限，含系统配置和店铺授权 |
| MANAGER | 主管，可查看所有店铺数据，可管理团队和定价规则 |
| OPERATOR | 运营，只能查看被分配的店铺数据 |

### 7.2 权限矩阵

| 功能 | ADMIN | MANAGER | OPERATOR |
|------|-------|---------|----------|
| 数据总览（全部店铺） | ✔ | ✔ | ✘ |
| 数据总览（分配的店铺） | ✔ | ✔ | ✔ |
| 店铺/SKU 分析 | ✔ | ✔ | 仅分配店铺 |
| 广告/素材分析 | ✔ | ✔ | 仅分配店铺 |
| 价格监督（查看） | ✔ | ✔ | ✔ |
| 定价规则设置 | ✔ | ✔ | ✘ |
| SKU 成本价录入 | ✔ | ✔ | ✘ |
| 店铺授权管理 | ✔ | ✘ | ✘ |
| 团队管理 | ✔ | ✔ | ✘ |
| 系统配置 | ✔ | ✘ | ✘ |

### 7.3 数据隔离

- OPERATOR 通过 `UserShopAssignment` 关联表控制可见的店铺范围
- 所有数据查询 API 自动附加店铺过滤条件
- 中间件层统一校验角色和数据访问权限

---

## 8. AI 素材分析

### 8.1 工作流

1. **数据积累：** 系统自动同步广告效果数据，关联到商品素材（CTR / CVR / ROAS）
2. **AI 分析：** 运营点击"AI 分析"按钮，系统将素材信息 + 效果数据发送给 AI 模型，生成分析报告和优化建议
3. **运营执行：** 运营查看 AI 建议，标记"采纳"或"忽略"，去 Shopee 后台调整素材
4. **效果追踪：** 调整后持续采集新数据，对比调整前后效果变化，形成优化闭环

### 8.2 AI 分析内容

- **视频素材：** 提取关键帧（封面、第 3 秒、中间帧、结尾帧），发送给支持 Vision 的 AI 模型分析封面吸引力、产品展示方式、时长建议
- **图片素材：** 直接发送图片 URL 或 base64 给 AI 模型，分析主图清晰度、卖点突出度、文案排版、与竞品对比
- **标题优化：** 纯文本分析，关键词覆盖、标题结构、搜索匹配度、长度建议
- **综合建议：** 基于同类 SKU 的 Top 表现素材特征，给出具体优化方向

### 8.3 多模态处理

- **图片分析：** 使用支持 Vision 的模型（如 Claude Sonnet、GPT-4o），通过图片 URL 或 base64 编码发送
- **视频分析：** 系统使用 ffmpeg 提取关键帧（封面帧、第 3 秒帧、中间帧、结尾帧共 4 张），将关键帧图片发送给 Vision 模型分析
- **标题分析：** 纯文本任务，任何模型均可处理
- **模型选择：** 系统根据素材类型自动选择合适的模型——图片/视频分析需要 `supportsVision=true` 的模型，标题分析可用任意模型

### 8.4 AI 模型配置

系统设置中提供 AI 模型配置页面：

- **模型选择：** 支持 Claude / GPT / 其他兼容 OpenAI 格式的模型
- **API 配置：** API Key（加密存储）、API Base URL、模型名称
- **参数调整：** Temperature、Max Tokens 等
- **Vision 标记：** 标记模型是否支持图片输入
- **多模型支持：** 可配置多个模型，设置默认模型，不同分析任务可选用不同模型

---

## 9. 毛利计算

### 9.1 公式

```
毛利 = 销售额 - 商品成本 - 平台佣金 - 广告费 - 物流费
```

### 9.2 数据来源

| 成本项 | 来源 |
|--------|------|
| 销售额 | Order.totalAmount（Shopee API） |
| 商品成本 | OrderItem.costPrice × quantity（人工录入 SKU 成本价） |
| 平台佣金 | Order.commission（Shopee API） |
| 广告费 | AdDailyStats.cost 按日汇总（Shopee API） |
| 物流费 | Order.shippingFee（Shopee API） |

### 9.3 多货币处理

- **存储约定：** 所有金额以店铺本地货币存储（印尼店 = IDR，马来店 = MYR）
- **货币识别：** 通过 `Shop.currency` 字段（由 `Shop.region` 决定）确定币种
- **汇率转换：** ExchangeRate 表存储每日汇率，管理员可手动更新
- **展示逻辑：** 聚合展示时按查询时的汇率转换为统一货币（默认 CNY），单店铺页面显示本地货币

### 9.4 汇总维度

- 按天 / 周 / 月汇总
- 按店铺 / SKU / 站点维度聚合
- 支持多货币（IDR / MYR），通过 ExchangeRate 表转换为统一货币展示

---

## 10. 通知系统

### 10.1 通知类型

| 类型 | 触发条件 | 接收者 |
|------|---------|--------|
| PRICE_ALERT | 检测到低于定价标准的商品 | 相关店铺运营 + 主管 |
| SYNC_ERROR | 同步任务连续失败 3 次 | ADMIN |
| TOKEN_EXPIRED | 店铺 Token 过期 | ADMIN |
| SYSTEM | 系统公告、数据归档完成等 | 全体用户 |

### 10.2 通知渠道

- **站内通知（V1）：** 顶栏通知铃铛 + 通知面板，存储在 Notification 表
- **邮件通知（V2，可选）：** 通过 SMTP 发送关键告警邮件，用户可在设置中开启/关闭

### 10.3 通知行为

- 未读通知在顶栏显示红点 + 数字角标
- 点击通知跳转到相关页面（如价格告警详情）
- 支持"全部已读"操作

---

## 11. 部署与运维

### 11.1 部署方案

- **容器化：** 使用 Docker + docker-compose 打包应用、PostgreSQL、Redis
- **云服务器：** 推荐 2 核 4G 起步（阿里云/腾讯云/AWS Lightsail）
- **域名 + HTTPS：** 配置域名和 SSL 证书，通过 Nginx 反向代理

### 11.2 环境管理

- **开发环境：** 本地 Docker Compose
- **生产环境：** 云服务器 Docker Compose
- **环境变量：** 通过 `.env` 文件管理敏感配置（数据库密码、API Key 等）

### 11.3 数据库备份

- 每日自动备份 PostgreSQL 数据（pg_dump）
- 保留最近 7 天的备份文件
- 备份文件存储在云服务器本地 + 对象存储（如 S3/OSS）

### 11.4 可观测性

- **结构化日志：** Pino 输出 JSON 格式日志，便于搜索和分析
- **错误追踪：** Sentry 捕获未处理异常，自动告警
- **健康检查：** `/api/health` 端点检查 DB + Redis 连通性，可接入外部监控（如 UptimeRobot）
- **同步监控：** SyncLog 表记录每次同步执行情况，后台可视化展示

---

## 12. 初始化与数据迁移

### 12.1 首次部署

1. 运行 `prisma migrate deploy` 创建数据库表
2. 运行种子脚本创建默认 ADMIN 账号
3. 管理员登录后逐一授权 50 个 Shopee 店铺
4. 配置 AI 模型和汇率

### 12.2 历史数据回填

- 店铺授权后，系统自动触发历史数据回填任务
- 通过 Shopee API 拉取最近 3 个月的历史订单（API 限制最多查询 15 天内的订单列表，需分批拉取）
- 运营通过 CSV 批量导入 SKU 成本价
- 历史广告数据同样按日期分批拉取
