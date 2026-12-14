import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package, Truck } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useToast } from '../context/ToastContext';
import { extractApiError, orderApi } from '../services/api';
import type { Order } from '../types';
import { formatDate, formatPrice } from '../utils/format';

const STEPS = ['Processing', 'Confirmed', 'Shipped', 'Delivered'] as const;

export function OrderConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!id) return;
    orderApi
      .getById(id)
      .then((res) => setOrder(res.order))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      const res = await orderApi.cancel(order._id);
      setOrder(res.order);
      showToast('Order cancelled and inventory restored.', 'info');
    } catch (err) {
      showToast(extractApiError(err, 'Could not cancel order.'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 animate-pulse space-y-6">
        <div className="h-10 w-64 rounded bg-slate-200" />
        <div className="h-64 rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Order not found</h1>
        <Link
          to="/dashboard"
          className="mt-5 inline-flex rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white"
        >
          View Order History
        </Link>
      </div>
    );
  }

  const currentStepIdx = STEPS.indexOf(order.orderStatus as (typeof STEPS)[number]);
  const canCancel = ['Processing', 'Confirmed'].includes(order.orderStatus);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
      {/* Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Placed on {formatDate(order.createdAt)}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900 mt-0.5 tabular-nums">
              Order {order.orderNumber} — {order.orderStatus}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Payment: {order.paymentMethod} ({order.paymentStatus})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {canCancel && (
            <button
              type="button"
              disabled={cancelling}
              onClick={() => void handleCancel()}
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
          <Link
            to="/dashboard"
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            All Orders
          </Link>
        </div>
      </div>

      {/* Progress Tracker */}
      {order.orderStatus !== 'Cancelled' ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-5">
            <Truck className="h-4 w-4 text-blue-600" aria-hidden="true" />
            Shipment Progress
          </div>
          <div className="grid grid-cols-4 gap-2">
            {STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              return (
                <div key={step} className="space-y-2">
                  <div
                    className={`h-2 rounded-full transition-colors ${
                      reached ? 'bg-blue-600' : 'bg-slate-200'
                    }`}
                  />
                  <p
                    className={`text-xs font-medium ${
                      reached ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {step}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          This order was cancelled. Inventory has been returned to stock.
        </div>
      )}

      {/* Items + Shipping */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="md:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Package className="h-4 w-4 text-slate-500" aria-hidden="true" />
            Items in Order
          </div>
          <div className="divide-y divide-slate-100">
            {order.orderItems.map((item, idx) => (
              <div key={`${item.product}-${idx}`} className="flex items-center gap-4 py-3.5">
                <div className="h-14 w-16 shrink-0 rounded-lg bg-slate-100 overflow-hidden">
                  <SafeImage src={item.image} alt={item.name} className="h-full w-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/products/${item.product}`}
                    className="text-sm font-semibold text-slate-900 hover:text-blue-600 truncate block"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {formatPrice(item.price)} &times; {item.quantity}
                  </p>
                </div>
                <p className="text-sm font-semibold text-slate-900 tabular-nums">
                  {formatPrice(item.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="md:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2 text-sm">
            <h2 className="font-semibold text-slate-900">Delivery Address</h2>
            <p className="text-slate-700 font-medium">{order.shippingAddress.fullName}</p>
            <p className="text-slate-600">{order.shippingAddress.street}</p>
            <p className="text-slate-600">
              {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
              {order.shippingAddress.postalCode}
            </p>
            <p className="text-slate-600">{order.shippingAddress.country}</p>
            <p className="text-slate-500 tabular-nums pt-1">{order.shippingAddress.phone}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2.5 text-sm">
            <h2 className="font-semibold text-slate-900 mb-3">Receipt Summary</h2>
            <div className="flex justify-between text-slate-600">
              <span>Items Subtotal</span>
              <span className="tabular-nums">{formatPrice(order.itemsPrice)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discounts</span>
                <span className="tabular-nums">-{formatPrice(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Shipping</span>
              <span className="tabular-nums">
                {order.shippingPrice === 0 ? 'Complimentary' : formatPrice(order.shippingPrice)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 font-bold text-slate-900 text-base">
              <span>Total</span>
              <span className="tabular-nums">{formatPrice(order.totalPrice)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
