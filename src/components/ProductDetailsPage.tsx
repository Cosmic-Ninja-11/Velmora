import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  ChevronRight,
  Heart,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Truck,
  Zap,
} from 'lucide-react';
import { formatINR } from '../data/products';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';
import { ProductVisual } from './ProductVisual';

export const ProductDetailsPage: React.FC = () => {
  const {
    products,
    selectedProductId,
    navigateTo,
    addToCart,
    startBuyNow,
    wishlist,
    toggleWishlist,
    compareIds,
    toggleCompare,
    pinCode,
    pinInfo,
    updatePinCode,
    reviews,
    addProductReview,
    userProfile,
  } = useStore();

  const product = products.find((p) => p.id === selectedProductId) || products[0];
  const [galleryView, setGalleryView] = useState<'studio' | 'detail' | 'blueprint'>('studio');
  const [quantity, setQuantity] = useState(1);
  const [localPin, setLocalPin] = useState(pinCode);

  // Review form state
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');

  const productReviews = useMemo(
    () => reviews.filter((r) => r.productId === product?.id),
    [reviews, product?.id]
  );

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.category === product.category && p.id !== product.id)
      .slice(0, 4);
  }, [products, product]);

  if (!product) {
    return (
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-slate-600">Product not found.</p>
        <button
          type="button"
          onClick={() => navigateTo('catalog')}
          className="mt-4 px-5 py-2.5 rounded-lg bg-purple-700 text-white text-sm font-semibold"
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  const isWishlisted = wishlist.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const outOfStock = product.stock <= 0;

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revTitle.trim() || !revComment.trim()) return;
    addProductReview({
      productId: product.id,
      author: userProfile.name,
      location: userProfile.addresses[0]?.city || 'India',
      rating: revRating,
      title: revTitle.trim(),
      comment: revComment.trim(),
    });
    setRevTitle('');
    setRevComment('');
    setReviewFormOpen(false);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 animate-view-enter">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 mb-6 overflow-x-auto whitespace-nowrap">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="hover:text-slate-900 inline-flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Home</span>
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
        <button
          type="button"
          onClick={() => navigateTo('catalog', { filter: { category: product.category } })}
          className="hover:text-slate-900"
        >
          {product.category}
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
        <span className="text-slate-900 font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Split: Gallery Left + Contiguous Purchase Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Interactive Multi-Angle Studio Gallery */}
        <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-28">
          <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-slate-200 bg-[#F4F5F7]">
            <ProductVisual
              image={product.image}
              visualKey={product.visualKey}
              name={product.name}
              accentColor={product.accentColor}
              viewAngle={galleryView}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            {(
              [
                { id: 'studio', label: 'Studio View' },
                { id: 'detail', label: 'Material Detail' },
                { id: 'blueprint', label: 'Scale & Spec' },
              ] as const
            ).map((view) => (
              <button
                key={view.id}
                type="button"
                onClick={() => setGalleryView(view.id)}
                className={`rounded-xl overflow-hidden border transition-all text-left ${
                  galleryView === view.id
                    ? 'border-purple-700 ring-2 ring-purple-700/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="aspect-[4/3] w-full">
                  <ProductVisual
                    image={product.image}
                    visualKey={product.visualKey}
                    name={product.name}
                    accentColor={product.accentColor}
                    viewAngle={view.id}
                  />
                </div>
                <div className="px-3 py-1.5 bg-white border-t border-slate-100 text-[11px] font-medium text-slate-700 truncate">
                  {view.label}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3 pb-5 border-b border-slate-200">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="uppercase tracking-wider text-purple-700 font-semibold">
                {product.brand}
              </span>
              <span aria-hidden="true">·</span>
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[11px]">{product.sku}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-tight [text-wrap:balance]">
              {product.name}
            </h1>

            <div className="flex items-center gap-3 text-sm pt-1">
              <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                <span className="tabular-nums">{product.rating.toFixed(1)}</span>
              </div>
              <span className="text-slate-300" aria-hidden="true">
                |
              </span>
              <a href="#pdp-reviews" className="text-slate-600 hover:text-purple-700 underline underline-offset-2 tabular-nums">
                {product.reviewCount} verified reviews
              </a>
              <span className="text-slate-300" aria-hidden="true">
                |
              </span>
              <span className={`font-medium ${outOfStock ? 'text-rose-600' : 'text-emerald-700'}`}>
                {outOfStock ? 'Out of Stock' : `In Stock (${product.stock} left)`}
              </span>
            </div>
          </div>

          {/* Pricing Block */}
          <div className="space-y-1.5">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                {formatINR(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <span className="font-mono text-base text-slate-400 line-through tabular-nums">
                  {formatINR(product.originalPrice)}
                </span>
              )}
              {product.discount > 0 && (
                <span className="text-sm font-semibold text-emerald-700 tabular-nums">
                  {product.discount}% Off (Save {formatINR(product.originalPrice - product.price)})
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Inclusive of all taxes · Apply coupon <span className="font-mono font-semibold text-slate-700">VELMORA15</span> at checkout for extra savings
            </p>
          </div>

          {/* Description */}
          <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>

          {product.sellerName && (
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Store className="w-4 h-4 text-emerald-700 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 flex items-center gap-1 truncate">
                    <span>Sold by {product.sellerName}</span>
                    {product.sellerVerified !== false && (
                      <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    )}
                  </div>
                  {product.sellerCity && (
                    <div className="text-[11px] text-slate-600">
                      Dispatched from verified local shop in {product.sellerCity}
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('sell')}
                className="text-xs font-semibold text-purple-700 hover:underline whitespace-nowrap shrink-0"
              >
                Sell Locally
              </button>
            </div>
          )}

          {/* Quantity & Primary Purchase CTAs */}
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Quantity
              </span>
              <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                <button
                  type="button"
                  disabled={quantity <= 1 || outOfStock}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={quantity >= product.stock || outOfStock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  aria-label="Increase quantity"
                  className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => addToCart(product.id, quantity, true)}
                className="h-11 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => startBuyNow(product.id, quantity)}
                className="h-11 rounded-lg bg-purple-700 hover:bg-purple-800 disabled:bg-slate-300 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Zap className="w-4 h-4" />
                <span>Buy Now</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={`h-9 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  isWishlisted
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
                <span>{isWishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleCompare(product.id)}
                className={`h-9 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  isCompared
                    ? 'bg-purple-700 border-purple-700 text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>{isCompared ? 'In Comparison' : 'Compare Item'}</span>
              </button>
            </div>
          </div>

          {/* Delivery PIN Code Checker */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <MapPin className="w-4 h-4 text-purple-700" />
              <span>Check Delivery &amp; COD Availability</span>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updatePinCode(localPin);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                maxLength={6}
                value={localPin}
                onChange={(e) => setLocalPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit PIN"
                aria-label="Check delivery PIN code"
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 font-mono text-xs focus:outline-none focus:border-purple-700"
              />
              <button
                type="submit"
                className="px-3.5 h-9 rounded-lg border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-800 transition-colors"
              >
                Check
              </button>
            </form>
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Truck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>
                  <strong className="text-slate-900">{pinInfo.city}:</strong> {pinInfo.eta}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>Cash on Delivery &amp; UPI available at this PIN</span>
              </div>
            </div>
          </div>

          {/* Technical Specifications Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-700">
              Specifications
            </div>
            <dl className="divide-y divide-slate-100 text-sm">
              {product.specs.map((spec) => (
                <div key={spec.label} className="px-4 py-2.5 grid grid-cols-5 gap-2">
                  <dt className="col-span-2 text-slate-500">{spec.label}</dt>
                  <dd className="col-span-3 font-medium text-slate-900">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Policies */}
          <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 pt-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
              <span>1-Year Brand Warranty</span>
            </div>
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-slate-500 shrink-0" />
              <span>14-Day Return Policy</span>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section id="pdp-reviews" className="mt-14 pt-10 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Customer Reviews
            </h2>
            <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
              {product.rating.toFixed(1)} out of 5 stars based on {product.reviewCount} ratings
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReviewFormOpen((v) => !v)}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-900 transition-colors self-start"
          >
            {reviewFormOpen ? 'Cancel Review' : 'Write a Demo Review'}
          </button>
        </div>

        {reviewFormOpen && (
          <form
            onSubmit={handleReviewSubmit}
            className="mb-8 p-6 rounded-xl bg-slate-50 border border-slate-200 space-y-4 max-w-2xl"
          >
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-700">Your Rating:</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRevRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-0.5"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= revRating
                          ? 'text-amber-500 fill-amber-500'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="rev-title" className="block text-xs font-semibold text-slate-700 mb-1">
                Review Headline
              </label>
              <input
                id="rev-title"
                type="text"
                required
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Summarize your experience"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-purple-700"
              />
            </div>

            <div>
              <label htmlFor="rev-comment" className="block text-xs font-semibold text-slate-700 mb-1">
                Detailed Feedback
              </label>
              <textarea
                id="rev-comment"
                required
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share build quality, sizing, or performance notes..."
                className="w-full p-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-purple-700"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold transition-colors"
            >
              Publish Review
            </button>
          </form>
        )}

        {productReviews.length === 0 ? (
          <div className="p-6 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-600">
            No written reviews yet for this item. Be the first to add a demo review above!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {productReviews.map((rev) => (
              <div key={rev.id} className="p-5 rounded-xl border border-slate-200 bg-white space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    ))}
                  </div>
                  <span className="font-mono text-xs text-slate-400">{rev.date}</span>
                </div>
                <h3 className="font-display text-sm font-bold text-slate-900">{rev.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{rev.comment}</p>
                <div className="text-xs text-slate-500 pt-1">
                  {rev.author} · {rev.location} · Verified Demo Purchase
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-14 pt-10 border-t border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Related in {product.category}
            </h2>
            <button
              type="button"
              onClick={() => navigateTo('catalog', { filter: { category: product.category } })}
              className="text-sm font-semibold text-purple-700 hover:underline"
            >
              View all
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
