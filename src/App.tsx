import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CatalogPage } from './pages/CatalogPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { OrdersPage } from './pages/OrdersPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProfilePage } from './pages/ProfilePage';
import {
  addCartItem,
  fetchCart,
  fetchCategories,
  fetchProducts,
  removeCartItem,
  setApiToken,
  updateCartItemQty,
} from './services/api';
import type { AppView, CartState, Category, Product, User } from './types';

const EMPTY_CART: CartState = {
  items: [],
  subtotal: 0,
  shipping: 0,
  total: 0,
  itemCount: 0,
};

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [user, setUser] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  const [cart, setCart] = useState<CartState>(EMPTY_CART);
  const [cartOpen, setCartOpen] = useState(false);
  const [updatingCartId, setUpdatingCartId] = useState<number | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | null>(null);
  const [pendingCartAction, setPendingCartAction] = useState<{
    product: Product;
    quantity: number;
    goToCheckout?: boolean;
  } | null>(null);

  const [toast, setToast] = useState<{ type: 'error' | 'info'; message: string } | null>(null);

  const showToast = useCallback((message: string, type: 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const loadBaseCatalog = useCallback(async () => {
    try {
      const [prodRes, catRes] = await Promise.all([fetchProducts(), fetchCategories()]);
      setProducts(prodRes.products);
      setCategories(catRes.categories);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load catalog.', 'error');
    } finally {
      setLoadingInitial(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadBaseCatalog();
  }, [loadBaseCatalog]);

  useEffect(() => {
    let active = true;
    setLoadingCatalog(true);
    fetchProducts({
      search: searchQuery,
      category: selectedCategory,
      sort: sortBy,
    })
      .then((res) => {
        if (active) setCatalogProducts(res.products);
      })
      .catch((err) => {
        if (active) {
          showToast(err instanceof Error ? err.message : 'Failed to filter products.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, [searchQuery, selectedCategory, sortBy, products, showToast]);

  const refreshCart = useCallback(async () => {
    try {
      const next = await fetchCart();
      setCart(next);
    } catch {
      setCart(EMPTY_CART);
    }
  }, []);

  const handleAuthenticated = async (token: string, nextUser: User) => {
    setApiToken(token);
    setUser(nextUser);
    setAuthModalOpen(false);
    setAuthReason(null);

    if (pendingCartAction) {
      const action = pendingCartAction;
      setPendingCartAction(null);
      try {
        const nextCart = await addCartItem(action.product.id, action.quantity);
        setCart(nextCart);
        if (action.goToCheckout) {
          setView('checkout');
        } else {
          setCartOpen(true);
        }
        showToast(`Added ${action.product.product_name} to cart.`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not add item to cart.', 'error');
        await refreshCart();
      }
    } else {
      await refreshCart();
    }
  };

  const handleLogout = () => {
    setApiToken(null);
    setUser(null);
    setCart(EMPTY_CART);
    setView('home');
    showToast('Signed out.');
  };

  const handleNavigate = (nextView: AppView, category?: string) => {
    if (category) {
      setSelectedCategory(category);
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBrowseCatalog = (options?: { category?: string; search?: string }) => {
    setSelectedCategory(options?.category || 'all');
    if (options?.search !== undefined) {
      setSearchQuery(options.search);
    }
    setView('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = async (product: Product, quantity = 1) => {
    if (!user) {
      setPendingCartAction({ product, quantity, goToCheckout: false });
      setAuthReason(`Sign in or register to add "${product.product_name}" to your cart.`);
      setAuthModalOpen(true);
      return;
    }
    try {
      const nextCart = await addCartItem(product.id, quantity);
      setCart(nextCart);
      showToast(`Added ${product.product_name} to cart.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add item to cart.', 'error');
    }
  };

  const handleBuyNow = async (product: Product, quantity = 1) => {
    if (!user) {
      setPendingCartAction({ product, quantity, goToCheckout: true });
      setAuthReason('Sign in or register to proceed to checkout.');
      setAuthModalOpen(true);
      return;
    }
    try {
      const nextCart = await addCartItem(product.id, quantity);
      setCart(nextCart);
      setCartOpen(false);
      setView('checkout');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to proceed to checkout.', 'error');
    }
  };

  const handleUpdateCartQty = async (cartItemId: number, quantity: number) => {
    setUpdatingCartId(cartItemId);
    try {
      const nextCart = await updateCartItemQty(cartItemId, quantity);
      setCart(nextCart);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update quantity.', 'error');
    } finally {
      setUpdatingCartId(null);
    }
  };

  const handleRemoveCartItem = async (cartItemId: number) => {
    setUpdatingCartId(cartItemId);
    try {
      const nextCart = await removeCartItem(cartItemId);
      setCart(nextCart);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove item.', 'error');
    } finally {
      setUpdatingCartId(null);
    }
  };

  const handleOrderPlaced = async () => {
    setCart(EMPTY_CART);
    await loadBaseCatalog();
  };

  const handleCatalogUpdated = async () => {
    await loadBaseCatalog();
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-950">
      <Navbar
        currentView={view}
        onNavigate={handleNavigate}
        user={user}
        cartCount={cart.itemCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenAuth={() => {
          setAuthReason(null);
          setAuthModalOpen(true);
        }}
      />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
            toast.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-slate-800 bg-slate-950 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}

      <main className="flex-1">
        {view === 'home' && (
          <HomePage
            products={products}
            categories={categories}
            loading={loadingInitial}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onBrowseCatalog={handleBrowseCatalog}
          />
        )}

        {view === 'catalog' && (
          <CatalogPage
            products={catalogProducts}
            categories={categories}
            loading={loadingCatalog}
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            sortBy={sortBy}
            onSearchChange={setSearchQuery}
            onCategoryChange={setSelectedCategory}
            onSortChange={setSortBy}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p, 1)}
          />
        )}

        {view === 'product' && selectedProduct && (
          <ProductDetailPage
            product={
              products.find((p) => p.id === selectedProduct.id) || selectedProduct
            }
            onBack={() => handleNavigate('catalog')}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
          />
        )}

        {view === 'checkout' && user && (
          <CheckoutPage
            user={user}
            cart={cart}
            onOrderPlaced={handleOrderPlaced}
            onBackToCatalog={() => handleNavigate('catalog')}
            onViewOrders={() => handleNavigate('orders')}
          />
        )}

        {view === 'orders' && (
          <OrdersPage
            user={user}
            onOpenAuth={() => {
              setAuthReason('Sign in to view your order history.');
              setAuthModalOpen(true);
            }}
            onBrowseCatalog={() => handleNavigate('catalog')}
          />
        )}

        {view === 'profile' && (
          <ProfilePage
            user={user}
            onOpenAuth={() => {
              setAuthReason(null);
              setAuthModalOpen(true);
            }}
            onLogout={handleLogout}
            onNavigate={handleNavigate}
          />
        )}

        {view === 'admin' && (
          <AdminDashboardPage
            user={user}
            onAuthenticated={handleAuthenticated}
            onCatalogUpdated={handleCatalogUpdated}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <CartDrawer
        open={cartOpen}
        cart={cart}
        user={user}
        updatingId={updatingCartId}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onCheckout={() => {
          setCartOpen(false);
          setView('checkout');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAuth={() => {
          setAuthReason('Sign in or create an account to save items in your cart.');
          setAuthModalOpen(true);
        }}
      />

      <AuthModal
        open={authModalOpen}
        reasonMessage={authReason}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingCartAction(null);
          setAuthReason(null);
        }}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}
