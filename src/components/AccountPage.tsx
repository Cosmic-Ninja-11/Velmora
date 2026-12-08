import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Clock,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Store,
  Trash2,
  Truck,
  User,
} from 'lucide-react';
import { formatINR } from '../data/products';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';
import { ProductVisual } from './ProductVisual';
import { GoogleLogoSvg } from './GoogleAuthModal';

type AccountTab = 'orders' | 'addresses' | 'profile' | 'wishlist' | 'recent';

export const AccountPage: React.FC = () => {
  const {
    userProfile,
    updateUserProfile,
    setIsAuthModalOpen,
    signOutCustomer,
    verifyCurrentCustomer,
    openOrderTracking,
    addAddress,
    removeAddress,
    setDefaultAddress,
    orders,
    products,
    wishlist,
    recentlyViewed,
    navigateTo,
  } = useStore();

  const [tab, setTab] = useState<AccountTab>('orders');
  const [name, setName] = useState(userProfile.name);
  const [email, setEmail] = useState(userProfile.email);
  const [phone, setPhone] = useState(userProfile.phone);

  useEffect(() => {
    setName(userProfile.name);
    setEmail(userProfile.email);
    setPhone(userProfile.phone);
  }, [userProfile.email, userProfile.name, userProfile.phone]);

  const [showAddAddr, setShowAddAddr] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPin, setAddrPin] = useState('');

  const wishProducts = products.filter((p) => wishlist.includes(p.id));
  const recentProducts = recentlyViewed
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({ name, email, phone });
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrStreet.trim() || !addrCity.trim() || !/^[1-9][0-9]{5}$/.test(addrPin.trim())) return;
    addAddress({
      label: addrLabel.trim() || 'Address',
      fullName: userProfile.name,
      phone: userProfile.phone,
      street: addrStreet.trim(),
      city: addrCity.trim(),
      state: addrState.trim() || 'Karnataka',
      pinCode: addrPin.trim(),
      isDefault: userProfile.addresses.length === 0,
    });
    setAddrStreet('');
    setAddrCity('');
    setAddrState('');
    setAddrPin('');
    setShowAddAddr(false);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 animate-view-enter">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            {userProfile.verified ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <BadgeCheck className="w-4 h-4" />
                Verified Customer · {userProfile.verificationBadgeId}
              </span>
            ) : (
              <span className="text-amber-700 font-semibold">Verification Pending</span>
            )}
            <span className="text-slate-300">|</span>
            <span className="text-purple-700">
              {userProfile.isSignedIn && userProfile.authProvider === 'google'
                ? 'Google Authenticated'
                : 'Local Session'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            {userProfile.name}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {userProfile.email} · Member since {userProfile.memberSince}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'orders', label: `Orders (${orders.length})`, icon: <Package className="w-3.5 h-3.5" /> },
                { id: 'addresses', label: 'Addresses', icon: <MapPin className="w-3.5 h-3.5" /> },
                { id: 'profile', label: 'Profile', icon: <User className="w-3.5 h-3.5" /> },
                { id: 'wishlist', label: `Wishlist (${wishProducts.length})`, icon: <Heart className="w-3.5 h-3.5" /> },
                { id: 'recent', label: 'Recently Viewed', icon: <Clock className="w-3.5 h-3.5" /> },
              ] as { id: AccountTab; label: string; icon: React.ReactNode }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Google Auth & Customer Verification Status Strip */}
      <div className="mt-6 p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
            {userProfile.isSignedIn ? (
              <GoogleLogoSvg className="w-5 h-5" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-purple-700" />
            )}
          </div>
          <div className="text-xs space-y-0.5">
            <div className="font-semibold text-slate-900 flex flex-wrap items-center gap-2">
              <span>
                {userProfile.isSignedIn
                  ? `Google Account Connected (${userProfile.email})`
                  : 'Sign in with Google for Instant Verification'}
              </span>
              {userProfile.emailVerified && userProfile.phoneVerified && (
                <span className="text-emerald-700 font-semibold">
                  · Email &amp; Mobile Verified
                </span>
              )}
            </div>
            <div className="text-slate-500">
              Verified customers get priority order tracking PINs, express checkout, and Verified Buyer review trust badges.
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!userProfile.verified && (
            <button
              type="button"
              onClick={() => verifyCurrentCustomer({ email: true, phone: true })}
              className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap"
            >
              Verify Account Now
            </button>
          )}
          <button
            type="button"
            onClick={() => navigateTo('sell')}
            className="px-3.5 py-2 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Store className="w-3.5 h-3.5" />
            <span>{userProfile.sellerId ? 'My Seller Storefront' : 'Sell Locally'}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <GoogleLogoSvg className="w-3.5 h-3.5" />
            <span>{userProfile.isSignedIn ? 'Switch Account / OTP' : 'Continue with Google'}</span>
          </button>
          {userProfile.isSignedIn && (
            <button
              type="button"
              onClick={signOutCustomer}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab Content */}
      <div className="pt-8">
        {tab === 'orders' && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-900">Demo Order History</h2>
            {orders.length === 0 ? (
              <div className="p-10 rounded-xl border border-slate-200 bg-slate-50 text-center">
                <p className="text-sm text-slate-600">You have not placed any demo orders yet.</p>
                <button
                  type="button"
                  onClick={() => navigateTo('catalog')}
                  className="mt-4 px-5 py-2 rounded-lg bg-purple-700 text-white text-xs font-semibold"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl border border-slate-200 bg-white overflow-hidden"
                >
                  <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div className="flex flex-wrap items-center gap-5">
                      <div>
                        <span className="text-slate-500">Order ID: </span>
                        <span className="font-mono font-bold text-slate-900">{order.id}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Placed: </span>
                        <span className="font-mono text-slate-800">{order.date}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Payment: </span>
                        <span className="font-medium text-slate-800">{order.paymentMethod}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`font-semibold ${
                          order.status === 'Delivered'
                            ? 'text-emerald-700'
                            : order.status === 'Cancelled'
                            ? 'text-rose-600'
                            : 'text-purple-700'
                        }`}
                      >
                        Status: {order.status}
                      </span>
                      <span className="font-mono font-bold text-slate-900 text-sm tabular-nums">
                        {formatINR(order.totalAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openOrderTracking(order.id)}
                        className="px-3 py-1 rounded-md bg-purple-700 hover:bg-purple-800 text-white font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Track Order</span>
                      </button>
                    </div>
                  </div>
                  <div className="p-5 divide-y divide-slate-100">
                    {order.items.map((item) => (
                      <div key={item.productId} className="py-3 first:pt-0 last:pb-0 flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => navigateTo('product', { productId: item.productId })}
                          className="w-14 h-12 rounded-lg overflow-hidden border border-slate-200 shrink-0"
                        >
                          <ProductVisual
                            image={item.image}
                            visualKey={item.visualKey}
                            name={item.name}
                            accentColor={item.accentColor}
                          />
                        </button>
                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => navigateTo('product', { productId: item.productId })}
                            className="text-sm font-semibold text-slate-900 hover:text-purple-700 text-left truncate block"
                          >
                            {item.name}
                          </button>
                          <div className="text-xs text-slate-500 font-mono">
                            Qty {item.quantity} × {formatINR(item.price)}
                          </div>
                        </div>
                        <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {formatINR(item.price * item.quantity)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'addresses' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-slate-900">Saved Addresses</h2>
              <button
                type="button"
                onClick={() => setShowAddAddr((v) => !v)}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Address</span>
              </button>
            </div>

            {showAddAddr && (
              <form
                onSubmit={handleAddAddress}
                className="p-5 rounded-xl border border-slate-200 bg-slate-50 space-y-4 max-w-2xl"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Label</label>
                    <input
                      type="text"
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder="Home / Office"
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code</label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={addrPin}
                      onChange={(e) => setAddrPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="560001"
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address</label>
                  <input
                    type="text"
                    required
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    placeholder="House / Building / Street"
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                    <input
                      type="text"
                      required
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                    <input
                      type="text"
                      required
                      value={addrState}
                      onChange={(e) => setAddrState(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-purple-700 text-white text-xs font-semibold"
                >
                  Save Address
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {userProfile.addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-5 rounded-xl border border-slate-200 bg-white flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-slate-900">
                        {addr.label}
                      </span>
                      {addr.isDefault && (
                        <span className="text-xs font-semibold text-purple-700">Default</span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 mt-1.5">{addr.street}</p>
                    <p className="text-xs text-slate-500 font-mono mt-1">
                      {addr.city}, {addr.state} — {addr.pinCode}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                    {!addr.isDefault ? (
                      <button
                        type="button"
                        onClick={() => setDefaultAddress(addr.id)}
                        className="font-semibold text-purple-700 hover:underline"
                      >
                        Set as Default
                      </button>
                    ) : (
                      <span className="text-slate-400">Primary delivery point</span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeAddress(addr.id)}
                      className="text-slate-400 hover:text-rose-600 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <form
            onSubmit={handleProfileSave}
            className="max-w-xl p-6 rounded-xl border border-slate-200 bg-white space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-slate-900">
              Demo Profile Details
            </h2>
            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="prof-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <input
                id="prof-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="prof-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold"
            >
              Save Profile Changes
            </button>
          </form>
        )}

        {tab === 'wishlist' && (
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 mb-5">Saved Wishlist</h2>
            {wishProducts.length === 0 ? (
              <p className="text-sm text-slate-500">Your wishlist is currently empty.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {wishProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'recent' && (
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 mb-5">
              Recently Viewed Products
            </h2>
            {recentProducts.length === 0 ? (
              <p className="text-sm text-slate-500">No recently viewed items recorded yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {recentProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
