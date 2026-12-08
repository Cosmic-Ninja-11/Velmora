import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coffee,
  Dumbbell,
  Gamepad2,
  Headphones,
  RotateCcw,
  ShieldCheck,
  Shirt,
  Sparkles,
  Star,
  Truck,
  Watch,
} from 'lucide-react';
import { HERO_IMAGE, PROMO_LIFESTYLE_IMAGE, formatINR } from '../data/products';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';

type DiscoveryTab = 'trending' | 'deals' | 'bestsellers' | 'new' | 'recommended';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Electronics: <Headphones className="w-5 h-5" />,
  Fashion: <Shirt className="w-5 h-5" />,
  'Home and Kitchen': <Coffee className="w-5 h-5" />,
  Beauty: <Sparkles className="w-5 h-5" />,
  Books: <BookOpen className="w-5 h-5" />,
  Sports: <Dumbbell className="w-5 h-5" />,
  Accessories: <Watch className="w-5 h-5" />,
  Toys: <Gamepad2 className="w-5 h-5" />,
};

export const HomePage: React.FC = () => {
  const { products, categories, reviews, recentlyViewed, navigateTo, showToast } = useStore();
  const [activeTab, setActiveTab] = useState<DiscoveryTab>('trending');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const tabProducts = useMemo(() => {
    switch (activeTab) {
      case 'trending':
        return products.filter((p) => p.isTrending).slice(0, 8);
      case 'deals':
        return [...products]
          .filter((p) => p.isDeal || p.discount >= 22)
          .sort((a, b) => b.discount - a.discount)
          .slice(0, 8);
      case 'bestsellers':
        return products.filter((p) => p.isBestSeller).slice(0, 8);
      case 'new':
        return [...products]
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 8);
      case 'recommended':
      default:
        return [...products]
          .sort((a, b) => b.rating * b.reviewCount - a.rating * a.reviewCount)
          .slice(0, 8);
    }
  }, [activeTab, products]);

  const dealSpotlight = useMemo(
    () =>
      [...products]
        .filter((p) => p.discount >= 22)
        .sort((a, b) => b.discount - a.discount)
        .slice(0, 4),
    [products]
  );

  const recentViewedProducts = useMemo(
    () =>
      recentlyViewed
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .slice(0, 4),
    [products, recentlyViewed]
  );

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.includes('@') || !newsletterEmail.includes('.')) {
      showToast('Please enter a valid email address', 'warning');
      return;
    }
    setSubscribed(true);
    setNewsletterEmail('');
    showToast('Subscribed to Velmora editorial drops & deal alerts');
  };

  return (
    <div className="animate-view-enter">
      {/* 1. Hero Campaign Split Showcase */}
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Copy Column */}
            <div className="lg:col-span-5 flex flex-col justify-center space-y-6 py-2">
              <div className="text-xs font-medium text-slate-500">
                Curated Marketplace · {products.length} Verified Goods
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
                Everyday essentials built with enduring craft.
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-lg">
                Discover studio-grade electronics, organic menswear, precision coffee hardware, and heirloom objects—shipped express across India with transparent pricing.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigateTo('catalog', { filter: { category: 'All', search: '' } })}
                  className="px-6 py-3 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <span>Shop All Products</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigateTo('catalog', {
                      filter: { category: 'All', dealsOnly: true, sortBy: 'discount' },
                    })
                  }
                  className="px-5 py-3 rounded-lg bg-white border border-slate-300 hover:border-slate-400 text-slate-900 text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Today&apos;s Deals
                </button>
              </div>
            </div>

            {/* Right Visual Column */}
            <div className="lg:col-span-7">
              <div className="relative h-64 sm:h-80 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-200 bg-slate-200">
                <img
                  src={HERO_IMAGE}
                  alt="Curated modern headphones, stovetop coffee maker, skincare serum, and desk lamp on limestone counter"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
                <div
                  className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/75 via-slate-950/30 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4 text-white">
                  <div>
                    <div className="text-xs text-slate-200">Featured Studio Collection</div>
                    <div className="font-display text-lg font-semibold">
                      Audio, Kitchen &amp; Skincare Icons
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('product', { productId: 'elec-001' })}
                    className="px-3.5 py-2 rounded-lg bg-white/95 hover:bg-white text-slate-900 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    View Headphones
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Marketplace Trust Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-8 mt-8 border-t border-slate-200/80">
            {[
              {
                icon: <Truck className="w-4 h-4 text-purple-700" />,
                title: 'Live Order Tracking',
                desc: 'Real-time hub scan & delivery PIN',
                action: () => navigateTo('track-order'),
              },
              {
                icon: <ShieldCheck className="w-4 h-4 text-purple-700" />,
                title: 'Verified Customers',
                desc: 'Google Auth & KYC-protected checkout',
                action: () => navigateTo('account'),
              },
              {
                icon: <RotateCcw className="w-4 h-4 text-purple-700" />,
                title: '14-Day Returns',
                desc: 'Hassle-free doorstep pickup',
                action: () => navigateTo('catalog', { filter: { category: 'All' } }),
              },
              {
                icon: <CheckCircle2 className="w-4 h-4 text-purple-700" />,
                title: 'Protected Checkout',
                desc: 'UPI, Card & COD with instant OTP',
                action: () => navigateTo('cart'),
              },
            ].map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={item.action}
                className="flex items-start gap-3 text-left p-2 -m-2 rounded-lg hover:bg-white/80 transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">{item.title}</div>
                  <div className="text-xs text-slate-500">{item.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Shop by Category */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Shop by Category</h2>
            <p className="text-sm text-slate-500 mt-1">
              Browse across {categories.length} curated departments
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('catalog', { filter: { category: 'All', search: '' } })}
            className="text-sm font-semibold text-purple-700 hover:text-purple-800 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>All Categories</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {categories.map((cat) => {
            const count = products.filter((p) => p.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() =>
                  navigateTo('catalog', { filter: { category: cat, search: '', dealsOnly: false } })
                }
                className="group p-4 rounded-xl bg-slate-50 hover:bg-white border border-slate-200 hover:border-purple-700 text-left transition-all duration-150 flex flex-col justify-between gap-4"
              >
                <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 text-slate-700 group-hover:bg-purple-700 group-hover:text-white group-hover:border-purple-700 flex items-center justify-center transition-colors">
                  {CATEGORY_ICONS[cat] || <Sparkles className="w-5 h-5" />}
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900 leading-snug">{cat}</div>
                  <div className="text-xs text-slate-500 tabular-nums mt-0.5">{count} items</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Curated Marketplace Grid (Trending, Deals, Best Sellers, New Arrivals, Recommended) */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pb-14">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Marketplace Discovery
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Switch collections to explore trending gear, top sellers, and new arrivals
            </p>
          </div>

          {/* Clean Segmented Interactive Filter Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(
              [
                { id: 'trending', label: 'Trending' },
                { id: 'deals', label: "Today's Deals" },
                { id: 'bestsellers', label: 'Best Sellers' },
                { id: 'new', label: 'New Arrivals' },
                { id: 'recommended', label: 'Recommended' },
              ] as { id: DiscoveryTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {tabProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => navigateTo('catalog', { filter: { category: 'All', search: '' } })}
            className="px-6 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-900 inline-flex items-center gap-2 transition-colors"
          >
            <span>Browse Full {products.length}-Item Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 4. Editorial Promo Banner + Today's Top Value Picks */}
      <section className="bg-slate-900 text-white py-14">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 rounded-xl overflow-hidden border border-slate-800 min-h-[280px]">
              <img
                src={PROMO_LIFESTYLE_IMAGE}
                alt="Leather weekender bag, insulated bottle, automatic watch, and hardcover monograph on oak table"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="lg:col-span-5 flex flex-col justify-center space-y-5">
              <div className="text-xs font-medium text-purple-400">
                Seasonal Edit · Up to 26% Off
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight [text-wrap:balance]">
                Travel, carry &amp; reading essentials for modern routines.
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Explore vegetable-tanned weekender bags, automatic field watches, vacuum flasks, and clothbound architecture monographs with instant checkout savings.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    navigateTo('catalog', { filter: { category: 'Accessories', dealsOnly: false } })
                  }
                  className="px-5 py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Shop Accessories
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('product', { productId: 'acc-001' })}
                  className="px-5 py-2.5 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Inspect Weekender Bag
                </button>
              </div>
            </div>
          </div>

          {/* 4-Card High-Discount Value Row */}
          <div>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-lg font-semibold text-white">
                Today&apos;s Top Markdowns
              </h3>
              <button
                type="button"
                onClick={() =>
                  navigateTo('catalog', {
                    filter: { category: 'All', dealsOnly: true, sortBy: 'discount' },
                  })
                }
                className="text-xs font-semibold text-purple-400 hover:text-purple-300 inline-flex items-center gap-1"
              >
                <span>View all deals</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {dealSpotlight.map((deal) => (
                <button
                  key={deal.id}
                  type="button"
                  onClick={() => navigateTo('product', { productId: deal.id })}
                  className="p-4 rounded-xl bg-slate-800/80 border border-slate-700/80 hover:border-purple-500 text-left transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="text-[11px] font-mono text-amber-400">
                    {deal.discount}% OFF · {deal.category}
                  </div>
                  <div className="text-sm font-semibold text-white line-clamp-2">
                    {deal.name}
                  </div>
                  <div className="flex items-baseline gap-2 pt-1">
                    <span className="font-mono text-base font-bold text-white tabular-nums">
                      {formatINR(deal.price)}
                    </span>
                    <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                      {formatINR(deal.originalPrice)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Recently Viewed (if available) */}
      {recentViewedProducts.length > 0 && (
        <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-12">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-xl font-bold text-slate-900">Recently Viewed</h2>
            <button
              type="button"
              onClick={() => navigateTo('account')}
              className="text-xs font-semibold text-purple-700 hover:underline"
            >
              View full history
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentViewedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* 6. Verified Customer Reviews + Newsletter */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 py-14 space-y-14">
        {/* Reviews */}
        <div>
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Verified Buyer Feedback
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Recent reviews from confirmed Velmora marketplace orders
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.slice(0, 3).map((rev) => {
              const prod = products.find((p) => p.id === rev.productId);
              return (
                <div
                  key={rev.id}
                  className="p-6 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="w-4 h-4 text-amber-500 fill-amber-500"
                        />
                      ))}
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {rev.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>
                  <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-slate-900">{rev.author}</div>
                      <div className="text-slate-500">
                        {rev.location} · Verified Buyer
                      </div>
                    </div>
                    {prod && (
                      <button
                        type="button"
                        onClick={() => navigateTo('product', { productId: prod.id })}
                        className="text-purple-700 font-medium hover:underline truncate max-w-[140px]"
                      >
                        {prod.brand}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Newsletter */}
        <div className="p-8 sm:p-10 rounded-2xl bg-slate-100 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl space-y-2">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Stay updated on new arrivals &amp; private drops
            </h2>
            <p className="text-sm text-slate-600">
              Receive weekly product dispatches and seasonal coupon codes. No spam, unsubscribe anytime.
            </p>
          </div>
          <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 px-4 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 sm:w-72 focus:outline-none focus:border-purple-700"
            />
            <button
              type="submit"
              className="h-11 px-6 rounded-lg bg-slate-900 hover:bg-purple-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              {subscribed ? 'Subscribed' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
