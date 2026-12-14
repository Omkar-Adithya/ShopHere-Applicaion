import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, MapPin, Package, Plus, Trash2, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authApi, extractApiError, orderApi } from '../services/api';
import type { Address, Order } from '../types';
import { formatDate, formatPrice } from '../utils/format';

type DashTab = 'orders' | 'profile' | 'addresses' | 'security';

export function UserDashboardPage() {
  const { user, logout, setUserDirect } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<DashTab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Profile form
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  // New Address form
  const [newAddr, setNewAddr] = useState<Address>({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'United States',
    isDefault: false,
  });

  useEffect(() => {
    orderApi
      .myOrders()
      .then((res) => setOrders(res.orders))
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, []);

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authApi.updateProfile({ name: name.trim(), phone: phone.trim() });
      setUserDirect(res.user);
      showToast('Profile updated.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not update profile.'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      const res = await authApi.changePassword({ currentPassword, newPassword });
      showToast(res.message, 'success');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      showToast(extractApiError(err, 'Password update failed.'), 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    const current = user?.addresses || [];
    const nextList = [...current, { ...newAddr, isDefault: current.length === 0 || newAddr.isDefault }];
    try {
      const res = await authApi.updateAddresses(nextList);
      setUserDirect(res.user);
      setNewAddr({
        label: 'Home',
        fullName: user?.name || '',
        phone: user?.phone || '',
        street: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'United States',
        isDefault: false,
      });
      showToast('Shipping address saved.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not save address.'), 'error');
    }
  };

  const handleRemoveAddress = async (idx: number) => {
    const nextList = (user?.addresses || []).filter((_, i) => i !== idx);
    try {
      const res = await authApi.updateAddresses(nextList);
      setUserDirect(res.user);
      showToast('Address removed.', 'info');
    } catch (err) {
      showToast(extractApiError(err, 'Could not remove address.'), 'error');
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      const res = await orderApi.cancel(orderId);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.order : o)));
      showToast('Order cancelled successfully.', 'info');
    } catch (err) {
      showToast(extractApiError(err, 'Could not cancel order.'), 'error');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
    showToast('Signed out.', 'info');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Account Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Signed in as {user?.name} · {user?.email}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Open Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3">
          <nav className="rounded-xl border border-slate-200 bg-white p-2 space-y-1">
            {[
              { key: 'orders', label: 'Order History', icon: Package },
              { key: 'profile', label: 'Profile Settings', icon: UserIcon },
              { key: 'addresses', label: 'Shipping Addresses', icon: MapPin },
              { key: 'security', label: 'Password & Security', icon: KeyRound },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key as DashTab)}
                  className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    tab === item.key
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Tab Viewport */}
        <div className="lg:col-span-9">
          {tab === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">Your Orders</h2>
              {loadingOrders ? (
                <div className="h-40 rounded-xl bg-slate-200 animate-pulse" />
              ) : orders.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                  <p className="text-sm font-medium text-slate-900">No orders placed yet</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Your purchases and live shipment progress will appear here.
                  </p>
                  <Link
                    to="/products"
                    className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white"
                  >
                    Browse Products
                  </Link>
                </div>
              ) : (
                orders.map((order) => (
                  <div
                    key={order._id}
                    className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-slate-500">{formatDate(order.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-semibold text-slate-700">
                          Status: {order.orderStatus} · {order.paymentStatus}
                        </span>
                        <span className="text-sm font-bold text-slate-900 tabular-nums">
                          {formatPrice(order.totalPrice)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                      <span>
                        {order.orderItems.length} item(s) · {order.paymentMethod}
                      </span>
                      <div className="flex items-center gap-2">
                        {['Processing', 'Confirmed'].includes(order.orderStatus) && (
                          <button
                            type="button"
                            onClick={() => void handleCancelOrder(order._id)}
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 font-medium text-red-700 hover:bg-red-100"
                          >
                            Cancel Order
                          </button>
                        )}
                        <Link
                          to={`/orders/${order._id}`}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 font-medium text-white hover:bg-slate-800"
                        >
                          Track & Details
                        </Link>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'profile' && (
            <form
              onSubmit={handleProfileSave}
              className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 max-w-xl"
            >
              <h2 className="font-display text-xl font-bold text-slate-900">Edit Profile</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email</label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-slate-100 px-3.5 text-sm text-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          )}

          {tab === 'addresses' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(user?.addresses || []).map((addr, idx) => (
                  <div
                    key={addr._id || idx}
                    className="rounded-xl border border-slate-200 bg-white p-5 flex justify-between gap-4"
                  >
                    <div className="text-sm space-y-1">
                      <p className="font-semibold text-slate-900">
                        {addr.label} · {addr.fullName}
                      </p>
                      <p className="text-slate-600">{addr.street}</p>
                      <p className="text-slate-600">
                        {addr.city}, {addr.state} {addr.postalCode}
                      </p>
                      <p className="text-xs text-slate-400 tabular-nums">{addr.phone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRemoveAddress(idx)}
                      aria-label="Delete address"
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddAddress}
                className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
              >
                <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                  <Plus className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  Add New Shipping Address
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder="Label (Home / Office)"
                    value={newAddr.label}
                    onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                    className="h-10 rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={newAddr.fullName}
                    onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })}
                    className="h-10 rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Phone"
                    value={newAddr.phone}
                    onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                    className="h-10 rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm"
                  />
                </div>
                <input
                  type="text"
                  required
                  placeholder="Street Address"
                  value={newAddr.street}
                  onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm"
                />
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <input
                    type="text"
                    required
                    placeholder="City"
                    value={newAddr.city}
                    onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                    className="h-10 rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="State"
                    value={newAddr.state}
                    onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                    className="h-10 rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Postal Code"
                    value={newAddr.postalCode}
                    onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })}
                    className="h-10 rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Country"
                    value={newAddr.country}
                    onChange={(e) => setNewAddr({ ...newAddr, country: e.target.value })}
                    className="h-10 rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Save Address
                </button>
              </form>
            </div>
          )}

          {tab === 'security' && (
            <form
              onSubmit={handlePasswordChange}
              className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 max-w-xl"
            >
              <h2 className="font-display text-xl font-bold text-slate-900">Change Password</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingPwd}
                className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {savingPwd ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
