import { Heart, ShoppingBag, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { formatPrice } from '../utils/format';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, toggleWishlist, isInWishlist } = useStore();
  const saved = isInWishlist(product._id);
  const hasDiscount =
    typeof product.discountPrice === 'number' && product.discountPrice < product.price;
  const activePrice = hasDiscount ? product.discountPrice! : product.price;
  const discountPct = hasDiscount
    ? Math.round(((product.price - product.discountPrice!) / product.price) * 100)
    : 0;

  return (
    <article className="group flex flex-col bg-white rounded-xl border border-slate-200 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Image Pedestal: ~70% visual lead */}
      <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
        <Link to={`/products/${product._id}`} className="block h-full w-full">
          <SafeImage
            src={product.images[0]}
            alt={product.name}
            fallbackLabel={product.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        <button
          type="button"
          onClick={() => void toggleWishlist(product)}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
            saved
              ? 'border-blue-200 bg-blue-50 text-blue-600'
              : 'border-slate-200/80 bg-white/90 text-slate-600 hover:text-slate-900'
          }`}
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
        </button>

        {product.stock === 0 && (
          <div className="absolute bottom-3 left-3 bg-slate-900/85 px-2.5 py-1 rounded text-[11px] font-medium text-white">
            Out of Stock
          </div>
        )}
      </div>

      {/* Product Metadata: Clean unboxed typography */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span className="uppercase tracking-wider font-medium truncate">
              {product.brand} · {product.categoryName}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-700 font-medium shrink-0 tabular-nums">
              <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
              {product.ratings > 0 ? product.ratings.toFixed(1) : 'New'}
            </span>
          </div>

          <Link
            to={`/products/${product._id}`}
            className="block font-display text-base font-semibold text-slate-900 leading-snug hover:text-blue-600 transition-colors line-clamp-2"
          >
            {product.name}
          </Link>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-slate-900">
              {formatPrice(activePrice)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-xs text-slate-400 line-through">
                  {formatPrice(product.price)}
                </span>
                <span className="text-xs font-medium text-amber-700">-{discountPct}%</span>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock === 0}
            onClick={() => void addToCart(product, 1)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </div>
      </div>
    </article>
  );
}
