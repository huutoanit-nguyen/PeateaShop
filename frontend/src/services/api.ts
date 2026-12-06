import axios from 'axios'
import toast from 'react-hot-toast'

const headers: Record<string, string> = {
  'Content-Type': 'application/json',
}
// Only attach the ngrok bypass header in local development
if (import.meta.env.DEV) {
  headers['ngrok-skip-browser-warning'] = 'true'
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers,
})

// Attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle errors globally
api.interceptors.response.use(
  (res) => res,
  (error) => {
    let msg = error.response?.data?.message
    const isTechnical =
      !msg ||
      typeof msg !== 'string' ||
      error.response?.status >= 500 ||
      /jdbc|sql|database|hibernate|driver|exception|syntax|could not|failed to|internal|nullpointer|bytea|relation|table|column|error:/i.test(msg)

    if (isTechnical) {
      msg = 'Có lỗi xảy ra, vui lòng thử lại'
    }

    if (error.response?.data && typeof error.response.data === 'object') {
      error.response.data.message = msg
    }

    if (error.response?.status === 401) {
      // Clear all persisted auth state, not just the token
      localStorage.removeItem('token')
      localStorage.removeItem('squishy-auth')
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    } else if (error.response?.status !== 404) {
      toast.error(msg, { id: 'global-error' })
    }
    return Promise.reject(error)
  }
)

export default api

import type { Product, Category } from '../types'

// ─── DTOs ─────────────────────────────────────────────────────────────────────
export interface ProductPayload {
  name: string
  description?: string
  price: number
  stock: number
  categoryId?: number | null
  imageUrls?: string[]
  variants?: string[]
  active?: boolean
  newArrival?: boolean
  featured?: boolean
}

export interface CategoryPayload {
  name: string
  description?: string
  imageUrl?: string
  active?: boolean
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authService = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (data: { fullName: string; email: string; password: string; phone: string }) =>
    api.post('/auth/register', data),
  googleLogin: (credential: string) =>
    api.post('/auth/google', { credential }),
  me: () => api.get('/auth/me'),
  updateProfile: (data: { fullName: string; phone: string; address?: string; city?: string; province?: string }) =>
    api.put('/auth/profile', data),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.put('/auth/password', data),
}

// ─── Products ─────────────────────────────────────────────────────────────────
export const productService = {
  getAll: (params?: Record<string, unknown>) => api.get<{ data: { content: Product[] } }>('/products', { params }),
  getFeatured: () => api.get<{ data: Product[] }>('/products/featured'),
  getNewArrivals: () => api.get<{ data: Product[] }>('/products/new-arrivals'),
  getById: (id: number) => api.get<{ data: Product }>(`/products/${id}`),
  search: (params: Record<string, unknown>) => api.get('/products/search', { params }),
  // Admin
  create: (data: ProductPayload) => api.post('/admin/products', data),
  createBulk: (data: ProductPayload[]) => api.post('/admin/products/bulk', data),
  update: (id: number, data: ProductPayload) => api.put(`/admin/products/${id}`, data),
  delete: (id: number) => api.delete(`/admin/products/${id}`),
  toggleActive: (id: number) => api.patch(`/admin/products/${id}/toggle`),
}

// ─── Categories ───────────────────────────────────────────────────────────────
export const categoryService = {
  getAll: () => api.get<{ data: Category[] }>('/categories'),
  create: (data: CategoryPayload) => api.post('/admin/categories', data),
  update: (id: number, data: CategoryPayload) => api.put(`/admin/categories/${id}`, data),
  delete: (id: number) => api.delete(`/admin/categories/${id}`),
}

// ─── Orders ───────────────────────────────────────────────────────────────────
export const orderService = {
  create: (data: unknown) => api.post('/orders', data),
  getMyOrders: () => api.get('/orders/my'),
  getById: (id: number) => api.get(`/orders/${id}`),
  uploadPaymentProof: (id: number, file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return api.patch(`/orders/${id}/payment-proof`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },
  // Admin
  getAll: (params?: Record<string, unknown>) => api.get('/admin/orders', { params }),
  updateStatus: (id: number, status: string, adminNote?: string) =>
    api.patch(`/admin/orders/${id}/status`, { status, adminNote }),
  updatePayment: (id: number, paymentStatus: string) =>
    api.patch(`/admin/orders/${id}/payment`, { paymentStatus }),
}

// ─── PayOS Online Payment ─────────────────────────────────────────────────────
export const payosService = {
  getStatus: () => api.get<{ data: { enabled: boolean } }>('/payments/payos/status'),
  createPaymentLink: (orderId: number) =>
    api.post<{ data: { checkoutUrl: string; qrCode: string; payosOrderCode: number; orderCode: string; amount: number } }>(
      `/payments/payos/create/${orderId}`
    ),
  verifyPayment: (orderId: number) => api.get(`/payments/payos/verify/${orderId}`),
}

// ─── Taobao Orders ────────────────────────────────────────────────────────────
export const taobaoService = {
  create: (data: unknown) => api.post('/taobao-orders', data),
  getMy: () => api.get('/taobao-orders/my'),
  // Admin
  getAll: (params?: Record<string, unknown>) => api.get('/admin/taobao-orders', { params }),
  updateStatus: (id: number, status: string, trackingNumber?: string, adminNote?: string) =>
    api.patch(`/admin/taobao-orders/${id}/status`, { status, trackingNumber, adminNote }),
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export const dashboardService = {
  get: () => api.get('/admin/dashboard'),
  getCustomers: (params?: Record<string, unknown>) => api.get('/admin/customers', { params }),
}