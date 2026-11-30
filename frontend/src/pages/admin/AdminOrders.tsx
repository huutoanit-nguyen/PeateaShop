import { useEffect, useState } from 'react'
import { Search, X, ChevronDown } from 'lucide-react'
import { orderService } from '../../services/api'
import type { Order } from '../../types'
import toast from 'react-hot-toast'

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PENDING:    { label: 'Chờ duyệt',    className: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20' },
  PROCESSING: { label: 'Đang xử lý',  className: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20' },
  SHIPPED:    { label: 'Đang giao',   className: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20' },
  COMPLETED:  { label: 'Hoàn thành',  className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20' },
  CANCELLED:  { label: 'Đã hủy',      className: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20' },
}

const STATUSES = [
  { value: 'PENDING', label: 'Chờ duyệt' },
  { value: 'PROCESSING', label: 'Đang xử lý' },
  { value: 'SHIPPED', label: 'Đang giao' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
]

const MOCK: Order[] = [
  { id:1, userId:1, orderCode:'SH-001', recipientName:'Nguyễn Văn A', recipientPhone:'0901234567', shippingAddress:'123 Đường ABC', shippingCity:'Quận 1', shippingProvince:'TP. Hồ Chí Minh', subtotal:189000, shippingFee:30000, total:219000, status:'PENDING', paymentMethod:'COD', paymentStatus:'PENDING', items:[], createdAt:'2024-01-15T10:30:00', updatedAt:'' },
  { id:2, userId:2, orderCode:'SH-002', recipientName:'Trần Thị B', recipientPhone:'0912345678', shippingAddress:'456 Đường XYZ', shippingCity:'Hoàn Kiếm', shippingProvince:'Hà Nội', subtotal:349000, shippingFee:30000, total:379000, status:'PROCESSING', paymentMethod:'BANK_TRANSFER', paymentStatus:'PAID', items:[], createdAt:'2024-01-15T09:15:00', updatedAt:'' },
  { id:3, userId:3, orderCode:'SH-003', recipientName:'Lê Văn C', recipientPhone:'0923456789', shippingAddress:'789 Đường DEF', shippingCity:'Hải Châu', shippingProvince:'Đà Nẵng', subtotal:420000, shippingFee:30000, total:450000, status:'SHIPPED', paymentMethod:'BANK_TRANSFER', paymentStatus:'PAID', items:[], createdAt:'2024-01-14T16:00:00', updatedAt:'' },
  { id:4, userId:4, orderCode:'SH-004', recipientName:'Phạm Thị D', recipientPhone:'0934567890', shippingAddress:'321 Đường GHI', shippingCity:'Ninh Kiều', shippingProvince:'Cần Thơ', subtotal:280000, shippingFee:30000, total:310000, status:'COMPLETED', paymentMethod:'COD', paymentStatus:'PAID', items:[], createdAt:'2024-01-14T11:00:00', updatedAt:'' },
]

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState<Order | null>(null)
  const [newStatus, setNewStatus] = useState('')
  const [adminNote, setAdminNote] = useState('')
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    orderService.getAll({ keyword, status: statusFilter || undefined })
      .then(r => setOrders(r.data.data?.content ?? MOCK))
      .catch(() => setOrders(MOCK))
  }, [keyword, statusFilter])

  const filtered = orders.filter(o =>
    (!keyword || o.orderCode.includes(keyword) || o.recipientName.toLowerCase().includes(keyword.toLowerCase())) &&
    (!statusFilter || o.status === statusFilter)
  )

  const handleUpdate = async () => {
    if (!selected || !newStatus) return
    setUpdating(true)
    try {
      await orderService.updateStatus(selected.id, newStatus, adminNote)
      setOrders(os => os.map(o => o.id === selected.id ? { ...o, status: newStatus as Order['status'], adminNote } : o))
      toast.success('Đã cập nhật trạng thái đơn hàng')
      setSelected(null)
    } catch {
      toast.error('Có lỗi xảy ra, vui lòng thử lại', { id: 'global-error' })
    } finally { setUpdating(false) }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-line pb-4">
        <h1 className="text-xl font-serif font-normal text-ink tracking-tight">Quản lý đơn hàng</h1>
      </div>

      {/* Filters */}
      <div className="bg-surface rounded-md p-3.5 border border-line flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            className="w-full bg-surface-lifted border border-line rounded-md pl-9 pr-4 py-2 text-sm text-ink focus:outline-none focus:border-olive"
            placeholder="Tìm mã đơn hoặc khách hàng..."
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
          />
        </div>
        <select
          className="bg-surface-lifted border border-line rounded-md px-4 py-2 text-sm text-ink focus:outline-none focus:border-olive"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="">Tất cả trạng thái</option>
          {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-surface rounded-md border border-line overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-lifted/40 text-[11px] text-muted font-semibold uppercase tracking-wider text-left border-b border-line">
                {['Mã đơn', 'Khách hàng', 'Số điện thoại', 'Tổng tiền', 'Thanh toán', 'Trạng thái', 'Ngày tạo', 'Thao tác'].map(h => (
                  <th key={h} className="px-5 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {filtered.map(o => {
                const statusInfo = STATUS_CONFIG[o.status] || { label: o.status, className: 'bg-gray-100 text-gray-700' }
                return (
                  <tr key={o.id} className="hover:bg-surface-lifted/50 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-olive">{o.orderCode}</td>
                    <td className="px-5 py-3.5 font-medium text-ink">{o.recipientName}</td>
                    <td className="px-5 py-3.5 text-muted text-xs">{o.recipientPhone}</td>
                    <td className="px-5 py-3.5 font-semibold text-ink tabular-nums">{o.total.toLocaleString("vi-VN") + "₫"}</td>
                    <td className="px-5 py-3.5">
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-md
                        ${o.paymentStatus === 'PAID' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20' : 'bg-gray-500/10 text-gray-600 dark:text-gray-300'}`}>
                        {o.paymentStatus === 'PAID' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-pill ${statusInfo.className}`}>
                        {statusInfo.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-muted text-xs tabular-nums">{new Date(o.createdAt).toLocaleDateString('vi-VN')}</td>
                    <td className="px-5 py-3.5">
                      <button
                        onClick={() => { setSelected(o); setNewStatus(o.status); setAdminNote(o.adminNote ?? '') }}
                        className="text-xs bg-surface-lifted text-ink font-medium px-3 py-1.5 rounded-md hover:bg-olive hover:text-white transition-colors border border-line"
                      >
                        Chi tiết
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-12 text-muted text-sm">Chưa có đơn hàng phù hợp</div>
          )}
        </div>
      </div>

      {/* Detail slide-over */}
      {selected && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-surface border-l border-line shadow-2xl overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6 border-b border-line pb-4">
                <h2 className="text-base font-semibold text-ink">Đơn hàng {selected.orderCode}</h2>
                <button onClick={() => setSelected(null)} className="text-muted hover:text-ink"><X size={18} /></button>
              </div>

              {/* Customer info */}
              <div className="bg-surface-lifted/60 border border-line rounded-md p-4 mb-5 space-y-2.5 text-sm">
                <p className="flex justify-between"><span className="text-muted">Khách hàng:</span> <span className="font-medium text-ink">{selected.recipientName}</span></p>
                <p className="flex justify-between"><span className="text-muted">Số điện thoại:</span> <span className="font-medium text-ink">{selected.recipientPhone}</span></p>
                <p className="flex flex-col gap-1"><span className="text-muted">Địa chỉ nhận:</span> <span className="font-medium text-ink">{selected.shippingAddress}, {selected.shippingCity}, {selected.shippingProvince}</span></p>
                <p className="flex justify-between"><span className="text-muted">Thanh toán:</span> <span className="font-medium text-ink">{selected.paymentMethod} • {selected.paymentStatus === 'PAID' ? 'Đã thanh toán' : 'Chưa thanh toán'}</span></p>
                <p className="flex justify-between pt-2 border-t border-line"><span className="font-medium text-ink">Tổng tiền:</span> <span className="font-bold text-olive tabular-nums">{selected.total.toLocaleString('vi-VN')}₫</span></p>
              </div>

              {/* Payment proof image */}
              {selected.paymentProofUrl && (
                <div className="mb-5">
                  <p className="text-xs font-semibold text-muted mb-2">Ảnh minh chứng chuyển khoản</p>
                  <a href={selected.paymentProofUrl} target="_blank" rel="noreferrer">
                    <img src={selected.paymentProofUrl} alt="Minh chứng"
                      className="w-full rounded-md object-cover max-h-52 hover:opacity-90 transition-opacity cursor-zoom-in border border-line" />
                  </a>
                  <p className="text-[11px] text-muted mt-1">Nhấn để xem ảnh gốc kích thước đầy đủ</p>
                </div>
              )}

              {/* Update status */}
              <div className="mb-4">
                <label className="text-xs font-semibold text-muted mb-1.5 block">Cập nhật trạng thái</label>
                <div className="relative">
                  <select
                    value={newStatus}
                    onChange={e => setNewStatus(e.target.value)}
                    className="w-full border border-line rounded-md px-4 py-2.5 text-sm appearance-none focus:outline-none focus:border-olive bg-surface-lifted text-ink"
                  >
                    {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                </div>
              </div>
              <div className="mb-5">
                <label className="text-xs font-semibold text-muted mb-1.5 block">Ghi chú nội bộ</label>
                <textarea
                  value={adminNote}
                  onChange={e => setAdminNote(e.target.value)}
                  className="w-full border border-line rounded-md px-4 py-3 text-sm resize-none focus:outline-none focus:border-olive bg-surface-lifted text-ink h-24"
                  placeholder="Ghi chú về đơn hàng..."
                />
              </div>
              <button
                onClick={handleUpdate}
                disabled={updating}
                className="btn-primary w-full py-2.5 rounded-pill flex items-center justify-center gap-2"
              >
                {updating ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : 'Lưu thay đổi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
