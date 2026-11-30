import { useEffect, useState } from 'react'
import { Search, X, ChevronDown, ExternalLink } from 'lucide-react'
import { taobaoService } from '../../services/api'
import type { TaobaoOrder } from '../../types'
import toast from 'react-hot-toast'
import { isSafeHttpUrl } from '../../utils/url'

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  NEW:                { label: 'Mới gửi',       className: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20' },
  CONFIRMED:          { label: 'Đã xác nhận',   className: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20' },
  ORDERED_ON_TAOBAO:  { label: 'Đã mua Taobao', className: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20' },
  SHIPPED_FROM_CHINA: { label: 'Đang về VN',    className: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20' },
  DELIVERED:          { label: 'Đã giao hàng',  className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20' },
  CANCELLED:          { label: 'Đã hủy',        className: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20' },
}

const STATUSES = [
  { value: 'NEW', label: 'Mới gửi' },
  { value: 'CONFIRMED', label: 'Đã xác nhận' },
  { value: 'ORDERED_ON_TAOBAO', label: 'Đã mua Taobao' },
  { value: 'SHIPPED_FROM_CHINA', label: 'Đang về VN' },
  { value: 'DELIVERED', label: 'Đã giao hàng' },
  { value: 'CANCELLED', label: 'Đã hủy' },
]

const MOCK: TaobaoOrder[] = [
  { id:1, orderCode:'TB-001', customerName:'Nguyễn Minh Anh', customerPhone:'09171234567', taobaoLink:'https://item.taobao.com/item.htm?id=123', productDescription:'Pink squishy cat toy', quantity:2, colorSize:'Pink', estimatedPriceCny:25.00, status:'NEW', createdAt:'2024-01-15T10:00:00', updatedAt:'' },
  { id:2, orderCode:'TB-002', customerName:'Jasmine Lim', customerPhone:'09181234567', taobaoLink:'https://item.taobao.com/item.htm?id=456', productDescription:'Bunny plush keychain', quantity:1, colorSize:'White', estimatedPriceCny:15.50, status:'CONFIRMED', createdAt:'2024-01-14T14:00:00', updatedAt:'' },
  { id:3, orderCode:'TB-003', customerName:'Bea Cruz', customerPhone:'09191234567', taobaoLink:'https://item.taobao.com/item.htm?id=789', productDescription:'Rainbow cat figurine set of 6', quantity:1, colorSize:undefined, estimatedPriceCny:68.00, status:'SHIPPED_FROM_CHINA', trackingNumber:'YT2024011500001', createdAt:'2024-01-12T09:00:00', updatedAt:'' },
]

export default function AdminTaobaoOrders() {
  const [orders, setOrders] = useState<TaobaoOrder[]>([])
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState<TaobaoOrder | null>(null)
  const [newStatus, setNewStatus] = useState('')
  const [tracking, setTracking] = useState('')
  const [adminNote, setAdminNote] = useState('')
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    taobaoService.getAll({ keyword, status: statusFilter || undefined })
      .then(r => setOrders(r.data.data?.content ?? MOCK))
      .catch(() => setOrders(MOCK))
  }, [keyword, statusFilter])

  const filtered = orders.filter(o =>
    (!keyword || o.orderCode.includes(keyword) || o.customerName.toLowerCase().includes(keyword.toLowerCase())) &&
    (!statusFilter || o.status === statusFilter)
  )

  const handleUpdate = async () => {
    if (!selected || !newStatus) return
    setUpdating(true)
    try {
      await taobaoService.updateStatus(selected.id, newStatus, tracking, adminNote)
      setOrders(os => os.map(o => o.id === selected.id
        ? { ...o, status: newStatus as TaobaoOrder['status'], trackingNumber: tracking, adminNote }
        : o))
      toast.success('Đã cập nhật đơn đặt hộ Taobao')
      setSelected(null)
    } catch {
      toast.error('Có lỗi xảy ra, vui lòng thử lại', { id: 'global-error' })
    } finally { setUpdating(false) }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-line pb-4">
        <h1 className="text-xl font-serif font-normal text-ink tracking-tight">Đặt hộ Taobao</h1>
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
                {['Mã đơn', 'Khách hàng', 'Sản phẩm', 'SL', 'Giá dự kiến (¥)', 'Trạng thái', 'Ngày tạo', 'Thao tác'].map((h, i) => (
                  <th key={i} className="px-5 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {filtered.map(o => {
                const statusInfo = STATUS_CONFIG[o.status] || { label: o.status, className: 'bg-gray-100 text-gray-700' }
                return (
                  <tr key={o.id} className="hover:bg-surface-lifted/50 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-olive">{o.orderCode}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-ink">{o.customerName}</p>
                      <p className="text-xs text-muted tabular-nums">{o.customerPhone}</p>
                    </td>
                    <td className="px-5 py-3.5 max-w-[200px]">
                      <p className="text-ink truncate font-medium">{o.productDescription}</p>
                      {o.colorSize && <p className="text-xs text-muted">{o.colorSize}</p>}
                      {isSafeHttpUrl(o.taobaoLink) ? (
                        <a
                          href={o.taobaoLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-olive inline-flex items-center gap-1 hover:underline mt-0.5"
                        >
                          <ExternalLink size={11} /> Xem sản phẩm
                        </a>
                      ) : (
                        <span className="text-xs text-muted">Link sản phẩm không hợp lệ</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-ink tabular-nums">{o.quantity}</td>
                    <td className="px-5 py-3.5 font-medium text-ink tabular-nums">
                      {o.estimatedPriceCny ? `¥${o.estimatedPriceCny}` : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-pill ${statusInfo.className}`}>
                        {statusInfo.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-muted text-xs tabular-nums">
                      {new Date(o.createdAt).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        onClick={() => {
                          setSelected(o)
                          setNewStatus(o.status)
                          setTracking(o.trackingNumber ?? '')
                          setAdminNote(o.adminNote ?? '')
                        }}
                        className="text-xs bg-surface-lifted text-ink font-medium px-3 py-1.5 rounded-md border border-line hover:border-olive hover:text-olive transition-colors whitespace-nowrap"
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

      {/* Slide-over */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity" onClick={() => setSelected(null)} />
          <div className="relative w-full max-w-md bg-surface border-l border-line shadow-2xl h-full overflow-y-auto z-10 flex flex-col">
            <div className="p-6 border-b border-line flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-normal text-ink">{selected.orderCode}</h2>
                <p className="text-xs text-muted mt-0.5">Chi tiết đơn đặt hộ Taobao</p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-1 rounded-md text-muted hover:text-ink hover:bg-surface-lifted transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              <div className="bg-surface-lifted/60 rounded-md p-4 space-y-2.5 text-xs border border-line/60">
                <div className="flex justify-between">
                  <span className="text-muted">Khách hàng:</span>
                  <span className="font-medium text-ink">{selected.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Số điện thoại:</span>
                  <span className="font-medium text-ink tabular-nums">{selected.customerPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Sản phẩm:</span>
                  <span className="font-medium text-ink text-right max-w-[200px]">{selected.productDescription}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Số lượng:</span>
                  <span className="font-medium text-ink tabular-nums">{selected.quantity}</span>
                </div>
                {selected.colorSize && (
                  <div className="flex justify-between">
                    <span className="text-muted">Phân loại:</span>
                    <span className="font-medium text-ink">{selected.colorSize}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted">Giá dự kiến:</span>
                  <span className="font-medium text-ink tabular-nums">{selected.estimatedPriceCny ? `¥${selected.estimatedPriceCny}` : '—'}</span>
                </div>
                {isSafeHttpUrl(selected.taobaoLink) ? (
                  <div className="pt-2 border-t border-line/40">
                    <a
                      href={selected.taobaoLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-olive hover:underline inline-flex items-center gap-1 font-medium"
                    >
                      <ExternalLink size={12} /> Mở liên kết Taobao gốc
                    </a>
                  </div>
                ) : null}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-ink mb-1.5 block">Cập nhật trạng thái</label>
                  <div className="relative">
                    <select
                      value={newStatus}
                      onChange={e => setNewStatus(e.target.value)}
                      className="w-full bg-surface-lifted border border-line rounded-md px-3.5 py-2 text-sm text-ink appearance-none focus:outline-none focus:border-olive"
                    >
                      {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-ink mb-1.5 block">Mã vận đơn</label>
                  <input
                    className="w-full bg-surface-lifted border border-line rounded-md px-3.5 py-2 text-sm text-ink focus:outline-none focus:border-olive font-mono"
                    placeholder="VD: YT2024011500001"
                    value={tracking}
                    onChange={e => setTracking(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-ink mb-1.5 block">Ghi chú nội bộ</label>
                  <textarea
                    value={adminNote}
                    onChange={e => setAdminNote(e.target.value)}
                    className="w-full bg-surface-lifted border border-line rounded-md px-3.5 py-2 text-sm text-ink resize-none focus:outline-none focus:border-olive h-24"
                    placeholder="Nhập ghi chú cho đơn hàng này..."
                  />
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-line bg-surface flex gap-3">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="btn-secondary flex-1 text-sm py-2"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={handleUpdate}
                disabled={updating}
                className="btn-primary flex-1 text-sm py-2 flex items-center justify-center gap-2"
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
