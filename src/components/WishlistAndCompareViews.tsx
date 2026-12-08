import React, { useState } from 'react';
import {
  ArrowRight,
  Heart,
  Minus,
  Plus,
  Scale,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { formatINR } from '../data/products';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './ProductVisual';

/* ==================== WISHLIST PAGE ==================== */
export const WishlistPage: React.FC = () => {
  const { products, wishlist, toggleWishlist, moveWishlistToCart, navigateTo } = useStore();
  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 animate-view-enter">
      <div className="flex items-center justify-between pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Saved Wishlist
          </h1>
          <p className="text-sm text-slate-500 mt-1 tabular-nums">
            {savedProducts.length} saved {savedProducts.length === 1 ? 'item' : 'items'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigateTo('catalog')}
          className="text-sm font-semibold text-purple-700 hover:underline inline-flex items-center gap-1"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {savedProducts.length === 0 ? (
        <div className="my-12 p-12 rounded-2xl border border-slate-200 bg-slate-50 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-white border border-slate-200 text-slate-400 flex items-center justify-center mx-auto">
            <Heart className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            No items in your wishlist yet
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Click the heart icon on any product card to save favorites for later comparison or purchase.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('catalog')}
            className="px-6 py-2.5 rounded-lg bg-purple-700 text-white text-sm font-semibold"
          >
            Browse Catalog
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-8">
          {savedProducts.map((product) => (
            <div
              key={product.id}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col"
            >
              <button
                type="button"
                onClick={() => navigateTo('product', { productId: product.id })}
                className="aspect-[4/3] w-full bg-[#F4F5F7] block"
              >
                <ProductVisual
                  image={product.image}
                  visualKey={product.visualKey}
                  name={product.name}
                  accentColor={product.accentColor}
                />
              </button>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">
                    {product.brand} · {product.category}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('product', { productId: product.id })}
                    className="font-display text-sm font-semibold text-slate-900 hover:text-purple-700 text-left mt-1 line-clamp-2"
                  >
                    {product.name}
                  </button>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                      {formatINR(product.price)}
                    </span>
                    <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                      {formatINR(product.originalPrice)}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={() => moveWishlistToCart(product.id)}
                    className="flex-1 h-9 rounded-lg bg-slate-900 hover:bg-purple-700 disabled:bg-slate-200 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Move to Cart</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label={`Remove ${product.name}`}
                    className="w-9 h-9 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ==================== COMPARE PAGE ==================== */
export const ComparePage: React.FC = () => {
  const { products, compareIds, toggleCompare, clearCompare, addToCart, navigateTo } = useStore();
  const items = products.filter((p) => compareIds.includes(p.id));

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 animate-view-enter">
      <div className="flex items-center justify-between pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Product Comparison
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Side-by-side comparison ({items.length}/3 products)
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs font-semibold text-slate-600 hover:text-rose-600"
          >
            Clear All
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="my-12 p-12 rounded-2xl border border-slate-200 bg-slate-50 text-center space-y-4">
          <Scale className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="font-display text-xl font-bold text-slate-900">
            No products selected for comparison
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Click the scale icon on up to 3 products in the catalog to compare specifications and pricing side by side.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('catalog')}
            className="px-6 py-2.5 rounded-lg bg-purple-700 text-white text-sm font-semibold"
          >
            Browse Catalog
          </button>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto border border-slate-200 rounded-xl bg-white">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="p-4 w-44 text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50">
                  Attribute
                </th>
                {items.map((item) => (
                  <th key={item.id} className="p-4 align-top min-w-[220px]">
                    <div className="flex justify-end mb-2">
                      <button
                        type="button"
                        onClick={() => toggleCompare(item.id)}
                        className="text-xs text-slate-400 hover:text-rose-600"
                      >
                        Remove
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo('product', { productId: item.id })}
                      className="w-full aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 mb-3 block"
                    >
                      <ProductVisual
                        image={item.image}
                        visualKey={item.visualKey}
                        name={item.name}
                        accentColor={item.accentColor}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('product', { productId: item.id })}
                      className="font-display text-sm font-bold text-slate-900 hover:text-purple-700 text-left"
                    >
                      {item.name}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              <tr>
                <td className="p-4 font-medium text-slate-500 bg-slate-50">Price</td>
                {items.map((item) => (
                  <td key={item.id} className="p-4 font-mono font-bold text-slate-900 tabular-nums">
                    {formatINR(item.price)}{' '}
                    <span className="text-xs font-normal text-emerald-700">({item.discount}% off)</span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500 bg-slate-50">Brand</td>
                {items.map((item) => (
                  <td key={item.id} className="p-4 text-slate-800">{item.brand}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500 bg-slate-50">Category</td>
                {items.map((item) => (
                  <td key={item.id} className="p-4 text-slate-800">{item.category}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500 bg-slate-50">Rating</td>
                {items.map((item) => (
                  <td key={item.id} className="p-4">
                    <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                      <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                      {item.rating.toFixed(1)} ({item.reviewCount})
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500 bg-slate-50">Availability</td>
                {items.map((item) => (
                  <td
                    key={item.id}
                    className={`p-4 font-medium ${item.stock > 0 ? 'text-emerald-700' : 'text-rose-600'}`}
                  >
                    {item.stock > 0 ? `In Stock (${item.stock})` : 'Out of Stock'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500 bg-slate-50 align-top">Key Specs</td>
                {items.map((item) => (
                  <td key={item.id} className="p-4 align-top">
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {item.specs.map((s) => (
                        <li key={s.label}>
                          <strong className="text-slate-900">{s.label}:</strong> {s.value}
                        </li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 bg-slate-50" />
                {items.map((item) => (
                  <td key={item.id} className="p-4">
                    <button
                      type="button"
                      disabled={item.stock <= 0}
                      onClick={() => addToCart(item.id, 1, true)}
                      className="w-full h-9 rounded-lg bg-slate-900 hover:bg-purple-700 disabled:bg-slate-200 text-white text-xs font-semibold"
                    >
                      Add to Cart
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

/* ==================== QUICK-VIEW MODAL ==================== */
export const QuickViewModal: React.FC = () => {
  const {
    products,
    quickViewProductId,
    setQuickViewProductId,
    addToCart,
    wishlist,
    toggleWishlist,
    navigateTo,
  } = useStore();
  const [qty, setQty] = useState(1);

  if (!quickViewProductId) return null;
  const product = products.find((p) => p.id === quickViewProductId);
  if (!product) return null;

  const isWishlisted = wishlist.includes(product.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        <div className="aspect-[4/3] md:aspect-auto md:h-full bg-[#F4F5F7]">
          <ProductVisual
            image={product.image}
            visualKey={product.visualKey}
            name={product.name}
            accentColor={product.accentColor}
          />
        </div>
        <div className="p-6 flex flex-col justify-between gap-4 relative">
          <button
            type="button"
            onClick={() => setQuickViewProductId(null)}
            aria-label="Close quick view"
            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="space-y-2.5 pr-6">
            <div className="text-xs font-medium text-slate-500">
              {product.brand} · {product.category}
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 leading-snug">
              {product.name}
            </h2>
            <div className="flex items-center gap-2 text-xs">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span className="font-semibold tabular-nums">{product.rating.toFixed(1)}</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-500 tabular-nums">{product.reviewCount} reviews</span>
            </div>

            <div className="flex items-baseline gap-2.5 pt-1">
              <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {formatINR(product.price)}
              </span>
              <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                {formatINR(product.originalPrice)}
              </span>
              <span className="text-xs font-semibold text-emerald-700">{product.discount}% off</span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 pt-1">
              {product.description}
            </p>
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-slate-300 rounded-lg">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-8 h-9 flex items-center justify-center text-slate-700"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center font-mono text-xs font-semibold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                  className="w-8 h-9 flex items-center justify-center text-slate-700"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => {
                  addToCart(product.id, qty, true);
                  setQuickViewProductId(null);
                }}
                className="flex-1 h-9 rounded-lg bg-purple-700 hover:bg-purple-800 disabled:bg-slate-300 text-white text-xs font-semibold"
              >
                {product.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className={`w-9 h-9 rounded-lg border flex items-center justify-center ${
                  isWishlisted ? 'bg-slate-900 border-slate-900 text-white' : 'border-slate-300 text-slate-700'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const pid = product.id;
                setQuickViewProductId(null);
                navigateTo('product', { productId: pid });
              }}
              className="w-full text-center text-xs font-semibold text-purple-700 hover:underline py-1"
            >
              View Full Product Specifications
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== FLOATING COMPARE TRAY ==================== */
export const CompareFloatingBar: React.FC = () => {
  const { compareIds, currentView, navigateTo, clearCompare } = useStore();
  if (compareIds.length === 0 || currentView === 'compare') return null;

  return (
    <div className="fixed bottom-4 left-4 z-40 bg-[#0F172A] text-white rounded-xl border border-slate-700 shadow-xl px-4 py-2.5 flex items-center gap-3">
      <Scale className="w-4 h-4 text-purple-400 shrink-0" />
      <span className="text-xs font-medium tabular-nums">
        {compareIds.length} {compareIds.length === 1 ? 'item' : 'items'} queued to compare
      </span>
      <button
        type="button"
        onClick={() => navigateTo('compare')}
        className="px-3 py-1 rounded-md bg-purple-600 hover:bg-purple-500 text-xs font-semibold whitespace-nowrap"
      >
        Compare Now
      </button>
      <button
        type="button"
        onClick={clearCompare}
        aria-label="Clear comparison"
        className="p-1 text-slate-400 hover:text-white"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
