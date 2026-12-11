import { Plus, Check } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '../types';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  onAddToCart: (product: Product) => Promise<void>;
}

export function ProductCard({ product, onSelect, onAddToCart }: ProductCardProps) {
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const inStock = product.stock > 0;

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!inStock || adding) return;
    setAdding(true);
    try {
      await onAddToCart(product);
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1400);
    } finally {
      setAdding(false);
    }
  };

  return (
    <article
      onClick={() => onSelect(product)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(product);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`View ${product.product_name}`}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4F5F7]">
        <ProductVisual
          src={product.image}
          alt={product.product_name}
          className="h-full w-full transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-medium uppercase tracking-wider text-slate-600">
              {product.category_name}
            </span>
            <span aria-hidden="true">·</span>
            <span className={inStock ? 'text-slate-600' : 'font-medium text-rose-600'}>
              {inStock ? `${product.stock} in stock` : 'Out of stock'}
            </span>
          </div>

          <h3 className="font-display mt-1.5 line-clamp-1 text-base font-semibold text-slate-950">
            {product.product_name}
          </h3>
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-600">
            {product.description}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <span className="font-mono tabular-nums text-[15px] font-semibold text-slate-950">
            ${product.price.toFixed(2)}
          </span>

          <button
            type="button"
            disabled={!inStock || adding}
            onClick={handleQuickAdd}
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              !inStock
                ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                : justAdded
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-950 text-white hover:bg-blue-600'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>{adding ? 'Adding...' : 'Add to Cart'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
