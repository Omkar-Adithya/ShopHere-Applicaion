export interface Address {
  _id?: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  addresses: Address[];
  createdAt: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  createdAt: string;
}

export interface ProductReview {
  _id: string;
  user: string;
  name: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  discountPrice?: number;
  category: string;
  categoryName: string;
  brand: string;
  images: string[];
  stock: number;
  ratings: number;
  numReviews: number;
  reviews: ProductReview[];
  isFeatured: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  soldCount: number;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  product: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
}

export interface Order {
  _id: string;
  user: string;
  orderNumber: string;
  orderItems: OrderItem[];
  shippingAddress: Omit<Address, 'label' | 'isDefault' | '_id'>;
  paymentMethod: 'COD' | 'Razorpay';
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  paymentDetails?: {
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
  };
  itemsPrice: number;
  discountAmount: number;
  shippingPrice: number;
  totalPrice: number;
  orderStatus: 'Processing' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';
  createdAt: string;
  customerName?: string;
  customerEmail?: string;
}

export interface AdminUserSummary extends User {
  orderCount: number;
  totalSpent: number;
}

export interface AdminDashboardData {
  stats: {
    totalCustomers: number;
    totalProducts: number;
    totalOrders: number;
    totalRevenue: number;
  };
  salesSeries: Array<{ date: string; revenue: number; orders: number }>;
  categoryStats: Array<{
    _id: string;
    name: string;
    productCount: number;
    stock: number;
    sold: number;
  }>;
  recentOrders: Order[];
  lowStockProducts: Product[];
}
