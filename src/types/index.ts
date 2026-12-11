export type UserRole = 'user' | 'admin';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at?: string;
}

export interface Category {
  id: number;
  category_name: string;
  description: string;
  product_count?: number;
}

export interface Product {
  id: number;
  product_name: string;
  description: string;
  price: number;
  image: string;
  stock: number;
  category_id: number;
  category_name: string;
  created_at: string;
}

export interface CartItem {
  id: number;
  product_id: number;
  quantity: number;
  product_name: string;
  price: number;
  image: string;
  stock: number;
  category_name: string;
  line_total: number;
}

export interface CartState {
  items: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
  itemCount: number;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  price: number;
  product_name: string;
  image: string;
}

export interface Order {
  id: number;
  user_id: number;
  total_amount: number;
  shipping_address: string;
  payment_method: string;
  order_status: OrderStatus;
  created_at: string;
  customer_name?: string;
  customer_email?: string;
  items: OrderItem[];
}

export interface AdminDashboardStats {
  stats: {
    totalProducts: number;
    totalUsers: number;
    totalOrders: number;
    totalRevenue: number;
  };
  lowStockProducts: Array<{
    id: number;
    product_name: string;
    stock: number;
    price: number;
  }>;
  recentOrders: Array<{
    id: number;
    total_amount: number;
    order_status: OrderStatus;
    created_at: string;
    customer_name: string;
    customer_email: string;
  }>;
}

export interface AdminUserRecord {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
  order_count: number;
  total_spent: number;
}

export type AppView =
  | 'home'
  | 'catalog'
  | 'product'
  | 'checkout'
  | 'orders'
  | 'profile'
  | 'admin';
