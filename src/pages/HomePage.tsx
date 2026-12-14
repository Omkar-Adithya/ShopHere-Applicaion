import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { SkeletonCard } from '../components/SkeletonCard';
import { categoryApi, productApi } from '../services/api';
import type { Category, Product } from '../types';

type CollectionTab = 'featured' | 'trending' | 'bestSeller';

export function HomePage() {
  const [tab, setTab] = useState<CollectionTab>('featured');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    categoryApi
      .list()
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params: Record<string, string | number | boolean> = { limit: 6, page: 1 };
    if (tab === 'featured') params.featured = true;
    if (tab === 'trending') params.trending = true;
    if (tab === 'bestSeller') params.bestSeller = true;

    productApi
      .list(params)
      .then((res) => setProducts(res.products))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [tab]);

  return (
    <div className="space-y-16 pb-20">
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
            <div className="flex flex-col justify-center space-y-6 lg:col-span-5 lg:pr-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">
                Curated Everyday Objects
              </p>
              <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl leading-[1.1] text-balance">
                Precision design for work, home, and travel.
              </h1>
              <p className="text-base leading-relaxed text-slate-600 max-w-md">
                Discover small-batch acoustics, sapphire chronographs, and modular carry essentials
                crafted from honest materials.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  Shop Collection
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/categories"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  Browse Categories
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[280px] sm:min-h-[380px] overflow-hidden rounded-2xl bg-slate-100 border border-slate-200">
                <SafeImage
                  src="/src/assets/images/hero_shophere_lifestyle_1797249613743.jpg"
                  alt="Curated ShopHere studio objects on travertine table"
                  fallbackLabel="ShopHere Curated Collection"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Service Value Strip */}
          <div className="mt-10 grid grid-cols-1 gap-4 border-t border-slate-200 pt-8 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <Truck className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Complimentary Express Shipping</p>
                <p className="text-xs text-slate-500 mt-0.5">Free insured delivery on orders over $150</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-slate-900">2-Year Hardware Warranty</p>
                <p className="text-xs text-slate-500 mt-0.5">Direct repair and replacement coverage</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <RefreshCw className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-slate-900">30-Day Studio Returns</p>
                <p className="text-xs text-slate-500 mt-0.5">Simple return pickup and instant refunds</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured / Trending / Best Sellers Collection */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Curated Highlights
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Hand-selected pieces across our most requested editions.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Product collections"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 self-start sm:self-auto"
          >
            {[
              { key: 'featured', label: 'Featured' },
              { key: 'trending', label: 'Trending' },
              { key: 'bestSeller', label: 'Best Sellers' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={tab === item.key}
                onClick={() => setTab(item.key as CollectionTab)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === item.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            : products.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            to="/products"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors"
          >
            View Full Catalog
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Categories & Seasonal Offer */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Shop by Department
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Explore tools and objects organized by how you use them.
            </p>
          </div>
          <Link
            to="/categories"
            className="text-sm font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            All Categories &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/products?category=${encodeURIComponent(cat.slug)}`}
              className="group rounded-xl border border-slate-200 bg-white overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                <SafeImage
                  src={cat.image}
                  alt={cat.name}
                  fallbackLabel={cat.name}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
              </div>
              <div className="p-4">
                <h3 className="font-display text-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                  {cat.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500 line-clamp-2">{cat.description}</p>
              </div>
            </Link>
          ))}
        </div>

        {/* Clean Promotional Offer Banner */}
        <div className="rounded-2xl border border-slate-200 bg-slate-900 px-6 py-10 sm:px-10 lg:flex lg:items-center lg:justify-between gap-8 text-white">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">
              Seasonal Archive Pricing
            </p>
            <h3 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Save up to 20% on flagship acoustics and desk hardware.
            </h3>
            <p className="text-sm text-slate-300">
              Verified markdowns automatically applied at checkout with complimentary insured delivery.
            </p>
          </div>
          <div className="mt-6 lg:mt-0 shrink-0">
            <Link
              to="/products?sort=popular"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
            >
              Explore Markdowns
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
