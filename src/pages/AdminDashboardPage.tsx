import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Box,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Pencil,
  Plus,
  Shield,
  ShoppingCart,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  adminApi,
  authApi,
  categoryApi,
  extractApiError,
  productApi,
} from '../services/api';
import type {
  AdminDashboardData,
  AdminUserSummary,
  Category,
  Order,
  Product,
} from '../types';
import { formatDate, formatPrice } from '../utils/format';

type AdminTab = 'overview' | 'products' | 'categories' | 'orders' | 'customers';

export function AdminDashboardPage() {
  const { user, loading: authLoading, login, claimAdmin, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Admin gate state
  const [adminStatus, setAdminStatus] = useState<{
    hasAdmin: boolean;
    envAdminConfigured: boolean;
  } | null>(null);
  const [gateName, setGateName] = useState('');
  const [gateEmail, setGateEmail] = useState('');
  const [gatePassword, setGatePassword] = useState('');
  const [gateError, setGateError] = useState('');
  const [gateSubmitting, setGateSubmitting] = useState(false);

  // Console state
  const [tab, setTab] = useState<AdminTab>('overview');
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<AdminUserSummary[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodForm, setProdForm] = useState({
    name: '',
    brand: '',
    category: '',
    price: '',
    discountPrice: '',
    stock: '',
    description: '',
    imageUrl: '',
    isFeatured: false,
    isTrending: false,
    isBestSeller: false,
  });
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingProd, setSavingProd] = useState(false);

  // Category modal state
  const [catName, setCatName] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catImage, setCatImage] = useState('');
  const [editingCat, setEditingCat] = useState<Category | null>(null);

  // Inspect customer / order modal
  const [selectedCustomer, setSelectedCustomer] = useState<AdminUserSummary | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      authApi
        .getAdminStatus()
        .then(setAdminStatus)
        .catch(() => setAdminStatus({ hasAdmin: true, envAdminConfigured: false }));
    }
  }, [user]);

  const loadAllAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [dashRes, prodRes, catRes, ordRes, usrRes] = await Promise.all([
        adminApi.dashboard(),
        productApi.list({ limit: 50, page: 1 }),
        categoryApi.list(),
        adminApi.orders(),
        adminApi.users(),
      ]);
      setDashboard(dashRes);
      setProducts(prodRes.products);
      setCategories(catRes.categories);
      setOrders(ordRes.orders);
      setCustomers(usrRes.users);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load admin console data.'), 'error');
    } finally {
      setLoadingData(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (user?.role === 'admin') {
      void loadAllAdminData();
    }
  }, [user?.role, loadAllAdminData]);

  const handleGateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setGateError('');
    setGateSubmitting(true);
    try {
      const shouldClaim = adminStatus && !adminStatus.hasAdmin && !adminStatus.envAdminConfigured;
      if (shouldClaim) {
        await claimAdmin({
          name: gateName.trim(),
          email: gateEmail.trim(),
          password: gatePassword,
        });
        showToast('Administrator account created and signed in.', 'success');
      } else {
        const loggedIn = await login(gateEmail.trim(), gatePassword);
        if (loggedIn.role !== 'admin') {
          setGateError('This account does not have administrator privileges.');
          return;
        }
        showToast('Signed in to Admin Console.', 'success');
      }
    } catch (err) {
      setGateError(extractApiError(err, 'Authentication failed.'));
    } finally {
      setGateSubmitting(false);
    }
  };

  const openNewProductModal = () => {
    setEditingProduct(null);
    setProdForm({
      name: '',
      brand: '',
      category: categories[0]?._id || '',
      price: '',
      discountPrice: '',
      stock: '10',
      description: '',
      imageUrl: '',
      isFeatured: false,
      isTrending: false,
      isBestSeller: false,
    });
    setProductModalOpen(true);
  };

  const openEditProductModal = (prod: Product) => {
    setEditingProduct(prod);
    setProdForm({
      name: prod.name,
      brand: prod.brand,
      category: prod.category,
      price: String(prod.price),
      discountPrice: prod.discountPrice ? String(prod.discountPrice) : '',
      stock: String(prod.stock),
      description: prod.description,
      imageUrl: prod.images[0] || '',
      isFeatured: prod.isFeatured,
      isTrending: prod.isTrending,
      isBestSeller: prod.isBestSeller,
    });
    setProductModalOpen(true);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const res = await adminApi.uploadImage(file);
      setProdForm((prev) => ({ ...prev, imageUrl: res.url }));
      showToast('Image uploaded successfully.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Image upload failed.'), 'error');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProd(true);
    try {
      const payload = {
        name: prodForm.name.trim(),
        brand: prodForm.brand.trim(),
        category: prodForm.category,
        price: Number(prodForm.price),
        discountPrice: prodForm.discountPrice ? Number(prodForm.discountPrice) : undefined,
        stock: Number(prodForm.stock),
        description: prodForm.description.trim(),
        images: prodForm.imageUrl.trim() ? [prodForm.imageUrl.trim()] : [],
        isFeatured: prodForm.isFeatured,
        isTrending: prodForm.isTrending,
        isBestSeller: prodForm.isBestSeller,
      };
      if (editingProduct) {
        await productApi.update(editingProduct._id, payload);
        showToast('Product updated.', 'success');
      } else {
        await productApi.create(payload);
        showToast('Product added to catalog.', 'success');
      }
      setProductModalOpen(false);
      await loadAllAdminData();
    } catch (err) {
      showToast(extractApiError(err, 'Could not save product.'), 'error');
    } finally {
      setSavingProd(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    try {
      await productApi.remove(id);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      showToast(`Deleted "${name}".`, 'info');
      void loadAllAdminData();
    } catch (err) {
      showToast(extractApiError(err, 'Could not delete product.'), 'error');
    }
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (editingCat) {
        await categoryApi.update(editingCat._id, {
          name: catName.trim(),
          description: catDescription.trim(),
          image: catImage.trim(),
        });
        showToast('Category updated.', 'success');
      } else {
        await categoryApi.create({
          name: catName.trim(),
          description: catDescription.trim(),
          image: catImage.trim(),
        });
        showToast('Category created.', 'success');
      }
      setCatName('');
      setCatDescription('');
      setCatImage('');
      setEditingCat(null);
      await loadAllAdminData();
    } catch (err) {
      showToast(extractApiError(err, 'Could not save category.'), 'error');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await categoryApi.remove(id);
      showToast('Category deleted.', 'info');
      await loadAllAdminData();
    } catch (err) {
      showToast(extractApiError(err, 'Could not delete category.'), 'error');
    }
  };

  const handleOrderStatusChange = async (orderId: string, orderStatus: string) => {
    try {
      const res = await adminApi.updateOrderStatus(orderId, orderStatus);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.order : o)));
      showToast(`Order status updated to ${orderStatus}.`, 'success');
      void loadAllAdminData();
    } catch (err) {
      showToast(extractApiError(err, 'Status update failed.'), 'error');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="h-12 w-64 rounded-xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  // Protected Admin Gate (First-Run Claim OR Admin Sign-In)
  if (!user || user.role !== 'admin') {
    const isFirstRunClaim = Boolean(
      adminStatus && !adminStatus.hasAdmin && !adminStatus.envAdminConfigured
    );

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <Link to="/" className="font-display text-lg font-bold text-slate-900">
              ShopHere
            </Link>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
              <Shield className="h-4 w-4" aria-hidden="true" />
              Admin Console
            </span>
          </div>

          {user && user.role !== 'admin' ? (
            <div className="space-y-4">
              <h1 className="font-display text-xl font-bold text-slate-900">
                Administrator Access Required
              </h1>
              <p className="text-sm text-slate-600">
                You are currently signed in as <strong>{user.email}</strong> (Customer). Sign out
                to sign in with an administrator account.
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="flex-1 rounded-lg bg-slate-900 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Sign Out
                </button>
                <Link
                  to="/"
                  className="flex-1 text-center rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Back to Store
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <h1 className="font-display text-2xl font-bold text-slate-900">
                  {isFirstRunClaim ? 'First-Run Admin Setup' : 'Administrator Sign In'}
                </h1>
                <p className="text-sm text-slate-500">
                  {isFirstRunClaim
                    ? 'Claim the initial administrator account for this ShopHere store. This setup locks automatically once created.'
                    : 'Sign in with your store administrator credentials.'}
                </p>
              </div>

              {gateError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                >
                  {gateError}
                </div>
              )}

              <form onSubmit={handleGateSubmit} className="space-y-4">
                {isFirstRunClaim && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Administrator Name
                    </label>
                    <input
                      type="text"
                      required
                      value={gateName}
                      onChange={(e) => setGateName(e.target.value)}
                      placeholder="Store Owner"
                      className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Admin Email
                  </label>
                  <input
                    type="email"
                    required
                    value={gateEmail}
                    onChange={(e) => setGateEmail(e.target.value)}
                    placeholder="admin@shophere.com"
                    className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={isFirstRunClaim ? 8 : 1}
                    value={gatePassword}
                    onChange={(e) => setGatePassword(e.target.value)}
                    placeholder={isFirstRunClaim ? 'Minimum 8 characters' : 'Enter password'}
                    className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={gateSubmitting}
                  className="w-full h-11 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {gateSubmitting
                    ? 'Verifying...'
                    : isFirstRunClaim
                    ? 'Create Admin Account'
                    : 'Enter Admin Console'}
                </button>
              </form>

              <div className="border-t border-slate-100 pt-4 text-center">
                <Link to="/" className="text-xs font-medium text-slate-500 hover:text-slate-900">
                  &larr; Return to ShopHere Storefront
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const maxRevenue = Math.max(
    1,
    ...(dashboard?.salesSeries.map((d) => d.revenue) || [1])
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white flex flex-col justify-between">
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between">
            <Link to="/" className="font-display text-xl font-bold text-slate-900">
              ShopHere
            </Link>
            <span className="text-xs font-semibold text-blue-700">Admin</span>
          </div>

          <nav aria-label="Admin sections" className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {[
              { key: 'overview', label: 'Overview', icon: LayoutDashboard },
              { key: 'products', label: 'Products', icon: Box },
              { key: 'categories', label: 'Categories', icon: FolderTree },
              { key: 'orders', label: 'Orders', icon: ShoppingCart },
              { key: 'customers', label: 'Customers', icon: Users },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key as AdminTab)}
                  className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    tab === item.key
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block border-t border-slate-200 p-4 space-y-2">
          <p className="text-xs font-medium text-slate-900 truncate">{user.name}</p>
          <p className="text-xs text-slate-400 truncate">{user.email}</p>
          <div className="flex items-center gap-2 pt-2">
            <Link
              to="/"
              className="flex-1 text-center rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Storefront
            </Link>
            <button
              type="button"
              onClick={() => {
                void logout();
                navigate('/');
              }}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:text-red-600"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="border-b border-slate-200 bg-white px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-sm text-slate-500">
            <span className="font-medium text-slate-900">Admin Console</span>
            <span className="mx-2">/</span>
            <span className="capitalize">{tab}</span>
          </div>

          <div className="flex items-center gap-3">
            {tab === 'products' && (
              <button
                type="button"
                onClick={openNewProductModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Product
              </button>
            )}
            <Link
              to="/"
              className="lg:hidden rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              Storefront
            </Link>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 space-y-8 max-w-7xl w-full">
          {loadingData && !dashboard ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-28 rounded-xl bg-slate-200 animate-pulse" />
              ))}
            </div>
          ) : null}

          {/* OVERVIEW TAB */}
          {tab === 'overview' && dashboard && (
            <div className="space-y-8">
              {/* 4 KPI Metrics */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: 'Total Revenue',
                    value: formatPrice(dashboard.stats.totalRevenue),
                    sub: 'Completed & active orders',
                  },
                  {
                    label: 'Total Orders',
                    value: String(dashboard.stats.totalOrders),
                    sub: 'Across all payment methods',
                  },
                  {
                    label: 'Total Customers',
                    value: String(dashboard.stats.totalCustomers),
                    sub: 'Registered shopper accounts',
                  },
                  {
                    label: 'Catalog Products',
                    value: String(dashboard.stats.totalProducts),
                    sub: `${categories.length} active departments`,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-xl border border-slate-200 bg-white p-5 space-y-1.5"
                  >
                    <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                    <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                      {kpi.value}
                    </p>
                    <p className="text-xs text-slate-400">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              {/* Sales Analytics Chart + Category Inventory */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                        <BarChart3 className="h-4 w-4 text-blue-600" aria-hidden="true" />
                        7-Day Sales Revenue
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Daily gross order value excluding cancelled orders
                      </p>
                    </div>
                  </div>

                  <div className="flex items-end gap-3 h-48 pt-4">
                    {dashboard.salesSeries.map((day) => {
                      const heightPct = Math.max(
                        6,
                        Math.round((day.revenue / maxRevenue) * 100)
                      );
                      return (
                        <div
                          key={day.date}
                          className="flex-1 flex flex-col items-center justify-end h-full gap-2"
                        >
                          <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                            {day.revenue > 0 ? formatPrice(day.revenue) : '$0'}
                          </span>
                          <div className="w-full flex-1 flex items-end">
                            <div
                              style={{ height: `${heightPct}%` }}
                              className={`w-full rounded-t-md transition-all ${
                                day.revenue > 0 ? 'bg-blue-600' : 'bg-slate-200'
                              }`}
                            />
                          </div>
                          <span className="text-[11px] text-slate-500 whitespace-nowrap">
                            {day.date}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Department Inventory
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 font-semibold">Category</th>
                          <th className="py-2 font-semibold text-right">SKUs</th>
                          <th className="py-2 font-semibold text-right">Stock</th>
                          <th className="py-2 font-semibold text-right">Sold</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 tabular-nums">
                        {dashboard.categoryStats.map((cs) => (
                          <tr key={cs._id} className="h-10">
                            <td className="font-medium text-slate-800">{cs.name}</td>
                            <td className="text-right text-slate-600">{cs.productCount}</td>
                            <td className="text-right text-slate-600">{cs.stock}</td>
                            <td className="text-right font-semibold text-slate-900">{cs.sold}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Recent Orders + Low Stock */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Recent Orders
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  {dashboard.recentOrders.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center">
                      No customer orders placed yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 font-semibold">Order</th>
                            <th className="py-2 font-semibold">Customer</th>
                            <th className="py-2 font-semibold">Status</th>
                            <th className="py-2 font-semibold text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 tabular-nums">
                          {dashboard.recentOrders.map((ord) => (
                            <tr key={ord._id} className="h-10">
                              <td className="font-mono font-semibold text-slate-900">
                                {ord.orderNumber}
                              </td>
                              <td className="text-slate-600">
                                {ord.customerName || ord.shippingAddress.fullName}
                              </td>
                              <td className="text-slate-700">{ord.orderStatus}</td>
                              <td className="text-right font-semibold text-slate-900">
                                {formatPrice(ord.totalPrice)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Low Stock Watchlist
                  </h2>
                  {dashboard.lowStockProducts.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center">
                      All products are well stocked.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {dashboard.lowStockProducts.map((p) => (
                        <div key={p._id} className="flex items-center justify-between py-2.5 text-xs">
                          <span className="font-medium text-slate-800 truncate pr-3">{p.name}</span>
                          <span
                            className={`font-semibold tabular-nums shrink-0 ${
                              p.stock === 0 ? 'text-red-600' : 'text-amber-700'
                            }`}
                          >
                            {p.stock} left
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS TAB */}
          {tab === 'products' && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Product Inventory ({products.length})
                </h2>
                <button
                  type="button"
                  onClick={openNewProductModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  New Product
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                      <th className="px-5 py-3">Product</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3 text-right">Price</th>
                      <th className="px-4 py-3 text-right">Stock</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {products.map((prod) => (
                      <tr key={prod._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-12 shrink-0 rounded bg-slate-100 overflow-hidden">
                              <SafeImage
                                src={prod.images[0]}
                                alt={prod.name}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div>
                              <p className="font-medium text-slate-900">{prod.name}</p>
                              <p className="text-xs text-slate-400">{prod.brand}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{prod.categoryName}</td>
                        <td className="px-4 py-3 text-right text-slate-900 font-medium">
                          {formatPrice(prod.discountPrice ?? prod.price)}
                          {prod.discountPrice && (
                            <span className="ml-1.5 text-xs text-slate-400 line-through">
                              {formatPrice(prod.price)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`text-xs font-semibold ${
                              prod.stock <= 5 ? 'text-red-600' : 'text-slate-700'
                            }`}
                          >
                            {prod.stock}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditProductModal(prod)}
                              aria-label={`Edit ${prod.name}`}
                              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteProduct(prod._id, prod.name)}
                              aria-label={`Delete ${prod.name}`}
                              className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CATEGORIES TAB */}
          {tab === 'categories' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Departments ({categories.length})
                  </h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {categories.map((cat) => (
                    <div key={cat._id} className="flex items-center justify-between gap-4 p-4 sm:px-6">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-12 w-14 shrink-0 rounded-lg bg-slate-100 overflow-hidden">
                          <SafeImage
                            src={cat.image}
                            alt={cat.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-slate-900">{cat.name}</p>
                          <p className="text-xs text-slate-500 truncate">{cat.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCat(cat);
                            setCatName(cat.name);
                            setCatDescription(cat.description);
                            setCatImage(cat.image);
                          }}
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                          aria-label={`Edit ${cat.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCategory(cat._id)}
                          className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Delete ${cat.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <form
                onSubmit={handleSaveCategory}
                className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4 h-fit"
              >
                <h3 className="font-display text-base font-bold text-slate-900">
                  {editingCat ? `Edit "${editingCat.name}"` : 'Add New Category'}
                </h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Name</label>
                  <input
                    type="text"
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={catDescription}
                    onChange={(e) => setCatDescription(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Image Path or URL
                  </label>
                  <input
                    type="text"
                    value={catImage}
                    onChange={(e) => setCatImage(e.target.value)}
                    placeholder="/images/products/desktop-speaker.svg"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm"
                  />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    {editingCat ? 'Update Category' : 'Create Category'}
                  </button>
                  {editingCat && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCat(null);
                        setCatName('');
                        setCatDescription('');
                        setCatImage('');
                      }}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          {/* ORDERS TAB */}
          {tab === 'orders' && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Order Management ({orders.length})
                </h2>
              </div>
              {orders.length === 0 ? (
                <p className="p-10 text-center text-sm text-slate-500">
                  No orders have been placed yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                        <th className="px-5 py-3">Order #</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Payment</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {orders.map((ord) => (
                        <tr key={ord._id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900">
                            {ord.orderNumber}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900 text-xs">
                              {ord.customerName || ord.shippingAddress.fullName}
                            </p>
                            <p className="text-[11px] text-slate-400">{ord.customerEmail}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {formatDate(ord.createdAt)}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {ord.paymentMethod} · {ord.paymentStatus}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-slate-900 text-xs">
                            {formatPrice(ord.totalPrice)}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              aria-label={`Update status for ${ord.orderNumber}`}
                              value={ord.orderStatus}
                              onChange={(e) => void handleOrderStatusChange(ord._id, e.target.value)}
                              className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-800"
                            >
                              {['Processing', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].map(
                                (st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                )
                              )}
                            </select>
                          </td>
                          <td className="px-5 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(ord)}
                              className="text-xs font-medium text-blue-600 hover:underline"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* CUSTOMERS TAB */}
          {tab === 'customers' && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Registered Users ({customers.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                      <th className="px-5 py-3">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3 text-right">Orders</th>
                      <th className="px-4 py-3 text-right">Total Spent</th>
                      <th className="px-5 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {customers.map((c) => (
                      <tr key={c._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-medium text-slate-900">{c.name}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{c.email}</td>
                        <td className="px-4 py-3 text-xs capitalize text-slate-600">{c.role}</td>
                        <td className="px-4 py-3 text-right text-xs text-slate-700">
                          {c.orderCount}
                        </td>
                        <td className="px-4 py-3 text-right text-xs font-semibold text-slate-900">
                          {formatPrice(c.totalSpent)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedCustomer(c)}
                            className="text-xs font-medium text-blue-600 hover:underline"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Add/Edit Product Modal */}
      {productModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingProduct ? `Edit "${editingProduct.name}"` : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={prodForm.name}
                    onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brand</label>
                  <input
                    type="text"
                    required
                    value={prodForm.brand}
                    onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    required
                    value={prodForm.category}
                    onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Price ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={prodForm.price}
                    onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Discount ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={prodForm.discountPrice}
                    onChange={(e) => setProdForm({ ...prodForm, discountPrice: e.target.value })}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Stock</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={prodForm.stock}
                    onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Product Image (Upload or Path)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={prodForm.imageUrl}
                      onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })}
                      placeholder="/uploads/... or /images/products/..."
                      className="h-10 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm"
                    />
                    <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      {uploadingImg ? 'Uploading...' : 'Upload'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => void handleImageUpload(e)}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={prodForm.description}
                  onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-700">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodForm.isFeatured}
                    onChange={(e) => setProdForm({ ...prodForm, isFeatured: e.target.checked })}
                  />
                  Featured
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodForm.isTrending}
                    onChange={(e) => setProdForm({ ...prodForm, isTrending: e.target.checked })}
                  />
                  Trending
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodForm.isBestSeller}
                    onChange={(e) => setProdForm({ ...prodForm, isBestSeller: e.target.checked })}
                  />
                  Best Seller
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProd}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingProd ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect Order Modal */}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Order {selectedOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="text-xs text-slate-600 space-y-1">
              <p className="font-semibold text-slate-900">
                {selectedOrder.shippingAddress.fullName} ({selectedOrder.shippingAddress.phone})
              </p>
              <p>
                {selectedOrder.shippingAddress.street}, {selectedOrder.shippingAddress.city},{' '}
                {selectedOrder.shippingAddress.state} {selectedOrder.shippingAddress.postalCode}
              </p>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {selectedOrder.orderItems.map((item, idx) => (
                <div key={idx} className="flex justify-between py-2">
                  <span>
                    {item.name} &times; {item.quantity}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-sm font-bold text-slate-900 tabular-nums">
              <span>Total ({selectedOrder.paymentMethod})</span>
              <span>{formatPrice(selectedOrder.totalPrice)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Inspect Customer Modal */}
      {selectedCustomer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {selectedCustomer.name}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-1.5 text-sm text-slate-600">
              <p>Email: {selectedCustomer.email}</p>
              <p>Phone: {selectedCustomer.phone || 'Not provided'}</p>
              <p>Joined: {formatDate(selectedCustomer.createdAt)}</p>
              <p className="tabular-nums">
                Orders: {selectedCustomer.orderCount} · Total Spent:{' '}
                {formatPrice(selectedCustomer.totalSpent)}
              </p>
            </div>
            {selectedCustomer.addresses.length > 0 && (
              <div className="border-t border-slate-100 pt-3 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Saved Addresses
                </p>
                {selectedCustomer.addresses.map((a, i) => (
                  <div key={i} className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                    <p className="font-semibold text-slate-800">{a.label}</p>
                    <p>
                      {a.street}, {a.city}, {a.state} {a.postalCode}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
