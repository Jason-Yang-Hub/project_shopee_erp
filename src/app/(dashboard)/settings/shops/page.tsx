import { prisma } from '@/lib/prisma'

export default async function ShopSettingsPage() {
  const shops = await prisma.shop.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      shopId: true,
      region: true,
      currency: true,
      status: true,
    },
  })

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">店铺管理</h1>
        <p className="mt-2 text-sm text-slate-500">当前仅提供列表浏览，后续任务再补充授权与创建流程。</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-slate-600">名称</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Shopee ID</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">站点</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">货币</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">状态</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shops.map((shop) => (
              <tr key={shop.id}>
                <td className="px-4 py-3 text-slate-900">{shop.name}</td>
                <td className="px-4 py-3 text-slate-600">{shop.shopId.toString()}</td>
                <td className="px-4 py-3 text-slate-600">{shop.region}</td>
                <td className="px-4 py-3 text-slate-600">{shop.currency}</td>
                <td className="px-4 py-3 text-slate-600">{shop.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
