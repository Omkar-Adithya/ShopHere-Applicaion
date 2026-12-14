import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-16">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">
            Our Philosophy
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
            Fewer, better-made essentials built to outlast trends.
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            ShopHere started with a straightforward goal: remove the visual noise of sprawling
            online marketplaces and present durable, repairable hardware, timepieces, and home
            tools with honest material specifications.
          </p>
          <p className="text-base leading-relaxed text-slate-600">
            Every product in our catalog is evaluated for tactile finish, acoustic or mechanical
            precision, and multi-year serviceability before it earns a place on our shelves.
          </p>
          <div className="pt-2">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
            >
              Explore the Catalog
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[16/10] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            <SafeImage
              src="/src/assets/images/hero_shophere_lifestyle_1797249613743.jpg"
              alt="ShopHere studio design curation"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 border-t border-slate-200 pt-12 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-slate-900">01. Material Integrity</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Anodized 6063 aluminum, sapphire glass, grade-1 titanium, and vegetable-tanned full-grain
            hides selected for longevity.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-slate-900">02. Direct Transparency</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Clear upfront pricing, verified customer reviews, and real-time stock counts synced
            directly with our fulfillment floor.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-slate-900">03. Protected Checkout</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Server-verified order totals, instant Razorpay test-mode verification, and flexible Cash
            on Delivery support.
          </p>
        </div>
      </div>
    </div>
  );
}
