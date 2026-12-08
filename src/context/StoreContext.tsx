import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_CATEGORIES,
  DEMO_COUPONS,
  INITIAL_CUSTOMERS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_SELLERS,
  INITIAL_USER_PROFILE,
} from '../data/products';
import {
  Address,
  AppView,
  CartItem,
  CustomerRecord,
  DemoOrder,
  LocalSeller,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductReview,
  ProductVisualKey,
  ToastMessage,
  UserProfile,
} from '../types/marketplace';
import {
  apiRequest,
  getMemoryAdminToken,
  getMemoryUserToken,
  setMemoryAdminToken,
  setMemoryUserToken,
} from '../utils/api';
import { sanitizeInputText, sanitizeSafeImageUrl } from '../utils/security';

const STORAGE_KEYS = {
  PRODUCTS: 'velmora_products_v5',
  CATEGORIES: 'velmora_categories_v2',
  CART: 'velmora_cart_v2',
  WISHLIST: 'velmora_wishlist_v2',
  ORDERS: 'velmora_orders_v4',
  USER: 'velmora_user_v4',
  CUSTOMERS: 'velmora_customers_v1',
  REVIEWS: 'velmora_reviews_v3',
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

export interface AdminSessionInfo {
  email: string;
  name: string;
  role: string;
  signedInAt: string;
}

interface CatalogFilterPreset {
  category?: string;
  search?: string;
  dealsOnly?: boolean;
  sortBy?: 'popular' | 'price-asc' | 'price-desc' | 'newest' | 'rating' | 'discount';
}

interface AuthActionResult {
  ok: boolean;
  error?: string;
  previewCode?: string;
  maskedTarget?: string;
}

interface StoreContextValue {
  // Navigation
  currentView: AppView;
  selectedProductId: string | null;
  lastOrderId: string | null;
  trackedOrderId: string | null;
  setTrackedOrderId: (id: string | null) => void;
  openOrderTracking: (orderId: string) => void;
  navigateTo: (
    view: AppView,
    options?: { productId?: string; orderId?: string; filter?: CatalogFilterPreset }
  ) => void;
  catalogPreset: CatalogFilterPreset;
  setCatalogPreset: React.Dispatch<React.SetStateAction<CatalogFilterPreset>>;

  // Catalog & Sellers Data
  products: Product[];
  categories: string[];
  reviews: ProductReview[];
  sellers: LocalSeller[];
  mySeller: LocalSeller | null;
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'>) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  addCategory: (name: string) => void;
  deleteCategory: (name: string) => void;
  resetCatalogToDefaults: () => void;
  addProductReview: (review: Omit<ProductReview, 'id' | 'date' | 'verified'>) => void;

  // Local Seller Operations
  registerLocalSeller: (payload: {
    shopName: string;
    category: string;
    city: string;
    state: string;
    pinCode: string;
    licenseType: LocalSeller['licenseType'];
    licenseCode: string;
    description: string;
  }) => Promise<AuthActionResult>;
  publishSellerProduct: (payload: {
    name: string;
    brand: string;
    category: string;
    price: number;
    originalPrice: number;
    stock: number;
    image?: string;
    visualKey: ProductVisualKey;
    description: string;
  }) => Promise<AuthActionResult>;
  updateSellerProduct: (
    id: string,
    updates: { name?: string; price?: number; stock?: number; image?: string }
  ) => Promise<AuthActionResult>;
  deleteSellerProduct: (id: string) => Promise<AuthActionResult>;
  toggleSellerStatus: (sellerId: string, status: 'Verified' | 'Suspended') => Promise<void>;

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
  }) => Promise<DemoOrder | null>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  lookupRemoteOrder: (query: string) => Promise<DemoOrder | null>;

  // User Profile, Google Auth, Email Auth & Customer Verification
  userProfile: UserProfile;
  customers: CustomerRecord[];
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  signInWithGoogle: (payload: {
    name: string;
    email: string;
    phone?: string;
    idToken?: string;
  }) => Promise<boolean>;
  signInWithEmail: (payload: { email: string; password: string }) => Promise<AuthActionResult>;
  registerWithEmail: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<AuthActionResult>;
  requestOtpCode: (channel: 'email' | 'phone') => Promise<AuthActionResult>;
  verifyOtpCode: (channel: 'email' | 'phone', code: string) => Promise<AuthActionResult>;
  signOutCustomer: () => Promise<void>;
  verifyCurrentCustomer: (opts?: { email?: boolean; phone?: boolean }) => void;
  verifyCustomerById: (customerId: string) => void;
  verifyAllCustomers: () => void;
  updateUserProfile: (updates: Partial<Pick<UserProfile, 'name' | 'email' | 'phone'>>) => void;
  addAddress: (address: Omit<Address, 'id'>) => void;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  // Admin Session (Strict In-Memory Bearer Auth)
  adminSession: AdminSessionInfo | null;
  setAdminSessionState: (session: AdminSessionInfo | null) => void;
  refreshAdminDirectory: () => Promise<void>;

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
  const [sellers, setSellers] = useState<LocalSeller[]>(INITIAL_SELLERS);
  const [mySeller, setMySeller] = useState<LocalSeller | null>(null);
  const [adminSession, setAdminSessionState] = useState<AdminSessionInfo | null>(null);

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
  const [customers, setCustomers] = useState<CustomerRecord[]>(() =>
    loadFromStorage(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS)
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
  const [trackedOrderId, setTrackedOrderId] = useState<string | null>(
    () => INITIAL_ORDERS[1]?.id || INITIAL_ORDERS[0]?.id || null
  );
  const [catalogPreset, setCatalogPreset] = useState<CatalogFilterPreset>({});
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [buyNowItem, setBuyNowItem] = useState<CartItem | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [quickViewProductId, setQuickViewProductId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Bootstrap authoritative catalog & verified local sellers from Express API
  useEffect(() => {
    let active = true;
    apiRequest<{
      products: Product[];
      categories: string[];
      reviews: ProductReview[];
      sellers: LocalSeller[];
    }>('/api/store/bootstrap').then((res) => {
      if (!active || !res.ok || !res.data) return;
      if (Array.isArray(res.data.products) && res.data.products.length > 0) {
        setProducts(res.data.products);
      }
      if (Array.isArray(res.data.categories) && res.data.categories.length > 0) {
        setCategories(res.data.categories);
      }
      if (Array.isArray(res.data.reviews) && res.data.reviews.length > 0) {
        setReviews(res.data.reviews);
      }
      if (Array.isArray(res.data.sellers)) {
        setSellers(res.data.sellers);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist non-sensitive UI preferences & cart to LocalStorage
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
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
  }, [customers]);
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
    (
      view: AppView,
      options?: { productId?: string; orderId?: string; filter?: CatalogFilterPreset }
    ) => {
      if (options?.productId) {
        setSelectedProductId(options.productId);
        recordProductView(options.productId);
      }
      if (options?.orderId) {
        setTrackedOrderId(options.orderId);
      }
      if (options?.filter) {
        setCatalogPreset(options.filter);
      }
      if (view !== 'checkout') {
        setBuyNowItem(null);
      }
      setCurrentView(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [recordProductView]
  );

  const openOrderTracking = useCallback((orderId: string) => {
    setTrackedOrderId(orderId);
    setCurrentView('track-order');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Admin Directory Refresh
  const refreshAdminDirectory = useCallback(async () => {
    if (!getMemoryAdminToken()) return;
    const res = await apiRequest<{ customers: CustomerRecord[]; sellers: LocalSeller[] }>(
      '/api/admin/customers',
      { authScope: 'admin' }
    );
    if (res.ok && res.data) {
      setCustomers(res.data.customers);
      setSellers(res.data.sellers);
    }
  }, []);

  // Catalog CRUD (Admin - server-backed when Admin token present)
  const addProduct = useCallback(
    (newProd: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'>) => {
      const safeImage = sanitizeSafeImageUrl(newProd.image);
      const cleanName = sanitizeInputText(newProd.name, 120);
      const cleanBrand = sanitizeInputText(newProd.brand, 80) || 'Velmora Studio';
      const cleanDesc = sanitizeInputText(newProd.description, 800);

      if (getMemoryAdminToken()) {
        apiRequest<{ product: Product }>('/api/admin/products', {
          method: 'POST',
          authScope: 'admin',
          body: {
            ...newProd,
            name: cleanName,
            brand: cleanBrand,
            description: cleanDesc,
            image: safeImage,
          },
        }).then((res) => {
          if (res.ok && res.data?.product) {
            setProducts((prev) => [res.data!.product, ...prev]);
            showToast(`Added "${res.data.product.name}" to storefront catalog`);
          } else {
            showToast(res.error || 'Could not add product', 'warning');
          }
        });
        return;
      }

      const id = `prod-${Date.now().toString(36)}`;
      const created: Product = {
        ...newProd,
        name: cleanName,
        brand: cleanBrand,
        description: cleanDesc,
        image: safeImage,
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
      const safeUpdates: Partial<Product> = { ...updates };
      if (updates.image !== undefined) {
        safeUpdates.image = sanitizeSafeImageUrl(updates.image);
      }
      if (updates.name !== undefined) {
        safeUpdates.name = sanitizeInputText(updates.name, 120);
      }

      if (getMemoryAdminToken()) {
        apiRequest<{ product: Product }>(`/api/admin/products/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          authScope: 'admin',
          body: safeUpdates,
        }).then((res) => {
          if (res.ok && res.data?.product) {
            setProducts((prev) => prev.map((p) => (p.id === id ? res.data!.product : p)));
            showToast('Product updated on storefront');
          }
        });
        return;
      }

      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...safeUpdates } : p)));
      showToast('Product updated on storefront');
    },
    [showToast]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      if (getMemoryAdminToken()) {
        apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          authScope: 'admin',
        }).then((res) => {
          if (res.ok) {
            setProducts((prev) => prev.filter((p) => p.id !== id));
            setCart((prev) => prev.filter((c) => c.productId !== id));
            setWishlist((prev) => prev.filter((w) => w !== id));
            showToast('Product removed from catalog', 'info');
          }
        });
        return;
      }

      setProducts((prev) => prev.filter((p) => p.id !== id));
      setCart((prev) => prev.filter((c) => c.productId !== id));
      setWishlist((prev) => prev.filter((w) => w !== id));
      showToast('Product removed from catalog', 'info');
    },
    [showToast]
  );

  const addCategory = useCallback(
    (name: string) => {
      const trimmed = sanitizeInputText(name, 50);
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
    showToast('Catalog reset to 48 default products', 'info');
  }, [showToast]);

  const addProductReview = useCallback(
    (reviewInput: Omit<ProductReview, 'id' | 'date' | 'verified'>) => {
      const newRev: ProductReview = {
        ...reviewInput,
        author: sanitizeInputText(reviewInput.author, 80),
        title: sanitizeInputText(reviewInput.title, 120),
        comment: sanitizeInputText(reviewInput.comment, 600),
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

  // ==================== AUTHENTICATION SYNC HELPERS ====================
  const applyAuthenticatedUser = useCallback(
    (payload: {
      token: string;
      user: {
        id: string;
        name: string;
        email: string;
        phone: string;
        city?: string;
        authProvider: 'google' | 'email';
        verified: boolean;
        emailVerified: boolean;
        phoneVerified: boolean;
        verificationBadgeId: string;
        verifiedAt?: string;
        sellerId?: string;
      };
      seller: LocalSeller | null;
    }) => {
      setMemoryUserToken(payload.token);
      setUserProfile((prev) => ({
        ...prev,
        id: payload.user.id,
        name: payload.user.name,
        email: payload.user.email,
        phone: payload.user.phone,
        authProvider: payload.user.authProvider,
        isSignedIn: true,
        verified: payload.user.verified,
        emailVerified: payload.user.emailVerified,
        phoneVerified: payload.user.phoneVerified,
        verificationBadgeId: payload.user.verificationBadgeId,
        verifiedAt: payload.user.verifiedAt || prev.verifiedAt,
        sellerId: payload.user.sellerId,
      }));
      setMySeller(payload.seller);
      if (payload.seller) {
        setSellers((prev) => {
          const exists = prev.some((s) => s.id === payload.seller!.id);
          return exists
            ? prev.map((s) => (s.id === payload.seller!.id ? payload.seller! : s))
            : [payload.seller!, ...prev];
        });
      }
      setCustomers((prev) => {
        const emailLower = payload.user.email.toLowerCase();
        const exists = prev.find((c) => c.email.toLowerCase() === emailLower);
        if (exists) {
          return prev.map((c) =>
            c.email.toLowerCase() === emailLower
              ? {
                  ...c,
                  name: payload.user.name,
                  phone: payload.user.phone,
                  authProvider: payload.user.authProvider,
                  verified: payload.user.verified,
                  emailVerified: payload.user.emailVerified,
                  phoneVerified: payload.user.phoneVerified,
                }
              : c
          );
        }
        return [
          {
            id: payload.user.id,
            name: payload.user.name,
            email: payload.user.email,
            phone: payload.user.phone,
            city: payload.user.city || 'Bengaluru',
            authProvider: payload.user.authProvider,
            verified: payload.user.verified,
            emailVerified: payload.user.emailVerified,
            phoneVerified: payload.user.phoneVerified,
            verificationBadgeId: payload.user.verificationBadgeId,
            joinedAt: new Date().toISOString().slice(0, 10),
            ordersCount: 0,
            totalSpent: 0,
          },
          ...prev,
        ];
      });
    },
    []
  );

  const signInWithGoogle = useCallback(
    async (payload: {
      name: string;
      email: string;
      phone?: string;
      idToken?: string;
    }): Promise<boolean> => {
      const res = await apiRequest<{
        token: string;
        user: Parameters<typeof applyAuthenticatedUser>[0]['user'];
        seller: LocalSeller | null;
      }>('/api/auth/google', {
        method: 'POST',
        body: {
          name: sanitizeInputText(payload.name, 80),
          email: sanitizeInputText(payload.email, 120).toLowerCase(),
          phone: sanitizeInputText(payload.phone || '', 24),
          idToken: payload.idToken,
        },
      });

      if (!res.ok || !res.data?.token) {
        showToast(res.error || 'Google authentication failed', 'warning');
        return false;
      }

      applyAuthenticatedUser(res.data);
      setIsAuthModalOpen(false);
      showToast(`Signed in & verified via Google (${res.data.user.email})`);
      return true;
    },
    [applyAuthenticatedUser, showToast]
  );

  const registerWithEmail = useCallback(
    async (payload: {
      name: string;
      email: string;
      phone: string;
      password: string;
    }): Promise<AuthActionResult> => {
      const res = await apiRequest<{
        token: string;
        user: Parameters<typeof applyAuthenticatedUser>[0]['user'];
        seller: LocalSeller | null;
      }>('/api/auth/register', {
        method: 'POST',
        body: {
          name: sanitizeInputText(payload.name, 80),
          email: sanitizeInputText(payload.email, 120).toLowerCase(),
          phone: sanitizeInputText(payload.phone, 24),
          password: payload.password,
        },
      });

      if (!res.ok || !res.data?.token) {
        return { ok: false, error: res.error || 'Registration failed.' };
      }

      applyAuthenticatedUser(res.data);
      showToast('Account created — complete 6-digit OTP verification');
      return { ok: true };
    },
    [applyAuthenticatedUser, showToast]
  );

  const signInWithEmail = useCallback(
    async (payload: { email: string; password: string }): Promise<AuthActionResult> => {
      const res = await apiRequest<{
        token: string;
        user: Parameters<typeof applyAuthenticatedUser>[0]['user'];
        seller: LocalSeller | null;
      }>('/api/auth/login', {
        method: 'POST',
        body: {
          email: sanitizeInputText(payload.email, 120).toLowerCase(),
          password: payload.password,
        },
      });

      if (!res.ok || !res.data?.token) {
        return { ok: false, error: res.error || 'Invalid email or password.' };
      }

      applyAuthenticatedUser(res.data);
      setIsAuthModalOpen(false);
      showToast(`Signed in as ${res.data.user.name}`);
      return { ok: true };
    },
    [applyAuthenticatedUser, showToast]
  );

  const requestOtpCode = useCallback(
    async (channel: 'email' | 'phone'): Promise<AuthActionResult> => {
      if (!getMemoryUserToken()) {
        return {
          ok: false,
          error: 'Sign in with Google or Email & Password first before requesting an OTP.',
        };
      }
      const res = await apiRequest<{
        sent: boolean;
        maskedTarget: string;
        previewCode?: string;
      }>('/api/auth/otp/request', {
        method: 'POST',
        authScope: 'user',
        body: { channel },
      });

      if (!res.ok || !res.data) {
        return { ok: false, error: res.error || 'Could not issue OTP.' };
      }
      return {
        ok: true,
        previewCode: res.data.previewCode,
        maskedTarget: res.data.maskedTarget,
      };
    },
    []
  );

  const verifyOtpCode = useCallback(
    async (channel: 'email' | 'phone', code: string): Promise<AuthActionResult> => {
      if (!getMemoryUserToken()) {
        return { ok: false, error: 'Active session required to verify OTP.' };
      }
      const res = await apiRequest<{
        token: string;
        user: Parameters<typeof applyAuthenticatedUser>[0]['user'];
        seller: LocalSeller | null;
      }>('/api/auth/otp/verify', {
        method: 'POST',
        authScope: 'user',
        body: { channel, code },
      });

      if (!res.ok || !res.data?.token) {
        return { ok: false, error: res.error || 'Invalid verification code.' };
      }

      applyAuthenticatedUser(res.data);
      showToast(
        `${channel === 'email' ? 'Email' : 'Mobile'} verified!${
          res.data.user.verified ? ' Full Verified Badge unlocked.' : ''
        }`
      );
      if (res.data.user.verified) {
        setIsAuthModalOpen(false);
      }
      return { ok: true };
    },
    [applyAuthenticatedUser, showToast]
  );

  const signOutCustomer = useCallback(async () => {
    if (getMemoryUserToken()) {
      await apiRequest('/api/auth/logout', { method: 'POST', authScope: 'user' });
    }
    setMemoryUserToken(null);
    setMySeller(null);
    setUserProfile((prev) => ({
      ...prev,
      isSignedIn: false,
      authProvider: 'demo',
      sellerId: undefined,
    }));
    showToast('Signed out securely and revoked session token', 'info');
  }, [showToast]);

  const verifyCurrentCustomer = useCallback(
    (opts?: { email?: boolean; phone?: boolean }) => {
      const today = new Date().toISOString().slice(0, 10);
      setUserProfile((prev) => {
        const nextEmailVer = opts?.email ?? true;
        const nextPhoneVer = opts?.phone ?? true;
        const nextVerified = nextEmailVer && nextPhoneVer;
        return {
          ...prev,
          emailVerified: nextEmailVer,
          phoneVerified: nextPhoneVer,
          verified: nextVerified,
          verifiedAt: nextVerified ? today : prev.verifiedAt,
        };
      });
      setCustomers((prev) =>
        prev.map((c) =>
          c.email.toLowerCase() === userProfile.email.toLowerCase()
            ? { ...c, verified: true, emailVerified: true, phoneVerified: true }
            : c
        )
      );
      showToast('Customer identity verified successfully');
    },
    [showToast, userProfile.email]
  );

  const verifyCustomerById = useCallback(
    (customerId: string) => {
      if (getMemoryAdminToken()) {
        apiRequest(`/api/admin/customers/${encodeURIComponent(customerId)}/verify`, {
          method: 'POST',
          authScope: 'admin',
        }).then((res) => {
          if (res.ok) {
            setCustomers((prev) =>
              prev.map((c) =>
                c.id === customerId
                  ? { ...c, verified: true, emailVerified: true, phoneVerified: true }
                  : c
              )
            );
            showToast('Customer verification badge approved');
          }
        });
        return;
      }

      setCustomers((prev) =>
        prev.map((c) =>
          c.id === customerId
            ? { ...c, verified: true, emailVerified: true, phoneVerified: true }
            : c
        )
      );
      showToast('Customer verification badge approved');
    },
    [showToast]
  );

  const verifyAllCustomers = useCallback(() => {
    if (getMemoryAdminToken()) {
      apiRequest<{ customers: CustomerRecord[] }>('/api/admin/customers/verify-all', {
        method: 'POST',
        authScope: 'admin',
      }).then((res) => {
        if (res.ok && res.data?.customers) {
          setCustomers(res.data.customers);
          setUserProfile((prev) => ({
            ...prev,
            verified: true,
            emailVerified: true,
            phoneVerified: true,
          }));
          showToast('All marketplace customers verified');
        }
      });
      return;
    }

    setCustomers((prev) =>
      prev.map((c) => ({
        ...c,
        verified: true,
        emailVerified: true,
        phoneVerified: true,
      }))
    );
    setUserProfile((prev) => ({
      ...prev,
      verified: true,
      emailVerified: true,
      phoneVerified: true,
    }));
    showToast('All marketplace customers verified');
  }, [showToast]);

  // ==================== LOCAL SELLER OPERATIONS ====================
  const registerLocalSeller = useCallback(
    async (payload: {
      shopName: string;
      category: string;
      city: string;
      state: string;
      pinCode: string;
      licenseType: LocalSeller['licenseType'];
      licenseCode: string;
      description: string;
    }): Promise<AuthActionResult> => {
      if (!getMemoryUserToken()) {
        return {
          ok: false,
          error: 'Please sign in via Google Auth or Email & OTP before opening a seller storefront.',
        };
      }

      const res = await apiRequest<{
        token: string;
        seller: LocalSeller;
        user: Parameters<typeof applyAuthenticatedUser>[0]['user'];
      }>('/api/sellers/register', {
        method: 'POST',
        authScope: 'user',
        body: payload,
      });

      if (!res.ok || !res.data?.seller) {
        return { ok: false, error: res.error || 'Could not register local storefront.' };
      }

      applyAuthenticatedUser({
        token: res.data.token,
        user: res.data.user,
        seller: res.data.seller,
      });
      showToast(`Verified Local Storefront "${res.data.seller.shopName}" is now live!`);
      return { ok: true };
    },
    [applyAuthenticatedUser, showToast]
  );

  const publishSellerProduct = useCallback(
    async (payload: {
      name: string;
      brand: string;
      category: string;
      price: number;
      originalPrice: number;
      stock: number;
      image?: string;
      visualKey: ProductVisualKey;
      description: string;
    }): Promise<AuthActionResult> => {
      if (!getMemoryUserToken()) {
        return { ok: false, error: 'Sign in with your verified seller account first.' };
      }
      const safeImage = sanitizeSafeImageUrl(payload.image);
      if (payload.image && payload.image.trim() && !safeImage) {
        return {
          ok: false,
          error: 'Product image URL must use https:// or a verified local studio path.',
        };
      }

      const res = await apiRequest<{ product: Product }>('/api/sellers/products', {
        method: 'POST',
        authScope: 'user',
        body: { ...payload, image: safeImage },
      });

      if (!res.ok || !res.data?.product) {
        return { ok: false, error: res.error || 'Could not publish product listing.' };
      }

      setProducts((prev) => [res.data!.product, ...prev]);
      showToast(`Published "${res.data.product.name}" to Velmora Marketplace`);
      return { ok: true };
    },
    [showToast]
  );

  const updateSellerProduct = useCallback(
    async (
      id: string,
      updates: { name?: string; price?: number; stock?: number; image?: string }
    ): Promise<AuthActionResult> => {
      const res = await apiRequest<{ product: Product }>(
        `/api/sellers/products/${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          authScope: 'user',
          body: updates,
        }
      );

      if (!res.ok || !res.data?.product) {
        showToast(res.error || 'Could not update listing', 'warning');
        return { ok: false, error: res.error };
      }

      setProducts((prev) => prev.map((p) => (p.id === id ? res.data!.product : p)));
      showToast('Listing updated');
      return { ok: true };
    },
    [showToast]
  );

  const deleteSellerProduct = useCallback(
    async (id: string): Promise<AuthActionResult> => {
      const res = await apiRequest(`/api/sellers/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        authScope: 'user',
      });

      if (!res.ok) {
        showToast(res.error || 'Could not remove listing', 'warning');
        return { ok: false, error: res.error };
      }

      setProducts((prev) => prev.filter((p) => p.id !== id));
      setCart((prev) => prev.filter((c) => c.productId !== id));
      setWishlist((prev) => prev.filter((w) => w !== id));
      showToast('Seller listing removed from marketplace', 'info');
      return { ok: true };
    },
    [showToast]
  );

  const toggleSellerStatus = useCallback(
    async (sellerId: string, status: 'Verified' | 'Suspended') => {
      const res = await apiRequest<{ seller: LocalSeller }>(
        `/api/admin/sellers/${encodeURIComponent(sellerId)}/status`,
        {
          method: 'POST',
          authScope: 'admin',
          body: { status },
        }
      );

      if (!res.ok || !res.data?.seller) {
        showToast(res.error || 'Admin authorization required to change seller status', 'warning');
        return;
      }

      setSellers((prev) => prev.map((s) => (s.id === sellerId ? res.data!.seller : s)));
      setProducts((prev) =>
        prev.map((p) =>
          p.sellerId === sellerId ? { ...p, sellerVerified: res.data!.seller.verified } : p
        )
      );
      if (mySeller?.id === sellerId) {
        setMySeller(res.data.seller);
      }
      showToast(`Seller "${res.data.seller.shopName}" marked as ${status}`);
    },
    [mySeller?.id, showToast]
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
      const totalSavings =
        productSavings +
        couponDiscount +
        (subtotal > 0 && subtotal < 1499 && shippingFee === 0 ? 99 : 0);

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

  // Orders & Checkout (server-authoritative pricing & stock validation)
  const placeDemoOrder = useCallback(
    async (payload: {
      customerName: string;
      customerEmail: string;
      customerPhone: string;
      shippingAddress: { street: string; city: string; state: string; pinCode: string };
      paymentMethod: PaymentMethod;
    }): Promise<DemoOrder | null> => {
      const sourceItems = buyNowItem ? [buyNowItem] : cart;
      if (sourceItems.length === 0) return null;

      const res = await apiRequest<{ order: DemoOrder }>('/api/orders', {
        method: 'POST',
        authScope: 'user',
        body: {
          items: sourceItems,
          couponCode: appliedCoupon,
          customerName: sanitizeInputText(payload.customerName, 80),
          customerEmail: sanitizeInputText(payload.customerEmail, 120),
          customerPhone: sanitizeInputText(payload.customerPhone, 24),
          shippingAddress: {
            street: sanitizeInputText(payload.shippingAddress.street, 200),
            city: sanitizeInputText(payload.shippingAddress.city, 80),
            state: sanitizeInputText(payload.shippingAddress.state, 80),
            pinCode: sanitizeInputText(payload.shippingAddress.pinCode, 10),
          },
          paymentMethod: payload.paymentMethod,
        },
      });

      if (!res.ok || !res.data?.order) {
        showToast(res.error || 'Unable to confirm order. Check stock and details.', 'warning');
        return null;
      }

      const newOrder = res.data.order;
      setOrders((prev) => [newOrder, ...prev]);

      // Deduct stock locally to match server
      setProducts((prev) =>
        prev.map((p) => {
          const ordered = sourceItems.find((i) => i.productId === p.id);
          if (!ordered) return p;
          return { ...p, stock: Math.max(0, p.stock - ordered.quantity) };
        })
      );

      // Update customer directory
      setCustomers((prev) => {
        const emailLower = newOrder.customerEmail.toLowerCase();
        const exists = prev.find((c) => c.email.toLowerCase() === emailLower);
        if (exists) {
          return prev.map((c) =>
            c.email.toLowerCase() === emailLower
              ? {
                  ...c,
                  ordersCount: c.ordersCount + 1,
                  totalSpent: c.totalSpent + newOrder.totalAmount,
                  city: newOrder.shippingAddress.city,
                }
              : c
          );
        }
        return [
          {
            id: `cust-${Date.now().toString(36)}`,
            name: newOrder.customerName,
            email: newOrder.customerEmail,
            phone: newOrder.customerPhone,
            city: newOrder.shippingAddress.city,
            authProvider: userProfile.authProvider,
            verified: newOrder.customerVerified ?? userProfile.verified,
            emailVerified: userProfile.emailVerified,
            phoneVerified: userProfile.phoneVerified,
            verificationBadgeId: userProfile.verificationBadgeId,
            joinedAt: new Date().toISOString().slice(0, 10),
            ordersCount: 1,
            totalSpent: newOrder.totalAmount,
          },
          ...prev,
        ];
      });

      if (buyNowItem) {
        setBuyNowItem(null);
      } else {
        setCart([]);
      }
      setAppliedCoupon(null);
      setLastOrderId(newOrder.id);
      setTrackedOrderId(newOrder.id);
      setCurrentView('order-success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Order ${newOrder.id} confirmed · Tracking ID ${newOrder.trackingNumber}`);
      return newOrder;
    },
    [
      appliedCoupon,
      buyNowItem,
      cart,
      showToast,
      userProfile.authProvider,
      userProfile.emailVerified,
      userProfile.phoneVerified,
      userProfile.verificationBadgeId,
      userProfile.verified,
    ]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      if (getMemoryAdminToken()) {
        apiRequest<{ order: DemoOrder }>(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
          method: 'PATCH',
          authScope: 'admin',
          body: { status },
        }).then((res) => {
          if (res.ok && res.data?.order) {
            setOrders((prev) => prev.map((o) => (o.id === orderId ? res.data!.order : o)));
            showToast(`Order ${orderId} marked as ${status}`);
          }
        });
        return;
      }

      if (getMemoryUserToken()) {
        apiRequest<{ order: DemoOrder }>(`/api/orders/${encodeURIComponent(orderId)}/advance`, {
          method: 'POST',
          authScope: 'user',
        });
      }

      setOrders((prev) =>
        prev.map((ord) => {
          if (ord.id !== orderId) return ord;
          const hubByStatus: Record<OrderStatus, string> = {
            Confirmed: 'Order Verified · Mumbai Fulfillment Desk',
            Packed: 'Quality Sealed · Bhiwandi Dispatch Bay',
            Shipped: `In Transit · ${ord.shippingAddress.city} Regional Sort Center`,
            'Out for Delivery': `Out for Delivery · ${ord.shippingAddress.city} Local Hub`,
            Delivered: `Delivered · ${ord.shippingAddress.city} (${ord.shippingAddress.pinCode})`,
            Cancelled: 'Order Cancelled · Refund Initiated',
          };
          return { ...ord, status, currentHub: hubByStatus[status] || ord.currentHub };
        })
      );
      showToast(`Order ${orderId} marked as ${status}`);
    },
    [showToast]
  );

  const lookupRemoteOrder = useCallback(async (query: string): Promise<DemoOrder | null> => {
    const q = sanitizeInputText(query, 64);
    if (!q) return null;
    const res = await apiRequest<{ order: DemoOrder }>(
      `/api/orders/track/${encodeURIComponent(q)}`,
      { authScope: getMemoryAdminToken() ? 'admin' : 'user' }
    );
    if (res.ok && res.data?.order) {
      return res.data.order;
    }
    return null;
  }, []);

  // User Profile & Addresses
  const updateUserProfile = useCallback(
    (updates: Partial<Pick<UserProfile, 'name' | 'email' | 'phone'>>) => {
      const cleanUpdates: Partial<Pick<UserProfile, 'name' | 'email' | 'phone'>> = {
        ...(updates.name !== undefined ? { name: sanitizeInputText(updates.name, 80) } : {}),
        ...(updates.email !== undefined
          ? { email: sanitizeInputText(updates.email, 120).toLowerCase() }
          : {}),
        ...(updates.phone !== undefined ? { phone: sanitizeInputText(updates.phone, 24) } : {}),
      };
      setUserProfile((prev) => ({ ...prev, ...cleanUpdates }));
      setCustomers((prev) =>
        prev.map((c) =>
          c.email.toLowerCase() === userProfile.email.toLowerCase()
            ? {
                ...c,
                name: cleanUpdates.name ?? c.name,
                email: cleanUpdates.email ?? c.email,
                phone: cleanUpdates.phone ?? c.phone,
              }
            : c
        )
      );
      showToast('Customer profile updated');
    },
    [showToast, userProfile.email]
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
    const clean = sanitizeInputText(term, 80);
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
    trackedOrderId,
    setTrackedOrderId,
    openOrderTracking,
    navigateTo,
    catalogPreset,
    setCatalogPreset,
    products,
    categories,
    reviews,
    sellers,
    mySeller,
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    deleteCategory,
    resetCatalogToDefaults,
    addProductReview,
    registerLocalSeller,
    publishSellerProduct,
    updateSellerProduct,
    deleteSellerProduct,
    toggleSellerStatus,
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
    lookupRemoteOrder,
    userProfile,
    customers,
    isAuthModalOpen,
    setIsAuthModalOpen,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    requestOtpCode,
    verifyOtpCode,
    signOutCustomer,
    verifyCurrentCustomer,
    verifyCustomerById,
    verifyAllCustomers,
    updateUserProfile,
    addAddress,
    removeAddress,
    setDefaultAddress,
    adminSession,
    setAdminSessionState,
    refreshAdminDirectory,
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
