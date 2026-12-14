import axios from 'axios';
import type {
  Address,
  AdminDashboardData,
  AdminUserSummary,
  CartItem,
  Category,
  Order,
  Product,
  User,
} from '../types';

// Ephemeral in-memory Bearer token (never persisted to localStorage/sessionStorage)
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'X-Requested-With': 'ShopHere',
  },
});

api.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

export function extractApiError(err: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export const authApi = {
  register: (payload: { name: string; email: string; password: string; phone?: string }) =>
    api.post<{ user: User; token: string }>('/auth/register', payload).then((r) => r.data),
  login: (payload: { email: string; password: string }) =>
    api.post<{ user: User; token: string }>('/auth/login', payload).then((r) => r.data),
  getSession: () =>
    api
      .get<{ authenticated: boolean; user: User | null; token: string | null }>('/auth/session')
      .then((r) => r.data),
  getMe: () => api.get<{ user: User; token: string }>('/auth/me').then((r) => r.data),
  logout: () => api.post<{ message: string }>('/auth/logout').then((r) => r.data),
  getAdminStatus: () =>
    api.get<{ hasAdmin: boolean; envAdminConfigured: boolean }>('/auth/admin-status').then((r) => r.data),
  claimAdmin: (payload: { name: string; email: string; password: string }) =>
    api.post<{ user: User; token: string }>('/auth/claim-admin', payload).then((r) => r.data),
  updateProfile: (payload: { name: string; phone: string }) =>
    api.put<{ user: User }>('/auth/profile', payload).then((r) => r.data),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    api.put<{ message: string }>('/auth/password', payload).then((r) => r.data),
  updateAddresses: (addresses: Address[]) =>
    api.put<{ user: User }>('/auth/addresses', { addresses }).then((r) => r.data),
};

export const productApi = {
  list: (params?: Record<string, string | number | boolean | undefined>) =>
    api
      .get<{ products: Product[]; total: number; page: number; pages: number }>('/products', {
        params,
      })
      .then((r) => r.data),
  search: (q: string) =>
    api
      .get<{ products: Product[]; total: number }>('/products/search', { params: { q } })
      .then((r) => r.data),
  getById: (id: string) =>
    api.get<{ product: Product; related: Product[] }>(`/products/${id}`).then((r) => r.data),
  create: (payload: Record<string, unknown>) =>
    api.post<{ product: Product }>('/products', payload).then((r) => r.data),
  update: (id: string, payload: Record<string, unknown>) =>
    api.put<{ product: Product }>(`/products/${id}`, payload).then((r) => r.data),
  remove: (id: string) => api.delete<{ message: string }>(`/products/${id}`).then((r) => r.data),
  addReview: (id: string, payload: { rating: number; comment: string }) =>
    api.post<{ product: Product }>(`/products/${id}/reviews`, payload).then((r) => r.data),
};

export const categoryApi = {
  list: () => api.get<{ categories: Category[] }>('/categories').then((r) => r.data),
  create: (payload: { name: string; description?: string; image?: string }) =>
    api.post<{ category: Category }>('/categories', payload).then((r) => r.data),
  update: (id: string, payload: { name?: string; description?: string; image?: string }) =>
    api.put<{ category: Category }>(`/categories/${id}`, payload).then((r) => r.data),
  remove: (id: string) => api.delete<{ message: string }>(`/categories/${id}`).then((r) => r.data),
};

export const cartApi = {
  get: () => api.get<{ items: CartItem[] }>('/cart').then((r) => r.data),
  add: (productId: string, quantity = 1) =>
    api.post<{ items: CartItem[] }>('/cart', { productId, quantity }).then((r) => r.data),
  update: (productId: string, quantity: number) =>
    api.put<{ items: CartItem[] }>(`/cart/${productId}`, { quantity }).then((r) => r.data),
  remove: (productId: string) =>
    api.delete<{ items: CartItem[] }>(`/cart/${productId}`).then((r) => r.data),
};

export const wishlistApi = {
  get: () => api.get<{ products: Product[] }>('/wishlist').then((r) => r.data),
  add: (productId: string) =>
    api.post<{ products: Product[] }>('/wishlist', { productId }).then((r) => r.data),
  remove: (productId: string) =>
    api.delete<{ products: Product[] }>(`/wishlist/${productId}`).then((r) => r.data),
};

export const orderApi = {
  createRazorpayOrder: (items?: Array<{ productId: string; quantity: number }>) =>
    api
      .post<{
        razorpayOrderId: string;
        amount: number;
        currency: string;
        keyId: string;
        mode: string;
      }>('/orders/razorpay/create-order', { items })
      .then((r) => r.data),
  authorizeRazorpayTest: (razorpayOrderId: string) =>
    api
      .post<{
        razorpayOrderId: string;
        razorpayPaymentId: string;
        razorpaySignature: string;
      }>('/orders/razorpay/test-authorize', { razorpayOrderId })
      .then((r) => r.data),
  create: (payload: Record<string, unknown>) =>
    api.post<{ order: Order }>('/orders', payload).then((r) => r.data),
  myOrders: () => api.get<{ orders: Order[] }>('/orders/my-orders').then((r) => r.data),
  getById: (id: string) => api.get<{ order: Order }>(`/orders/${id}`).then((r) => r.data),
  cancel: (id: string) => api.put<{ order: Order }>(`/orders/${id}/cancel`).then((r) => r.data),
};

export const adminApi = {
  dashboard: () => api.get<AdminDashboardData>('/admin/dashboard').then((r) => r.data),
  users: () => api.get<{ users: AdminUserSummary[] }>('/admin/users').then((r) => r.data),
  orders: () => api.get<{ orders: Order[] }>('/admin/orders').then((r) => r.data),
  updateOrderStatus: (id: string, orderStatus: string, paymentStatus?: string) =>
    api
      .put<{ order: Order }>(`/admin/orders/${id}/status`, { orderStatus, paymentStatus })
      .then((r) => r.data),
  uploadImage: (file: File) => {
    const form = new FormData();
    form.append('image', file);
    return api
      .post<{ url: string; filename: string }>('/admin/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
};

export const miscApi = {
  subscribeNewsletter: (email: string) =>
    api.post<{ message: string }>('/newsletter', { email }).then((r) => r.data),
  submitContact: (payload: { name: string; email: string; subject: string; message: string }) =>
    api.post<{ message: string }>('/contact', payload).then((r) => r.data),
};
