import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FolderKanban,
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingCart,
  Store,
  Trash2,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { formatINR } from '../data/products';
import { AdminSessionInfo, useStore } from '../context/StoreContext';
import { OrderStatus, Product, ProductVisualKey } from '../types/marketplace';
import { apiRequest, getMemoryAdminToken, setMemoryAdminToken } from '../utils/api';
import { sanitizeSafeImageUrl } from '../utils/security';
import { ProductVisual } from './ProductVisual';

type AdminTab = 'overview' | 'inventory' | 'orders' | 'customers' | 'categories';

const VISUAL_KEYS: ProductVisualKey[] = [
  'headphones',
  'keyboard',
  'webcam',
  'ssd',
  'overshirt',
  'sneakers',
  'espresso',
  'kettle',
  'lamp',
  'serum',
  'book_grid',
  'running_shoe',
  'weekender',
  'watch',
  'chess',
];

const ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export const AdminDashboardPage: React.FC = () => {
  const {
    products,
    categories,
    orders,
    customers,
    sellers,
    adminSession,
    setAdminSessionState,
    refreshAdminDirectory,
    toggleSellerStatus,
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    deleteCategory,
    updateOrderStatus,
    verifyCustomerById,
    verifyAllCustomers,
    openOrderTracking,
    resetCatalogToDefaults,
    navigateTo,
    showToast,
  } = useStore();

  // Server-backed Admin Auth & First-Run Bootstrap State
  const [adminConfigured, setAdminConfigured] = useState<boolean | null>(null);
  const [adminSource, setAdminSource] = useState<'env' | 'claimed' | 'unclaimed'>('unclaimed');
  const [operatorName, setOperatorName] = useState('Anu');
  const [loginEmail, setLoginEmail] = useState('admin@velmora.demo');
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [invSearch, setInvSearch] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');

  // Product Editor Modal State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formBrand, setFormBrand] = useState('');
  const [formCategory, setFormCategory] = useState(categories[0] || 'Electronics');
  const [formPrice, setFormPrice] = useState('2999');
  const [formOriginalPrice, setFormOriginalPrice] = useState('3999');
  const [formStock, setFormStock] = useState('25');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formVisualKey, setFormVisualKey] = useState<ProductVisualKey>('headphones');
  const [formDesc, setFormDesc] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest<{ configured: boolean; source: 'env' | 'claimed' | 'unclaimed' }>(
      '/api/admin/status'
    ).then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        setAdminConfigured(res.data.configured);
        setAdminSource(res.data.source);
      } else {
        setAdminConfigured(false);
        setAdminSource('unclaimed');
      }
    });
    return () => {
      active = false;
    };
  }, [adminSession]);

  useEffect(() => {
    setLoginError('');
  }, [loginEmail, loginPassword, confirmPassword]);

  const hasValidAdminSession = Boolean(adminSession && getMemoryAdminToken());

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginPassword.trim().length < 8) {
      setLoginError('Choose an admin passcode of at least 8 characters.');
      return;
    }
    if (loginPassword !== confirmPassword) {
      setLoginError('Passcodes do not match.');
      return;
    }

    setIsAuthenticating(true);
    setLoginError('');
    const res = await apiRequest<{ token: string; admin: AdminSessionInfo }>(
      '/api/admin/bootstrap',
      {
        method: 'POST',
        body: {
          name: operatorName.trim() || 'Anu',
          email: loginEmail.trim().toLowerCase() || 'admin@velmora.demo',
          passcode: loginPassword.trim(),
        },
      }
    );
    setIsAuthenticating(false);

    if (!res.ok || !res.data?.token) {
      setLoginError(res.error || 'Could not claim admin console.');
      return;
    }

    setMemoryAdminToken(res.data.token);
    setAdminSessionState(res.data.admin);
    setAdminConfigured(true);
    setAdminSource('claimed');
    setLoginPassword('');
    setConfirmPassword('');
    await refreshAdminDirectory();
    showToast(`Admin console claimed and unlocked for ${res.data.admin.name}`);
  };

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailClean = loginEmail.trim().toLowerCase();
    if (!emailClean || !loginPassword) {
      setLoginError('Please enter your operator email and passcode.');
      return;
    }

    setIsAuthenticating(true);
    setLoginError('');
    const res = await apiRequest<{ token: string; admin: AdminSessionInfo }>('/api/admin/login', {
      method: 'POST',
      body: {
        email: emailClean,
        passcode: loginPassword.trim(),
      },
    });
    setIsAuthenticating(false);

    if (!res.ok || !res.data?.token) {
      setLoginError(res.error || 'Invalid operator passcode.');
      return;
    }

    setMemoryAdminToken(res.data.token);
    setAdminSessionState(res.data.admin);
    setLoginPassword('');
    await refreshAdminDirectory();
    showToast(`Signed in to Velmora Admin Console as ${res.data.admin.name}`);
  };

  const handleAdminSignOut = async () => {
    if (getMemoryAdminToken()) {
      await apiRequest('/api/auth/logout', { method: 'POST', authScope: 'admin' });
    }
    setMemoryAdminToken(null);
    setAdminSessionState(null);
    setLoginPassword('');
    showToast('Signed out & locked Admin Operations Console', 'info');
  };

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((sum, o) => sum + o.totalAmount, 0),
    [orders]
  );

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= 15).length,
    [products]
  );

  const categoryChartData = useMemo(() => {
    const map = new Map<string, number>();
    categories.forEach((c) => map.set(c, 0));
    orders.forEach((ord) => {
      if (ord.status === 'Cancelled') return;
      ord.items.forEach((it) => {
        map.set(it.category, (map.get(it.category) || 0) + it.price * it.quantity);
      });
    });
    const entries = Array.from(map.entries()).map(([cat, rev]) => ({
      category: cat,
      revenue: rev,
      count: products.filter((p) => p.category === cat).length,
    }));
    const maxRev = Math.max(1, ...entries.map((e) => e.revenue));
    return { entries, maxRev };
  }, [categories, orders, products]);

  const filteredInventory = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, invSearch]);

  const openAddModal = () => {
    setEditingId(null);
    setFormName('');
    setFormBrand('');
    setFormCategory(categories[0] || 'Electronics');
    setFormPrice('2499');
    setFormOriginalPrice('3199');
    setFormStock('25');
    setFormImageUrl('');
    setFormVisualKey('headphones');
    setFormDesc('');
    setEditorOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingId(p.id);
    setFormName(p.name);
    setFormBrand(p.brand);
    setFormCategory(p.category);
    setFormPrice(String(p.price));
    setFormOriginalPrice(String(p.originalPrice));
    setFormStock(String(p.stock));
    setFormImageUrl(p.image || '');
    setFormVisualKey(p.visualKey);
    setFormDesc(p.description);
    setEditorOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const rawImg = formImageUrl.trim();
    const cleanImage = sanitizeSafeImageUrl(rawImg);
    if (rawImg && !cleanImage) {
      showToast('Image URL must use https:// or a verified /src/assets/images/ path', 'warning');
      return;
    }

    const priceNum = Math.max(1, Number(formPrice) || 999);
    const origNum = Math.max(priceNum, Number(formOriginalPrice) || priceNum);
    const discountPct =
      origNum > priceNum ? Math.round(((origNum - priceNum) / origNum) * 100) : 0;
    const stockNum = Math.max(0, Number(formStock) || 0);

    if (editingId) {
      updateProduct(editingId, {
        name: formName.trim(),
        brand: formBrand.trim(),
        category: formCategory,
        price: priceNum,
        originalPrice: origNum,
        discount: discountPct,
        stock: stockNum,
        image: cleanImage,
        visualKey: formVisualKey,
        description: formDesc.trim(),
      });
    } else {
      addProduct({
        sku: `VLM-AD-${Math.floor(100 + Math.random() * 899)}`,
        name: formName.trim(),
        brand: formBrand.trim() || 'Velmora Studio',
        category: formCategory,
        description:
          formDesc.trim() || 'Curated marketplace release added from the Admin Console.',
        image: cleanImage,
        visualKey: formVisualKey,
        accentColor: '#7E22CE',
        price: priceNum,
        originalPrice: origNum,
        discount: discountPct,
        stock: stockNum,
        isNewArrival: true,
        specs: [
          { label: 'Edition', value: 'Marketplace Release' },
          { label: 'Warranty', value: '1 Year Standard' },
        ],
      });
    }
    setEditorOpen(false);
  };

  // ==================== ADMIN LOGIN / FIRST-RUN CLAIM GATE ====================
  if (!hasValidAdminSession) {
    const isUnclaimed = adminConfigured === false && adminSource === 'unclaimed';

    return (
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10 sm:py-14 animate-view-enter">
        <div className="mb-6">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-purple-700 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Velmora Storefront</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          {/* Left Trust & Operations Context Panel */}
          <div className="lg:col-span-5 bg-[#0F172A] text-white p-7 sm:p-9 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-purple-700/20 border border-purple-500/30 text-purple-200 text-xs font-medium">
                <ShieldCheck className="w-4 h-4 text-purple-400" />
                <span>Velmora Merchant Operations</span>
              </div>

              <div className="space-y-2.5">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Store Admin Portal
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Server-verified operator access for managing inventory, local seller approvals, customer identity audits, and order fulfillment.
                </p>
              </div>

              <div className="space-y-3.5 pt-2 border-t border-slate-800">
                {[
                  {
                    title: 'Catalog & Stock Control',
                    desc: `Live inventory access across ${products.length} products and ${categories.length} departments.`,
                  },
                  {
                    title: 'Local Seller Governance',
                    desc: `Review and moderate ${sellers.length} verified local storefronts on the marketplace.`,
                  },
                  {
                    title: 'In-Memory Bearer Security',
                    desc: 'Passcodes are hashed on the server with scrypt; tokens remain in memory only and expire automatically.',
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-semibold text-white">{item.title}</div>
                      <div className="text-xs text-slate-400 leading-relaxed">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
              <strong className="text-slate-200">Operator Configuration:</strong> Set{' '}
              <span className="font-mono text-slate-300">ADMIN_PASSCODE</span> in server Secrets, or claim your one-time first-run passcode here.
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
            <div className="max-w-md w-full mx-auto space-y-6">
              {adminConfigured === null ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Checking server admin configuration...
                </div>
              ) : isUnclaimed ? (
                <>
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 mb-1">
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>First-Run Operator Setup</span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      Claim Admin Console Passcode
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      No <span className="font-mono">ADMIN_PASSCODE</span> environment secret was set. Create a strong operator passcode (min. 8 characters) to lock and access this console.
                    </p>
                  </div>

                  {loginError && (
                    <div
                      role="alert"
                      className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <form onSubmit={handleBootstrapAdmin} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Operator Name
                        </label>
                        <input
                          type="text"
                          required
                          value={operatorName}
                          onChange={(e) => setOperatorName(e.target.value)}
                          className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Operator Email
                        </label>
                        <input
                          type="email"
                          required
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Choose Admin Passcode (min. 8 chars)
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          autoComplete="new-password"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="Create a strong passcode"
                          className="w-full h-10 pl-3.5 pr-10 rounded-lg border border-slate-300 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Confirm Passcode
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter passcode"
                        className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isAuthenticating}
                      className="w-full h-11 rounded-lg bg-purple-700 hover:bg-purple-800 disabled:opacity-70 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Lock className="w-4 h-4" />
                      <span>
                        {isAuthenticating ? 'Securing Console...' : 'Set Passcode & Open Console'}
                      </span>
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      Operator Sign In
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      {adminSource === 'env'
                        ? 'Enter your configured server ADMIN_PASSCODE to unlock operator controls.'
                        : 'Enter your claimed administrator passcode to unlock operator controls.'}
                    </p>
                  </div>

                  {loginError && (
                    <div
                      role="alert"
                      className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <form onSubmit={handleAdminSignIn} className="space-y-4">
                    <div>
                      <label
                        htmlFor="admin-email-input"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Operator Email
                      </label>
                      <input
                        id="admin-email-input"
                        type="email"
                        autoComplete="username"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="admin@velmora.demo"
                        className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-purple-700 focus:ring-1 focus:ring-purple-700"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="admin-password-input"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Passcode
                      </label>
                      <div className="relative">
                        <input
                          id="admin-password-input"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="Enter operator passcode"
                          className="w-full h-10 pl-3.5 pr-10 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-purple-700 focus:ring-1 focus:ring-purple-700"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isAuthenticating}
                      className="w-full h-11 rounded-lg bg-purple-700 hover:bg-purple-800 disabled:opacity-70 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Lock className="w-4 h-4" />
                      <span>
                        {isAuthenticating
                          ? 'Verifying Operator Session...'
                          : 'Sign In to Admin Console'}
                      </span>
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 animate-view-enter">
      {/* Verified Session Bar */}
      <div className="mb-6 p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-700">
        <div className="flex items-start sm:items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5 sm:mt-0" />
          <span>
            <strong>Verified Admin Session:</strong> Signed in as{' '}
            <span className="font-semibold text-slate-900">{adminSession?.name}</span> (
            <span className="font-mono text-slate-800">{adminSession?.email}</span> ·{' '}
            {adminSession?.role}). Authenticated via in-memory Bearer token.
          </span>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="px-3 py-1.5 rounded-md bg-white border border-slate-300 text-slate-800 font-semibold whitespace-nowrap hover:bg-slate-100"
          >
            View Live Storefront
          </button>
          <button
            type="button"
            onClick={handleAdminSignOut}
            className="px-3 py-1.5 rounded-md bg-white border border-slate-300 text-rose-700 font-semibold inline-flex items-center gap-1.5 whitespace-nowrap hover:bg-rose-50 hover:border-rose-200"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock &amp; Sign Out</span>
          </button>
        </div>
      </div>

      {/* Console Header & Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Admin Operations Console
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Inventory control, local seller governance, order fulfillment, and analytics · Started{' '}
            <span className="font-mono">{adminSession?.signedInAt}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
                { id: 'inventory', label: `Inventory (${products.length})`, icon: <Package className="w-3.5 h-3.5" /> },
                { id: 'orders', label: `Orders (${orders.length})`, icon: <ShoppingCart className="w-3.5 h-3.5" /> },
                { id: 'customers', label: `Trust & Sellers (${customers.length})`, icon: <Users className="w-3.5 h-3.5" /> },
                { id: 'categories', label: 'Categories', icon: <FolderKanban className="w-3.5 h-3.5" /> },
              ] as { id: AdminTab; label: string; icon: React.ReactNode }[]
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

          <button
            type="button"
            onClick={openAddModal}
            className="h-9 px-3.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* ==================== OVERVIEW TAB ==================== */}
      {tab === 'overview' && (
        <div className="pt-8 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Active Catalog Products',
                value: String(products.length),
                sub: `Across ${categories.length} departments`,
                icon: <Package className="w-4 h-4 text-purple-700" />,
              },
              {
                label: 'Total Marketplace Orders',
                value: String(orders.length),
                sub: `${orders.filter((o) => o.status === 'Delivered').length} delivered`,
                icon: <ShoppingCart className="w-4 h-4 text-purple-700" />,
              },
              {
                label: 'Total Order Revenue',
                value: formatINR(totalRevenue),
                sub: 'Excludes cancelled orders',
                icon: <IndianRupee className="w-4 h-4 text-emerald-700" />,
              },
              {
                label: 'Low Stock Alerts',
                value: String(lowStockCount),
                sub: 'Items with ≤ 15 units',
                icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="p-5 rounded-xl border border-slate-200 bg-white space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>{kpi.label}</span>
                  {kpi.icon}
                </div>
                <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {kpi.value}
                </div>
                <div className="text-xs text-slate-500">{kpi.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 p-6 rounded-xl border border-slate-200 bg-white space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-purple-700" />
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Revenue by Category
                  </h2>
                </div>
                <span className="font-mono text-xs text-slate-400">INR</span>
              </div>

              <div className="space-y-3 pt-2">
                {categoryChartData.entries.map((row) => {
                  const pct = Math.max(
                    row.revenue > 0 ? 8 : 2,
                    Math.round((row.revenue / categoryChartData.maxRev) * 100)
                  );
                  return (
                    <div key={row.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">
                          {row.category}{' '}
                          <span className="text-slate-400">({row.count} SKUs)</span>
                        </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatINR(row.revenue)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-purple-700 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6 p-6 rounded-xl border border-slate-200 bg-white space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Recent Orders &amp; Customers
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="text-xs font-semibold text-purple-700 hover:underline"
                >
                  Manage all orders
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">Order ID</th>
                      <th className="py-2 pr-3 font-semibold">Customer</th>
                      <th className="py-2 pr-3 font-semibold">Status</th>
                      <th className="py-2 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.slice(0, 6).map((ord) => (
                      <tr key={ord.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                          {ord.id}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-700">
                          <div>{ord.customerName}</div>
                          <div className="text-[11px] text-slate-400">{ord.shippingAddress.city}</div>
                        </td>
                        <td className="py-2.5 pr-3 font-medium text-slate-800">{ord.status}</td>
                        <td className="py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {formatINR(ord.totalAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== INVENTORY TAB ==================== */}
      {tab === 'inventory' && (
        <div className="pt-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                placeholder="Search SKU, product name, brand..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-purple-700"
              />
            </div>

            <button
              type="button"
              onClick={resetCatalogToDefaults}
              className="h-9 px-3.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 self-start"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Default Catalog</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
            <table className="w-full text-left border-collapse text-sm min-w-[820px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 font-semibold">Product</th>
                  <th className="py-3 px-3 font-semibold">Category</th>
                  <th className="py-3 px-3 font-semibold text-right">Price</th>
                  <th className="py-3 px-3 font-semibold text-right">Discount</th>
                  <th className="py-3 px-3 font-semibold text-right">Stock</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInventory.map((p) => (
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
                          <div className="text-xs text-slate-500 font-mono">
                            {p.sku} · {p.brand}
                            {p.sellerName ? ` · Local: ${p.sellerName}` : ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700">{p.category}</td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatINR(p.price)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs text-emerald-700 tabular-nums">
                      {p.discount}%
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateProduct(p.id, { stock: Math.max(0, p.stock - 5) })}
                          className="w-6 h-6 rounded border border-slate-200 text-xs hover:bg-slate-100"
                          title="Decrease stock by 5"
                        >
                          -
                        </button>
                        <span
                          className={`font-mono text-xs font-bold w-8 text-center tabular-nums ${
                            p.stock === 0
                              ? 'text-rose-600'
                              : p.stock <= 15
                              ? 'text-amber-700'
                              : 'text-slate-900'
                          }`}
                        >
                          {p.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateProduct(p.id, { stock: p.stock + 5 })}
                          className="w-6 h-6 rounded border border-slate-200 text-xs hover:bg-slate-100"
                          title="Increase stock by 5"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          aria-label={`Edit ${p.name}`}
                          className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProduct(p.id)}
                          aria-label={`Delete ${p.name}`}
                          className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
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
        </div>
      )}

      {/* ==================== ORDERS TAB ==================== */}
      {tab === 'orders' && (
        <div className="pt-6 space-y-4">
          <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
            <table className="w-full text-left border-collapse text-sm min-w-[780px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 font-semibold">Order ID &amp; Date</th>
                  <th className="py-3 px-3 font-semibold">Customer</th>
                  <th className="py-3 px-3 font-semibold">Items</th>
                  <th className="py-3 px-3 font-semibold text-right">Total</th>
                  <th className="py-3 px-4 font-semibold text-right">Fulfillment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-slate-900">{ord.id}</div>
                      <div className="text-xs text-slate-500 font-mono">
                        {ord.date} · {ord.paymentMethod}
                      </div>
                      {ord.trackingNumber && (
                        <button
                          type="button"
                          onClick={() => openOrderTracking(ord.id)}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-mono text-purple-700 hover:underline"
                        >
                          <Truck className="w-3 h-3" />
                          <span>{ord.trackingNumber}</span>
                        </button>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-medium text-slate-900 inline-flex items-center gap-1">
                        <span>{ord.customerName}</span>
                        {ord.customerVerified !== false && (
                          <BadgeCheck
                            className="w-3.5 h-3.5 text-emerald-600"
                            aria-label="Verified Customer"
                          />
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        {ord.shippingAddress.city} ({ord.shippingAddress.pinCode})
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-slate-700">
                      {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {formatINR(ord.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <select
                          value={ord.status}
                          aria-label={`Update status for order ${ord.id}`}
                          onChange={(e) =>
                            updateOrderStatus(ord.id, e.target.value as OrderStatus)
                          }
                          className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-purple-700"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => openOrderTracking(ord.id)}
                          className="h-8 px-2.5 rounded-lg border border-slate-200 hover:border-purple-400 text-xs font-semibold text-purple-700 whitespace-nowrap"
                        >
                          Track
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== CUSTOMERS & LOCAL SELLERS TAB ==================== */}
      {tab === 'customers' && (
        <div className="pt-6 space-y-8">
          {/* Verified Local Sellers Moderation Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-purple-700" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Local Sellers Directory ({sellers.length})
                </h2>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
              <table className="w-full text-left border-collapse text-sm min-w-[760px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 font-semibold">Shop &amp; Owner</th>
                    <th className="py-3 px-3 font-semibold">Location &amp; Category</th>
                    <th className="py-3 px-3 font-semibold">License Verification</th>
                    <th className="py-3 px-4 font-semibold text-right">Status &amp; Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sellers.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          <span>{s.shopName}</span>
                          {s.status === 'Verified' && (
                            <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          Owner: {s.ownerName} · {s.verificationBadgeId}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-700">
                        <div>
                          {s.city}, {s.state} ({s.pinCode})
                        </div>
                        <div className="text-slate-500">{s.category}</div>
                      </td>
                      <td className="py-3.5 px-3 text-xs">
                        <div className="font-medium text-slate-800">{s.licenseType}</div>
                        <div className="font-mono text-slate-500">{s.licenseCode}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2.5">
                          <span
                            className={`text-xs font-semibold ${
                              s.status === 'Verified' ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {s.status}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              toggleSellerStatus(
                                s.id,
                                s.status === 'Verified' ? 'Suspended' : 'Verified'
                              )
                            }
                            className="px-3 py-1 rounded-md border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-700"
                          >
                            {s.status === 'Verified' ? 'Suspend' : 'Reinstate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Customer Trust Audit */}
          <div className="space-y-4">
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {customers.filter((c) => c.verified).length} of {customers.length} Customers Verified
                  </span>
                </div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Customer Identity &amp; Trust Audit
                </h2>
                <p className="text-xs text-slate-500">
                  All registered shoppers are verified via Google Auth, email, and mobile delivery OTP before priority dispatch.
                </p>
              </div>
              <button
                type="button"
                onClick={verifyAllCustomers}
                className="px-4 py-2 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
              >
                <BadgeCheck className="w-4 h-4" />
                <span>Verify All Customers</span>
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
              <table className="w-full text-left border-collapse text-sm min-w-[820px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 font-semibold">Customer</th>
                    <th className="py-3 px-3 font-semibold">Auth &amp; KYC ID</th>
                    <th className="py-3 px-3 font-semibold">Checks</th>
                    <th className="py-3 px-3 font-semibold text-right">Orders &amp; Spend</th>
                    <th className="py-3 px-4 font-semibold text-right">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((cust) => (
                    <tr key={cust.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          <span>{cust.name}</span>
                          {cust.verified && (
                            <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          {cust.email} · {cust.city}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs">
                        <div className="font-medium text-slate-800">
                          {cust.authProvider === 'google'
                            ? 'Google Sign-In'
                            : cust.authProvider === 'email'
                            ? 'Email & OTP'
                            : 'Verified Account'}
                        </div>
                        <div className="font-mono text-slate-500">{cust.verificationBadgeId}</div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-600 space-y-0.5">
                        <div>Email: {cust.emailVerified ? 'Verified' : 'Pending'}</div>
                        <div>Mobile: {cust.phoneVerified ? 'Verified' : 'Pending'}</div>
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <div className="font-mono font-bold text-slate-900 tabular-nums">
                          {formatINR(cust.totalSpent)}
                        </div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          {cust.ordersCount} orders
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {cust.verified ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Verified
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => verifyCustomerById(cust.id)}
                            className="px-3 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold"
                          >
                            Verify Now
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== CATEGORIES TAB ==================== */}
      {tab === 'categories' && (
        <div className="pt-6 space-y-6 max-w-3xl">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addCategory(newCategoryName);
              setNewCategoryName('');
            }}
            className="flex gap-2.5"
          >
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New category name (e.g. Stationery)"
              className="flex-1 h-10 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-purple-700"
            />
            <button
              type="submit"
              className="px-5 h-10 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold whitespace-nowrap"
            >
              Add Category
            </button>
          </form>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
            {categories.map((cat) => {
              const count = products.filter((p) => p.category === cat).length;
              return (
                <div key={cat} className="px-5 py-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{cat}</div>
                    <div className="text-xs text-slate-500 tabular-nums">{count} products assigned</div>
                  </div>
                  <button
                    type="button"
                    disabled={count > 0}
                    onClick={() => deleteCategory(cat)}
                    title={count > 0 ? 'Reassign products before deleting category' : 'Delete category'}
                    className="text-xs font-semibold text-slate-500 hover:text-rose-600 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {count > 0 ? 'In Use' : 'Delete'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== ADD / EDIT PRODUCT MODAL ==================== */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close product modal"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Studio Monitor Speaker Pair"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brand</label>
                  <input
                    type="text"
                    required
                    value={formBrand}
                    onChange={(e) => setFormBrand(e.target.value)}
                    placeholder="e.g. Sony"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sale Price (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Original MRP (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formOriginalPrice}
                    onChange={(e) => setFormOriginalPrice(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Stock</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Product Image URL (Optional)
                  </label>
                  <input
                    type="text"
                    value={formImageUrl}
                    onChange={(e) => setFormImageUrl(e.target.value)}
                    placeholder="https://..., /uploads/..., or /src/assets/images/..."
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Studio Fallback Key
                  </label>
                  <select
                    value={formVisualKey}
                    onChange={(e) => setFormVisualKey(e.target.value as ProductVisualKey)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    {VISUAL_KEYS.map((vk) => (
                      <option key={vk} value={vk}>
                        {vk}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Key highlights, materials, and specifications..."
                  className="w-full p-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold"
                >
                  {editingId ? 'Save Changes' : 'Publish to Storefront'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
