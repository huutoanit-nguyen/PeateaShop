import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle, XCircle, Loader, RefreshCw, CreditCard } from 'lucide-react'
import { payosService } from '../services/api'
import type { Order } from '../types'
import toast from 'react-hot-toast'

const vnd = (n: number) => n.toLocaleString('vi-VN') + 'đ'

export default function PayosReturnPage() {
  const [params] = useSearchParams()
  const orderIdParam = params.get('orderId')
  const orderId = orderIdParam ? Number(orderIdParam) : null
  const isCancelledParam = params.get('cancelled') === '1' || params.get('cancel') === 'true' || params.get('status') === 'CANCELLED'

  const [loading, setLoading] = useState(!isCancelledParam && Boolean(orderId))
  const [retrying, setRetrying] = useState(false)
  const [order, setOrder] = useState<Order | null>(null)

  const checkStatus = async () => {
    if (!orderId) return
    setLoading(true)
    try {
      const res = await payosService.verifyPayment(orderId)
      setOrder(res.data.data ?? null)
    } catch {
      toast.error('Không thể kiểm tra trạng thái thanh toán')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (orderId && !isCancelledParam) {
      checkStatus()
    }
  }, [orderId, isCancelledParam])

  const handleRetryPayos = async () => {
    if (!orderId) return
    setRetrying(true)
    try {
      const res = await payosService.createPaymentLink(orderId)
      const url = res.data.data?.checkoutUrl
      if (url) {
        window.location.href = url
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể mở lại cổng thanh toán PayOS')
    } finally {
      setRetrying(false)
    }
  }

  if (!orderId) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <p className="text-gray-500 mb-4">Không tìm thấy thông tin đơn hàng.</p>
        <Link to="/shop" className="btn-primary px-8">Về cửa hàng</Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center">
        <Loader size={36} className="animate-spin text-olive mx-auto mb-4" />
        <h1 className="text-xl font-bold text-ink mb-1">Đang xác nhận thanh toán...</h1>
        <p className="text-sm text-muted">Vui lòng chờ trong giây lát để hệ thống đối soát giao dịch PayOS.</p>
      </div>
    )
  }

  if (order?.paymentStatus === 'PAID') {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5">
          <CheckCircle size={40} className="text-emerald-600" />
        </div>
        <h1 className="text-2xl font-serif text-ink mb-2">Thanh toán thành công!</h1>
        <p className="text-sm text-muted mb-1">Mã đơn hàng</p>
        <p className="text-xl font-bold text-olive mb-4">{order.orderCode}</p>
        <div className="bg-surface border border-line rounded-xl p-4 mb-6 text-sm text-ink space-y-1.5">
          <p className="flex justify-between">
            <span className="text-muted">Số tiền đã thanh toán</span>
            <span className="font-semibold">{vnd(order.total)}</span>
          </p>
          <p className="flex justify-between">
            <span className="text-muted">Phương thức</span>
            <span className="font-semibold">PayOS Online</span>
          </p>
          <p className="flex justify-between">
            <span className="text-muted">Trạng thái</span>
            <span className="font-semibold text-emerald-600">Đã xác nhận · Đang xử lý</span>
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <Link to="/account" className="btn-primary px-7">Xem đơn hàng</Link>
          <Link to="/shop" className="btn-outline px-6">Tiếp tục mua sắm</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto px-4 py-20 text-center">
      <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-5">
        <XCircle size={40} className="text-amber-600" />
      </div>
      <h1 className="text-2xl font-serif text-ink mb-2">
        {isCancelledParam ? 'Bạn đã huỷ thanh toán' : 'Chưa ghi nhận thanh toán'}
      </h1>
      <p className="text-sm text-muted mb-6">
        {order?.orderCode
          ? `Đơn hàng ${order.orderCode} vẫn đang chờ thanh toán. Bạn có thể thanh toán lại ngay hoặc kiểm tra lại nếu vừa chuyển khoản xong.`
          : 'Đơn hàng của bạn vẫn đang chờ thanh toán. Bạn có thể mở lại cổng PayOS hoặc kiểm tra lại trạng thái.'}
      </p>
      <div className="flex flex-col gap-3">
        <button
          onClick={handleRetryPayos}
          disabled={retrying}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          {retrying ? <Loader size={16} className="animate-spin" /> : <CreditCard size={16} />}
          Thanh toán lại qua PayOS
        </button>
        <button
          onClick={checkStatus}
          className="btn-outline w-full flex items-center justify-center gap-2"
        >
          <RefreshCw size={15} /> Kiểm tra lại trạng thái
        </button>
        <Link to="/account" className="text-sm text-olive hover:underline mt-1">
          Quản lý đơn hàng của tôi
        </Link>
      </div>
    </div>
  )
}
