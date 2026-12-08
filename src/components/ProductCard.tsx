import React from 'react';
import { BadgeCheck, Eye, Heart, Scale, ShoppingBag, Star } from 'lucide-react';
import { formatINR } from '../data/products';
import { useStore } from '../context/StoreContext';
import { Product } from '../types/marketplace';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const {
    navigateTo,
    addToCart,
    wishlist,
    toggleWishlist,
    compareIds,
    toggleCompare,
    setQuickViewProductId,
  } = useStore();

  const isWishlisted = wishlist.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const outOfStock = product.stock <= 0;

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300">
      {/* Studio Image Plinth (65-70% visual presence) */}
      <div className="relative aspect-[4/3] w-full bg-[#F4F5F7] overflow-hidden">
        <button
          type="button"
          onClick={() => navigateTo('product', { productId: product.id })}
          className="w-full h-full block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-700"
          aria-label={`View details for ${product.name}`}
        >
          <ProductVisual
            image={product.image}
            visualKey={product.visualKey}
            name={product.name}
            accentColor={product.accentColor}
          />
        </button>

        {/* Subtle single text callout on top-left when out of stock or deal */}
        {outOfStock ? (
          <span className="absolute top-2.5 left-2.5 bg-slate-900/90 text-white text-[11px] font-medium px-2 py-0.5 rounded">
            Out of Stock
          </span>
        ) : product.discount >= 23 ? (
          <span className="absolute top-2.5 left-2.5 bg-white/95 text-slate-900 border border-slate-200/80 text-[11px] font-semibold font-mono tabular-nums px-2 py-0.5 rounded">
            {product.discount}% Off
          </span>
        ) : null}

        {/* Floating Quick Actions */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(product.id);
            }}
            aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors ${
              isWishlisted
                ? 'bg-slate-900 border-slate-900 text-white'
                : 'bg-white/95 border-slate-200 text-slate-700 hover:bg-slate-900 hover:text-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setQuickViewProductId(product.id);
            }}
            aria-label={`Quick view ${product.name}`}
            className="w-8 h-8 rounded-lg bg-white/95 border border-slate-200 text-slate-700 hover:bg-slate-900 hover:text-white flex items-center justify-center transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleCompare(product.id);
            }}
            aria-label={isCompared ? `Remove ${product.name} from comparison` : `Compare ${product.name}`}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${
              isCompared
                ? 'bg-purple-700 border-purple-700 text-white opacity-100'
                : 'bg-white/95 border-slate-200 text-slate-700 hover:bg-purple-700 hover:text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
            }`}
          >
            <Scale className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Clean Metadata & Price Alignment */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          {/* Unboxed Metadata */}
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 truncate">
            <span className="uppercase tracking-wider">{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{product.category}</span>
          </div>

          {/* Product Name */}
          <button
            type="button"
            onClick={() => navigateTo('product', { productId: product.id })}
            className="text-left block w-full"
          >
            <h3 className="font-display text-[15px] font-semibold text-slate-900 leading-snug line-clamp-2 min-h-[2.6em] group-hover:text-purple-700 transition-colors">
              {product.name}
            </h3>
          </button>

          {/* Rating Row */}
          <div className="flex items-center gap-1.5 text-xs text-slate-600 pt-0.5">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
            <span className="font-semibold text-slate-900 tabular-nums">{product.rating.toFixed(1)}</span>
            <span className="text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-500 tabular-nums">{product.reviewCount} reviews</span>
          </div>

          {product.sellerName && (
            <div className="flex items-center gap-1 text-[11px] text-emerald-700 font-medium truncate">
              <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                Local Seller: {product.sellerName}
                {product.sellerCity ? ` · ${product.sellerCity}` : ''}
              </span>
            </div>
          )}
        </div>

        {/* Price + Action Baseline */}
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
              {formatINR(product.price)}
            </span>
            {product.originalPrice > product.price && (
              <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                {formatINR(product.originalPrice)}
              </span>
            )}
            {product.discount > 0 && (
              <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                Save {product.discount}%
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product.id, 1, true)}
            className={`w-full h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              outOfStock
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-slate-900 hover:bg-purple-700 text-white'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{outOfStock ? 'Currently Unavailable' : 'Add to Cart'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
