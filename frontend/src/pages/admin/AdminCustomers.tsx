import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { dashboardService } from '../../services/api'
import type { User } from '../../types'

const MOCK: User[] = [
  { id:1, fullName:'Nguyễn Minh Anh', email:'ban@email.com', phone:'09171234567', role:'CUSTOMER', createdAt:'2024-01-01' },
  { id:2, fullName:'Jasmine Lim', email:'jasmine@email.com', phone:'09181234567', role:'CUSTOMER', createdAt:'2024-01-05' },
  { id:3, fullName:'Bea Dela Cruz', email:'bea@email.com', phone:'09191234567', role:'CUSTOMER', createdAt:'2024-01-10' },
]

export default function AdminCustomers() {
  const [customers, setCustomers] = useState<User[]>([])
  const [keyword, setKeyword] = useState('')

  useEffect(() => {
    dashboardService.getCustomers()
      .then(r => setCustomers(r.data.data?.content ?? MOCK))
      .catch(() => setCustomers(MOCK))
  }, [])

  const filtered = customers.filter(c =>
    !keyword ||
    c.fullName.toLowerCase().includes(keyword.toLowerCase()) ||
    c.email.toLowerCase().includes(keyword.toLowerCase())
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-line pb-4">
        <h1 className="text-xl font-serif font-normal text-ink tracking-tight">Khách hàng</h1>
      </div>

      {/* Search */}
      <div className="bg-surface rounded-md p-3.5 border border-line">
        <div className="relative max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            className="w-full bg-surface-lifted border border-line rounded-md pl-9 pr-4 py-2 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-olive"
            placeholder="Tìm tên hoặc email..."
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface rounded-md border border-line overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-lifted/40 text-[11px] text-muted font-semibold uppercase tracking-wider text-left border-b border-line">
                {['Khách hàng', 'Email', 'Số điện thoại', 'Vai trò', 'Ngày tham gia'].map(h => (
                  <th key={h} className="px-5 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {filtered.map(c => (
                <tr key={c.id} className="hover:bg-surface-lifted/50 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 bg-surface-lifted text-olive border border-line rounded-full flex items-center justify-center font-medium text-xs flex-shrink-0">
                        {c.fullName.charAt(0)}
                      </div>
                      <span className="font-medium text-ink">{c.fullName}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-muted text-xs">{c.email}</td>
                  <td className="px-5 py-3.5 text-muted text-xs tabular-nums">{c.phone || '—'}</td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-pill
                      ${c.role === 'ADMIN' ? 'bg-olive/10 text-olive border border-olive/20' : 'bg-surface-lifted text-muted border border-line'}`}>
                      {c.role === 'ADMIN' ? 'Quản trị viên' : 'Khách hàng'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-muted text-xs tabular-nums">
                    {new Date(c.createdAt).toLocaleDateString('vi-VN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-12 text-muted text-sm">Chưa có khách hàng phù hợp</div>
          )}
        </div>
      </div>
    </div>
  )
}
