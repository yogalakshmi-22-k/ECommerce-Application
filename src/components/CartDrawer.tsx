import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartState, User } from '../types';
import { ProductVisual } from './ProductVisual';

interface CartDrawerProps {
  open: boolean;
  cart: CartState;
  user: User | null;
  updatingId: number | null;
  onClose: () => void;
  onUpdateQty: (cartItemId: number, quantity: number) => Promise<void>;
  onRemoveItem: (cartItemId: number) => Promise<void>;
  onCheckout: () => void;
  onOpenAuth: () => void;
}

export function CartDrawer({
  open,
  cart,
  user,
  updatingId,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
  onOpenAuth,
}: CartDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs">
      <div
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Cart"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-slate-950" />
            <h2 className="font-display text-lg font-bold text-slate-950">Shopping Cart</h2>
            <span className="tabular-nums font-mono text-xs text-slate-500">
              ({cart.itemCount})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-950"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {!user ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-slate-300" />
              <h3 className="font-display mt-4 text-base font-bold text-slate-950">
                Sign in to view your cart
              </h3>
              <p className="mt-1.5 max-w-xs text-sm text-slate-600">
                Your shopping cart is securely persisted to your account across sessions.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="mt-5 cursor-pointer rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
              >
                Sign In or Register
              </button>
            </div>
          ) : cart.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-slate-300" />
              <h3 className="font-display mt-4 text-base font-bold text-slate-950">
                Your cart is empty
              </h3>
              <p className="mt-1.5 max-w-xs text-sm text-slate-600">
                Explore the catalog to add studio headphones, keyboards, lighting, or carry goods.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 cursor-pointer rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {cart.items.map((item) => {
                const busy = updatingId === item.id;
                return (
                  <li key={item.id} className="flex gap-4 py-4">
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-[#F4F5F7]">
                      <ProductVisual
                        src={item.image}
                        alt={item.product_name}
                        className="h-full w-full"
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                            {item.category_name}
                          </p>
                          <h3 className="font-display line-clamp-1 text-sm font-semibold text-slate-950">
                            {item.product_name}
                          </h3>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Remove ${item.product_name}`}
                          className="cursor-pointer p-1 text-slate-400 hover:text-rose-600 disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-md border border-slate-200">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="flex h-7 w-7 cursor-pointer items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="tabular-nums flex h-7 w-8 items-center justify-center border-x border-slate-200 font-mono text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={busy || item.quantity >= item.stock}
                            onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="flex h-7 w-7 cursor-pointer items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <span className="font-mono tabular-nums text-sm font-semibold text-slate-950">
                          ${item.line_total.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer Summary */}
        {user && cart.items.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50 px-6 py-5">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums font-medium text-slate-950">
                  ${cart.subtotal.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="font-mono tabular-nums font-medium text-slate-950">
                  {cart.shipping === 0 ? 'Free' : `$${cart.shipping.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-bold text-slate-950">
                <span>Total</span>
                <span className="font-mono tabular-nums">${cart.total.toFixed(2)}</span>
              </div>
            </div>

            {cart.subtotal > 0 && cart.subtotal < 150 && (
              <p className="mt-2.5 text-xs text-slate-500">
                Add ${(150 - cart.subtotal).toFixed(2)} more for free express shipping.
              </p>
            )}

            <button
              type="button"
              onClick={onCheckout}
              className="mt-4 h-11 w-full cursor-pointer rounded-lg bg-blue-600 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
