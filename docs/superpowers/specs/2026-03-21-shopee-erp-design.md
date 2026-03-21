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
| 缓存 | Redis | 会话缓存、任务队列 |
| 认证 | NextAuth.js | 邮箱/密码登录 |
| 定时任务 | node-cron | 数据同步、价格巡检 |
| AI | 可配置（Claude / GPT / 其他） | 素材分析、运营建议 |
| 图表 | Recharts | 数据可视化 |
| 部署 | 云服务器 | 浏览器访问 |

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
PostgreSQL（主库）+ Redis（缓存/队列）
    ↓
外部服务：Shopee Open API / AI API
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
│   ├── cron/                 # 定时任务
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
| assignedShopIds | String[] | 分配的店铺 ID 列表（OPERATOR 用） |
| status | Enum: ACTIVE / DISABLED | 账号状态 |
| createdAt | DateTime | 创建时间 |

### 3.2 Shop（店铺）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| shopId | BigInt (Unique) | Shopee 店铺 ID |
| name | String | 店铺名称 |
| region | Enum: ID / MY | 站点 |
| accessToken | String | 加密存储的 Access Token |
| refreshToken | String | 加密存储的 Refresh Token |
| tokenExpiresAt | DateTime | Token 过期时间 |
| lastSyncAt | DateTime | 最后同步时间 |
| status | Enum: ACTIVE / TOKEN_EXPIRED / DISABLED | 状态 |
| createdAt | DateTime | 创建时间 |

### 3.3 Product（商品）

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

### 3.4 SKU（规格）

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
| updatedAt | DateTime | 更新时间 |

### 3.5 Order（订单）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| shopId | String (FK → Shop) | 所属店铺 |
| orderSn | String (Unique) | Shopee 订单号 |
| status | String | 订单状态 |
| totalAmount | Decimal | 订单总额 |
| shippingFee | Decimal | 物流费用 |
| commission | Decimal | 平台佣金 |
| currency | Enum: IDR / MYR | 货币 |
| createdAt | DateTime | 下单时间 |
| paidAt | DateTime | 付款时间 |

### 3.6 OrderItem（订单明细）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| orderId | String (FK → Order) | 所属订单 |
| skuId | String (FK → SKU) | 关联 SKU |
| quantity | Int | 购买数量 |
| price | Decimal | 成交单价 |
| costPrice | Decimal | 成本价快照 |
| subtotal | Decimal | 小计金额 |

### 3.7 AdCampaign（广告活动）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| shopId | String (FK → Shop) | 所属店铺 |
| campaignId | BigInt | Shopee 广告活动 ID |
| type | Enum: SEARCH / DISCOVERY | 搜索广告/发现广告 |
| status | String | 投放状态 |
| dailyBudget | Decimal | 日预算 |
| createdAt | DateTime | 创建时间 |

### 3.8 AdDailyStats（广告日数据）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| campaignId | String (FK → AdCampaign) | 所属广告活动 |
| date | Date | 数据日期 |
| impressions | Int | 曝光数 |
| clicks | Int | 点击数 |
| cost | Decimal | 花费 |
| conversions | Int | 转化数 |
| revenue | Decimal | 广告带来的收入 |

### 3.9 PriceAlert（价格告警）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (PK) | 主键 |
| productId | String (FK → Product) | 关联商品 |
| shopId | String (FK → Shop, Nullable) | 所属店铺（竞品时为空） |
| sourceUrl | String | 商品链接 |
| currentPrice | Decimal | 当前检测价格 |
| standardPrice | Decimal | 定价标准 |
| type | Enum: INTERNAL / COMPETITOR | 内部 / 竞品 |
| status | Enum: PENDING / RESOLVED | 未处理 / 已处理 |
| detectedAt | DateTime | 发现时间 |
| resolvedAt | DateTime | 处理时间 |

### 3.10 Creative（素材）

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
| analyzedAt | DateTime | 最后分析时间 |

---

## 4. 页面结构

### 4.1 导航结构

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
    └── ⚙️ 系统配置（含 AI 模型设置）
```

### 4.2 首页仪表盘

- **顶部指标卡片：** 今日订单数、销售额、广告费、毛利、价格告警数
- **趋势图：** 近 7 天销售/毛利趋势折线图
- **占比图：** 店铺销售额占比饼图
- **筛选：** 日期范围、站点、店铺

### 4.3 店铺分析

- 50 店铺数据排行榜（可按销售额/订单量/毛利率排序）
- 单店铺详情页：日/周/月趋势图，关键指标卡片
- 站点对比：印尼 vs 马来整体表现

### 4.4 SKU 分析

- SKU 排行榜（销量/销售额/毛利/毛利率）
- 爆款识别：自动标记高增长 SKU
- SKU 成本录入 / 批量导入
- 单 SKU 详情：多店铺表现对比

### 4.5 广告概览

- 广告花费 / ROI / ACOS 日报表
- 广告活动效果排行

### 4.6 素材分析

- 素材效果对比（视频/图片/标题的 CTR、CVR）
- AI 分析按钮：触发 AI 生成分析报告和优化建议
- 建议追踪：运营标记"已采纳/忽略"，追踪调整后效果

### 4.7 价格监督

- 告警列表：按未处理/已处理筛选
- 区分内部告警和竞品告警
- 一键跳转 Shopee 修改

### 4.8 定价规则

- 设置 SKU 统一定价标准（最低价 / 固定价）
- 批量设置

### 4.9 系统设置

- **店铺管理：** Shopee OAuth 授权流程、Token 状态监控、批量管理
- **团队管理：** 增删成员、分配角色、分配店铺权限
- **系统配置：** 数据同步频率、通知设置、汇率配置、AI 模型配置

---

## 5. 数据同步

### 5.1 定时任务清单

| 任务 | 频率 | 说明 |
|------|------|------|
| 订单数据同步 | 每 30 分钟 | 增量拉取新增/更新订单，50 店串行约 5-10 分钟 |
| 广告数据同步 | 每天凌晨 2:00 | 拉取前一天广告投放数据，触发毛利汇总 |
| 商品数据同步 | 每天凌晨 3:00 | 全量同步商品列表、价格、库存 |
| 内部价格巡检 | 每天凌晨 4:00 | 商品同步后对比定价标准，生成告警 |
| 竞品价格监控 | 每 6 小时 | 抓取竞品链接价格，对比后生成告警 |
| Token 自动刷新 | 每 3 小时 | 检查并刷新即将过期的店铺授权 Token |

### 5.2 Shopee Open API 对接

- 使用 Shopee Open Platform V2 API
- 每个店铺通过 OAuth 2.0 授权获取 Access Token
- 主要使用的 API 端点：
  - `order.get_order_list` — 订单列表
  - `order.get_order_detail` — 订单详情
  - `product.get_item_list` — 商品列表
  - `product.get_item_base_info` — 商品详情
  - `ads.get_performance` — 广告效果数据
- API 频率限制：每店铺约 1 请求/秒

### 5.3 错误处理

- **重试机制：** API 调用失败自动重试 3 次（指数退避：1s → 2s → 4s）
- **部分失败：** 单店铺失败不影响其他店铺，记录错误日志继续执行
- **同步状态：** 每次同步记录开始/结束时间、成功/失败计数，后台可查看
- **连续失败告警：** 同一店铺连续失败超过 3 次，通知管理员

---

## 6. 权限系统

### 6.1 角色定义

| 角色 | 说明 |
|------|------|
| ADMIN | 超级管理员，全部权限，含系统配置和店铺授权 |
| MANAGER | 主管，可查看所有店铺数据，可管理团队和定价规则 |
| OPERATOR | 运营，只能查看被分配的店铺数据 |

### 6.2 权限矩阵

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

### 6.3 数据隔离

- OPERATOR 通过 `assignedShopIds` 控制可见的店铺范围
- 所有数据查询 API 自动附加店铺过滤条件
- 中间件层统一校验角色和数据访问权限

---

## 7. AI 素材分析

### 7.1 工作流

1. **数据积累：** 系统自动同步广告效果数据，关联到商品素材（CTR / CVR / ROAS）
2. **AI 分析：** 运营点击"AI 分析"按钮，系统将素材信息 + 效果数据发送给 AI 模型，生成分析报告和优化建议
3. **运营执行：** 运营查看 AI 建议，标记"采纳"或"忽略"，去 Shopee 后台调整素材
4. **效果追踪：** 调整后持续采集新数据，对比调整前后效果变化，形成优化闭环

### 7.2 AI 分析内容

- **视频素材：** 封面吸引力、前 3 秒留存、产品展示方式、时长建议
- **图片素材：** 主图清晰度、卖点突出度、文案排版、与竞品对比
- **标题优化：** 关键词覆盖、标题结构、搜索匹配度、长度建议
- **综合建议：** 基于同类 SKU 的 Top 表现素材特征，给出具体优化方向

### 7.3 AI 模型配置

系统设置中提供 AI 模型配置页面：

- **模型选择：** 支持 Claude / GPT / 其他兼容 OpenAI 格式的模型
- **API 配置：** API Key、API Base URL、模型名称
- **参数调整：** Temperature、Max Tokens 等
- **多模型支持：** 可配置多个模型，设置默认模型，不同分析任务可选用不同模型

---

## 8. 毛利计算

### 8.1 公式

```
毛利 = 销售额 - 商品成本 - 平台佣金 - 广告费 - 物流费
```

### 8.2 数据来源

| 成本项 | 来源 |
|--------|------|
| 销售额 | Order.totalAmount（Shopee API） |
| 商品成本 | OrderItem.costPrice × quantity（人工录入 SKU 成本价） |
| 平台佣金 | Order.commission（Shopee API） |
| 广告费 | AdDailyStats.cost 按日汇总（Shopee API） |
| 物流费 | Order.shippingFee（Shopee API） |

### 8.3 汇总维度

- 按天 / 周 / 月汇总
- 按店铺 / SKU / 站点维度聚合
- 支持多货币（IDR / MYR），可配置汇率转换为统一货币展示
