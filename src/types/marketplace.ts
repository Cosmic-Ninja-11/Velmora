export type CategoryName =
  | 'Electronics'
  | 'Fashion'
  | 'Home and Kitchen'
  | 'Beauty'
  | 'Books'
  | 'Sports'
  | 'Accessories'
  | 'Toys'
  | string;

export type ProductVisualKey =
  | 'headphones'
  | 'keyboard'
  | 'webcam'
  | 'ssd'
  | 'overshirt'
  | 'sneakers'
  | 'knit'
  | 'chinos'
  | 'espresso'
  | 'kettle'
  | 'dutchoven'
  | 'lamp'
  | 'serum'
  | 'cream'
  | 'sunscreen'
  | 'perfume'
  | 'book_grid'
  | 'book_arch'
  | 'book_focus'
  | 'book_craft'
  | 'running_shoe'
  | 'yogamat'
  | 'kettlebell'
  | 'flask'
  | 'weekender'
  | 'watch'
  | 'sunglasses'
  | 'pen'
  | 'chess'
  | 'blocks'
  | 'rover'
  | 'tiles';

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  author: string;
  location: string;
  rating: number;
  title: string;
  comment: string;
  date: string;
  verified: boolean;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: CategoryName;
  brand: string;
  description: string;
  image?: string;
  visualKey: ProductVisualKey;
  accentColor: string;
  price: number;
  originalPrice: number;
  discount: number;
  rating: number;
  reviewCount: number;
  stock: number;
  isTrending?: boolean;
  isBestSeller?: boolean;
  isDeal?: boolean;
  isNewArrival?: boolean;
  sellerId?: string;
  sellerName?: string;
  sellerCity?: string;
  sellerVerified?: boolean;
  specs: ProductSpec[];
  createdAt: string;
}

export interface LocalSeller {
  id: string;
  ownerUserId: string;
  ownerName: string;
  shopName: string;
  category: CategoryName;
  city: string;
  state: string;
  pinCode: string;
  description: string;
  licenseType: 'GSTIN' | 'Udyam MSME' | 'Artisan Craft ID';
  licenseCode: string;
  verified: boolean;
  status: 'Verified' | 'Pending Review' | 'Suspended';
  verificationBadgeId: string;
  joinedAt: string;
  rating: number;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
  isDefault: boolean;
}

export type AuthProvider = 'google' | 'email' | 'demo';

export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  authProvider: AuthProvider;
  verified: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  verificationBadgeId: string;
  joinedAt: string;
  ordersCount: number;
  totalSpent: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  memberSince: string;
  authProvider: AuthProvider;
  isSignedIn: boolean;
  verified: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  verificationBadgeId: string;
  verifiedAt: string;
  sellerId?: string;
  addresses: Address[];
}

export type OrderStatus =
  | 'Confirmed'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'UPI' | 'Card' | 'COD';

export interface TrackingEvent {
  status: OrderStatus;
  title: string;
  location: string;
  timestamp: string;
  detail: string;
  completed: boolean;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  brand: string;
  category: string;
  image?: string;
  visualKey: ProductVisualKey;
  accentColor: string;
  price: number;
  originalPrice: number;
  quantity: number;
}

export interface DemoOrder {
  id: string;
  date: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerVerified?: boolean;
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    pinCode: string;
  };
  paymentMethod: PaymentMethod;
  items: OrderItemSnapshot[];
  subtotal: number;
  mrpTotal: number;
  productSavings: number;
  couponCode: string | null;
  couponDiscount: number;
  shippingFee: number;
  totalAmount: number;
  status: OrderStatus;
  estimatedDelivery: string;
  trackingNumber?: string;
  courierName?: string;
  currentHub?: string;
  deliveryPinOtp?: string;
  trackingHistory?: TrackingEvent[];
}

export interface CouponDefinition {
  code: string;
  description: string;
  type: 'percent' | 'flat' | 'shipping';
  value: number;
  minOrder: number;
  maxDiscount?: number;
}

export type AppView =
  | 'home'
  | 'catalog'
  | 'product'
  | 'cart'
  | 'wishlist'
  | 'checkout'
  | 'order-success'
  | 'track-order'
  | 'sell'
  | 'account'
  | 'admin'
  | 'compare';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}
