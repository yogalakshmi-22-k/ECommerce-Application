import { ArrowLeft, Check, Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import { useState } from 'react';
import { ProductVisual } from '../components/ProductVisual';
import type { Product } from '../types';

interface ProductDetailPageProps {
  product: Product;
  onBack: () => void;
  onAddToCart: (product: Product, quantity: number) => Promise<void>;
  onBuyNow: (product: Product, quantity: number) => Promise<void>;
}

export function ProductDetailPage({
  product,
  onBack,
  onAddToCart,
  onBuyNow,
}: ProductDetailPageProps) {
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [added, setAdded] = useState(false);

  const inStock = product.stock > 0;
  const maxQty = Math.max(1, product.stock);

  const handleAdd = async () => {
    if (!inStock || submitting) return;
    setSubmitting(true);
    try {
      await onAddToCart(product, quantity);
      setAdded(true);
      setTimeout(() => setAdded(false), 1600);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDirectCheckout = async () => {
    if (!inStock || submitting) return;
    setSubmitting(true);
    try {
      await onBuyNow(product, quantity);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Catalog</span>
      </button>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Sticky Gallery */}
        <div className="lg:col-span-7">
          <div className="sticky top-24 overflow-hidden rounded-2xl border border-slate-200 bg-[#F4F5F7]">
            <div className="aspect-[4/3] w-full">
              <ProductVisual
                src={product.image}
                alt={product.product_name}
                className="h-full w-full"
              />
            </div>
          </div>
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold uppercase tracking-wider text-blue-600">
                {product.category_name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-mono">SKU #{String(product.id).padStart(4, '0')}</span>
            </div>

            <h1 className="font-display text-balance mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              {product.product_name}
            </h1>

            <div className="mt-4 flex items-baseline justify-between border-b border-slate-100 pb-5">
              <span className="font-mono tabular-nums text-2xl font-bold text-slate-950">
                ${product.price.toFixed(2)}
              </span>
              <span
                className={`tabular-nums text-xs font-semibold ${
                  inStock ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {inStock ? `${product.stock} available in stock` : 'Currently Out of Stock'}
              </span>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-slate-600 sm:text-base">
              {product.description}
            </p>

            {/* Quantity Stepper */}
            <div className="mt-7">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Quantity
              </label>
              <div className="mt-2 inline-flex items-center rounded-lg border border-slate-300 bg-white">
                <button
                  type="button"
                  disabled={!inStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="tabular-nums flex h-10 w-12 items-center justify-center border-x border-slate-200 font-mono text-sm font-semibold text-slate-950">
                  {inStock ? quantity : 0}
                </span>
                <button
                  type="button"
                  disabled={!inStock || quantity >= maxQty}
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  aria-label="Increase quantity"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Primary Actions */}
            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                disabled={!inStock || submitting}
                onClick={handleAdd}
                className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-slate-950 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                {added ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Added to Shopping Cart</span>
                  </>
                ) : (
                  <span>{inStock ? (submitting ? 'Adding...' : 'Add to Cart') : 'Out of Stock'}</span>
                )}
              </button>

              {inStock && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDirectCheckout}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-950 hover:bg-slate-50"
                >
                  Proceed to Checkout
                </button>
              )}
            </div>

            {/* Fulfillment Notes */}
            <div className="mt-7 space-y-3 border-t border-slate-100 pt-5 text-xs text-slate-600">
              <div className="flex items-start gap-2.5">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>
                  Free express shipping on orders over $150. Cash on Delivery supported at checkout.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>2-year MONOLITH hardware warranty and 30-day studio trial returns.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
