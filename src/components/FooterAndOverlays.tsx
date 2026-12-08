import React, { useEffect, useState } from 'react';
import { ArrowUp, CheckCircle2, Info, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-4 py-3 rounded-xl shadow-lg border flex items-center justify-between gap-3 text-xs font-medium transition-all ${
            t.type === 'warning'
              ? 'bg-amber-950 text-amber-100 border-amber-800'
              : t.type === 'info'
              ? 'bg-slate-900 text-slate-100 border-slate-700'
              : 'bg-[#0F172A] text-white border-slate-700'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {t.type === 'info' || t.type === 'warning' ? (
              <Info className="w-4 h-4 text-purple-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span className="truncate">{t.message}</span>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const BackToTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className="fixed bottom-16 right-4 z-40 w-10 h-10 rounded-full bg-white border border-slate-300 shadow-md hover:bg-slate-900 hover:text-white hover:border-slate-900 text-slate-700 flex items-center justify-center transition-colors"
    >
      <ArrowUp className="w-4 h-4" />
    </button>
  );
};

export const Footer: React.FC = () => {
  const { categories, navigateTo } = useStore();

  return (
    <footer className="bg-[#0F172A] text-slate-300 border-t border-slate-800 mt-16">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-slate-800">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-white">
              <svg viewBox="0 0 32 32" className="w-6 h-6 shrink-0" aria-hidden="true">
                <rect width="32" height="32" rx="6" fill="#7E22CE" />
                <path
                  d="M8.5 9.5h3.4l4.1 9.2 4.1-9.2h3.4L17.6 22.5h-3.2L8.5 9.5z"
                  fill="#FFFFFF"
                />
              </svg>
              <span className="font-display text-lg font-bold">Velmora</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
              Interactive modern retail marketplace demonstration built with modular components, persistent browser storage, and zero real payment collection.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              Departments
            </h3>
            <ul className="space-y-2 text-xs">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => navigateTo('catalog', { filter: { category: cat } })}
                    className="hover:text-white transition-colors"
                  >
                    {cat}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              Shopping &amp; Account
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('catalog', { filter: { dealsOnly: true } })}
                  className="hover:text-white transition-colors"
                >
                  Today&apos;s Deals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('cart')}
                  className="hover:text-white transition-colors"
                >
                  Shopping Cart
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('wishlist')}
                  className="hover:text-white transition-colors"
                >
                  Saved Wishlist
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('track-order')}
                  className="hover:text-white transition-colors"
                >
                  Track Your Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('account')}
                  className="hover:text-white transition-colors"
                >
                  Verified Account &amp; Orders
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              Demo Tools &amp; Offers
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('sell')}
                  className="hover:text-white transition-colors"
                >
                  Sell Locally on Velmora
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('admin')}
                  className="hover:text-white transition-colors"
                >
                  Admin Operations Console
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('compare')}
                  className="hover:text-white transition-colors"
                >
                  Product Comparison
                </button>
              </li>
              <li className="text-slate-400 pt-1">
                Coupons: <span className="font-mono text-slate-200">VELMORA15</span> ·{' '}
                <span className="font-mono text-slate-200">WELCOME500</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <span>© 2026 Velmora Marketplace Demo. All prices and orders are simulated locally.</span>
          <span>Express PIN Validation · LocalStorage Persistence</span>
        </div>
      </div>
    </footer>
  );
};
