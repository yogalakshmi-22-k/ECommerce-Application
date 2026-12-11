import type {
  AdminDashboardStats,
  AdminUserRecord,
  CartState,
  Category,
  Order,
  OrderStatus,
  Product,
  User,
} from '../types';

let authToken: string | null = null;

export function setApiToken(token: string | null): void {
  authToken = token;
}

export function getApiToken(): string | null {
  return authToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }
  if (typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const errMsg =
      typeof data.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

// Auth
export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<{ token: string; user: User }> {
  return request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; user: User }> {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchProfile(): Promise<{ user: User }> {
  return request('/api/auth/profile');
}

export async function fetchAdminBootstrapStatus(): Promise<{
  hasAdmin: boolean;
  passcodeConfigured: boolean;
}> {
  return request('/api/admin/bootstrap-status');
}

export async function bootstrapAdminAccount(payload: {
  name: string;
  email: string;
  password: string;
  passcode?: string;
}): Promise<{ token: string; user: User }> {
  return request('/api/admin/bootstrap', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// Products
export async function fetchProducts(params?: {
  search?: string;
  category?: string;
  sort?: string;
}): Promise<{ products: Product[] }> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.category && params.category !== 'all') qs.set('category', params.category);
  if (params?.sort) qs.set('sort', params.sort);
  const queryStr = qs.toString();
  return request(`/api/products${queryStr ? `?${queryStr}` : ''}`);
}

export async function fetchProductById(id: number): Promise<{ product: Product }> {
  return request(`/api/products/${id}`);
}

export async function createProduct(payload: {
  product_name: string;
  description: string;
  price: number;
  image: string;
  stock: number;
  category_id: number;
}): Promise<{ product: Product }> {
  return request('/api/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateProduct(
  id: number,
  payload: {
    product_name: string;
    description: string;
    price: number;
    image: string;
    stock: number;
    category_id: number;
  }
): Promise<{ product: Product }> {
  return request(`/api/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteProduct(id: number): Promise<{ message: string }> {
  return request(`/api/products/${id}`, {
    method: 'DELETE',
  });
}

// Categories
export async function fetchCategories(): Promise<{ categories: Category[] }> {
  return request('/api/categories');
}

export async function createCategory(payload: {
  category_name: string;
  description: string;
}): Promise<{ category: Category }> {
  return request('/api/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateCategory(
  id: number,
  payload: { category_name: string; description: string }
): Promise<{ category: Category }> {
  return request(`/api/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteCategory(id: number): Promise<{ message: string }> {
  return request(`/api/categories/${id}`, {
    method: 'DELETE',
  });
}

// Cart
export async function fetchCart(): Promise<CartState> {
  return request('/api/cart');
}

export async function addCartItem(
  product_id: number,
  quantity = 1
): Promise<CartState> {
  return request('/api/cart', {
    method: 'POST',
    body: JSON.stringify({ product_id, quantity }),
  });
}

export async function updateCartItemQty(
  cartItemId: number,
  quantity: number
): Promise<CartState> {
  return request(`/api/cart/${cartItemId}`, {
    method: 'PUT',
    body: JSON.stringify({ quantity }),
  });
}

export async function removeCartItem(cartItemId: number): Promise<CartState> {
  return request(`/api/cart/${cartItemId}`, {
    method: 'DELETE',
  });
}

// Orders
export async function placeOrder(payload: {
  shipping_address: string;
  payment_method: string;
}): Promise<{ order: Order }> {
  return request('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchMyOrders(): Promise<{ orders: Order[] }> {
  return request('/api/orders/my-orders');
}

export async function fetchOrderById(id: number): Promise<{ order: Order }> {
  return request(`/api/orders/${id}`);
}

// Admin
export async function fetchAdminDashboard(): Promise<AdminDashboardStats> {
  return request('/api/admin/dashboard');
}

export async function fetchAdminOrders(): Promise<{ orders: Order[] }> {
  return request('/api/admin/orders');
}

export async function updateAdminOrderStatus(
  orderId: number,
  order_status: OrderStatus
): Promise<{ order: Order }> {
  return request(`/api/admin/orders/${orderId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ order_status }),
  });
}

export async function fetchAdminUsers(): Promise<{ users: AdminUserRecord[] }> {
  return request('/api/admin/users');
}

export async function uploadProductImage(file: File): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append('image', file);
  const headers = new Headers();
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers,
    body: formData,
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Image upload failed.');
  }
  return data as { url: string };
}
