import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Clock,
  Heart,
  LayoutDashboard,
  MapPin,
  Menu,
  PackageSearch,
  Search,
  ShoppingBag,
  Store,
  User,
  X,
} from 'lucide-react';
import { formatINR } from '../data/products';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './ProductVisual';
import { GoogleLogoSvg } from './GoogleAuthModal';

export const Navbar: React.FC = () => {
  const {
    currentView,
    navigateTo,
    products,
    categories,
    cartTotals,
    wishlist,
    userProfile,
    setIsAuthModalOpen,
    pinCode,
    pinInfo,
    updatePinCode,
    recentSearches,
    recordSearch,
    clearRecentSearches,
    setIsCartDrawerOpen,
    catalogPreset,
    showToast,
  } = useStore();

  const [bannerVisible, setBannerVisible] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState(pinCode);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [products, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      recordSearch(q);
    }
    setSearchFocused(false);
    navigateTo('catalog', { filter: { search: q, category: 'All' } });
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (updatePinCode(pinInput)) {
      setPinModalOpen(false);
    }
  };

  return (
    <>
      {/* Slim Dismissible Announcement Bar */}
      {bannerVisible && (
        <div className="bg-purple-700 text-white text-xs py-2 px-4 relative z-40">
          <div className="max-w-[1360px] mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 overflow-hidden whitespace-nowrap">
              <span className="font-medium truncate">
                Free express delivery on orders over ₹1,499
              </span>
              <span className="hidden sm:inline text-purple-200" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText('VELMORA15').catch(() => {});
                  showToast('Demo coupon VELMORA15 copied — apply at cart or checkout');
                }}
                className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[11px] underline underline-offset-2 hover:text-purple-100 whitespace-nowrap shrink-0"
              >
                Use code VELMORA15 for 15% off
              </button>
            </div>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label="Dismiss announcement"
              className="p-1 rounded hover:bg-purple-800 transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Primary Dark Marketplace Header */}
      <header className="sticky top-0 z-30 bg-[#0F172A] text-white border-b border-slate-800">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Left: Mobile Menu + Brand Wordmark + Delivery PIN */}
          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="flex items-center gap-2.5 text-left group whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded"
            >
              <svg
                viewBox="0 0 32 32"
                className="w-7 h-7 shrink-0"
                aria-hidden="true"
              >
                <rect width="32" height="32" rx="6" fill="#7E22CE" />
                <path
                  d="M8.5 9.5h3.4l4.1 9.2 4.1-9.2h3.4L17.6 22.5h-3.2L8.5 9.5z"
                  fill="#FFFFFF"
                />
              </svg>
              <span className="font-display text-xl font-bold tracking-tight text-white">
                Velmora
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPinInput(pinCode);
                setPinModalOpen(true);
              }}
              className="hidden xl:flex items-center gap-2 px-2.5 py-1.5 rounded-md text-left hover:bg-slate-800/80 transition-colors whitespace-nowrap shrink-0"
            >
              <MapPin className="w-4 h-4 text-purple-400 shrink-0" />
              <div className="leading-tight">
                <div className="text-[10px] text-slate-400">Deliver to</div>
                <div className="text-xs font-medium text-slate-100 tabular-nums">
                  {pinInfo.city}
                </div>
              </div>
            </button>
          </div>

          {/* Center: Functional Live Search Bar */}
          <div ref={searchContainerRef} className="hidden md:block flex-1 max-w-xl relative">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <label htmlFor="global-search" className="sr-only">
                Search products, brands, and categories
              </label>
              <input
                id="global-search"
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search headphones, espresso makers, books, sneakers..."
                className="w-full h-10 pl-4 pr-11 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-10 p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-1.5 h-7 w-8 flex items-center justify-center rounded-md bg-purple-700 hover:bg-purple-600 text-white transition-colors"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>

            {/* Live Search Autocomplete Dropdown */}
            {searchFocused && (searchQuery.trim().length > 0 || recentSearches.length > 0) && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white text-slate-900 rounded-lg border border-slate-200 shadow-xl overflow-hidden z-50">
                {searchQuery.trim().length > 0 ? (
                  <div>
                    <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>Matching Products</span>
                      <button
                        type="button"
                        onClick={handleSearchSubmit}
                        className="text-purple-700 font-medium hover:underline"
                      >
                        See all results
                      </button>
                    </div>
                    {suggestions.length === 0 ? (
                      <div className="p-4 text-sm text-slate-500">
                        No direct matches for &ldquo;{searchQuery}&rdquo;. Press Enter to search catalog.
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {suggestions.map((prod) => (
                          <li key={prod.id}>
                            <button
                              type="button"
                              onClick={() => {
                                recordSearch(prod.name);
                                setSearchFocused(false);
                                navigateTo('product', { productId: prod.id });
                              }}
                              className="w-full px-3.5 py-2.5 flex items-center gap-3 hover:bg-slate-50 text-left transition-colors"
                            >
                              <div className="w-11 h-9 rounded overflow-hidden shrink-0 border border-slate-200">
                                <ProductVisual
                                  image={prod.image}
                                  visualKey={prod.visualKey}
                                  name={prod.name}
                                  accentColor={prod.accentColor}
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-medium text-slate-900 truncate">
                                  {prod.name}
                                </div>
                                <div className="text-xs text-slate-500">
                                  {prod.brand} · {prod.category}
                                </div>
                              </div>
                              <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 shrink-0">
                                {formatINR(prod.price)}
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <div>
                    <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>Recent Searches</span>
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="text-slate-500 hover:text-slate-900"
                      >
                        Clear
                      </button>
                    </div>
                    <ul className="divide-y divide-slate-100">
                      {recentSearches.map((term) => (
                        <li key={term}>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery(term);
                              setSearchFocused(false);
                              navigateTo('catalog', { filter: { search: term, category: 'All' } });
                            }}
                            className="w-full px-3.5 py-2 flex items-center gap-2.5 text-sm text-slate-700 hover:bg-slate-50 text-left"
                          >
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{term}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Single-line Storefront Actions */}
          <nav className="flex items-center gap-2 sm:gap-4 shrink-0" aria-label="Account and cart navigation">
            <button
              type="button"
              onClick={() => navigateTo('catalog', { filter: { category: 'All', search: '' } })}
              className={`hidden sm:inline-flex px-2.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                currentView === 'catalog'
                  ? 'text-white bg-slate-800'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Catalog
            </button>

            {userProfile.isSignedIn ? (
              <button
                type="button"
                onClick={() => navigateTo('account')}
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  currentView === 'account'
                    ? 'text-white bg-slate-800'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <User className="w-4 h-4" />
                <span>{userProfile.name.split(' ')[0]}</span>
                {userProfile.verified && (
                  <BadgeCheck
                    className="w-3.5 h-3.5 text-emerald-400"
                    aria-label="Verified Customer"
                  />
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-white text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <GoogleLogoSvg className="w-3.5 h-3.5" />
                <span>Google Sign In</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigateTo('wishlist')}
              aria-label={`Wishlist with ${wishlist.length} items`}
              className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                currentView === 'wishlist'
                  ? 'text-white bg-slate-800'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Heart className="w-4 h-4" />
              <span className="hidden lg:inline">Wishlist</span>
              {wishlist.length > 0 && (
                <span className="font-mono text-xs tabular-nums text-purple-300">
                  ({wishlist.length})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(true)}
              aria-label={`Shopping cart with ${cartTotals.itemCount} items`}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-600 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Cart</span>
              <span className="font-mono text-xs tabular-nums bg-purple-900/70 px-1.5 py-0.5 rounded">
                {cartTotals.itemCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                currentView === 'admin'
                  ? 'border-purple-500 bg-purple-700/20 text-purple-200'
                  : 'border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Admin Login</span>
            </button>
          </nav>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden px-4 pb-3">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, brands..."
              className="w-full h-9 pl-3.5 pr-10 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-purple-500"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-1.5 h-6 w-7 flex items-center justify-center rounded bg-purple-700 text-white"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Category Sub-Navigation Strip */}
        <div className="bg-slate-900/95 border-t border-slate-800/80">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 flex items-center gap-6 overflow-x-auto no-scrollbar h-10 text-xs font-medium">
            <button
              type="button"
              onClick={() => navigateTo('catalog', { filter: { category: 'All', dealsOnly: false } })}
              className={`whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors ${
                currentView === 'catalog' && (!catalogPreset.category || catalogPreset.category === 'All') && !catalogPreset.dealsOnly
                  ? 'border-purple-500 text-white'
                  : 'border-transparent text-slate-300 hover:text-white'
              }`}
            >
              All Products
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() =>
                  navigateTo('catalog', { filter: { category: cat, search: '', dealsOnly: false } })
                }
                className={`whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors ${
                  currentView === 'catalog' && catalogPreset.category === cat
                    ? 'border-purple-500 text-white'
                    : 'border-transparent text-slate-300 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                navigateTo('catalog', {
                  filter: { category: 'All', dealsOnly: true, sortBy: 'discount' },
                })
              }
              className={`whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors ${
                currentView === 'catalog' && catalogPreset.dealsOnly
                  ? 'border-amber-400 text-amber-300'
                  : 'border-transparent text-amber-300/90 hover:text-amber-200'
              }`}
            >
              Today&apos;s Deals
            </button>
            <div className="ml-auto flex items-center gap-5 shrink-0">
              <button
                type="button"
                onClick={() => navigateTo('sell')}
                className={`whitespace-nowrap shrink-0 py-2 border-b-2 inline-flex items-center gap-1.5 transition-colors ${
                  currentView === 'sell'
                    ? 'border-purple-400 text-purple-200'
                    : 'border-transparent text-purple-300/90 hover:text-purple-200'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Sell Locally</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('track-order')}
                className={`whitespace-nowrap shrink-0 py-2 border-b-2 inline-flex items-center gap-1.5 transition-colors ${
                  currentView === 'track-order'
                    ? 'border-emerald-400 text-emerald-300'
                    : 'border-transparent text-emerald-300/90 hover:text-emerald-200'
                }`}
              >
                <PackageSearch className="w-3.5 h-3.5" />
                <span>Track Order</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white text-slate-900 h-full flex flex-col shadow-2xl">
            <div className="px-5 py-4 bg-[#0F172A] text-white flex items-center justify-between">
              <span className="font-display text-lg font-bold">Velmora Menu</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-1.5 rounded hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setPinInput(pinCode);
                    setPinModalOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 text-left"
                >
                  <MapPin className="w-4 h-4 text-purple-700 shrink-0" />
                  <div>
                    <div className="text-xs text-slate-500">Delivering to</div>
                    <div className="text-sm font-medium text-slate-900">{pinInfo.city}</div>
                  </div>
                </button>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-2 pb-1">
                  Marketplace
                </div>
                {[
                  { label: 'Home', action: () => navigateTo('home') },
                  {
                    label: 'Full Catalog',
                    action: () => navigateTo('catalog', { filter: { category: 'All', search: '' } }),
                  },
                  {
                    label: userProfile.isSignedIn
                      ? `${userProfile.name} (Verified Account)`
                      : 'Sign in with Google',
                    action: () =>
                      userProfile.isSignedIn ? navigateTo('account') : setIsAuthModalOpen(true),
                  },
                  { label: 'Sell Locally on Velmora', action: () => navigateTo('sell') },
                  { label: 'Track Order Live', action: () => navigateTo('track-order') },
                  { label: `Wishlist (${wishlist.length})`, action: () => navigateTo('wishlist') },
                  { label: `Shopping Cart (${cartTotals.itemCount})`, action: () => navigateTo('cart') },
                  { label: 'Admin Login', action: () => navigateTo('admin') },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      item.action();
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-2 pb-1">
                  Categories
                </div>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigateTo('catalog', { filter: { category: cat, search: '' } });
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm text-slate-600 hover:bg-slate-100"
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delivery PIN Modal */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Choose Delivery Location
              </h2>
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                aria-label="Close location modal"
                className="p-1 rounded-md text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 mb-4">
              Enter a 6-digit Indian PIN code to check express delivery availability and Cash on Delivery eligibility.
            </p>
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div>
                <label htmlFor="pin-modal-input" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Delivery PIN Code
                </label>
                <div className="flex gap-2">
                  <input
                    id="pin-modal-input"
                    type="text"
                    maxLength={6}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g. 560038"
                    className="flex-1 h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:border-purple-700"
                  />
                  <button
                    type="submit"
                    className="px-4 h-10 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    Apply PIN
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="text-xs text-slate-500 py-1">Quick select:</span>
                {[
                  { label: 'Bengaluru 560038', pin: '560038' },
                  { label: 'Mumbai 400001', pin: '400001' },
                  { label: 'Delhi 110001', pin: '110001' },
                ].map((preset) => (
                  <button
                    key={preset.pin}
                    type="button"
                    onClick={() => {
                      setPinInput(preset.pin);
                      if (updatePinCode(preset.pin)) setPinModalOpen(false);
                    }}
                    className="text-xs px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
