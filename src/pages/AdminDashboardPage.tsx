import {
  DollarSign,
  FolderTree,
  Lock,
  Package,
  Pencil,
  Plus,
  ShoppingCart,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ProductVisual } from '../components/ProductVisual';
import {
  bootstrapAdminAccount,
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  fetchAdminBootstrapStatus,
  fetchAdminDashboard,
  fetchAdminOrders,
  fetchAdminUsers,
  fetchCategories,
  fetchProducts,
  loginUser,
  updateAdminOrderStatus,
  updateCategory,
  updateProduct,
  uploadProductImage,
} from '../services/api';
import type {
  AdminDashboardStats,
  AdminUserRecord,
  Category,
  Order,
  OrderStatus,
  Product,
  User,
} from '../types';

interface AdminDashboardPageProps {
  user: User | null;
  onAuthenticated: (token: string, user: User) => void;
  onCatalogUpdated: () => Promise<void>;
}

type AdminTab = 'overview' | 'products' | 'categories' | 'orders' | 'customers';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export function AdminDashboardPage({
  user,
  onAuthenticated,
  onCatalogUpdated,
}: AdminDashboardPageProps) {
  const [bootstrapStatus, setBootstrapStatus] = useState<{
    hasAdmin: boolean;
    passcodeConfigured: boolean;
  } | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [setupName, setSetupName] = useState('');
  const [setupPasscode, setSetupPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [dashboard, setDashboard] = useState<AdminDashboardStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pName, setPName] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pPrice, setPPrice] = useState('');
  const [pStock, setPStock] = useState('');
  const [pCategoryId, setPCategoryId] = useState('');
  const [pImage, setPImage] = useState('/src/assets/images/product_studio_headphones_1796985539272.jpg');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Category modal state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [savingCategory, setSavingCategory] = useState(false);

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) {
      fetchAdminBootstrapStatus()
        .then(setBootstrapStatus)
        .catch(() => setBootstrapStatus({ hasAdmin: true, passcodeConfigured: false }));
    }
  }, [isAdmin]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    setBannerError(null);
    try {
      const [dashRes, prodRes, catRes, ordRes, userRes] = await Promise.all([
        fetchAdminDashboard(),
        fetchProducts(),
        fetchCategories(),
        fetchAdminOrders(),
        fetchAdminUsers(),
      ]);
      setDashboard(dashRes);
      setProducts(prodRes.products);
      setCategories(catRes.categories);
      setOrders(ordRes.orders);
      setUsers(userRes.users);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to load admin data.');
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const notify = (msg: string) => {
    setBannerSuccess(msg);
    setTimeout(() => setBannerSuccess(null), 3000);
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await loginUser({ email: authEmail, password: authPassword });
      if (res.user.role !== 'admin') {
        setAuthError('This account does not have administrator privileges.');
        return;
      }
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await bootstrapAdminAccount({
        name: setupName,
        email: authEmail,
        password: authPassword,
        passcode: setupPasscode || undefined,
      });
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to claim admin account.');
    } finally {
      setAuthLoading(false);
    }
  };

  const openNewProductModal = () => {
    setEditingProduct(null);
    setPName('');
    setPDesc('');
    setPPrice('');
    setPStock('10');
    setPCategoryId(categories[0] ? String(categories[0].id) : '');
    setPImage('/src/assets/images/product_studio_headphones_1796985539272.jpg');
    setProductModalOpen(true);
  };

  const openEditProductModal = (prod: Product) => {
    setEditingProduct(prod);
    setPName(prod.product_name);
    setPDesc(prod.description);
    setPPrice(String(prod.price));
    setPStock(String(prod.stock));
    setPCategoryId(String(prod.category_id));
    setPImage(prod.image);
    setProductModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setBannerError(null);
    try {
      const res = await uploadProductImage(file);
      setPImage(res.url);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    setBannerError(null);
    try {
      const payload = {
        product_name: pName,
        description: pDesc,
        price: Number(pPrice),
        stock: Number(pStock),
        category_id: Number(pCategoryId),
        image: pImage,
      };
      if (editingProduct) {
        await updateProduct(editingProduct.id, payload);
        notify(`Updated "${pName}"`);
      } else {
        await createProduct(payload);
        notify(`Created "${pName}"`);
      }
      setProductModalOpen(false);
      await Promise.all([loadAdminData(), onCatalogUpdated()]);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (prod: Product) => {
    setBannerError(null);
    try {
      await deleteProduct(prod.id);
      notify(`Deleted "${prod.product_name}"`);
      await Promise.all([loadAdminData(), onCatalogUpdated()]);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to delete product.');
    }
  };

  const handleQuickStockAdjust = async (prod: Product, delta: number) => {
    const nextStock = Math.max(0, prod.stock + delta);
    setBannerError(null);
    try {
      await updateProduct(prod.id, {
        product_name: prod.product_name,
        description: prod.description,
        price: prod.price,
        image: prod.image,
        stock: nextStock,
        category_id: prod.category_id,
      });
      await Promise.all([loadAdminData(), onCatalogUpdated()]);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to update stock.');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCategory(true);
    setBannerError(null);
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, {
          category_name: catName,
          description: catDesc,
        });
        notify(`Updated category "${catName}"`);
      } else {
        await createCategory({ category_name: catName, description: catDesc });
        notify(`Added category "${catName}"`);
      }
      setCatName('');
      setCatDesc('');
      setEditingCategory(null);
      await Promise.all([loadAdminData(), onCatalogUpdated()]);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    setBannerError(null);
    try {
      await deleteCategory(cat.id);
      notify(`Deleted category "${cat.category_name}"`);
      await Promise.all([loadAdminData(), onCatalogUpdated()]);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to delete category.');
    }
  };

  const handleStatusChange = async (orderId: number, status: OrderStatus) => {
    setBannerError(null);
    try {
      await updateAdminOrderStatus(orderId, status);
      notify(`Order #${String(orderId).padStart(5, '0')} marked as ${status}`);
      await Promise.all([loadAdminData(), onCatalogUpdated()]);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to update order status.');
    }
  };

  // Unauthenticated or Non-Admin Gate
  if (!isAdmin) {
    const needsFirstRunClaim =
      bootstrapStatus !== null && !bootstrapStatus.hasAdmin;

    return (
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-2.5 text-blue-600">
            <Lock className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Protected Admin Portal
            </span>
          </div>

          <h1 className="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {needsFirstRunClaim ? 'Claim Administrator Account' : 'Administrator Sign In'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {needsFirstRunClaim
              ? 'No administrator has been configured yet. Create the initial store admin account below.'
              : user
                ? `Signed in as ${user.email} (customer). Sign in with an administrator account to continue.`
                : 'Sign in with your administrator credentials to manage products, categories, and orders.'}
          </p>

          {authError && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {authError}
            </div>
          )}

          {needsFirstRunClaim ? (
            <form onSubmit={handleAdminBootstrap} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Admin Name</label>
                <input
                  type="text"
                  required
                  value={setupName}
                  onChange={(e) => setSetupName(e.target.value)}
                  placeholder="Store Administrator"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Admin Email</label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="admin@monolith.store"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Admin Password (min 8 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              {bootstrapStatus?.passcodeConfigured && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Setup Passcode
                  </label>
                  <input
                    type="password"
                    required
                    value={setupPasscode}
                    onChange={(e) => setSetupPasscode(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="h-11 w-full cursor-pointer rounded-lg bg-slate-950 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-60"
              >
                {authLoading ? 'Configuring...' : 'Create Admin Account'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Admin Email</label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="admin@monolith.store"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Password</label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="h-11 w-full cursor-pointer rounded-lg bg-slate-950 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-60"
              >
                {authLoading ? 'Signing in...' : 'Sign In to Admin Dashboard'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Store Administration
          </p>
          <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-slate-950">
            Admin Dashboard
          </h1>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'products', label: 'Products' },
              { id: 'categories', label: 'Categories' },
              { id: 'orders', label: 'Orders' },
              { id: 'customers', label: 'Customers' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === item.id
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {bannerError && (
        <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {bannerError}
        </div>
      )}
      {bannerSuccess && (
        <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {bannerSuccess}
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Total Revenue
                </span>
                <DollarSign className="h-4 w-4 text-blue-600" />
              </div>
              <p className="font-mono tabular-nums mt-3 text-2xl font-bold text-slate-950">
                ${(dashboard?.stats.totalRevenue ?? 0).toFixed(2)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Total Orders
                </span>
                <ShoppingCart className="h-4 w-4 text-blue-600" />
              </div>
              <p className="font-mono tabular-nums mt-3 text-2xl font-bold text-slate-950">
                {dashboard?.stats.totalOrders ?? 0}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Catalog Products
                </span>
                <Package className="h-4 w-4 text-blue-600" />
              </div>
              <p className="font-mono tabular-nums mt-3 text-2xl font-bold text-slate-950">
                {dashboard?.stats.totalProducts ?? 0}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Registered Customers
                </span>
                <Users className="h-4 w-4 text-blue-600" />
              </div>
              <p className="font-mono tabular-nums mt-3 text-2xl font-bold text-slate-950">
                {dashboard?.stats.totalUsers ?? 0}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Recent Orders */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-display text-base font-bold text-slate-950">Recent Orders</h2>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Manage All
                </button>
              </div>
              {loadingData ? (
                <p className="mt-4 text-sm text-slate-500">Loading...</p>
              ) : !dashboard || dashboard.recentOrders.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">No customer orders yet.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2 font-semibold">Order</th>
                        <th className="py-2 font-semibold">Customer</th>
                        <th className="py-2 font-semibold">Status</th>
                        <th className="py-2 text-right font-semibold">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dashboard.recentOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="font-mono tabular-nums py-3 font-medium text-slate-950">
                            #{String(o.id).padStart(5, '0')}
                          </td>
                          <td className="py-3 text-slate-700">{o.customer_name}</td>
                          <td className="py-3 font-medium text-slate-800">{o.order_status}</td>
                          <td className="font-mono tabular-nums py-3 text-right font-semibold text-slate-950">
                            ${o.total_amount.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Low Stock Inventory */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-display text-base font-bold text-slate-950">
                  Low Stock Watchlist
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('products')}
                  className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Inventory
                </button>
              </div>
              {!dashboard || dashboard.lowStockProducts.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">All products are well stocked.</p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-100">
                  {dashboard.lowStockProducts.map((p) => (
                    <li key={p.id} className="flex items-center justify-between py-3 text-sm">
                      <span className="line-clamp-1 font-medium text-slate-900">
                        {p.product_name}
                      </span>
                      <span
                        className={`font-mono tabular-nums shrink-0 text-xs font-semibold ${
                          p.stock === 0 ? 'text-rose-600' : 'text-amber-700'
                        }`}
                      >
                        {p.stock} left
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: PRODUCTS */}
      {tab === 'products' && (
        <div className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-slate-950">
              Products &amp; Stock ({products.length})
            </h2>
            <button
              type="button"
              onClick={openNewProductModal}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-600"
            >
              <Plus className="h-4 w-4" />
              <span>Add Product</span>
            </button>
          </div>

          <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Stock</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((prod) => (
                  <tr key={prod.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-14 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-[#F4F5F7]">
                          <ProductVisual
                            src={prod.image}
                            alt={prod.product_name}
                            className="h-full w-full"
                          />
                        </div>
                        <span className="font-semibold text-slate-950">{prod.product_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{prod.category_name}</td>
                    <td className="font-mono tabular-nums px-4 py-3 font-semibold text-slate-950">
                      ${prod.price.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleQuickStockAdjust(prod, -1)}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-slate-200 text-xs font-bold hover:bg-slate-100"
                        >
                          -
                        </button>
                        <span
                          className={`font-mono tabular-nums w-8 text-center font-semibold ${
                            prod.stock === 0 ? 'text-rose-600' : 'text-slate-900'
                          }`}
                        >
                          {prod.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickStockAdjust(prod, 1)}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-slate-200 text-xs font-bold hover:bg-slate-100"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditProductModal(prod)}
                          aria-label={`Edit ${prod.product_name}`}
                          className="cursor-pointer rounded-md border border-slate-200 p-2 text-slate-600 hover:border-slate-300 hover:text-slate-950"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(prod)}
                          aria-label={`Delete ${prod.product_name}`}
                          className="cursor-pointer rounded-md border border-slate-200 p-2 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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

      {/* TAB: CATEGORIES */}
      {tab === 'categories' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveCategory}
            className="h-fit rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4"
          >
            <div className="flex items-center gap-2 text-slate-950">
              <FolderTree className="h-4 w-4 text-blue-600" />
              <h2 className="font-display text-base font-bold">
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </h2>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Cables & Docks"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Description</label>
                <textarea
                  rows={3}
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Short description of products in this category"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={savingCategory}
                  className="h-10 flex-1 cursor-pointer rounded-lg bg-slate-950 text-xs font-semibold text-white hover:bg-blue-600 disabled:opacity-60"
                >
                  {savingCategory
                    ? 'Saving...'
                    : editingCategory
                      ? 'Update Category'
                      : 'Create Category'}
                </button>
                {editingCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCategory(null);
                      setCatName('');
                      setCatDesc('');
                    }}
                    className="h-10 cursor-pointer rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white lg:col-span-8">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Description</th>
                  <th className="px-4 py-3 font-semibold">Products</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td className="px-4 py-3 font-semibold text-slate-950">{cat.category_name}</td>
                    <td className="max-w-xs px-4 py-3 text-xs text-slate-600">
                      {cat.description}
                    </td>
                    <td className="font-mono tabular-nums px-4 py-3 font-semibold text-slate-800">
                      {cat.product_count ?? 0}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategory(cat);
                            setCatName(cat.category_name);
                            setCatDesc(cat.description);
                          }}
                          className="cursor-pointer rounded-md border border-slate-200 p-2 text-slate-600 hover:text-slate-950"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat)}
                          className="cursor-pointer rounded-md border border-slate-200 p-2 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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

      {/* TAB: ORDERS */}
      {tab === 'orders' && (
        <div className="mt-8 space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-950">
            Customer Orders ({orders.length})
          </h2>

          {orders.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-600">
              No customer orders have been placed yet.
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div className="flex flex-wrap items-center gap-6 text-sm">
                      <div>
                        <span className="block text-xs text-slate-500">Order ID</span>
                        <span className="font-mono tabular-nums font-bold text-slate-950">
                          #{String(order.id).padStart(5, '0')}
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs text-slate-500">Customer</span>
                        <span className="font-semibold text-slate-950">
                          {order.customer_name}
                        </span>{' '}
                        <span className="text-xs text-slate-500">({order.customer_email})</span>
                      </div>
                      <div>
                        <span className="block text-xs text-slate-500">Total</span>
                        <span className="font-mono tabular-nums font-bold text-slate-950">
                          ${order.total_amount.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={`status-${order.id}`}
                        className="text-xs font-semibold text-slate-600"
                      >
                        Status:
                      </label>
                      <select
                        id={`status-${order.id}`}
                        value={order.order_status}
                        onChange={(e) =>
                          handleStatusChange(order.id, e.target.value as OrderStatus)
                        }
                        className="h-9 cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-600">
                    Shipping: {order.shipping_address} · Payment: {order.payment_method}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-700">
                    {order.items.map((item) => (
                      <span
                        key={item.id}
                        className="rounded-md bg-slate-100 px-2.5 py-1 font-medium"
                      >
                        {item.quantity}× {item.product_name} (${item.price.toFixed(2)})
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: CUSTOMERS */}
      {tab === 'customers' && (
        <div className="mt-8">
          <h2 className="font-display text-xl font-bold text-slate-950">
            Customers &amp; Accounts ({users.length})
          </h2>

          <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Orders</th>
                  <th className="px-4 py-3 text-right font-semibold">Total Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-semibold text-slate-950">{u.name}</td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3 capitalize text-slate-700">{u.role}</td>
                    <td className="font-mono tabular-nums px-4 py-3 text-slate-800">
                      {u.order_count}
                    </td>
                    <td className="font-mono tabular-nums px-4 py-3 text-right font-semibold text-slate-950">
                      ${u.total_spent.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Product Add/Edit Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setProductModalOpen(false)}
              aria-label="Close product modal"
              className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 className="font-display text-xl font-bold text-slate-950">
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h2>

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Product Name</label>
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Category</label>
                  <select
                    required
                    value={pCategoryId}
                    onChange={(e) => setPCategoryId(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.category_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={pPrice}
                    onChange={(e) => setPPrice(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Stock</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={pStock}
                    onChange={(e) => setPStock(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Description</label>
                <textarea
                  rows={3}
                  required
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Product Image (Upload file or enter URL)
                </label>
                <div className="mt-1.5 flex items-center gap-3">
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-[#F4F5F7]">
                    <ProductVisual src={pImage} alt={pName || 'Preview'} className="h-full w-full" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      required
                      value={pImage}
                      onChange={(e) => setPImage(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs focus:border-blue-600 focus:outline-none"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{uploadingImage ? 'Uploading...' : 'Upload Image File'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="h-10 cursor-pointer rounded-lg border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct || uploadingImage}
                  className="h-10 cursor-pointer rounded-lg bg-slate-950 px-5 text-xs font-semibold text-white hover:bg-blue-600 disabled:opacity-60"
                >
                  {savingProduct ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
