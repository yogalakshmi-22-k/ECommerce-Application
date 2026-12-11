import { CheckCircle2, Clock, Package, Truck, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ProductVisual } from '../components/ProductVisual';
import { fetchMyOrders } from '../services/api';
import type { Order, OrderStatus, User } from '../types';

interface OrdersPageProps {
  user: User | null;
  onOpenAuth: () => void;
  onBrowseCatalog: () => void;
}

function StatusLabel({ status }: { status: OrderStatus }) {
  switch (status) {
    case 'Pending':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
          <Clock className="h-3.5 w-3.5" />
          <span>Pending</span>
        </span>
      );
    case 'Confirmed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Confirmed</span>
        </span>
      );
    case 'Shipped':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
          <Truck className="h-3.5 w-3.5" />
          <span>Shipped</span>
        </span>
      );
    case 'Delivered':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <Package className="h-3.5 w-3.5" />
          <span>Delivered</span>
        </span>
      );
    case 'Cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
          <XCircle className="h-3.5 w-3.5" />
          <span>Cancelled</span>
        </span>
      );
  }
}

export function OrdersPage({ user, onOpenAuth, onBrowseCatalog }: OrdersPageProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    fetchMyOrders()
      .then((res) => {
        if (active) setOrders(res.orders);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load orders.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <Package className="mx-auto h-10 w-10 text-slate-300" />
        <h1 className="font-display mt-4 text-2xl font-extrabold text-slate-950">
          Sign in to track your orders
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          View order numbers, itemized receipts, shipping addresses, and live fulfillment updates.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-6 cursor-pointer rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-950">
          Order Tracking
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Review your placed orders, itemized totals, and delivery progress.
        </p>
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-xl border border-slate-200 bg-slate-100" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-16 text-center">
          <Package className="mx-auto h-9 w-9 text-slate-400" />
          <h2 className="font-display mt-3 text-lg font-bold text-slate-950">
            No orders placed yet
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Once you complete checkout, your order tracking timeline will appear here.
          </p>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="mt-5 cursor-pointer rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
          >
            Explore Catalog
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {orders.map((order) => (
            <div
              key={order.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-6 py-4">
                <div className="flex flex-wrap items-center gap-6 text-sm">
                  <div>
                    <span className="block text-xs text-slate-500">Order ID</span>
                    <span className="font-mono tabular-nums font-bold text-slate-950">
                      #{String(order.id).padStart(5, '0')}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-500">Placed On</span>
                    <span className="tabular-nums font-medium text-slate-900">
                      {new Date(order.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-500">Payment</span>
                    <span className="font-medium text-slate-900">{order.payment_method}</span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-500">Total</span>
                    <span className="font-mono tabular-nums font-bold text-slate-950">
                      ${order.total_amount.toFixed(2)}
                    </span>
                  </div>
                </div>

                <StatusLabel status={order.order_status} />
              </div>

              <div className="px-6 py-5">
                <p className="text-xs text-slate-500">
                  Ship to: <span className="font-medium text-slate-800">{order.shipping_address}</span>
                </p>

                <ul className="mt-4 divide-y divide-slate-100">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex items-center justify-between py-3 text-sm">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-14 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-[#F4F5F7]">
                          <ProductVisual
                            src={item.image}
                            alt={item.product_name}
                            className="h-full w-full"
                          />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-950">{item.product_name}</p>
                          <p className="tabular-nums text-xs text-slate-500">
                            Quantity: {item.quantity} · Unit price: ${item.price.toFixed(2)}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono tabular-nums font-semibold text-slate-950">
                        ${(item.quantity * item.price).toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
