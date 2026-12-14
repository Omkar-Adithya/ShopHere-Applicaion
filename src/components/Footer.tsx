import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Globe, Instagram, Mail, Share2 } from 'lucide-react';
import { extractApiError, miscApi } from '../services/api';
import { useToast } from '../context/ToastContext';

export function Footer() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const data = await miscApi.subscribeNewsletter(email.trim());
      showToast(data.message, 'success');
      setEmail('');
    } catch (err) {
      showToast(extractApiError(err, 'Could not subscribe at this moment.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand + Newsletter */}
          <div className="md:col-span-5 space-y-4">
            <Link to="/" className="font-display text-xl font-bold tracking-tight text-slate-900">
              ShopHere
            </Link>
            <p className="text-sm leading-relaxed text-slate-500 max-w-sm">
              Thoughtfully engineered everyday goods—curated across acoustics, timepieces, home
              rituals, and modular travel gear.
            </p>
            <form onSubmit={handleSubscribe} className="pt-2 max-w-sm">
              <label htmlFor="footer-newsletter" className="block text-xs font-semibold text-slate-800 mb-2">
                Dispatches & New Releases
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="footer-newsletter"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="h-10 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                >
                  {submitting ? 'Joining...' : 'Subscribe'}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </form>
          </div>

          {/* Shop */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Storefront</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/products" className="hover:text-blue-600 transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-blue-600 transition-colors">
                  Categories
                </Link>
              </li>
              <li>
                <Link to="/products?sort=popular" className="hover:text-blue-600 transition-colors">
                  Best Sellers
                </Link>
              </li>
              <li>
                <Link to="/products?sort=newest" className="hover:text-blue-600 transition-colors">
                  New Arrivals
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Account</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/dashboard" className="hover:text-blue-600 transition-colors">
                  Order Tracking
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-blue-600 transition-colors">
                  Shopping Bag
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-blue-600 transition-colors">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-blue-600 transition-colors">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Company</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/about" className="hover:text-blue-600 transition-colors">
                  About ShopHere
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-blue-600 transition-colors">
                  Customer Concierge
                </Link>
              </li>
            </ul>
            <div className="pt-3 flex items-center gap-3">
              <a
                href="#social-instagram"
                onClick={(e) => {
                  e.preventDefault();
                  showToast('Follow @shophere.goods for studio dispatches.', 'info');
                }}
                aria-label="ShopHere on Instagram"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-900 transition-colors"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="#social-web"
                onClick={(e) => {
                  e.preventDefault();
                  showToast('ShopHere global storefront catalog.', 'info');
                }}
                aria-label="ShopHere Journal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-900 transition-colors"
              >
                <Globe className="h-4 w-4" />
              </a>
              <Link
                to="/contact"
                aria-label="Email ShopHere support"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-900 transition-colors"
              >
                <Mail className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  if (navigator.clipboard) {
                    void navigator.clipboard.writeText(window.location.origin);
                  }
                  showToast('Storefront link copied to clipboard.', 'success');
                }}
                aria-label="Share ShopHere"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-900 transition-colors"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} ShopHere Retail Co. All rights reserved.</p>
          <p className="tabular-nums">Complimentary shipping on orders over $150</p>
        </div>
      </div>
    </footer>
  );
}
