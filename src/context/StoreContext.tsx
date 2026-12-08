import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_CATEGORIES,
  DEMO_COUPONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_USER_PROFILE,
} from '../data/products';
import {
  Address,
  AppView,
  CartItem,
  DemoOrder,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductReview,
  ToastMessage,
  UserProfile,
} from '../types/marketplace';

const STORAGE_KEYS = {
  PRODUCTS: 'velmora_products_v3',
  CATEGORIES: 'velmora_categories_v2',
  CART: 'velmora_cart_v2',
  WISHLIST: 'velmora_wishlist_v2',
  ORDERS: 'velmora_orders_v2',
  USER: 'velmora_user_v2',
  REVIEWS: 'velmora_reviews_v2',
  RECENT_VIEWS: 'velmora_recent_views_v2',
  RECENT_SEARCHES: 'velmora_recent_searches_v2',
  PIN_CODE: 'velmora_pincode_v2',
  COUPON: 'velmora_coupon_v2',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export interface CartTotals {
  itemCount: number;
  mrpTotal: number;
  subtotal: number;
  productSavings: number;
  couponDiscount: number;
  shippingFee: number;
  totalAmount: number;
  totalSavings: number;
}

interface CatalogFilterPreset {
  category?: string;
  search?: string;
  dealsOnly?: boolean;
  sortBy?: 'popular' | 'price-asc' | 'price-desc' | 'newest' | 'rating' | 'discount';
}

interface StoreContextValue {
  // Navigation
  currentView: AppView;
  selectedProductId: string | null;
  lastOrderId: string | null;
  navigateTo: (view: AppView, options?: { productId?: string; filter?: CatalogFilterPreset }) => void;
  catalogPreset: CatalogFilterPreset;
  setCatalogPreset: React.Dispatch<React.SetStateAction<CatalogFilterPreset>>;

  // Catalog Data
  products: Product[];
  categories: string[];
  reviews: ProductReview[];
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'>) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  addCategory: (name: string) => void;
  deleteCategory: (name: string) => void;
  resetCatalogToDefaults: () => void;
  addProductReview: (review: Omit<ProductReview, 'id' | 'date' | 'verified'>) => void;

  // Cart & Coupons
  cart: CartItem[];
  isCartDrawerOpen: boolean;
  setIsCartDrawerOpen: (open: boolean) => void;
  appliedCoupon: string | null;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  addToCart: (productId: string, quantity?: number, openDrawer?: boolean) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotals: CartTotals;
  buyNowItem: CartItem | null;
  startBuyNow: (productId: string, quantity?: number) => void;
  clearBuyNow: () => void;

  // Wishlist
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  moveWishlistToCart: (productId: string) => void;

  // Orders & Checkout
  orders: DemoOrder[];
  placeDemoOrder: (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: { street: string; city: string; state: string; pinCode: string };
    paymentMethod: PaymentMethod;
  }) => DemoOrder;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;

  // User Profile & Addresses
  userProfile: UserProfile;
  updateUserProfile: (updates: Partial<Pick<UserProfile, 'name' | 'email' | 'phone'>>) => void;
  addAddress: (address: Omit<Address, 'id'>) => void;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  // Discovery, Pin Code & Compare
  recentlyViewed: string[];
  recordProductView: (productId: string) => void;
  recentSearches: string[];
  recordSearch: (term: string) => void;
  clearRecentSearches: () => void;
  compareIds: string[];
  toggleCompare: (productId: string) => void;
  clearCompare: () => void;
  quickViewProductId: string | null;
  setQuickViewProductId: (id: string | null) => void;

  // Location PIN
  pinCode: string;
  pinInfo: { valid: boolean; city: string; eta: string; codAvailable: boolean };
  updatePinCode: (pin: string) => boolean;

  // Toasts
  toasts: ToastMessage[];
  showToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

function evaluatePinCode(pin: string) {
  const clean = pin.trim();
  if (!/^[1-9][0-9]{5}$/.test(clean)) {
    return {
      valid: false,
      city: 'Invalid PIN',
      eta: 'Enter a valid 6-digit Indian PIN code',
      codAvailable: false,
    };
  }
  const regionMap: Record<string, { city: string; eta: string }> = {
    '1': { city: 'Delhi NCR', eta: 'Delivery by Tomorrow, 8 PM' },
    '2': { city: 'Lucknow / Jaipur', eta: 'Delivery in 2 Days' },
    '3': { city: 'Ahmedabad / West', eta: 'Delivery in 2 Days' },
    '4': { city: 'Mumbai / Pune', eta: 'Delivery by Tomorrow, 6 PM' },
    '5': { city: 'Bengaluru / Hyderabad', eta: 'Same-Day / Tomorrow Express' },
    '6': { city: 'Chennai / Kochi', eta: 'Delivery in 2 Days' },
    '7': { city: 'Kolkata / East', eta: 'Delivery in 2–3 Days' },
    '8': { city: 'Patna / Ranchi', eta: 'Delivery in 3 Days' },
    '9': { city: 'Regional Hub', eta: 'Delivery in 3–4 Days' },
  };
  const info = regionMap[clean[0]] || { city: 'Standard Zone', eta: 'Delivery in 2–3 Days' };
  return {
    valid: true,
    city: `${info.city} (${clean})`,
    eta: info.eta,
    codAvailable: true,
  };
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(() =>
    loadFromStorage(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS)
  );
  const [categories, setCategories] = useState<string[]>(() =>
    loadFromStorage(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES)
  );
  const [cart, setCart] = useState<CartItem[]>(() => loadFromStorage(STORAGE_KEYS.CART, []));
  const [wishlist, setWishlist] = useState<string[]>(() =>
    loadFromStorage(STORAGE_KEYS.WISHLIST, ['elec-001', 'home-001'])
  );
  const [orders, setOrders] = useState<DemoOrder[]>(() =>
    loadFromStorage(STORAGE_KEYS.ORDERS, INITIAL_ORDERS)
  );
  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    loadFromStorage(STORAGE_KEYS.USER, INITIAL_USER_PROFILE)
  );
  const [reviews, setReviews] = useState<ProductReview[]>(() =>
    loadFromStorage(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS)
  );
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() =>
    loadFromStorage(STORAGE_KEYS.RECENT_VIEWS, ['elec-001', 'fash-001', 'home-001', 'beau-001'])
  );
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    loadFromStorage(STORAGE_KEYS.RECENT_SEARCHES, ['Headphones', 'Espresso', 'Leather Bag'])
  );
  const [pinCode, setPinCode] = useState<string>(() =>
    loadFromStorage(STORAGE_KEYS.PIN_CODE, '560038')
  );
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(() =>
    loadFromStorage(STORAGE_KEYS.COUPON, null)
  );

  // Ephemeral UI State
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [catalogPreset, setCatalogPreset] = useState<CatalogFilterPreset>({});
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [buyNowItem, setBuyNowItem] = useState<CartItem | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [quickViewProductId, setQuickViewProductId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  }, [products]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  }, [categories]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  }, [cart]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlist));
  }, [wishlist]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  }, [orders]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userProfile));
  }, [userProfile]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
  }, [reviews]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RECENT_VIEWS, JSON.stringify(recentlyViewed));
  }, [recentlyViewed]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RECENT_SEARCHES, JSON.stringify(recentSearches));
  }, [recentSearches]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PIN_CODE, JSON.stringify(pinCode));
  }, [pinCode]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.COUPON, JSON.stringify(appliedCoupon));
  }, [appliedCoupon]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const recordProductView = useCallback((productId: string) => {
    setRecentlyViewed((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 8));
  }, []);

  const navigateTo = useCallback(
    (view: AppView, options?: { productId?: string; filter?: CatalogFilterPreset }) => {
      if (options?.productId) {
        setSelectedProductId(options.productId);
        recordProductView(options.productId);
      }
      if (options?.filter) {
        setCatalogPreset(options.filter);
      } else if (view === 'catalog' && !options?.filter) {
        // Preserve existing preset unless navigating intentionally
      }
      if (view !== 'checkout') {
        setBuyNowItem(null);
      }
      setCurrentView(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [recordProductView]
  );

  // Catalog CRUD (Admin)
  const addProduct = useCallback(
    (newProd: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'>) => {
      const id = `prod-${Date.now().toString(36)}`;
      const created: Product = {
        ...newProd,
        id,
        rating: 4.5,
        reviewCount: 1,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setProducts((prev) => [created, ...prev]);
      showToast(`Added "${created.name}" to storefront catalog`);
    },
    [showToast]
  );

  const updateProduct = useCallback(
    (id: string, updates: Partial<Product>) => {
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
      );
      showToast('Product updated on storefront');
    },
    [showToast]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setCart((prev) => prev.filter((c) => c.productId !== id));
      setWishlist((prev) => prev.filter((w) => w !== id));
      showToast('Product removed from catalog', 'info');
    },
    [showToast]
  );

  const addCategory = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
        showToast('Category already exists', 'warning');
        return;
      }
      setCategories((prev) => [...prev, trimmed]);
      showToast(`Category "${trimmed}" added`);
    },
    [categories, showToast]
  );

  const deleteCategory = useCallback(
    (name: string) => {
      setCategories((prev) => prev.filter((c) => c !== name));
      showToast(`Category "${name}" removed`, 'info');
    },
    [showToast]
  );

  const resetCatalogToDefaults = useCallback(() => {
    setProducts(INITIAL_PRODUCTS);
    setCategories(DEFAULT_CATEGORIES);
    showToast('Catalog reset to 32 default products', 'info');
  }, [showToast]);

  const addProductReview = useCallback(
    (reviewInput: Omit<ProductReview, 'id' | 'date' | 'verified'>) => {
      const newRev: ProductReview = {
        ...reviewInput,
        id: `rev-${Date.now().toString(36)}`,
        date: new Date().toISOString().slice(0, 10),
        verified: true,
      };
      setReviews((prev) => [newRev, ...prev]);
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== reviewInput.productId) return p;
          const totalScore = p.rating * p.reviewCount + reviewInput.rating;
          const nextCount = p.reviewCount + 1;
          return {
            ...p,
            reviewCount: nextCount,
            rating: Number((totalScore / nextCount).toFixed(1)),
          };
        })
      );
      showToast('Thank you! Your review has been published.');
    },
    [showToast]
  );

  // Cart Actions
  const addToCart = useCallback(
    (productId: string, quantity = 1, openDrawer = true) => {
      const product = products.find((p) => p.id === productId);
      if (!product || product.stock <= 0) {
        showToast('This item is currently out of stock', 'warning');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((item) => item.productId === productId);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + quantity);
          return prev.map((item) =>
            item.productId === productId ? { ...item, quantity: nextQty } : item
          );
        }
        return [...prev, { productId, quantity: Math.min(product.stock, quantity) }];
      });
      showToast(`Added ${product.name} to cart`);
      if (openDrawer) {
        setIsCartDrawerOpen(true);
      }
    },
    [products, showToast]
  );

  const removeFromCart = useCallback(
    (productId: string) => {
      setCart((prev) => prev.filter((item) => item.productId !== productId));
      showToast('Item removed from cart', 'info');
    },
    [showToast]
  );

  const updateCartQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) => prev.filter((item) => item.productId !== productId));
        return;
      }
      const product = products.find((p) => p.id === productId);
      const maxStock = product ? product.stock : 99;
      setCart((prev) =>
        prev.map((item) =>
          item.productId === productId ? { ...item, quantity: Math.min(quantity, maxStock) } : item
        )
      );
    },
    [products]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const startBuyNow = useCallback(
    (productId: string, quantity = 1) => {
      const product = products.find((p) => p.id === productId);
      if (!product || product.stock <= 0) {
        showToast('Item is currently out of stock', 'warning');
        return;
      }
      setBuyNowItem({ productId, quantity: Math.min(quantity, product.stock) });
      setCurrentView('checkout');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [products, showToast]
  );

  const clearBuyNow = useCallback(() => setBuyNowItem(null), []);

  // Cart & Coupon Calculation
  const calculateTotalsForItems = useCallback(
    (itemsList: CartItem[], couponCode: string | null): CartTotals => {
      let itemCount = 0;
      let mrpTotal = 0;
      let subtotal = 0;

      for (const item of itemsList) {
        const product = products.find((p) => p.id === item.productId);
        if (!product) continue;
        itemCount += item.quantity;
        mrpTotal += product.originalPrice * item.quantity;
        subtotal += product.price * item.quantity;
      }

      const productSavings = Math.max(0, mrpTotal - subtotal);
      let shippingFee = subtotal === 0 ? 0 : subtotal >= 1499 ? 0 : 99;
      let couponDiscount = 0;

      if (couponCode && subtotal > 0) {
        const coupon = DEMO_COUPONS.find((c) => c.code === couponCode);
        if (coupon && subtotal >= coupon.minOrder) {
          if (coupon.type === 'percent') {
            const raw = Math.round((subtotal * coupon.value) / 100);
            couponDiscount = coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw;
          } else if (coupon.type === 'flat') {
            couponDiscount = coupon.value;
          } else if (coupon.type === 'shipping') {
            shippingFee = 0;
          }
        }
      }

      const totalAmount = Math.max(0, subtotal - couponDiscount + shippingFee);
      const totalSavings = productSavings + couponDiscount + (subtotal > 0 && subtotal < 1499 && shippingFee === 0 ? 99 : 0);

      return {
        itemCount,
        mrpTotal,
        subtotal,
        productSavings,
        couponDiscount,
        shippingFee,
        totalAmount,
        totalSavings,
      };
    },
    [products]
  );

  const cartTotals = useMemo(
    () => calculateTotalsForItems(cart, appliedCoupon),
    [cart, appliedCoupon, calculateTotalsForItems]
  );

  const applyCoupon = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase();
      const coupon = DEMO_COUPONS.find((c) => c.code === normalized);
      if (!coupon) {
        return { ok: false, message: 'Invalid coupon code. Try VELMORA15, WELCOME500, or FREESHIP.' };
      }
      const activeItems = buyNowItem ? [buyNowItem] : cart;
      const activeSubtotal = activeItems.reduce((sum, item) => {
        const p = products.find((prod) => prod.id === item.productId);
        return sum + (p ? p.price * item.quantity : 0);
      }, 0);

      if (activeSubtotal < coupon.minOrder) {
        return {
          ok: false,
          message: `Minimum order of ₹${coupon.minOrder.toLocaleString('en-IN')} required for ${coupon.code}.`,
        };
      }
      setAppliedCoupon(coupon.code);
      showToast(`Coupon ${coupon.code} applied!`);
      return { ok: true, message: `${coupon.code} applied successfully.` };
    },
    [buyNowItem, cart, products, showToast]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    showToast('Coupon removed', 'info');
  }, [showToast]);

  // Wishlist Actions
  const toggleWishlist = useCallback(
    (productId: string) => {
      const prod = products.find((p) => p.id === productId);
      setWishlist((prev) => {
        if (prev.includes(productId)) {
          showToast(`Removed ${prod?.name || 'item'} from wishlist`, 'info');
          return prev.filter((id) => id !== productId);
        }
        showToast(`Saved ${prod?.name || 'item'} to wishlist`);
        return [productId, ...prev];
      });
    },
    [products, showToast]
  );

  const moveWishlistToCart = useCallback(
    (productId: string) => {
      addToCart(productId, 1, false);
      setWishlist((prev) => prev.filter((id) => id !== productId));
    },
    [addToCart]
  );

  // Orders & Checkout
  const placeDemoOrder = useCallback(
    (payload: {
      customerName: string;
      customerEmail: string;
      customerPhone: string;
      shippingAddress: { street: string; city: string; state: string; pinCode: string };
      paymentMethod: PaymentMethod;
    }): DemoOrder => {
      const sourceItems = buyNowItem ? [buyNowItem] : cart;
      const totals = calculateTotalsForItems(sourceItems, appliedCoupon);

      const snapshots = sourceItems
        .map((item) => {
          const p = products.find((prod) => prod.id === item.productId);
          if (!p) return null;
          return {
            productId: p.id,
            name: p.name,
            brand: p.brand,
            category: p.category,
            image: p.image,
            visualKey: p.visualKey,
            accentColor: p.accentColor,
            price: p.price,
            originalPrice: p.originalPrice,
            quantity: item.quantity,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const etaDate = new Date(Date.now() + 3 * 86400000).toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });

      const orderId = `VLM-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const newOrder: DemoOrder = {
        id: orderId,
        date: new Date().toISOString().slice(0, 10),
        customerName: payload.customerName,
        customerEmail: payload.customerEmail,
        customerPhone: payload.customerPhone,
        shippingAddress: payload.shippingAddress,
        paymentMethod: payload.paymentMethod,
        items: snapshots,
        subtotal: totals.subtotal,
        mrpTotal: totals.mrpTotal,
        productSavings: totals.productSavings,
        couponCode: totals.couponDiscount > 0 || appliedCoupon === 'FREESHIP' ? appliedCoupon : null,
        couponDiscount: totals.couponDiscount,
        shippingFee: totals.shippingFee,
        totalAmount: totals.totalAmount,
        status: 'Confirmed',
        estimatedDelivery: etaDate,
      };

      setOrders((prev) => [newOrder, ...prev]);

      // Deduct demo stock cleanly
      setProducts((prev) =>
        prev.map((p) => {
          const ordered = sourceItems.find((i) => i.productId === p.id);
          if (!ordered) return p;
          return { ...p, stock: Math.max(0, p.stock - ordered.quantity) };
        })
      );

      if (buyNowItem) {
        setBuyNowItem(null);
      } else {
        setCart([]);
      }
      setAppliedCoupon(null);
      setLastOrderId(orderId);
      setCurrentView('order-success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Demo Order ${orderId} confirmed!`);
      return newOrder;
    },
    [appliedCoupon, buyNowItem, calculateTotalsForItems, cart, products, showToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setOrders((prev) =>
        prev.map((ord) => (ord.id === orderId ? { ...ord, status } : ord))
      );
      showToast(`Order ${orderId} marked as ${status}`);
    },
    [showToast]
  );

  // User Profile & Addresses
  const updateUserProfile = useCallback(
    (updates: Partial<Pick<UserProfile, 'name' | 'email' | 'phone'>>) => {
      setUserProfile((prev) => ({ ...prev, ...updates }));
      showToast('Demo profile updated');
    },
    [showToast]
  );

  const addAddress = useCallback(
    (address: Omit<Address, 'id'>) => {
      const id = `addr-${Date.now().toString(36)}`;
      setUserProfile((prev) => {
        const nextAddresses = address.isDefault
          ? prev.addresses.map((a) => ({ ...a, isDefault: false }))
          : prev.addresses;
        return {
          ...prev,
          addresses: [...nextAddresses, { ...address, id }],
        };
      });
      showToast('Saved new delivery address');
    },
    [showToast]
  );

  const removeAddress = useCallback(
    (id: string) => {
      setUserProfile((prev) => ({
        ...prev,
        addresses: prev.addresses.filter((a) => a.id !== id),
      }));
      showToast('Address removed', 'info');
    },
    [showToast]
  );

  const setDefaultAddress = useCallback(
    (id: string) => {
      setUserProfile((prev) => ({
        ...prev,
        addresses: prev.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
      }));
      showToast('Default delivery address updated');
    },
    [showToast]
  );

  // Search History & Compare
  const recordSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) =>
      [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 6)
    );
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, []);

  const toggleCompare = useCallback(
    (productId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(productId)) {
          return prev.filter((id) => id !== productId);
        }
        if (prev.length >= 3) {
          showToast('You can compare up to 3 products at once', 'warning');
          return prev;
        }
        showToast('Added product to comparison tray');
        return [...prev, productId];
      });
    },
    [showToast]
  );

  const clearCompare = useCallback(() => setCompareIds([]), []);

  // PIN Code
  const pinInfo = useMemo(() => evaluatePinCode(pinCode), [pinCode]);

  const updatePinCode = useCallback(
    (pin: string) => {
      const res = evaluatePinCode(pin);
      if (!res.valid) {
        showToast('Please enter a valid 6-digit PIN code', 'warning');
        return false;
      }
      setPinCode(pin.trim());
      showToast(`Delivery location updated to ${res.city}`);
      return true;
    },
    [showToast]
  );

  const value: StoreContextValue = {
    currentView,
    selectedProductId,
    lastOrderId,
    navigateTo,
    catalogPreset,
    setCatalogPreset,
    products,
    categories,
    reviews,
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    deleteCategory,
    resetCatalogToDefaults,
    addProductReview,
    cart,
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    cartTotals,
    buyNowItem,
    startBuyNow,
    clearBuyNow,
    wishlist,
    toggleWishlist,
    moveWishlistToCart,
    orders,
    placeDemoOrder,
    updateOrderStatus,
    userProfile,
    updateUserProfile,
    addAddress,
    removeAddress,
    setDefaultAddress,
    recentlyViewed,
    recordProductView,
    recentSearches,
    recordSearch,
    clearRecentSearches,
    compareIds,
    toggleCompare,
    clearCompare,
    quickViewProductId,
    setQuickViewProductId,
    pinCode,
    pinInfo,
    updatePinCode,
    toasts,
    showToast,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
