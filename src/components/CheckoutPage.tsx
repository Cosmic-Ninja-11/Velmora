import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  CreditCard,
  Lock,
  PackageCheck,
  ShieldAlert,
  Smartphone,
  Truck,
} from 'lucide-react';
import { DEMO_COUPONS, formatINR } from '../data/products';
import { useStore } from '../context/StoreContext';
import { PaymentMethod } from '../types/marketplace';
import { ProductVisual } from './ProductVisual';
import { GoogleLogoSvg } from './GoogleAuthModal';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    buyNowItem,
    products,
    userProfile,
    setIsAuthModalOpen,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    placeDemoOrder,
    navigateTo,
    showToast,
  } = useStore();

  const activeItems = buyNowItem ? [buyNowItem] : cart;
  const defaultAddr =
    userProfile.addresses.find((a) => a.isDefault) || userProfile.addresses[0];

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [customerName, setCustomerName] = useState(userProfile.name);
  const [customerEmail, setCustomerEmail] = useState(userProfile.email);
  const [customerPhone, setCustomerPhone] = useState(userProfile.phone);

  useEffect(() => {
    setCustomerName(userProfile.name);
    setCustomerEmail(userProfile.email);
    setCustomerPhone(userProfile.phone);
  }, [userProfile.email, userProfile.name, userProfile.phone]);

  const [street, setStreet] = useState(defaultAddr?.street || '');
  const [city, setCity] = useState(defaultAddr?.city || '');
  const [stateName, setStateName] = useState(defaultAddr?.state || '');
  const [pinCode, setPinCode] = useState(defaultAddr?.pinCode || '560038');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiHandle, setUpiHandle] = useState('anu@upi');
  const [couponCodeInput, setCouponCodeInput] = useState('');

  const summary = useMemo(() => {
    let mrpTotal = 0;
    let subtotal = 0;
    for (const item of activeItems) {
      const p = products.find((prod) => prod.id === item.productId);
      if (!p) continue;
      mrpTotal += p.originalPrice * item.quantity;
      subtotal += p.price * item.quantity;
    }
    const productSavings = Math.max(0, mrpTotal - subtotal);
    let shippingFee = subtotal >= 1499 || subtotal === 0 ? 0 : 99;
    let couponDiscount = 0;
    if (appliedCoupon && subtotal > 0) {
      const c = DEMO_COUPONS.find((x) => x.code === appliedCoupon);
      if (c && subtotal >= c.minOrder) {
        if (c.type === 'percent') {
          const raw = Math.round((subtotal * c.value) / 100);
          couponDiscount = c.maxDiscount ? Math.min(raw, c.maxDiscount) : raw;
        } else if (c.type === 'flat') {
          couponDiscount = c.value;
        } else if (c.type === 'shipping') {
          shippingFee = 0;
        }
      }
    }
    const totalAmount = Math.max(0, subtotal - couponDiscount + shippingFee);
    return { mrpTotal, subtotal, productSavings, shippingFee, couponDiscount, totalAmount };
  }, [activeItems, appliedCoupon, products]);

  if (activeItems.length === 0) {
    return (
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">No items in checkout</h1>
        <p className="text-sm text-slate-600">Add products to your cart before proceeding to checkout.</p>
        <button
          type="button"
          onClick={() => navigateTo('catalog')}
          className="px-5 py-2.5 rounded-lg bg-purple-700 text-white text-sm font-semibold"
        >
          Browse Catalog
        </button>
      </div>
    );
  }

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerEmail.includes('@') || customerPhone.trim().length < 8) {
      showToast('Please enter valid customer contact details', 'warning');
      return;
    }
    setStep(2);
  };

  const handleStep2Next = (e: React.FormEvent) => {
    e.preventDefault();
    if (!street.trim() || !city.trim() || !stateName.trim() || !/^[1-9][0-9]{5}$/.test(pinCode.trim())) {
      showToast('Please complete all delivery address fields with a valid 6-digit PIN', 'warning');
      return;
    }
    setStep(3);
  };

  const handleConfirmOrder = () => {
    placeDemoOrder({
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      customerPhone: customerPhone.trim(),
      shippingAddress: {
        street: street.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pinCode: pinCode.trim(),
      },
      paymentMethod,
    });
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 animate-view-enter">
      {/* Demo Environment Notice */}
      <div className="mb-6 p-3.5 rounded-xl bg-slate-100 border border-slate-200 flex items-center gap-3 text-xs text-slate-700">
        <ShieldAlert className="w-4 h-4 text-purple-700 shrink-0" />
        <span>
          <strong>Demonstration Checkout:</strong> This simulated flow stores demo orders locally in your browser. Do not enter real bank card numbers or sensitive credentials.
        </span>
      </div>

      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Checkout
        </h1>
        <button
          type="button"
          onClick={() => navigateTo('cart')}
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Cart</span>
        </button>
      </div>

      {/* Stepper Indicator */}
      <div className="grid grid-cols-3 gap-2 mb-8">
        {[
          { num: 1, title: '1. Customer Details' },
          { num: 2, title: '2. Delivery Address' },
          { num: 3, title: '3. Payment & Confirm' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            disabled={s.num > step}
            onClick={() => s.num < step && setStep(s.num as 1 | 2 | 3)}
            className={`py-2.5 px-3 rounded-lg border text-xs font-semibold text-left transition-colors ${
              step === s.num
                ? 'border-purple-700 bg-purple-50 text-purple-800'
                : step > s.num
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-400'
            }`}
          >
            {s.title}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Steps */}
        <div className="lg:col-span-8 space-y-6">
          {step === 1 && (
            <form
              onSubmit={handleStep1Next}
              className="p-6 rounded-xl border border-slate-200 bg-white space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Customer Information
                  </h2>
                  {userProfile.verified && userProfile.isSignedIn ? (
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 mt-0.5">
                      <BadgeCheck className="w-4 h-4" />
                      <span>
                        Verified Google Account · {userProfile.verificationBadgeId}
                      </span>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 mt-0.5">
                      Verify instantly with Google Sign-In for express delivery protection
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <GoogleLogoSvg className="w-3.5 h-3.5" />
                  <span>
                    {userProfile.isSignedIn ? 'Switch Google Account' : 'Verify with Google'}
                  </span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-purple-700"
                  />
                </div>
                <div>
                  <label htmlFor="chk-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mobile Number
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-purple-700"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="chk-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address (for Demo Receipt)
                </label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-purple-700"
                />
              </div>
              <div className="pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold"
                >
                  Continue to Delivery Address
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form
              onSubmit={handleStep2Next}
              className="p-6 rounded-xl border border-slate-200 bg-white space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Delivery Address
                </h2>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-purple-700 hover:underline"
                >
                  Edit Customer Info
                </button>
              </div>

              {userProfile.addresses.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-500">Saved Demo Addresses</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {userProfile.addresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setStreet(addr.street);
                          setCity(addr.city);
                          setStateName(addr.state);
                          setPinCode(addr.pinCode);
                        }}
                        className={`p-3 rounded-lg border text-left text-xs transition-colors ${
                          street === addr.street && pinCode === addr.pinCode
                            ? 'border-purple-700 bg-purple-50/70'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="font-semibold text-slate-900">{addr.label}</div>
                        <div className="text-slate-600 mt-0.5 line-clamp-1">{addr.street}</div>
                        <div className="text-slate-500 font-mono mt-0.5">
                          {addr.city}, {addr.state} - {addr.pinCode}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="chk-street" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Street Address / Apartment
                </label>
                <input
                  id="chk-street"
                  type="text"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-purple-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="chk-city" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    City
                  </label>
                  <input
                    id="chk-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-purple-700"
                  />
                </div>
                <div>
                  <label htmlFor="chk-state" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    State
                  </label>
                  <input
                    id="chk-state"
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-purple-700"
                  />
                </div>
                <div>
                  <label htmlFor="chk-pin" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    PIN Code
                  </label>
                  <input
                    id="chk-pin"
                    type="text"
                    maxLength={6}
                    required
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:border-purple-700"
                  />
                </div>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold"
                >
                  Continue to Payment
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className="p-6 rounded-xl border border-slate-200 bg-white space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Demo Payment Selection
                </h2>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-semibold text-purple-700 hover:underline"
                >
                  Edit Address
                </button>
              </div>

              <div className="space-y-3">
                {(
                  [
                    {
                      id: 'UPI' as PaymentMethod,
                      title: 'UPI Instant Transfer (Simulated)',
                      desc: 'Simulated instant approval using a demo UPI handle',
                      icon: <Smartphone className="w-5 h-5 text-purple-700" />,
                    },
                    {
                      id: 'Card' as PaymentMethod,
                      title: 'Debit / Credit Card (Simulated)',
                      desc: 'Demo sandbox authorization — no real card digits collected',
                      icon: <CreditCard className="w-5 h-5 text-purple-700" />,
                    },
                    {
                      id: 'COD' as PaymentMethod,
                      title: 'Cash on Delivery (COD)',
                      desc: `Pay ${formatINR(summary.totalAmount)} upon doorstep delivery`,
                      icon: <Truck className="w-5 h-5 text-purple-700" />,
                    },
                  ]
                ).map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors ${
                      paymentMethod === opt.id
                        ? 'border-purple-700 bg-purple-50/50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment-method"
                      checked={paymentMethod === opt.id}
                      onChange={() => setPaymentMethod(opt.id)}
                      className="mt-1 accent-purple-700"
                    />
                    <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                      {opt.icon}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{opt.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{opt.desc}</div>
                    </div>
                  </label>
                ))}
              </div>

              {paymentMethod === 'UPI' && (
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <label htmlFor="demo-upi" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Demo UPI Handle (Simulation Only)
                  </label>
                  <input
                    id="demo-upi"
                    type="text"
                    value={upiHandle}
                    onChange={(e) => setUpiHandle(e.target.value)}
                    className="w-full sm:w-72 h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono text-xs"
                  />
                </div>
              )}

              {paymentMethod === 'Card' && (
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2.5">
                  <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>
                    Demo sandbox card profile selected (Visa Demo •••• 4242). No real card inputs are requested or stored.
                  </span>
                </div>
              )}

              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleConfirmOrder}
                  className="px-7 py-3 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold inline-flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm Demo Order ({formatINR(summary.totalAmount)})</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Order Summary Sidebar */}
        <aside className="lg:col-span-4 p-6 rounded-xl border border-slate-200 bg-white space-y-5">
          <h2 className="font-display text-lg font-bold text-slate-900 pb-3 border-b border-slate-100">
            Order Items ({activeItems.reduce((s, i) => s + i.quantity, 0)})
          </h2>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {activeItems.map((item) => {
              const p = products.find((prod) => prod.id === item.productId);
              if (!p) return null;
              return (
                <div key={item.productId} className="flex items-center gap-3">
                  <div className="w-12 h-10 rounded overflow-hidden border border-slate-200 shrink-0">
                    <ProductVisual
                      image={p.image}
                      visualKey={p.visualKey}
                      name={p.name}
                      accentColor={p.accentColor}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">{p.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Qty {item.quantity} × {formatINR(p.price)}
                    </div>
                  </div>
                  <div className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                    {formatINR(p.price * item.quantity)}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={couponCodeInput}
                onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                placeholder="Coupon (VELMORA15)"
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 font-mono text-xs uppercase"
              />
              <button
                type="button"
                onClick={() => {
                  const res = applyCoupon(couponCodeInput);
                  if (!res.ok) showToast(res.message, 'warning');
                  else setCouponCodeInput('');
                }}
                className="px-3 h-9 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Apply
              </button>
            </div>
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-emerald-700 font-medium">
                <span>Coupon {appliedCoupon} active</span>
                <button type="button" onClick={removeCoupon} className="underline">
                  Remove
                </button>
              </div>
            )}
          </div>

          <dl className="space-y-2 text-sm pt-3 border-t border-slate-100">
            <div className="flex justify-between text-slate-600">
              <dt>Subtotal</dt>
              <dd className="font-mono tabular-nums">{formatINR(summary.subtotal)}</dd>
            </div>
            {summary.couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Coupon Savings</dt>
                <dd className="font-mono tabular-nums">-{formatINR(summary.couponDiscount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <dt>Shipping</dt>
              <dd className="font-mono tabular-nums">
                {summary.shippingFee === 0 ? 'Free' : formatINR(summary.shippingFee)}
              </dd>
            </div>
            <div className="flex justify-between pt-3 border-t border-slate-200 text-base font-bold text-slate-900">
              <dt>Payable Total</dt>
              <dd className="font-mono tabular-nums">{formatINR(summary.totalAmount)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
};

/* ==================== ORDER SUCCESS PAGE ==================== */
export const OrderSuccessPage: React.FC = () => {
  const { orders, lastOrderId, openOrderTracking, navigateTo } = useStore();
  const order = orders.find((o) => o.id === lastOrderId) || orders[0];

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="px-5 py-2.5 rounded-lg bg-purple-700 text-white text-sm font-semibold"
        >
          Return Home
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 animate-view-enter">
      <div className="p-8 rounded-2xl border border-slate-200 bg-white space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <PackageCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="font-mono text-xs text-emerald-700 font-semibold">
              VERIFIED ORDER CONFIRMED · {order.id}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Thank you, {order.customerName}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Your order is queued for dispatch. Estimated delivery by{' '}
              <strong className="text-slate-900">{order.estimatedDelivery}</strong>.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div>
            <div className="text-slate-500">Order Reference</div>
            <div className="font-mono font-bold text-slate-900 mt-0.5">{order.id}</div>
          </div>
          <div>
            <div className="text-slate-500">Tracking Number</div>
            <div className="font-mono font-bold text-purple-700 mt-0.5">
              {order.trackingNumber || `TRK-${order.id}`}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Handover PIN</div>
            <div className="font-mono font-bold text-slate-900 mt-0.5">
              {order.deliveryPinOtp || '4829'}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Delivering To</div>
            <div className="font-semibold text-slate-900 mt-0.5">
              {order.shippingAddress.city}, {order.shippingAddress.pinCode}
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100 border-t border-b border-slate-200">
          {order.items.map((item) => (
            <div key={item.productId} className="py-3.5 flex items-center gap-4">
              <div className="w-14 h-12 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                <ProductVisual
                  image={item.image}
                  visualKey={item.visualKey}
                  name={item.name}
                  accentColor={item.accentColor}
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-slate-900 truncate">{item.name}</div>
                <div className="text-xs text-slate-500 font-mono">
                  Qty {item.quantity} × {formatINR(item.price)}
                </div>
              </div>
              <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                {formatINR(item.price * item.quantity)}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between text-base font-bold text-slate-900">
          <span>Order Total</span>
          <span className="font-mono tabular-nums">{formatINR(order.totalAmount)}</span>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => openOrderTracking(order.id)}
            className="px-5 py-2.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Truck className="w-4 h-4" />
            <span>Track Order Live</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo('account')}
            className="px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
          >
            View Order History
          </button>
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
};
