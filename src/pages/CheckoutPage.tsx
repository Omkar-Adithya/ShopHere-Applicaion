import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, CreditCard, Lock, ShieldCheck, Truck } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { extractApiError, orderApi } from '../services/api';
import type { CartItem } from '../types';
import { formatPrice } from '../utils/format';

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, clearLocalCart } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const buyNowItem = (location.state as { buyNowItem?: CartItem } | null)?.buyNowItem;
  const checkoutItems = useMemo(() => (buyNowItem ? [buyNowItem] : cart), [buyNowItem, cart]);

  const defaultAddr = user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0];

  const [fullName, setFullName] = useState(defaultAddr?.fullName || user?.name || '');
  const [phone, setPhone] = useState(defaultAddr?.phone || user?.phone || '');
  const [street, setStreet] = useState(defaultAddr?.street || '');
  const [city, setCity] = useState(defaultAddr?.city || '');
  const [stateName, setStateName] = useState(defaultAddr?.state || '');
  const [postalCode, setPostalCode] = useState(defaultAddr?.postalCode || '');
  const [country, setCountry] = useState(defaultAddr?.country || 'United States');
  const [paymentMethod, setPaymentMethod] = useState<'Razorpay' | 'COD'>('Razorpay');
  const [submitting, setSubmitting] = useState(false);

  const [orderPlaced, setOrderPlaced] = useState(false);

  // Interactive Razorpay Test-Mode Sheet
  const [razorpayModal, setRazorpayModal] = useState<{
    razorpayOrderId: string;
    amount: number;
    keyId: string;
  } | null>(null);
  const [authorizingRzp, setAuthorizingRzp] = useState(false);

  useEffect(() => {
    if (!orderPlaced && checkoutItems.length === 0) {
      navigate('/cart', { replace: true });
    }
  }, [orderPlaced, checkoutItems.length, navigate]);

  const totals = useMemo(() => {
    const original = checkoutItems.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
    const subtotal = checkoutItems.reduce(
      (sum, i) => sum + (i.product.discountPrice ?? i.product.price) * i.quantity,
      0
    );
    const savings = Math.max(0, Number((original - subtotal).toFixed(2)));
    const shipping = subtotal >= 150 ? 0 : 12;
    const total = Number((subtotal + shipping).toFixed(2));
    return { subtotal, savings, shipping, total };
  }, [checkoutItems]);

  const shippingAddress = {
    fullName: fullName.trim(),
    phone: phone.trim(),
    street: street.trim(),
    city: city.trim(),
    state: stateName.trim(),
    postalCode: postalCode.trim(),
    country: country.trim() || 'United States',
  };

  const orderItemsPayload = checkoutItems.map((i) => ({
    productId: i.product._id,
    quantity: i.quantity,
  }));

  const finalizeOrder = async (paymentDetails?: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) => {
    const res = await orderApi.create({
      items: orderItemsPayload,
      shippingAddress,
      paymentMethod,
      paymentDetails,
      skipClearCart: Boolean(buyNowItem),
    });
    setOrderPlaced(true);
    if (!buyNowItem) {
      clearLocalCart();
    }
    showToast(`Order ${res.order.orderNumber} confirmed!`, 'success');
    navigate(`/orders/${res.order._id}`, { replace: true });
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.postalCode
    ) {
      showToast('Please complete all required shipping fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (paymentMethod === 'COD') {
        await finalizeOrder();
        return;
      }

      const rzpOrder = await orderApi.createRazorpayOrder(orderItemsPayload);
      setRazorpayModal({
        razorpayOrderId: rzpOrder.razorpayOrderId,
        amount: rzpOrder.amount,
        keyId: rzpOrder.keyId,
      });
    } catch (err) {
      showToast(extractApiError(err, 'Checkout failed.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmRazorpayTestPayment = async () => {
    if (!razorpayModal) return;
    setAuthorizingRzp(true);
    try {
      const authResult = await orderApi.authorizeRazorpayTest(razorpayModal.razorpayOrderId);
      setRazorpayModal(null);
      await finalizeOrder(authResult);
    } catch (err) {
      showToast(extractApiError(err, 'Test payment verification failed.'), 'error');
    } finally {
      setAuthorizingRzp(false);
    }
  };

  const applySavedAddress = (idx: number) => {
    const addr = user?.addresses?.[idx];
    if (!addr) return;
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setStreet(addr.street);
    setCity(addr.city);
    setStateName(addr.state);
    setPostalCode(addr.postalCode);
    setCountry(addr.country);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">Checkout</h1>
        <p className="mt-1 text-sm text-slate-500">
          Complete shipping details and select Cash on Delivery or Razorpay Test Checkout.
        </p>
      </div>

      <form onSubmit={handlePlaceOrder} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          {/* Saved Address Quick Selector */}
          {user?.addresses && user.addresses.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Saved Addresses
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {user.addresses.map((addr, idx) => (
                  <button
                    key={addr._id || idx}
                    type="button"
                    onClick={() => applySavedAddress(idx)}
                    className="text-left rounded-lg border border-slate-200 p-3 text-xs hover:border-blue-600 hover:bg-blue-50/40 transition-colors"
                  >
                    <p className="font-semibold text-slate-900">{addr.label} · {addr.fullName}</p>
                    <p className="text-slate-500 mt-0.5 truncate">
                      {addr.street}, {addr.city}, {addr.state}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Shipping Form */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">Shipping Address</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Recipient Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Street Address
              </label>
              <input
                type="text"
                required
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="742 Evergreen Terrace, Apt 4B"
                className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">City</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">State</label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Postal Code
                </label>
                <input
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Country</label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">Payment Method</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('Razorpay')}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                  paymentMethod === 'Razorpay'
                    ? 'border-blue-600 bg-blue-50/50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <CreditCard
                  className={`h-5 w-5 shrink-0 mt-0.5 ${
                    paymentMethod === 'Razorpay' ? 'text-blue-600' : 'text-slate-400'
                  }`}
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Razorpay (Test Mode)</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Simulated card & UPI test authorization verified by backend HMAC.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                  paymentMethod === 'COD'
                    ? 'border-blue-600 bg-blue-50/50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Truck
                  className={`h-5 w-5 shrink-0 mt-0.5 ${
                    paymentMethod === 'COD' ? 'text-blue-600' : 'text-slate-400'
                  }`}
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Cash on Delivery</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pay in cash or card upon insured courier arrival.
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-5 lg:sticky lg:top-24 h-fit">
          <h2 className="font-display text-lg font-bold text-slate-900">Order Summary</h2>

          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
            {checkoutItems.map(({ product, quantity }) => {
              const unitPrice = product.discountPrice ?? product.price;
              return (
                <div key={product._id} className="flex items-center gap-3 py-3">
                  <div className="h-14 w-16 shrink-0 rounded-lg bg-slate-100 overflow-hidden">
                    <SafeImage
                      src={product.images[0]}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{product.name}</p>
                    <p className="text-xs text-slate-500 tabular-nums">Qty {quantity}</p>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 tabular-nums">
                    {formatPrice(unitPrice * quantity)}
                  </p>
                </div>
              );
            })}
          </div>

          <dl className="space-y-2.5 border-t border-slate-200 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Items Subtotal</dt>
              <dd className="font-medium tabular-nums">{formatPrice(totals.subtotal)}</dd>
            </div>
            {totals.savings > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Discounts Applied</dt>
                <dd className="font-medium tabular-nums">-{formatPrice(totals.savings)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-slate-500">Shipping</dt>
              <dd className="font-medium tabular-nums">
                {totals.shipping === 0 ? 'Complimentary' : formatPrice(totals.shipping)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
              <dt>Total Due</dt>
              <dd className="tabular-nums">{formatPrice(totals.total)}</dd>
            </div>
          </dl>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            {submitting
              ? 'Preparing Order...'
              : paymentMethod === 'Razorpay'
              ? `Pay ${formatPrice(totals.total)} via Razorpay Test`
              : `Place Order (${formatPrice(totals.total)} COD)`}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 text-slate-400" aria-hidden="true" />
            Prices and inventory verified securely on the server
          </p>
        </aside>
      </form>

      {/* Razorpay Test Mode Checkout Sheet */}
      {razorpayModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rzp-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xl">
            <div className="bg-slate-900 px-6 py-5 text-white flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-blue-400 font-semibold">
                  Razorpay Test Mode
                </p>
                <h3 id="rzp-modal-title" className="font-display text-lg font-bold mt-0.5">
                  ShopHere Checkout
                </h3>
              </div>
              <p className="font-mono text-lg font-semibold tabular-nums">
                {formatPrice(razorpayModal.amount / 100)}
              </p>
            </div>

            <div className="p-6 space-y-5">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1 text-slate-600">
                <p>
                  <span className="font-semibold text-slate-800">Test Key:</span>{' '}
                  <span className="font-mono">{razorpayModal.keyId}</span>
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Order Ref:</span>{' '}
                  <span className="font-mono">{razorpayModal.razorpayOrderId}</span>
                </p>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                This test-mode gateway requests a server-signed HMAC payment authorization so no
                real card is charged while exercising full backend signature verification.
              </p>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setRazorpayModal(null)}
                  disabled={authorizingRzp}
                  className="flex-1 h-11 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirmRazorpayTestPayment()}
                  disabled={authorizingRzp}
                  className="flex-1 inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {authorizingRzp ? 'Verifying...' : 'Authorize Test Payment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
