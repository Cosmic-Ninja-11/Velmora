import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  Camera,
  CheckCircle2,
  Edit3,
  ExternalLink,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { formatINR } from '../data/products';
import { useStore } from '../context/StoreContext';
import { LocalSeller, Product, ProductVisualKey } from '../types/marketplace';
import { apiRequest, getMemoryUserToken } from '../utils/api';
import { isValidIndianPin, sanitizeSafeImageUrl } from '../utils/security';
import { ProductVisual } from './ProductVisual';

async function prepareUploadDataUrl(file: File): Promise<string> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Please select a JPG, PNG, or WebP photo.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Selected photo is too large (max 12 MB before optimization).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });

  // Optimize oversized camera photos cleanly to <=1400px JPEG while keeping sharp product detail
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1400;
      const needsResize = img.width > maxDim || img.height > maxDim || file.size > 1.8 * 1024 * 1024;
      if (!needsResize) {
        resolve(rawDataUrl);
        return;
      }
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

const STUDIO_GALLERY: { label: string; url: string; visualKey: ProductVisualKey }[] = [
  {
    label: 'Ceramic & Home',
    url: '/src/assets/images/product_home_espresso_1796662323427.jpg',
    visualKey: 'espresso',
  },
  {
    label: 'Botanical Skincare',
    url: '/src/assets/images/product_beauty_serum_1796662323030.jpg',
    visualKey: 'serum',
  },
  {
    label: 'Cast Iron Kitchen',
    url: '/src/assets/images/product_frying_pan_1796665315041.jpg',
    visualKey: 'dutchoven',
  },
  {
    label: 'Leather Craft',
    url: '/src/assets/images/product_leather_wallet_1796665315215.jpg',
    visualKey: 'weekender',
  },
  {
    label: 'Organic Cotton',
    url: '/src/assets/images/product_cotton_tshirts_1796665314647.jpg',
    visualKey: 'overshirt',
  },
  {
    label: 'Handcrafted Chess',
    url: '/src/assets/images/product_walnut_chess_1796664361119.jpg',
    visualKey: 'chess',
  },
  {
    label: 'Audio Gear',
    url: '/src/assets/images/product_bluetooth_speaker_1796665315249.jpg',
    visualKey: 'headphones',
  },
  {
    label: 'Artisan Books',
    url: '/src/assets/images/product_hardcover_books_1796664361352.jpg',
    visualKey: 'book_craft',
  },
];

export const SellerPortalPage: React.FC = () => {
  const {
    userProfile,
    setIsAuthModalOpen,
    categories,
    products,
    orders,
    sellers,
    mySeller,
    registerLocalSeller,
    publishSellerProduct,
    updateSellerProduct,
    deleteSellerProduct,
    navigateTo,
    openOrderTracking,
  } = useStore();

  const hasActiveToken = Boolean(getMemoryUserToken());

  // Seller Onboarding Form
  const [shopName, setShopName] = useState('');
  const [shopCategory, setShopCategory] = useState(categories[2] || 'Home and Kitchen');
  const [shopCity, setShopCity] = useState('Bengaluru');
  const [shopState, setShopState] = useState('Karnataka');
  const [shopPin, setShopPin] = useState('560038');
  const [licenseType, setLicenseType] = useState<LocalSeller['licenseType']>('Udyam MSME');
  const [licenseCode, setLicenseCode] = useState('');
  const [shopDesc, setShopDesc] = useState('');
  const [regError, setRegError] = useState('');
  const [regBusy, setRegBusy] = useState(false);

  // New Listing Form
  const [prodName, setProdName] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodCategory, setProdCategory] = useState(categories[2] || 'Home and Kitchen');
  const [prodPrice, setProdPrice] = useState('1499');
  const [prodMrp, setProdMrp] = useState('1999');
  const [prodStock, setProdStock] = useState('20');
  const [prodImage, setProdImage] = useState(STUDIO_GALLERY[0].url);
  const [prodVisualKey, setProdVisualKey] = useState<ProductVisualKey>(STUDIO_GALLERY[0].visualKey);
  const [prodDesc, setProdDesc] = useState('');
  const [prodError, setProdError] = useState('');
  const [prodBusy, setProdBusy] = useState(false);

  // Direct Device Photo Upload State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);

  // Inline Price Editor
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPriceVal, setEditingPriceVal] = useState('');

  const myListings = useMemo(() => {
    if (!mySeller) return [];
    return products.filter((p) => p.sellerId === mySeller.id);
  }, [mySeller, products]);

  const mySellerOrders = useMemo(() => {
    if (myListings.length === 0) return [];
    const listingIds = new Set(myListings.map((l) => l.id));
    return orders.filter((ord) => ord.items.some((item) => listingIds.has(item.productId)));
  }, [myListings, orders]);

  const totalUnits = useMemo(
    () => myListings.reduce((sum, p) => sum + p.stock, 0),
    [myListings]
  );

  const handleRegisterSeller = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    if (shopName.trim().length < 3) {
      setRegError('Shop name must be at least 3 characters.');
      return;
    }
    if (!isValidIndianPin(shopPin)) {
      setRegError('Please enter a valid 6-digit Indian pickup PIN code.');
      return;
    }
    if (licenseCode.trim().length < 6) {
      setRegError('Please enter a valid GSTIN, Udyam MSME, or Artisan Registration ID.');
      return;
    }
    setRegBusy(true);
    const res = await registerLocalSeller({
      shopName: shopName.trim(),
      category: shopCategory,
      city: shopCity.trim(),
      state: shopState.trim(),
      pinCode: shopPin.trim(),
      licenseType,
      licenseCode: licenseCode.trim().toUpperCase(),
      description: shopDesc.trim(),
    });
    setRegBusy(false);
    if (!res.ok) {
      setRegError(res.error || 'Could not verify seller application.');
    }
  };

  const handlePublishListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setProdError('');
    const priceNum = Math.round(Number(prodPrice));
    const mrpNum = Math.max(priceNum, Math.round(Number(prodMrp) || priceNum));
    const stockNum = Math.max(0, Math.round(Number(prodStock) || 0));

    if (prodName.trim().length < 3) {
      setProdError('Product name must be at least 3 characters.');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 1) {
      setProdError('Enter a valid selling price in INR.');
      return;
    }
    if (prodImage.trim() && !sanitizeSafeImageUrl(prodImage)) {
      setProdError('Image URL must start with https:// or use a verified local studio path.');
      return;
    }

    setProdBusy(true);
    const res = await publishSellerProduct({
      name: prodName.trim(),
      brand: prodBrand.trim() || mySeller?.shopName || 'Local Artisan',
      category: prodCategory,
      price: priceNum,
      originalPrice: mrpNum,
      stock: stockNum,
      image: prodImage.trim() || undefined,
      visualKey: prodVisualKey,
      description: prodDesc.trim(),
    });
    setProdBusy(false);
    if (!res.ok) {
      setProdError(res.error || 'Could not publish listing.');
      return;
    }

    setProdName('');
    setProdDesc('');
    setProdPrice('1499');
    setProdMrp('1999');
    setProdStock('20');
    setUploadedFileName(null);
  };

  const handleDirectPhotoFile = async (file: File | null | undefined) => {
    if (!file) return;
    setProdError('');
    setUploadingPhoto(true);
    try {
      const dataUrl = await prepareUploadDataUrl(file);
      const res = await apiRequest<{ url: string; sizeBytes: number; format: string }>(
        '/api/sellers/upload',
        {
          method: 'POST',
          authScope: 'user',
          body: { dataUrl },
        }
      );
      if (!res.ok || !res.data?.url) {
        setProdError(res.error || 'Photo upload failed. Please try a JPG, PNG, or WebP file.');
      } else {
        setProdImage(res.data.url);
        setUploadedFileName(file.name);
      }
    } catch (err) {
      setProdError(err instanceof Error ? err.message : 'Unable to process selected photo.');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSaveInlinePrice = async (p: Product) => {
    const parsed = Math.round(Number(editingPriceVal));
    if (!Number.isFinite(parsed) || parsed < 1) return;
    await updateSellerProduct(p.id, { price: parsed });
    setEditingPriceId(null);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-10 animate-view-enter">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-purple-700"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Velmora Storefront</span>
        </button>

        <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700">
          <ShieldCheck className="w-4 h-4" />
          <span>Server-Verified Local Seller Program</span>
        </div>
      </div>

      {/* Hero Header Banner */}
      <section className="rounded-2xl bg-[#0F172A] text-white p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-purple-300">
            <Store className="w-4 h-4" />
            <span>Velmora Local Marketplace</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Sell Locally to Verified Buyers Across India
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Independent studios, neighborhood workshops, and regional brands can verify their identity via Google Auth or 2FA OTP, register with GSTIN or Udyam MSME credentials, and publish products directly to the Velmora catalog.
          </p>
        </div>

        <div className="lg:col-span-4 grid grid-cols-2 gap-3">
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <div className="font-mono text-xl font-bold text-white tabular-nums">
              {sellers.filter((s) => s.status === 'Verified').length}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Verified Local Shops</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <div className="font-mono text-xl font-bold text-purple-300 tabular-nums">
              {products.filter((p) => Boolean(p.sellerId)).length}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Local Seller Listings</div>
          </div>
        </div>
      </section>

      {/* Step 1: Authentication & Verification Gate */}
      {(!userProfile.isSignedIn || !hasActiveToken || !userProfile.verified) && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700">
              <BadgeCheck className="w-4 h-4" />
              <span>Step 1 · Trusted Identity Verification Required</span>
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Sign In &amp; Verify Your Identity to Open a Local Shop
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              To keep Velmora trustworthy for shoppers, every local seller must hold an active server-signed session via Google Sign-In or Email + 6-digit OTP verification before registering business details.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2
                  className={`w-4 h-4 ${
                    hasActiveToken && userProfile.isSignedIn ? 'text-emerald-600' : 'text-slate-300'
                  }`}
                />
                Active Signed Session
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2
                  className={`w-4 h-4 ${
                    userProfile.emailVerified ? 'text-emerald-600' : 'text-slate-300'
                  }`}
                />
                Verified Email
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2
                  className={`w-4 h-4 ${
                    userProfile.phoneVerified ? 'text-emerald-600' : 'text-slate-300'
                  }`}
                />
                Verified Mobile OTP
              </span>
            </div>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="px-5 h-11 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Sign In &amp; Verify Account</span>
            </button>
          </div>
        </section>
      )}

      {/* Step 2: Verified User -> Register Local Shop */}
      {userProfile.isSignedIn && hasActiveToken && userProfile.verified && !mySeller && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>Verified Identity: {userProfile.name} ({userProfile.email})</span>
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
                Register Your Local Storefront
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-500">
              KYC: {userProfile.verificationBadgeId}
            </span>
          </div>

          {regError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{regError}</span>
            </div>
          )}

          <form onSubmit={handleRegisterSeller} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Shop / Studio Name
              </label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. Koramangala Pottery Collective"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-purple-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Primary Category
              </label>
              <select
                value={shopCategory}
                onChange={(e) => setShopCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  required
                  value={shopCity}
                  onChange={(e) => setShopCity(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                <input
                  type="text"
                  required
                  value={shopState}
                  onChange={(e) => setShopState(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pickup PIN</label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={shopPin}
                  onChange={(e) => setShopPin(e.target.value.replace(/\D/g, ''))}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Verification Type
                </label>
                <select
                  value={licenseType}
                  onChange={(e) => setLicenseType(e.target.value as LocalSeller['licenseType'])}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                >
                  <option value="Udyam MSME">Udyam MSME</option>
                  <option value="GSTIN">GSTIN</option>
                  <option value="Artisan Craft ID">Artisan Craft ID</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Registration / Tax Code
                </label>
                <input
                  type="text"
                  required
                  value={licenseCode}
                  onChange={(e) => setLicenseCode(e.target.value.toUpperCase())}
                  placeholder="e.g. UDYAM-KA-09-00412"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm uppercase"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                About Your Local Business
              </label>
              <textarea
                rows={2}
                value={shopDesc}
                onChange={(e) => setShopDesc(e.target.value)}
                placeholder="Tell shoppers what you craft or source locally and how quickly orders dispatch..."
                className="w-full p-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={regBusy}
                className="px-6 h-11 rounded-xl bg-purple-700 hover:bg-purple-800 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Building2 className="w-4 h-4" />
                <span>{regBusy ? 'Verifying Storefront...' : 'Verify & Open Local Storefront'}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Step 3: Active Verified Seller Console */}
      {userProfile.isSignedIn && hasActiveToken && mySeller && (
        <div className="space-y-8">
          {/* Seller Status & KPIs */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    {mySeller.shopName}
                  </h2>
                  {mySeller.status === 'Verified' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <BadgeCheck className="w-4 h-4" />
                      Verified Local Seller
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-rose-700">
                      {mySeller.status}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {mySeller.city}, {mySeller.state} ({mySeller.pinCode})
                  </span>
                  <span>·</span>
                  <span>{mySeller.licenseType}: {mySeller.licenseCode}</span>
                  <span>·</span>
                  <span className="font-mono">{mySeller.verificationBadgeId}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500 flex items-center justify-between">
                  <span>Active Shop Listings</span>
                  <Package className="w-4 h-4 text-purple-700" />
                </div>
                <div className="font-mono text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {myListings.length}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500 flex items-center justify-between">
                  <span>Total Inventory Units</span>
                  <Store className="w-4 h-4 text-purple-700" />
                </div>
                <div className="font-mono text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {totalUnits}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500 flex items-center justify-between">
                  <span>Orders with Your Items</span>
                  <ShoppingBag className="w-4 h-4 text-emerald-700" />
                </div>
                <div className="font-mono text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {mySellerOrders.length}
                </div>
              </div>
            </div>
          </div>

          {mySeller.status !== 'Verified' ? (
            <div className="p-5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>
                Your seller storefront is currently suspended by marketplace administration and cannot publish new listings until reinstated.
              </span>
            </div>
          ) : (
            /* Publish New Product Form */
            <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 space-y-5">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Publish a Product to Velmora Marketplace
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  All seller listings are immediately linked to your verified local storefront badge and protected by ownership checks.
                </p>
              </div>

              {prodError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{prodError}</span>
                </div>
              )}

              <form onSubmit={handlePublishListing} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Product Title
                    </label>
                    <input
                      type="text"
                      required
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      placeholder="e.g. Hand-Thrown Terracotta Pour-Over Set"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Category
                    </label>
                    <select
                      value={prodCategory}
                      onChange={(e) => setProdCategory(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Brand / Label
                    </label>
                    <input
                      type="text"
                      value={prodBrand}
                      onChange={(e) => setProdBrand(e.target.value)}
                      placeholder={mySeller.shopName}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Selling Price (₹)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={prodPrice}
                      onChange={(e) => setProdPrice(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      MRP (₹)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={prodMrp}
                      onChange={(e) => setProdMrp(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Stock Units
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={prodStock}
                      onChange={(e) => setProdStock(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Product Photo (Upload Direct Photo or Pick Studio Image)
                    </label>
                    {uploadedFileName && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Uploaded: {uploadedFileName}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <div className="lg:col-span-8 space-y-3">
                      {/* Direct File Dropzone & Picker */}
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDraggingPhoto(true);
                        }}
                        onDragLeave={() => setIsDraggingPhoto(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDraggingPhoto(false);
                          const dropped = e.dataTransfer.files?.[0];
                          void handleDirectPhotoFile(dropped);
                        }}
                        className={`rounded-xl border-2 border-dashed p-4 transition-colors flex flex-col sm:flex-row items-center justify-between gap-3 ${
                          isDraggingPhoto
                            ? 'border-purple-600 bg-purple-50/70'
                            : 'border-slate-300 bg-slate-50/70 hover:border-purple-400'
                        }`}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => void handleDirectPhotoFile(e.target.files?.[0])}
                          className="hidden"
                        />
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                            <Camera className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-slate-900">
                              Upload real photo from computer or phone
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Supports JPG, PNG, WebP · Auto-optimized &amp; verified by server
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={uploadingPhoto}
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3.5 h-9 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{uploadingPhoto ? 'Uploading...' : 'Choose Photo'}</span>
                        </button>
                      </div>

                      {/* Quick Studio Sample Presets */}
                      <div className="flex flex-wrap gap-1.5">
                        {STUDIO_GALLERY.map((item) => (
                          <button
                            key={item.url}
                            type="button"
                            onClick={() => {
                              setProdImage(item.url);
                              setProdVisualKey(item.visualKey);
                              setUploadedFileName(null);
                            }}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                              prodImage === item.url
                                ? 'border-purple-700 bg-purple-50 text-purple-900'
                                : 'border-slate-200 hover:border-slate-300 text-slate-700'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>

                      {/* Direct URL Fallback */}
                      <div className="relative">
                        <input
                          type="text"
                          value={prodImage}
                          onChange={(e) => {
                            setProdImage(e.target.value);
                            setUploadedFileName(null);
                          }}
                          placeholder="Uploaded path (/uploads/...) or https://..."
                          className="w-full h-9 pl-3 pr-8 rounded-lg border border-slate-300 text-xs font-mono"
                        />
                        {prodImage && (
                          <button
                            type="button"
                            onClick={() => {
                              setProdImage('');
                              setUploadedFileName(null);
                            }}
                            title="Clear photo URL"
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Live Photo Preview Thumbnail */}
                    <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-[#F4F5F7] p-3 space-y-2">
                      <div className="aspect-[4/3] w-full rounded-lg overflow-hidden border border-slate-200 bg-white">
                        <ProductVisual
                          image={sanitizeSafeImageUrl(prodImage)}
                          visualKey={prodVisualKey}
                          name={prodName || 'Product Preview'}
                          accentColor="#7E22CE"
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>Live Listing Preview</span>
                        <span className="font-mono text-slate-700">
                          {prodImage.startsWith('/uploads/')
                            ? 'Device Upload'
                            : prodImage.startsWith('/src/assets/')
                            ? 'Studio Asset'
                            : prodImage
                            ? 'External HTTPS'
                            : 'Vector Fallback'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Product Description
                  </label>
                  <textarea
                    rows={2}
                    value={prodDesc}
                    onChange={(e) => setProdDesc(e.target.value)}
                    placeholder="Describe craftsmanship, materials, and local dispatch details..."
                    className="w-full p-3 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={prodBusy}
                    className="px-5 h-10 rounded-lg bg-purple-700 hover:bg-purple-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{prodBusy ? 'Publishing...' : 'Publish Listing to Storefront'}</span>
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* My Store Listings Table */}
          <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                My Storefront Listings ({myListings.length})
              </h3>
            </div>

            {myListings.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                You haven&apos;t published any local products yet. Use the form above to go live immediately.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm min-w-[740px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4 font-semibold">Product</th>
                      <th className="py-3 px-3 font-semibold">Category</th>
                      <th className="py-3 px-3 font-semibold text-right">Price</th>
                      <th className="py-3 px-3 font-semibold text-right">Stock</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myListings.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-9 rounded overflow-hidden border border-slate-200 shrink-0">
                              <ProductVisual
                                image={p.image}
                                visualKey={p.visualKey}
                                name={p.name}
                                accentColor={p.accentColor}
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 truncate max-w-xs">
                                {p.name}
                              </div>
                              <div className="text-xs text-slate-500 font-mono">{p.sku}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-700">{p.category}</td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900">
                          {editingPriceId === p.id ? (
                            <div className="inline-flex items-center gap-1">
                              <input
                                type="number"
                                min={1}
                                value={editingPriceVal}
                                onChange={(e) => setEditingPriceVal(e.target.value)}
                                className="w-20 h-7 px-2 rounded border border-purple-400 text-xs font-mono"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveInlinePrice(p)}
                                className="px-2 h-7 rounded bg-purple-700 text-white text-[11px]"
                              >
                                Save
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPriceId(p.id);
                                setEditingPriceVal(String(p.price));
                              }}
                              className="inline-flex items-center gap-1 hover:text-purple-700"
                              title="Click to edit price"
                            >
                              <span>{formatINR(p.price)}</span>
                              <Edit3 className="w-3 h-3 text-slate-400" />
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateSellerProduct(p.id, { stock: Math.max(0, p.stock - 5) })
                              }
                              className="w-6 h-6 rounded border border-slate-200 text-xs hover:bg-slate-100"
                            >
                              -
                            </button>
                            <span className="font-mono text-xs font-bold w-8 text-center tabular-nums">
                              {p.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateSellerProduct(p.id, { stock: p.stock + 5 })}
                              className="w-6 h-6 rounded border border-slate-200 text-xs hover:bg-slate-100"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => navigateTo('product', { productId: p.id })}
                              className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:text-purple-700"
                              title="View on Storefront"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSellerProduct(p.id)}
                              className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                              title="Remove Listing"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Orders Containing Seller Items */}
          {mySellerOrders.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Incoming Orders for {mySeller.shopName}
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {mySellerOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-slate-900">
                        {ord.id} · {ord.status}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        Ship to {ord.shippingAddress.city} ({ord.shippingAddress.pinCode}) ·{' '}
                        {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openOrderTracking(ord.id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-purple-700 font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Track Shipment</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Community Directory: Verified Local Shops on Velmora */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Verified Local Sellers on Velmora
            </h2>
            <p className="text-xs text-slate-500">
              Every local storefront passes identity verification and business license checks.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sellers
            .filter((s) => s.status === 'Verified')
            .map((seller) => {
              const count = products.filter((p) => p.sellerId === seller.id).length;
              return (
                <div
                  key={seller.id}
                  className="p-5 rounded-xl border border-slate-200 bg-white flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-base font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{seller.shopName}</span>
                          <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3" />
                          <span>
                            {seller.city}, {seller.state}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500">
                        ★ {seller.rating.toFixed(1)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {seller.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-500">
                      {seller.licenseType} · {count} listings
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        navigateTo('catalog', { filter: { category: seller.category, search: '' } })
                      }
                      className="font-semibold text-purple-700 hover:underline"
                    >
                      Browse {seller.category}
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      </section>
    </div>
  );
};
