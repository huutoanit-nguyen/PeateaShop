import { useEffect, useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Link } from 'react-router-dom'
import { dashboardService } from '../../services/api'
import type { DashboardData, Order } from '../../types'

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PENDING:    { label: 'Chờ duyệt',    className: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20' },
  PROCESSING: { label: 'Đang xử lý',  className: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20' },
  SHIPPED:    { label: 'Đang giao',   className: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20' },
  COMPLETED:  { label: 'Hoàn thành',  className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20' },
  CANCELLED:  { label: 'Đã hủy',      className: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20' },
}

const PAYMENT_STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PAID:    { label: 'Đã thanh toán',  className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20' },
  PENDING: { label: 'Chờ thanh toán', className: 'bg-gray-500/10 text-gray-600 dark:text-gray-300 border border-gray-500/20' },
  FAILED:  { label: 'Thất bại',        className: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20' },
}

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  COD: 'COD',
  BANK_TRANSFER: 'Chuyển khoản',
}

const MOCK_DASH: DashboardData = {
  totalOrders: 142, pendingOrders: 18, processingOrders: 7,
  todayRevenue: 12580000, totalCustomers: 89, newTaobaoOrders: 5,
  dailyOrderStats: [
    { date: 'T2', count: 12 }, { date: 'T3', count: 19 }, { date: 'T4', count: 8 },
    { date: 'T5', count: 25 }, { date: 'T6', count: 31 }, { date: 'T7', count: 22 }, { date: 'CN', count: 15 },
  ],
  recentOrders: [
    { id: 1, orderCode: 'SH-001', userId: 1, recipientName: 'Nguyễn Minh Anh', items: [], subtotal: 189000, shippingFee: 30000, total: 219000, status: 'PENDING', paymentMethod: 'COD', paymentStatus: 'PENDING', shippingAddress: '', shippingCity: '', shippingProvince: '', recipientPhone: '', createdAt: '2024-01-15T10:30:00', updatedAt: '' },
    { id: 2, orderCode: 'SH-002', userId: 2, recipientName: 'Trần Thảo Ly', items: [], subtotal: 349000, shippingFee: 30000, total: 379000, status: 'PROCESSING', paymentMethod: 'BANK_TRANSFER', paymentStatus: 'PAID', shippingAddress: '', shippingCity: '', shippingProvince: '', recipientPhone: '', createdAt: '2024-01-15T09:15:00', updatedAt: '' },
    { id: 3, orderCode: 'SH-003', userId: 3, recipientName: 'Lê Hoàng Nam', items: [], subtotal: 420000, shippingFee: 30000, total: 450000, status: 'SHIPPED', paymentMethod: 'BANK_TRANSFER', paymentStatus: 'PAID', shippingAddress: '', shippingCity: '', shippingProvince: '', recipientPhone: '', createdAt: '2024-01-14T16:00:00', updatedAt: '' },
    { id: 4, orderCode: 'SH-004', userId: 4, recipientName: 'Phạm Thuỳ Linh', items: [], subtotal: 280000, shippingFee: 30000, total: 310000, status: 'COMPLETED', paymentMethod: 'COD', paymentStatus: 'PAID', shippingAddress: '', shippingCity: '', shippingProvince: '', recipientPhone: '', createdAt: '2024-01-14T11:00:00', updatedAt: '' },
  ] as Order[],
}

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardData>(MOCK_DASH)

  useEffect(() => {
    dashboardService.get().then(r => setData(r.data.data ?? MOCK_DASH)).catch(() => {})
  }, [])

  const quickNav = [
    { to: '/admin/orders',    title: 'Đơn hàng',       badge: 'Đơn chờ xử lý', count: data.pendingOrders,   sub: 'cần duyệt & đóng gói' },
    { to: '/admin/taobao',    title: 'Đặt hộ Taobao',  badge: 'Yêu cầu mới',    count: data.newTaobaoOrders, sub: 'chờ kiểm tra link' },
    { to: '/admin/products',  title: 'Kho sản phẩm',   badge: 'Danh mục',       count: null,                 sub: 'cập nhật giá & tồn kho' },
    { to: '/admin/customers', title: 'Khách hàng',     badge: 'Thành viên',     count: data.totalCustomers,  sub: 'tài khoản đã đăng ký' },
  ]

  const metrics = [
    { label: 'Doanh thu hôm nay', value: `${(data.todayRevenue ?? 0).toLocaleString('vi-VN')}₫`, sub: 'Tính theo đơn hoàn thành', isHighlight: true },
    { label: 'Đơn chờ duyệt', value: (data.pendingOrders ?? 0).toLocaleString('vi-VN'), sub: 'Cần xác nhận đơn', isAlert: (data.pendingOrders ?? 0) > 0 },
    { label: 'Đang xử lý', value: (data.processingOrders ?? 0).toLocaleString('vi-VN'), sub: 'Đang đóng gói & gửi đi' },
    { label: 'Taobao chờ báo giá', value: (data.newTaobaoOrders ?? 0).toLocaleString('vi-VN'), sub: 'Yêu cầu gửi từ khách', isAlert: (data.newTaobaoOrders ?? 0) > 0 },
    { label: 'Tổng khách hàng', value: (data.totalCustomers ?? 0).toLocaleString('vi-VN'), sub: 'Đã mở tài khoản Peatea' },
  ]

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-b border-line pb-4">
        <div>
          <h1 className="text-2xl font-serif font-normal text-ink tracking-tight">Tổng quan quản trị</h1>
          <p className="text-xs text-muted mt-1 font-sans">Theo dõi hoạt động kinh doanh, tiến độ xử lý đơn và dịch vụ mua hộ trong ngày.</p>
        </div>
        <div className="self-start sm:self-auto flex items-center gap-2">
          <span className="text-[11px] font-medium text-muted bg-surface px-3 py-1.5 rounded-pill border border-line">
            Hôm nay: {new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}
          </span>
        </div>
      </div>

      {/* Quick Operational Tiles - Pure Typography & Clarity without Icons */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {quickNav.map(item => (
          <Link
            key={item.to}
            to={item.to}
            className="bg-surface rounded-md p-4 border border-line transition-all duration-normal hover:border-olive hover:shadow-sm flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted group-hover:text-olive transition-colors">
                {item.badge}
              </span>
              <span className="text-xs text-muted group-hover:text-ink group-hover:translate-x-0.5 transition-all">
                →
              </span>
            </div>
            <div className="mt-4">
              <div className="text-2xl font-bold text-ink tabular-nums tracking-tight">
                {item.count !== null ? item.count : 'Quản lý'}
              </div>
              <p className="text-xs text-ink font-medium mt-1">
                {item.title}
              </p>
              <p className="text-[11px] text-muted mt-0.5 truncate">
                {item.sub}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* KPI Metric Strip - Clean & Focused without Icons */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {metrics.map(m => (
          <div
            key={m.label}
            className={`bg-surface rounded-md p-4 border border-line flex flex-col justify-between transition-colors ${
              m.isHighlight ? 'bg-surface-lifted/40' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                {m.label}
              </span>
              {m.isAlert && (
                <span className="inline-block w-2 h-2 rounded-pill bg-amber-500 animate-pulse" title="Cần thao tác" />
              )}
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-ink tabular-nums tracking-tight font-serif">
                {m.value}
              </div>
              <p className="text-[11px] text-muted mt-1 truncate">
                {m.sub}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Analytics & Status Section */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Weekly Trend Chart */}
        <div className="lg:col-span-2 bg-surface rounded-md p-5 border border-line">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Số lượng đơn hàng 7 ngày qua</h2>
              <p className="text-xs text-muted mt-0.5">Xu hướng đơn đặt hàng qua website Peatea</p>
            </div>
            <span className="text-[11px] font-medium text-muted bg-surface-lifted px-2.5 py-1 rounded-pill border border-line">
              7 ngày gần nhất
            </span>
          </div>

          <ResponsiveContainer width="100%" height={210}>
            <AreaChart data={data.dailyOrderStats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="chartOliveGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#46583f" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#46583f" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} opacity={0.6} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid var(--line)',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--ink)',
                  fontSize: '12px',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.06)'
                }}
                formatter={(value: any) => [`${value} đơn`, 'Số đơn']}
              />
              <Area type="monotone" dataKey="count" stroke="#46583f" strokeWidth={2.2} fill="url(#chartOliveGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Status Distribution Summary */}
        <div className="bg-surface rounded-md p-5 border border-line flex flex-col justify-between">
          <div>
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-ink">Trạng thái xử lý</h2>
              <p className="text-xs text-muted mt-0.5">Tiến độ đơn hàng và mua hộ Taobao</p>
            </div>
            <div className="space-y-2.5">
              {[
                { label: 'Chờ duyệt', count: data.pendingOrders, dot: 'bg-amber-400', desc: 'Đơn mới cần gọi xác nhận' },
                { label: 'Đang chuẩn bị hàng', count: data.processingOrders, dot: 'bg-sky-500', desc: 'Đang đóng gói trong kho' },
                { label: 'Taobao chờ báo giá', count: data.newTaobaoOrders, dot: 'bg-rose-400', desc: 'Khách gửi link cần tính phí' },
              ].map(s => (
                <div key={s.label} className="p-3 rounded-md bg-surface-lifted/50 border border-line/60 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-pill ${s.dot}`} />
                      <span className="text-xs font-medium text-ink">{s.label}</span>
                    </div>
                    <p className="text-[10px] text-muted mt-0.5 ml-4">{s.desc}</p>
                  </div>
                  <span className="text-base font-bold text-ink tabular-nums">{s.count}</span>
                </div>
              ))}
            </div>
          </div>
          <Link
            to="/admin/orders"
            className="mt-4 pt-3 border-t border-line text-xs font-medium text-olive hover:text-ink transition-colors flex items-center justify-between group"
          >
            <span>Đi tới trang quản lý chi tiết</span>
            <span className="group-hover:translate-x-0.5 transition-transform">→</span>
          </Link>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-surface rounded-md border border-line overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-ink">Đơn hàng mới tạo</h2>
            <p className="text-xs text-muted mt-0.5">Danh sách các đơn gần nhất trên hệ thống Peatea</p>
          </div>
          <Link
            to="/admin/orders"
            className="text-xs font-medium text-olive hover:text-ink transition-colors flex items-center gap-1 group"
          >
            <span>Xem tất cả danh sách</span>
            <span className="group-hover:translate-x-0.5 transition-transform">→</span>
          </Link>
        </div>

        {data.recentOrders.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm text-ink font-medium">Chưa có đơn hàng nào</p>
            <p className="text-xs text-muted mt-1">Các đơn hàng mới của khách sẽ xuất hiện tại đây.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface-lifted/40 text-left text-[11px] text-muted font-semibold uppercase tracking-wider border-b border-line">
                  <th className="px-5 py-3">Mã đơn</th>
                  <th className="px-5 py-3">Người nhận</th>
                  <th className="px-5 py-3">Phương thức</th>
                  <th className="px-5 py-3">Tổng thanh toán</th>
                  <th className="px-5 py-3">Thanh toán</th>
                  <th className="px-5 py-3">Trạng thái</th>
                  <th className="px-5 py-3 text-right">Ngày đặt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {data.recentOrders.map(o => {
                  const statusInfo = STATUS_CONFIG[o.status] || { label: o.status, className: 'bg-gray-100 text-gray-700' }
                  const paymentInfo = PAYMENT_STATUS_CONFIG[o.paymentStatus] || { label: o.paymentStatus, className: 'bg-gray-100 text-gray-700' }
                  return (
                    <tr key={o.id} className="hover:bg-surface-lifted/50 transition-colors">
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs font-semibold text-olive">
                          {o.orderCode}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-ink font-medium">
                        {o.recipientName}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-muted">
                        {PAYMENT_METHOD_LABEL[o.paymentMethod] || o.paymentMethod}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-ink tabular-nums">
                        {o.total.toLocaleString('vi-VN')}₫
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-pill ${paymentInfo.className}`}>
                          {paymentInfo.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-pill ${statusInfo.className}`}>
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs text-muted tabular-nums">
                        {new Date(o.createdAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
