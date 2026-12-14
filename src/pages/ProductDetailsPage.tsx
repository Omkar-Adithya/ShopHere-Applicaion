import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Heart, Minus, Plus, ShoppingBag, Star, Zap } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { extractApiError, productApi } from '../services/api';
import type { Product } from '../types';
import { formatDate, formatPrice } from '../utils/format';

export function ProductDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart, toggleWishlist, isInWishlist } = useStore();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setSelectedImage(0);
    setQuantity(1);
    productApi
      .getById(id)
      .then((res) => {
        setProduct(res.product);
        setRelated(res.related);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 animate-pulse">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 aspect-[4/3] rounded-2xl bg-slate-200" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-4 w-32 rounded bg-slate-200" />
            <div className="h-9 w-3/4 rounded bg-slate-200" />
            <div className="h-24 w-full rounded bg-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Product not found</h1>
        <p className="mt-2 text-sm text-slate-500">
          This item may have been removed or is no longer available.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white"
        >
          Back to Catalog
        </Link>
      </div>
    );
  }

  const saved = isInWishlist(product._id);
  const hasDiscount =
    typeof product.discountPrice === 'number' && product.discountPrice < product.price;
  const activePrice = hasDiscount ? product.discountPrice! : product.price;
  const savings = hasDiscount ? product.price - product.discountPrice! : 0;

  const handleBuyNow = () => {
    if (product.stock <= 0) return;
    navigate('/checkout', {
      state: {
        buyNowItem: {
          product,
          quantity,
        },
      },
    });
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      const data = await productApi.addReview(product._id, {
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setProduct(data.product);
      setReviewComment('');
      showToast('Thank you! Your review has been published.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to publish review.'), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-16">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Products
      </Link>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        {/* Left: Sticky Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            <SafeImage
              src={product.images[selectedImage] || product.images[0]}
              alt={product.name}
              fallbackLabel={product.name}
              className="h-full w-full object-cover"
            />
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`h-20 w-24 shrink-0 overflow-hidden rounded-lg border-2 bg-slate-100 transition-all ${
                    selectedImage === idx
                      ? 'border-blue-600'
                      : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${product.name} view ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Purchase Module */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
              <span>{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{product.categoryName}</span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {product.name}
            </h1>
            <div className="flex items-center gap-3 text-sm pt-1">
              <span className="inline-flex items-center gap-1 font-medium text-slate-900 tabular-nums">
                <Star className="h-4 w-4 fill-amber-500 text-amber-500" aria-hidden="true" />
                {product.ratings > 0 ? product.ratings.toFixed(1) : 'New'}
              </span>
              <span className="text-slate-300" aria-hidden="true">
                |
              </span>
              <span className="text-slate-500 tabular-nums">
                {product.numReviews} verified {product.numReviews === 1 ? 'review' : 'reviews'}
              </span>
            </div>
          </div>

          <div className="border-y border-slate-100 py-5 flex items-baseline gap-3 tabular-nums">
            <span className="font-display text-3xl font-bold text-slate-900">
              {formatPrice(activePrice)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-base text-slate-400 line-through">
                  {formatPrice(product.price)}
                </span>
                <span className="text-xs font-semibold text-amber-700">
                  Save {formatPrice(savings)}
                </span>
              </>
            )}
          </div>

          <p className="text-sm leading-relaxed text-slate-600">{product.description}</p>

          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-500">Availability</span>
            {product.stock > 0 ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 tabular-nums">
                <Check className="h-4 w-4" aria-hidden="true" />
                In Stock ({product.stock} ready to ship)
              </span>
            ) : (
              <span className="font-medium text-red-600">Currently Out of Stock</span>
            )}
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-slate-700">Quantity</span>
              <div className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="h-10 w-10 inline-flex items-center justify-center text-slate-600 hover:text-slate-900"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  aria-label="Increase quantity"
                  className="h-10 w-10 inline-flex items-center justify-center text-slate-600 hover:text-slate-900 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2">
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={() => void addToCart(product, quantity)}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 transition-colors"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                Add to Bag
              </button>
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={handleBuyNow}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition-colors"
              >
                <Zap className="h-4 w-4" aria-hidden="true" />
                Buy Now
              </button>
            </div>

            <button
              type="button"
              onClick={() => void toggleWishlist(product)}
              className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Heart className={`h-4 w-4 ${saved ? 'fill-blue-600 text-blue-600' : ''}`} />
              {saved ? 'Saved in Wishlist' : 'Save to Wishlist'}
            </button>
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <section className="border-t border-slate-200 pt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-2xl font-bold text-slate-900">Customer Reviews</h2>
          <p className="text-sm text-slate-500">
            Verified impressions from customers who own {product.name}.
          </p>

          {user ? (
            <form
              onSubmit={handleSubmitReview}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 mt-4"
            >
              <h3 className="text-sm font-semibold text-slate-900">Write a Review</h3>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Rating</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= reviewRating
                            ? 'fill-amber-500 text-amber-500'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="review-comment" className="block text-xs font-medium text-slate-600 mb-1.5">
                  Your Review
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share build quality, fit, or acoustic impressions..."
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {submittingReview ? 'Publishing...' : 'Publish Review'}
              </button>
            </form>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-600">
                <Link to="/login" className="font-semibold text-blue-600 hover:underline">
                  Sign in
                </Link>{' '}
                to share a review for this product.
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {product.reviews.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No reviews yet. Be the first to review this piece.
            </div>
          ) : (
            product.reviews.map((rev) => (
              <div
                key={rev._id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">{rev.name}</span>
                  <span className="text-xs text-slate-400">{formatDate(rev.createdAt)}</span>
                </div>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < Math.round(rev.rating)
                          ? 'fill-amber-500 text-amber-500'
                          : 'text-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="border-t border-slate-200 pt-12">
          <h2 className="font-display text-2xl font-bold text-slate-900 mb-6">
            Related in {product.categoryName}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
