import { ArrowLeft, CheckCircle2, PackageCheck, Truck } from 'lucide-react';
import { useState } from 'react';
import { ProductVisual } from '../components/ProductVisual';
import { placeOrder } from '../services/api';
import type { CartState, Order, User } from '../types';

interface CheckoutPageProps {
  user: User;
  cart: CartState;
  onOrderPlaced: (order: Order) => Promise<void>;
  onBackToCatalog: () => void;
  onViewOrders: () => void;
}

export function CheckoutPage({
  user,
  cart,
  onOrderPlaced,
  onBackToCatalog,
  onViewOrders,
}: CheckoutPageProps) {
  const [fullName, setFullName] = useState(user.name);
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !phone.trim() || !street.trim() || !city.trim() || !postalCode.trim()) {
      setError('Please complete all shipping address fields.');
      return;
    }

    const formattedAddress = `${fullName.trim()} | ${phone.trim()} | ${street.trim()}, ${city.trim()} ${postalCode.trim()}`;

    setSubmitting(true);
    try {
      const res = await placeOrder({
        shipping_address: formattedAddress,
        payment_method: 'Cash on Delivery',
      });
      setConfirmedOrder(res.order);
      await onOrderPlaced(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="h-7 w-7 shrink-0" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Order Confirmed
              </p>
              <h1 className="font-display text-2xl font-extrabold text-slate-950">
                Thank you for your order, {user.name.split(' ')[0]}
              </h1>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-4">
            <div>
              <p className="text-xs text-slate-500">Order ID</p>
              <p className="font-mono tabular-nums mt-1 font-semibold text-slate-950">
                #{String(confirmedOrder.id).padStart(5, '0')}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Status</p>
              <p className="mt-1 font-semibold text-blue-600">{confirmedOrder.order_status}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Payment</p>
              <p className="mt-1 font-semibold text-slate-950">{confirmedOrder.payment_method}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Amount</p>
              <p className="font-mono tabular-nums mt-1 font-semibold text-slate-950">
                ${confirmedOrder.total_amount.toFixed(2)}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Shipping Destination
            </h2>
            <p className="mt-1.5 text-sm text-slate-800">{confirmedOrder.shipping_address}</p>
          </div>

          <div className="mt-6 border-t border-slate-200 pt-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Ordered Items
            </h2>
            <ul className="mt-3 divide-y divide-slate-100">
              {confirmedOrder.items.map((item) => (
                <li key={item.id} className="flex items-center justify-between py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-14 overflow-hidden rounded-md border border-slate-200 bg-[#F4F5F7]">
                      <ProductVisual
                        src={item.image}
                        alt={item.product_name}
                        className="h-full w-full"
                      />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-950">{item.product_name}</p>
                      <p className="tabular-nums text-xs text-slate-500">
                        Qty {item.quantity} × ${item.price.toFixed(2)}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono tabular-nums font-semibold text-slate-950">
                    ${(item.price * item.quantity).toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onViewOrders}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
            >
              <PackageCheck className="h-4 w-4" />
              <span>Track Order Status</span>
            </button>
            <button
              type="button"
              onClick={onBackToCatalog}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBackToCatalog}
        className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Catalog</span>
      </button>

      <h1 className="font-display mt-4 text-3xl font-extrabold tracking-tight text-slate-950">
        Checkout
      </h1>

      {cart.items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-12 text-center">
          <p className="text-sm font-medium text-slate-700">Your shopping cart is empty.</p>
          <button
            type="button"
            onClick={onBackToCatalog}
            className="mt-4 cursor-pointer rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
          >
            Browse Products
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Shipping & Payment Form */}
          <form onSubmit={handleSubmit} className="space-y-8 lg:col-span-7">
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-slate-950">
                Shipping Address
              </h2>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Recipient Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 234-5678"
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Street Address
                  </label>
                  <input
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="742 Evergreen Terrace, Suite 4B"
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="San Francisco"
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="94107"
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-slate-950">
                Payment Method
              </h2>
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-blue-600 bg-blue-50/50 p-4">
                <input
                  type="radio"
                  checked
                  readOnly
                  name="paymentMethod"
                  id="cod"
                  className="mt-1 h-4 w-4 accent-blue-600"
                />
                <label htmlFor="cod" className="flex-1 cursor-pointer">
                  <span className="block text-sm font-bold text-slate-950">
                    Cash on Delivery (COD)
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-600">
                    Pay in cash or mobile terminal upon courier delivery. Order stock is reserved
                    immediately upon confirmation.
                  </span>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="h-12 w-full cursor-pointer rounded-lg bg-blue-600 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? 'Placing Order...' : `Place Order ($${cart.total.toFixed(2)})`}
            </button>
          </form>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="font-display text-lg font-bold text-slate-950">Order Summary</h2>
              <ul className="mt-4 divide-y divide-slate-200">
                {cart.items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-14 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-white">
                        <ProductVisual
                          src={item.image}
                          alt={item.product_name}
                          className="h-full w-full"
                        />
                      </div>
                      <div>
                        <p className="line-clamp-1 text-sm font-semibold text-slate-950">
                          {item.product_name}
                        </p>
                        <p className="tabular-nums text-xs text-slate-500">
                          Qty {item.quantity} × ${item.price.toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono tabular-nums text-sm font-semibold text-slate-950">
                      ${item.line_total.toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums font-medium text-slate-950">
                    ${cart.subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Express Shipping</span>
                  <span className="font-mono tabular-nums font-medium text-slate-950">
                    {cart.shipping === 0 ? 'Free' : `$${cart.shipping.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-950">
                  <span>Total Due on Delivery</span>
                  <span className="font-mono tabular-nums">${cart.total.toFixed(2)}</span>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
                <Truck className="h-4 w-4 text-blue-600" />
                <span>Estimated dispatch within 24 hours of confirmation.</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
