import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Box,
  CheckCircle2,
  Copy,
  Headset,
  MapPin,
  PackageCheck,
  RefreshCw,
  Search,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { formatINR } from '../data/products';
import { useStore } from '../context/StoreContext';
import { DemoOrder, OrderStatus, TrackingEvent } from '../types/marketplace';
import { ProductVisual } from './ProductVisual';

const TRACKING_PIPELINE: OrderStatus[] = [
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

function buildTrackingEvents(order: DemoOrder): TrackingEvent[] {
  if (order.status === 'Cancelled') {
    return [
      {
        status: 'Confirmed',
        title: 'Order Placed & Verified',
        location: 'Velmora Online Checkout',
        timestamp: `${order.date} · 10:15 AM`,
        detail: 'Customer identity and order items verified.',
        completed: true,
      },
      {
        status: 'Cancelled',
        title: 'Order Cancelled',
        location: 'Velmora Resolution Desk',
        timestamp: `${order.date} · 02:40 PM`,
        detail: 'Order cancelled prior to final dispatch; full demo refund processed.',
        completed: true,
      },
    ];
  }

  const activeIdx = Math.max(0, TRACKING_PIPELINE.indexOf(order.status));
  const city = order.shippingAddress.city;
  const pin = order.shippingAddress.pinCode;

  const baseEvents: Omit<TrackingEvent, 'completed'>[] = [
    {
      status: 'Confirmed',
      title: 'Order Verified & Confirmed',
      location: 'Velmora Checkout Desk',
      timestamp: `${order.date} · 10:18 AM`,
      detail: `Payment via ${order.paymentMethod} verified for ${order.customerName}.`,
    },
    {
      status: 'Packed',
      title: 'Quality Inspected & Sealed',
      location: 'Bhiwandi Fulfillment Center, MH',
      timestamp: `${order.date} · 04:45 PM`,
      detail: `Tamper-evident packaging sealed (${order.items.length} item${
        order.items.length > 1 ? 's' : ''
      }) and assigned tracking ID ${order.trackingNumber || 'VLM-TRK-882100'}.`,
    },
    {
      status: 'Shipped',
      title: 'Dispatched via Express Corridor',
      location: `${city} Regional Sort Facility`,
      timestamp: 'Next Day · 07:30 AM',
      detail: `Arrived at regional hub via ${order.courierName || 'Velmora Express Air'}.`,
    },
    {
      status: 'Out for Delivery',
      title: 'Out for Doorstep Delivery',
      location: `${city} Delivery Hub (${pin})`,
      timestamp: 'Today · 08:45 AM',
      detail: `Assigned to verified delivery partner. Share Delivery PIN ${
        order.deliveryPinOtp || '4829'
      } upon arrival.`,
    },
    {
      status: 'Delivered',
      title: 'Delivered & Signed',
      location: `${order.shippingAddress.street}, ${city}`,
      timestamp: `${order.estimatedDelivery} · 01:20 PM`,
      detail: 'Package handed over safely and verified with customer delivery PIN.',
    },
  ];

  return baseEvents.map((ev, index) => ({
    ...ev,
    completed: index <= activeIdx,
  }));
}

export const OrderTrackingPage: React.FC = () => {
  const {
    orders,
    trackedOrderId,
    setTrackedOrderId,
    updateOrderStatus,
    navigateTo,
    showToast,
  } = useStore();

  const [lookupInput, setLookupInput] = useState('');
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportNote, setSupportNote] = useState('');
  const [supportSent, setSupportSent] = useState(false);

  const selectedOrder = useMemo(() => {
    if (trackedOrderId) {
      const found = orders.find(
        (o) =>
          o.id.toLowerCase() === trackedOrderId.toLowerCase() ||
          o.trackingNumber?.toLowerCase() === trackedOrderId.toLowerCase()
      );
      if (found) return found;
    }
    return orders[0] || null;
  }, [orders, trackedOrderId]);

  useEffect(() => {
    if (selectedOrder) {
      setLookupInput(selectedOrder.id);
    }
  }, [selectedOrder]);

  const events = useMemo(
    () => (selectedOrder ? buildTrackingEvents(selectedOrder) : []),
    [selectedOrder]
  );

  const activeStageIndex = useMemo(() => {
    if (!selectedOrder) return 0;
    if (selectedOrder.status === 'Cancelled') return -1;
    return Math.max(0, TRACKING_PIPELINE.indexOf(selectedOrder.status));
  }, [selectedOrder]);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = lookupInput.trim().toLowerCase();
    if (!q) return;
    const match = orders.find(
      (o) =>
        o.id.toLowerCase() === q ||
        (o.trackingNumber && o.trackingNumber.toLowerCase() === q)
    );
    if (!match) {
      showToast('No matching Order ID or Tracking ID found in local history', 'warning');
      return;
    }
    setTrackedOrderId(match.id);
    setSupportOpen(false);
    setSupportSent(false);
  };

  const handleAdvanceMilestone = () => {
    if (!selectedOrder || selectedOrder.status === 'Cancelled') return;
    const idx = TRACKING_PIPELINE.indexOf(selectedOrder.status);
    if (idx === -1 || idx >= TRACKING_PIPELINE.length - 1) return;
    const nextStatus = TRACKING_PIPELINE[idx + 1];
    updateOrderStatus(selectedOrder.id, nextStatus);
  };

  const handleCopyTracking = () => {
    if (!selectedOrder) return;
    const trk = selectedOrder.trackingNumber || selectedOrder.id;
    navigator.clipboard?.writeText(trk).catch(() => {});
    showToast(`Copied tracking code ${trk}`);
  };

  const handleSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportNote.trim()) return;
    setSupportSent(true);
    setSupportNote('');
    showToast('Priority delivery support ticket logged for your order');
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 animate-view-enter">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-purple-700 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Storefront</span>
        </button>

        <div className="inline-flex items-center gap-2 text-xs text-slate-600">
          <ShieldCheck className="w-4 h-4 text-emerald-700" />
          <span>Tamper-Evident Dispatch · PIN-Protected Doorstep Handover</span>
        </div>
      </div>

      {/* Header + Lookup Search */}
      <div className="p-6 sm:p-8 rounded-2xl border border-slate-200 bg-slate-50 mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-purple-700">
              Live Shipment Intelligence
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Track Your Velmora Order
            </h1>
            <p className="text-sm text-slate-600">
              Enter your Order ID (e.g. <span className="font-mono">VLM-2026-8792</span>) or courier Tracking Number to view live hub scans and delivery PIN.
            </p>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <form onSubmit={handleLookupSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value.toUpperCase())}
                  placeholder="Order ID or Tracking ID (e.g. VLM-2026-8792)"
                  className="w-full h-11 pl-10 pr-4 rounded-lg border border-slate-300 bg-white font-mono text-sm text-slate-900 focus:outline-none focus:border-purple-700"
                />
              </div>
              <button
                type="submit"
                className="px-5 h-11 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold whitespace-nowrap transition-colors"
              >
                Track
              </button>
            </form>

            {orders.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500">Your orders:</span>
                {orders.slice(0, 4).map((ord) => (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => {
                      setTrackedOrderId(ord.id);
                      setSupportOpen(false);
                      setSupportSent(false);
                    }}
                    className={`px-2.5 py-1 rounded-md border font-mono transition-colors ${
                      selectedOrder?.id === ord.id
                        ? 'border-purple-700 bg-purple-700 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-purple-400'
                    }`}
                  >
                    {ord.id}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {!selectedOrder ? (
        <div className="p-12 rounded-2xl border border-slate-200 bg-white text-center space-y-4">
          <p className="text-sm text-slate-600">No orders available to track yet.</p>
          <button
            type="button"
            onClick={() => navigateTo('catalog')}
            className="px-5 py-2.5 rounded-lg bg-purple-700 text-white text-sm font-semibold"
          >
            Browse Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Tracking Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* Shipment Header Card */}
            <div className="p-6 rounded-2xl border border-slate-200 bg-white space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {selectedOrder.id}
                    </span>
                    {selectedOrder.customerVerified !== false && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <BadgeCheck className="w-4 h-4" />
                        Verified Customer
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                    <span>Courier: {selectedOrder.courierName || 'Velmora Express Air'}</span>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={handleCopyTracking}
                      className="inline-flex items-center gap-1 font-mono text-purple-700 hover:underline"
                    >
                      <span>{selectedOrder.trackingNumber || `TRK-${selectedOrder.id}`}</span>
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="sm:text-right">
                  <div className="text-xs text-slate-500">
                    {selectedOrder.status === 'Delivered'
                      ? 'Delivered On'
                      : selectedOrder.status === 'Cancelled'
                      ? 'Order Status'
                      : 'Estimated Delivery'}
                  </div>
                  <div className="font-display text-lg font-bold text-slate-900">
                    {selectedOrder.status === 'Cancelled'
                      ? 'Cancelled'
                      : selectedOrder.estimatedDelivery}
                  </div>
                </div>
              </div>

              {/* 5-Step Progress Pipeline */}
              {selectedOrder.status === 'Cancelled' ? (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-sm text-rose-900">
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  <div>
                    <div className="font-semibold">This order was cancelled</div>
                    <div className="text-xs text-rose-700">
                      If any payment was captured in demo mode, the refund status is complete.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-5 gap-2">
                    {TRACKING_PIPELINE.map((stage, idx) => {
                      const isDone = idx <= activeStageIndex;
                      const isCurrent = idx === activeStageIndex;
                      return (
                        <div key={stage} className="space-y-2">
                          <div className="flex items-center">
                            <div
                              className={`h-2 w-full rounded-full transition-colors ${
                                isDone ? 'bg-purple-700' : 'bg-slate-200'
                              }`}
                            />
                          </div>
                          <div className="flex items-center gap-1.5">
                            {isDone ? (
                              <CheckCircle2
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isCurrent ? 'text-purple-700' : 'text-emerald-600'
                                }`}
                              />
                            ) : (
                              <span className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0" />
                            )}
                            <span
                              className={`text-[11px] sm:text-xs font-semibold truncate ${
                                isCurrent
                                  ? 'text-purple-700'
                                  : isDone
                                  ? 'text-slate-900'
                                  : 'text-slate-400'
                              }`}
                            >
                              {stage}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Active Hub + Handover PIN + Interactive Milestone Advance */}
                  <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-white border border-purple-200 text-purple-700 flex items-center justify-center shrink-0">
                        <Truck className="w-4 h-4" />
                      </div>
                      <div className="text-xs space-y-0.5">
                        <div className="font-semibold text-slate-900">
                          Current Location:{' '}
                          <span className="text-purple-800">
                            {selectedOrder.currentHub ||
                              `${selectedOrder.shippingAddress.city} Regional Sort Center`}
                          </span>
                        </div>
                        <div className="text-slate-600">
                          Secure Doorstep Delivery PIN:{' '}
                          <span className="font-mono font-bold text-slate-900 bg-white px-1.5 py-0.5 rounded border border-purple-200">
                            {selectedOrder.deliveryPinOtp || '4829'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {selectedOrder.status !== 'Delivered' && (
                      <button
                        type="button"
                        onClick={handleAdvanceMilestone}
                        className="px-3.5 py-2 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Simulate Next Milestone</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Interactive SVG Transit Corridor Map */}
              {selectedOrder.status !== 'Cancelled' && (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                    <span className="font-semibold text-slate-700">
                      Transit Route Corridor
                    </span>
                    <span className="font-mono">
                      Mumbai Hub → {selectedOrder.shippingAddress.city} (
                      {selectedOrder.shippingAddress.pinCode})
                    </span>
                  </div>
                  <svg
                    viewBox="0 0 640 96"
                    className="w-full h-24"
                    role="img"
                    aria-label="Shipment route progress from fulfillment center to delivery address"
                  >
                    <line
                      x1="48"
                      y1="40"
                      x2="592"
                      y2="40"
                      stroke="#CBD5E1"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <line
                      x1="48"
                      y1="40"
                      x2={48 + (544 * Math.min(4, Math.max(0, activeStageIndex))) / 4}
                      y2="40"
                      stroke="#7E22CE"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    {[
                      { x: 48, label: 'Fulfillment' },
                      { x: 184, label: 'Packed' },
                      { x: 320, label: 'Transit Hub' },
                      { x: 456, label: `${selectedOrder.shippingAddress.city} Hub` },
                      { x: 592, label: 'Doorstep' },
                    ].map((node, idx) => {
                      const reached = idx <= activeStageIndex;
                      const current = idx === activeStageIndex;
                      return (
                        <g key={node.label}>
                          <circle
                            cx={node.x}
                            cy="40"
                            r={current ? 10 : 7}
                            fill={reached ? '#7E22CE' : '#FFFFFF'}
                            stroke={reached ? '#7E22CE' : '#94A3B8'}
                            strokeWidth="2.5"
                          />
                          {current && (
                            <circle
                              cx={node.x}
                              cy="40"
                              r="16"
                              fill="none"
                              stroke="#A855F7"
                              strokeOpacity="0.4"
                              strokeWidth="2"
                            />
                          )}
                          <text
                            x={node.x}
                            y="74"
                            textAnchor="middle"
                            className="fill-slate-600 text-[11px] font-medium"
                          >
                            {node.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              )}
            </div>

            {/* Detailed Scan Timeline */}
            <div className="p-6 rounded-2xl border border-slate-200 bg-white space-y-5">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Detailed Shipment Activity
              </h2>
              <div className="space-y-0">
                {events.map((ev, index) => (
                  <div key={ev.title} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                          ev.status === 'Cancelled'
                            ? 'bg-rose-100 text-rose-600'
                            : ev.completed
                            ? 'bg-purple-700 text-white'
                            : 'bg-slate-100 text-slate-400 border border-slate-300'
                        }`}
                      >
                        {ev.completed ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Box className="w-3 h-3" />
                        )}
                      </div>
                      {index < events.length - 1 && (
                        <div
                          className={`w-0.5 flex-1 min-h-[28px] my-1 ${
                            ev.completed ? 'bg-purple-200' : 'bg-slate-200'
                          }`}
                        />
                      )}
                    </div>
                    <div className="pb-5 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div
                          className={`text-sm font-semibold ${
                            ev.completed ? 'text-slate-900' : 'text-slate-400'
                          }`}
                        >
                          {ev.title}
                        </div>
                        <span className="font-mono text-xs text-slate-500">{ev.timestamp}</span>
                      </div>
                      <div className="text-xs font-medium text-purple-700 mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span>{ev.location}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{ev.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sidebar: Address, Items & Support */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <PackageCheck className="w-4 h-4 text-purple-700" />
                <span>Items in Shipment ({selectedOrder.items.length})</span>
              </div>
              <div className="divide-y divide-slate-100">
                {selectedOrder.items.map((item) => (
                  <div key={item.productId} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigateTo('product', { productId: item.productId })}
                      className="w-12 h-10 rounded overflow-hidden border border-slate-200 shrink-0"
                    >
                      <ProductVisual
                        image={item.image}
                        visualKey={item.visualKey}
                        name={item.name}
                        accentColor={item.accentColor}
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => navigateTo('product', { productId: item.productId })}
                        className="text-xs font-semibold text-slate-900 hover:text-purple-700 text-left truncate block"
                      >
                        {item.name}
                      </button>
                      <div className="text-[11px] text-slate-500 font-mono">
                        Qty {item.quantity} × {formatINR(item.price)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-sm font-bold text-slate-900">
                <span>Order Total</span>
                <span className="font-mono tabular-nums">{formatINR(selectedOrder.totalAmount)}</span>
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3 text-xs">
              <div className="text-sm font-bold text-slate-900">Verified Delivery Destination</div>
              <div className="text-slate-800 font-semibold">{selectedOrder.customerName}</div>
              <div className="text-slate-600 leading-relaxed">
                {selectedOrder.shippingAddress.street}
                <br />
                {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} —{' '}
                <span className="font-mono font-semibold">{selectedOrder.shippingAddress.pinCode}</span>
              </div>
              <div className="text-slate-500 font-mono">{selectedOrder.customerPhone}</div>
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Headset className="w-4 h-4 text-purple-700" />
                <span>Need Delivery Assistance?</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Request delivery slot changes, missing parcel checks, or instant buyer protection callback.
              </p>

              {supportSent ? (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Priority support request logged for <strong>{selectedOrder.id}</strong>.
                  </span>
                </div>
              ) : supportOpen ? (
                <form onSubmit={handleSupportSubmit} className="space-y-2.5">
                  <textarea
                    rows={2}
                    required
                    value={supportNote}
                    onChange={(e) => setSupportNote(e.target.value)}
                    placeholder="Describe delivery instructions or issue..."
                    className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-purple-700"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSupportOpen(false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 px-3 py-1.5 rounded-lg bg-purple-700 text-white text-xs font-semibold"
                    >
                      Send Request
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setSupportOpen(true)}
                  className="w-full py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5"
                >
                  <AlertCircle className="w-3.5 h-3.5 text-purple-700" />
                  <span>Report Issue / Reschedule</span>
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
