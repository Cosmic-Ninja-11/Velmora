import React, { useState } from 'react';
import {
  ArrowRight,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { DEMO_COUPONS, formatINR } from '../data/products';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './ProductVisual';

/* ==================== SLIDE-OVER CART DRAWER ==================== */
export const CartDrawer: React.FC = () => {
  const {
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    cart,
    products,
    cartTotals,
    updateCartQuantity,
    removeFromCart,
    navigateTo,
  } = useStore();

  if (!isCartDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/60"
        onClick={() => setIsCartDrawerOpen(false)}
      />
      <aside className="relative w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-slate-900" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Shopping Cart ({cartTotals.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartDrawerOpen(false)}
            aria-label="Close shopping cart"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div>
                <p className="font-display text-base font-semibold text-slate-900">
                  Your cart is empty
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  Explore our catalog to add electronics, home goods, or apparel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCartDrawerOpen(false);
                  navigateTo('catalog');
                }}
                className="px-5 py-2.5 rounded-lg bg-purple-700 text-white text-sm font-semibold"
              >
                Browse Products
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              if (!product) return null;
              return (
                <div
                  key={item.productId}
                  className="flex gap-3.5 pb-4 border-b border-slate-100"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsCartDrawerOpen(false);
                      navigateTo('product', { productId: product.id });
                    }}
                    className="w-20 h-16 rounded-lg overflow-hidden border border-slate-200 shrink-0"
                  >
                    <ProductVisual
                      image={product.image}
                      visualKey={product.visualKey}
                      name={product.name}
                      accentColor={product.accentColor}
                    />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] text-slate-500">{product.brand}</div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCartDrawerOpen(false);
                        navigateTo('product', { productId: product.id });
                      }}
                      className="text-sm font-semibold text-slate-900 text-left line-clamp-1 hover:text-purple-700"
                    >
                      {product.name}
                    </button>
                    <div className="flex items-center justify-between mt-2">
                      <div className="inline-flex items-center border border-slate-200 rounded-md">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(product.id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(product.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                          {formatINR(product.price * item.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(product.id)}
                          aria-label={`Remove ${product.name}`}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Subtotal</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {formatINR(cartTotals.subtotal)}
              </span>
            </div>
            {cartTotals.totalSavings > 0 && (
              <div className="flex items-center justify-between text-xs text-emerald-700 font-medium">
                <span>Total Savings (MRP + Coupons)</span>
                <span className="font-mono tabular-nums">-{formatINR(cartTotals.totalSavings)}</span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsCartDrawerOpen(false);
                  navigateTo('cart');
                }}
                className="h-10 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-900"
              >
                View Full Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCartDrawerOpen(false);
                  navigateTo('checkout');
                }}
                className="h-10 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};

/* ==================== FULL SHOPPING CART PAGE ==================== */
export const CartPage: React.FC = () => {
  const {
    cart,
    products,
    cartTotals,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    navigateTo,
    toggleWishlist,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  const handleCouponSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = applyCoupon(couponInput);
    setCouponFeedback(res);
    if (res.ok) setCouponInput('');
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 animate-view-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Shopping Cart
          </h1>
          <p className="text-sm text-slate-500 mt-1 tabular-nums">
            {cartTotals.itemCount} {cartTotals.itemCount === 1 ? 'item' : 'items'} saved in your browser
          </p>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-slate-500 hover:text-rose-600 self-start sm:self-auto"
          >
            Clear Cart
          </button>
        )}
      </div>

      {cart.length === 0 ? (
        <div className="my-12 p-12 rounded-2xl border border-slate-200 bg-slate-50 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-white border border-slate-200 text-slate-400 flex items-center justify-center mx-auto">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Your shopping cart is empty
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Browse our 32 curated products across electronics, home, fashion, and lifestyle to start building your demo order.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('catalog', { filter: { category: 'All' } })}
            className="px-6 py-3 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <span>Explore Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 items-start">
          {/* Left: Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            {cart.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              if (!product) return null;
              return (
                <div
                  key={item.productId}
                  className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row gap-5"
                >
                  <button
                    type="button"
                    onClick={() => navigateTo('product', { productId: product.id })}
                    className="w-full sm:w-36 aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 shrink-0"
                  >
                    <ProductVisual
                      image={product.image}
                      visualKey={product.visualKey}
                      name={product.name}
                      accentColor={product.accentColor}
                    />
                  </button>

                  <div className="flex-1 flex flex-col justify-between gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-slate-500">
                          {product.brand} · {product.category}
                        </div>
                        <button
                          type="button"
                          onClick={() => navigateTo('product', { productId: product.id })}
                          className="font-display text-base font-bold text-slate-900 hover:text-purple-700 text-left mt-0.5"
                        >
                          {product.name}
                        </button>
                        <div className="text-xs text-emerald-700 font-medium mt-1">
                          In Stock ({product.stock} available)
                        </div>
                      </div>

                      <div className="text-left sm:text-right shrink-0">
                        <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                          {formatINR(product.price * item.quantity)}
                        </div>
                        {product.originalPrice > product.price && (
                          <div className="font-mono text-xs text-slate-400 line-through tabular-nums">
                            {formatINR(product.originalPrice * item.quantity)}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                      <div className="inline-flex items-center border border-slate-300 rounded-lg">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(product.id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center font-mono text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(product.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-4 text-xs font-medium">
                        <button
                          type="button"
                          onClick={() => {
                            toggleWishlist(product.id);
                            removeFromCart(product.id);
                          }}
                          className="text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
                        >
                          <Heart className="w-3.5 h-3.5" />
                          <span>Save for later</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromCart(product.id)}
                          className="text-slate-500 hover:text-rose-600 inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Order Summary & Demo Coupons */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-28">
            <div className="p-6 rounded-xl border border-slate-200 bg-white space-y-5">
              <h2 className="font-display text-lg font-bold text-slate-900 pb-3 border-b border-slate-100">
                Order Summary
              </h2>

              {/* Coupon Input */}
              <div className="space-y-2.5">
                <form onSubmit={handleCouponSubmit} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Promo code (e.g. VELMORA15)"
                      aria-label="Enter coupon code"
                      className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-300 font-mono text-xs uppercase focus:outline-none focus:border-purple-700"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 h-9 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                  >
                    Apply
                  </button>
                </form>

                {couponFeedback && (
                  <p className={`text-xs ${couponFeedback.ok ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {couponFeedback.message}
                  </p>
                )}

                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs">
                    <span className="font-mono font-semibold text-emerald-800">
                      Applied: {appliedCoupon}
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-emerald-700 hover:text-emerald-950 font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {DEMO_COUPONS.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => {
                          const res = applyCoupon(c.code);
                          setCouponFeedback(res);
                        }}
                        className="font-mono text-[11px] px-2 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                        title={c.description}
                      >
                        {c.code}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Price Breakdown */}
              <dl className="space-y-2.5 text-sm pt-2 border-t border-slate-100">
                <div className="flex justify-between text-slate-600">
                  <dt>Total MRP</dt>
                  <dd className="font-mono tabular-nums">{formatINR(cartTotals.mrpTotal)}</dd>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <dt>Catalog Discount</dt>
                  <dd className="font-mono tabular-nums">-{formatINR(cartTotals.productSavings)}</dd>
                </div>
                <div className="flex justify-between text-slate-600">
                  <dt>Subtotal</dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums">
                    {formatINR(cartTotals.subtotal)}
                  </dd>
                </div>
                {cartTotals.couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Coupon ({appliedCoupon})</dt>
                    <dd className="font-mono tabular-nums">-{formatINR(cartTotals.couponDiscount)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <dt>Express Shipping</dt>
                  <dd className="font-mono tabular-nums">
                    {cartTotals.shippingFee === 0 ? 'Free' : formatINR(cartTotals.shippingFee)}
                  </dd>
                </div>
                <div className="flex justify-between pt-3 border-t border-slate-200 text-base font-bold text-slate-900">
                  <dt>Final Amount</dt>
                  <dd className="font-mono tabular-nums">{formatINR(cartTotals.totalAmount)}</dd>
                </div>
              </dl>

              {cartTotals.totalSavings > 0 && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-emerald-800 text-center tabular-nums">
                  You save {formatINR(cartTotals.totalSavings)} on this demo order
                </div>
              )}

              <button
                type="button"
                onClick={() => navigateTo('checkout')}
                className="w-full h-11 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
