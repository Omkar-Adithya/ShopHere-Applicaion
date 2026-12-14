import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../utils/format';

export function CartPage() {
  const { user } = useAuth();
  const {
    cart,
    subtotal,
    totalSavings,
    shippingFee,
    finalTotal,
    updateQuantity,
    removeFromCart,
  } = useStore();
  const navigate = useNavigate();

  const freeShippingRemaining = Math.max(0, 150 - subtotal);

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <ShoppingBag className="h-10 w-10 text-slate-300" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Your shopping bag is empty</h1>
        <p className="mt-2 text-sm text-slate-500">
          Explore our curated acoustics, timepieces, and home objects to add items to your bag.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          Browse Catalog
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
          Shopping Bag
        </h1>
        <p className="mt-1 text-sm text-slate-500 tabular-nums">
          {cart.reduce((sum, i) => sum + i.quantity, 0)} item(s) ready for checkout
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Line Items */}
        <div className="lg:col-span-8 space-y-4">
          {cart.map(({ product, quantity }) => {
            const unitPrice = product.discountPrice ?? product.price;
            const lineTotal = unitPrice * quantity;
            return (
              <div
                key={product._id}
                className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <Link
                  to={`/products/${product._id}`}
                  className="h-24 w-32 shrink-0 overflow-hidden rounded-lg bg-slate-100 border border-slate-100"
                >
                  <SafeImage
                    src={product.images[0]}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    {product.brand} · {product.categoryName}
                  </p>
                  <Link
                    to={`/products/${product._id}`}
                    className="block font-display text-base font-semibold text-slate-900 hover:text-blue-600 truncate"
                  >
                    {product.name}
                  </Link>
                  <div className="flex items-baseline gap-2 text-sm tabular-nums">
                    <span className="font-medium text-slate-800">{formatPrice(unitPrice)}</span>
                    {product.discountPrice && product.discountPrice < product.price && (
                      <span className="text-xs text-slate-400 line-through">
                        {formatPrice(product.price)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5">
                  <div className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-50">
                    <button
                      type="button"
                      onClick={() => void updateQuantity(product._id, quantity - 1)}
                      aria-label={`Decrease ${product.name} quantity`}
                      className="h-9 w-9 inline-flex items-center justify-center text-slate-600 hover:text-slate-900"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      disabled={quantity >= product.stock}
                      onClick={() => void updateQuantity(product._id, quantity + 1)}
                      aria-label={`Increase ${product.name} quantity`}
                      className="h-9 w-9 inline-flex items-center justify-center text-slate-600 hover:text-slate-900 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="w-20 text-right font-semibold text-slate-900 tabular-nums">
                    {formatPrice(lineTotal)}
                  </p>

                  <button
                    type="button"
                    onClick={() => void removeFromCart(product._id)}
                    aria-label={`Remove ${product.name} from bag`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <aside className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold text-slate-900">Order Summary</h2>

          {freeShippingRemaining > 0 ? (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
              Add <strong className="text-slate-900 tabular-nums">{formatPrice(freeShippingRemaining)}</strong> more for complimentary express shipping.
            </div>
          ) : (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs font-medium text-emerald-800">
              Your order qualifies for complimentary express shipping.
            </div>
          )}

          <dl className="space-y-3 text-sm border-t border-slate-100 pt-4">
            <div className="flex justify-between">
              <dt className="text-slate-500">Subtotal</dt>
              <dd className="font-medium text-slate-900 tabular-nums">{formatPrice(subtotal)}</dd>
            </div>
            {totalSavings > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Catalog Discounts</dt>
                <dd className="font-medium tabular-nums">-{formatPrice(totalSavings)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-slate-500">Shipping</dt>
              <dd className="font-medium text-slate-900 tabular-nums">
                {shippingFee === 0 ? 'Complimentary' : formatPrice(shippingFee)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
              <dt>Estimated Total</dt>
              <dd className="tabular-nums">{formatPrice(finalTotal)}</dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => navigate(user ? '/checkout' : '/login', { state: { from: '/checkout' } })}
            className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            {user ? 'Proceed to Checkout' : 'Sign In to Checkout'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </aside>
      </div>
    </div>
  );
}
