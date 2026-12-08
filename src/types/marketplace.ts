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
  specs: ProductSpec[];
  createdAt: string;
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

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  memberSince: string;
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
  | 'account'
  | 'admin'
  | 'compare';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}
