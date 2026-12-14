import { Link } from 'react-router-dom';
import { ArrowRight, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../utils/format';

export function WishlistPage() {
  const { wishlist, removeFromWishlist, moveWishlistToCart } = useStore();

  if (wishlist.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <Heart className="h-10 w-10 text-slate-300" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Your wishlist is empty</h1>
        <p className="mt-2 text-sm text-slate-500">
          Tap the heart icon on any item to save it here while you compare pieces.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          Discover Products
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
          Saved Wishlist
        </h1>
        <p className="mt-1 text-sm text-slate-500 tabular-nums">
          {wishlist.length} saved {wishlist.length === 1 ? 'item' : 'items'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {wishlist.map((product) => {
          const activePrice = product.discountPrice ?? product.price;
          return (
            <div
              key={product._id}
              className="flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden"
            >
              <Link
                to={`/products/${product._id}`}
                className="aspect-[4/3] w-full bg-slate-100 overflow-hidden"
              >
                <SafeImage
                  src={product.images[0]}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              </Link>
              <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    {product.brand} · {product.categoryName}
                  </p>
                  <Link
                    to={`/products/${product._id}`}
                    className="mt-1 block font-display text-base font-semibold text-slate-900 hover:text-blue-600"
                  >
                    {product.name}
                  </Link>
                  <p className="mt-2 text-sm font-semibold text-slate-900 tabular-nums">
                    {formatPrice(activePrice)}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={product.stock === 0}
                    onClick={() => void moveWishlistToCart(product)}
                    className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 transition-colors"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                    Move to Bag
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeFromWishlist(product._id)}
                    aria-label={`Remove ${product.name} from wishlist`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
