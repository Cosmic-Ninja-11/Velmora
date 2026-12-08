import React, { useEffect, useMemo, useState } from 'react';
import { Filter, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';

type SortOption = 'popular' | 'price-asc' | 'price-desc' | 'newest' | 'rating' | 'discount';

export const CatalogPage: React.FC = () => {
  const { products, categories, catalogPreset, setCatalogPreset } = useStore();

  const [selectedCategory, setSelectedCategory] = useState<string>(
    catalogPreset.category || 'All'
  );
  const [searchTerm, setSearchTerm] = useState<string>(catalogPreset.search || '');
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<string>('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [dealsOnly, setDealsOnly] = useState<boolean>(Boolean(catalogPreset.dealsOnly));
  const [sortBy, setSortBy] = useState<SortOption>(catalogPreset.sortBy || 'popular');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);

  // Sync preset changes when navigating from Navbar or Home
  useEffect(() => {
    if (catalogPreset.category !== undefined) {
      setSelectedCategory(catalogPreset.category);
    }
    if (catalogPreset.search !== undefined) {
      setSearchTerm(catalogPreset.search);
    }
    if (catalogPreset.dealsOnly !== undefined) {
      setDealsOnly(catalogPreset.dealsOnly);
    }
    if (catalogPreset.sortBy !== undefined) {
      setSortBy(catalogPreset.sortBy);
    }
  }, [catalogPreset]);

  const triggerSkeleton = () => {
    setIsFiltering(true);
    window.setTimeout(() => setIsFiltering(false), 150);
  };

  const availableBrands = useMemo(() => {
    const scope =
      selectedCategory === 'All'
        ? products
        : products.filter((p) => p.category === selectedCategory);
    return Array.from(new Set(scope.map((p) => p.brand))).sort();
  }, [products, selectedCategory]);

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const resetAllFilters = () => {
    setSelectedCategory('All');
    setSearchTerm('');
    setSelectedBrands([]);
    setPriceRange('all');
    setMinRating(0);
    setMinDiscount(0);
    setInStockOnly(false);
    setDealsOnly(false);
    setSortBy('popular');
    setCatalogPreset({});
    triggerSkeleton();
  };

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (dealsOnly && p.discount < 20 && !p.isDeal) return false;
      if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand)) return false;
      if (minRating > 0 && p.rating < minRating) return false;
      if (minDiscount > 0 && p.discount < minDiscount) return false;
      if (inStockOnly && p.stock <= 0) return false;

      if (priceRange === 'under-2000' && p.price >= 2000) return false;
      if (priceRange === '2000-5000' && (p.price < 2000 || p.price > 5000)) return false;
      if (priceRange === '5000-15000' && (p.price < 5000 || p.price > 15000)) return false;
      if (priceRange === 'above-15000' && p.price <= 15000) return false;

      if (q) {
        const hay = `${p.name} ${p.brand} ${p.category} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'newest':
          return b.createdAt.localeCompare(a.createdAt);
        case 'rating':
          return b.rating - a.rating || b.reviewCount - a.reviewCount;
        case 'discount':
          return b.discount - a.discount;
        case 'popular':
        default:
          return b.reviewCount - a.reviewCount;
      }
    });
  }, [
    products,
    selectedCategory,
    dealsOnly,
    selectedBrands,
    minRating,
    minDiscount,
    inStockOnly,
    priceRange,
    searchTerm,
    sortBy,
  ]);

  const filterSidebarContent = (
    <div className="space-y-6">
      {/* Category Filter */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
          Category
        </h3>
        <div className="space-y-1">
          {['All', ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setSelectedBrands([]);
                triggerSkeleton();
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-md text-sm transition-colors flex items-center justify-between ${
                selectedCategory === cat
                  ? 'bg-purple-50 text-purple-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>{cat === 'All' ? 'All Categories' : cat}</span>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {cat === 'All'
                  ? products.length
                  : products.filter((p) => p.category === cat).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Filter */}
      <div className="pt-4 border-t border-slate-200">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
          Price Range
        </h3>
        <div className="space-y-1.5 text-sm">
          {[
            { id: 'all', label: 'Any Price' },
            { id: 'under-2000', label: 'Under ₹2,000' },
            { id: '2000-5000', label: '₹2,000 – ₹5,000' },
            { id: '5000-15000', label: '₹5,000 – ₹15,000' },
            { id: 'above-15000', label: 'Over ₹15,000' },
          ].map((opt) => (
            <label key={opt.id} className="flex items-center gap-2.5 cursor-pointer py-0.5 text-slate-700">
              <input
                type="radio"
                name="price-range"
                checked={priceRange === opt.id}
                onChange={() => setPriceRange(opt.id)}
                className="accent-purple-700"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Brand Filter */}
      <div className="pt-4 border-t border-slate-200">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
          Brand
        </h3>
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 text-sm">
          {availableBrands.map((brand) => (
            <label key={brand} className="flex items-center gap-2.5 cursor-pointer py-0.5 text-slate-700">
              <input
                type="checkbox"
                checked={selectedBrands.includes(brand)}
                onChange={() => toggleBrand(brand)}
                className="accent-purple-700 rounded"
              />
              <span className="truncate">{brand}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Rating Filter */}
      <div className="pt-4 border-t border-slate-200">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
          Customer Rating
        </h3>
        <div className="space-y-1.5 text-sm">
          {[
            { value: 0, label: 'All Ratings' },
            { value: 4.5, label: '4.5★ & above' },
            { value: 4.0, label: '4.0★ & above' },
          ].map((r) => (
            <label key={r.value} className="flex items-center gap-2.5 cursor-pointer py-0.5 text-slate-700">
              <input
                type="radio"
                name="min-rating"
                checked={minRating === r.value}
                onChange={() => setMinRating(r.value)}
                className="accent-purple-700"
              />
              <span className="inline-flex items-center gap-1">
                {r.value > 0 && <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />}
                {r.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Discount Filter */}
      <div className="pt-4 border-t border-slate-200">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
          Discount
        </h3>
        <div className="space-y-1.5 text-sm">
          {[
            { value: 0, label: 'Any Discount' },
            { value: 15, label: '15% Off or more' },
            { value: 20, label: '20% Off or more' },
            { value: 24, label: '24% Off or more' },
          ].map((d) => (
            <label key={d.value} className="flex items-center gap-2.5 cursor-pointer py-0.5 text-slate-700">
              <input
                type="radio"
                name="min-discount"
                checked={minDiscount === d.value}
                onChange={() => setMinDiscount(d.value)}
                className="accent-purple-700"
              />
              <span>{d.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Stock & Deals Toggles */}
      <div className="pt-4 border-t border-slate-200 space-y-2.5 text-sm">
        <label className="flex items-center gap-2.5 cursor-pointer text-slate-700">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="accent-purple-700 rounded"
          />
          <span>In Stock Only</span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer text-slate-700">
          <input
            type="checkbox"
            checked={dealsOnly}
            onChange={(e) => setDealsOnly(e.target.checked)}
            className="accent-purple-700 rounded"
          />
          <span>Today&apos;s Deals Only</span>
        </label>
      </div>

      <button
        type="button"
        onClick={resetAllFilters}
        className="w-full py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 animate-view-enter">
      {/* Header & Search Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="text-xs font-medium text-slate-500">
            Marketplace Catalog · {filteredProducts.length} results
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            {dealsOnly
              ? "Today's Featured Deals"
              : selectedCategory === 'All'
              ? 'All Products'
              : selectedCategory}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Catalog inline search */}
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter results..."
              aria-label="Filter catalog results"
              className="h-10 pl-9 pr-8 rounded-lg border border-slate-300 text-sm text-slate-900 w-full sm:w-56 focus:outline-none focus:border-purple-700"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear filter text"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Mobile Filter Toggle */}
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 inline-flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs font-medium text-slate-500 whitespace-nowrap">
              Sort by
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:border-purple-700"
            >
              <option value="popular">Popularity</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
              <option value="discount">Biggest Discount</option>
              <option value="newest">Newest Arrivals</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Split: Sidebar + Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="p-5 rounded-xl border border-slate-200 bg-white sticky top-28">
            <div className="flex items-center gap-2 pb-4 mb-4 border-b border-slate-100">
              <Filter className="w-4 h-4 text-slate-700" />
              <span className="font-display text-sm font-bold text-slate-900">Filters</span>
            </div>
            {filterSidebarContent}
          </div>
        </aside>

        <div className="lg:col-span-9">
          {isFiltering ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 overflow-hidden bg-white animate-pulse"
                >
                  <div className="aspect-[4/3] bg-slate-200" />
                  <div className="p-4 space-y-3">
                    <div className="h-3 w-24 bg-slate-200 rounded" />
                    <div className="h-4 w-full bg-slate-200 rounded" />
                    <div className="h-4 w-2/3 bg-slate-200 rounded" />
                    <div className="h-9 w-full bg-slate-200 rounded mt-4" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-16 px-6 text-center rounded-xl border border-slate-200 bg-slate-50">
              <h2 className="font-display text-lg font-bold text-slate-900">
                No products match your selected filters
              </h2>
              <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                Try clearing your price range, brand filters, or search keyword to see all available items.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-5 px-5 py-2.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold transition-colors"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-white h-full overflow-y-auto p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
              <span className="font-display text-base font-bold text-slate-900">Filter Products</span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
                className="p-1.5 rounded hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterSidebarContent}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-6 w-full py-2.5 rounded-lg bg-purple-700 text-white text-sm font-semibold"
            >
              Show {filteredProducts.length} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
