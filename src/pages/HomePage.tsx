import { ArrowRight, Search } from 'lucide-react';
import { useState } from 'react';
import { ProductCard } from '../components/ProductCard';
import type { Category, Product } from '../types';

interface HomePageProps {
  products: Product[];
  categories: Category[];
  loading: boolean;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => Promise<void>;
  onBrowseCatalog: (options?: { category?: string; search?: string }) => void;
}

export function HomePage({
  products,
  categories,
  loading,
  onSelectProduct,
  onAddToCart,
  onBrowseCatalog,
}: HomePageProps) {
  const [heroSearch, setHeroSearch] = useState('');

  const featuredProducts = products.slice(0, 6);
  const newArrivals = products.slice(6, 9);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onBrowseCatalog({ search: heroSearch.trim() });
  };

  return (
    <div className="bg-white">
      {/* 1. Storefront Hero */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-600">
              Winter Studio Release
            </p>
            <h1 className="font-display text-balance mt-3 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
              Precision hardware for focused workspaces.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              CNC-machined acoustics, architectural task lighting, and structured carry goods
              engineered to endure daily studio work.
            </p>

            {/* Quick Search Bar */}
            <form onSubmit={handleSearchSubmit} className="mt-7 flex max-w-md gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search headphones, keyboards, lamps..."
                  aria-label="Search products"
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-950 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <button
                type="submit"
                className="h-11 cursor-pointer whitespace-nowrap shrink-0 rounded-lg bg-slate-950 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                Search
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onBrowseCatalog()}
                className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <span>Shop All Products</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onBrowseCatalog({ category: 'Audio' })}
                className="cursor-pointer whitespace-nowrap shrink-0 text-sm font-semibold text-slate-800 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-blue-600 hover:decoration-blue-600"
              >
                Explore Studio Audio
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <img
                src="/src/assets/images/hero_monolith_workspace_1796985539487.jpg"
                alt="Minimalist architectural studio desk with headphones, mechanical keyboard, and task lamp"
                referrerPolicy="no-referrer"
                className="aspect-[16/10] w-full object-cover lg:h-full lg:aspect-auto"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Popular Categories Strip */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
              Popular Categories
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Browse curated hardware organized by workspace discipline.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onBrowseCatalog()}
            className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            <span>View Full Catalog</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onBrowseCatalog({ category: cat.category_name })}
              className="group flex cursor-pointer flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-600 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <div>
                <span className="font-display text-sm font-bold text-slate-950 group-hover:text-blue-600">
                  {cat.category_name}
                </span>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                  {cat.description}
                </p>
              </div>
              <span className="tabular-nums mt-3 font-mono text-xs font-medium text-slate-500">
                {cat.product_count ?? 0} items
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Featured Collection Grid */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
              Featured Collection
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Flagship audio instruments, keyboards, lighting, and carry essentials.
            </p>
          </div>
          <span className="tabular-nums font-mono text-xs text-slate-500">
            Showing {featuredProducts.length} of {products.length} products
          </span>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-[360px] animate-pulse rounded-xl border border-slate-200 bg-slate-100"
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={onSelectProduct}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="border-t border-slate-200 bg-slate-50/70">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                  New Arrivals
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Latest additions to our studio hardware lineup.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onBrowseCatalog()}
                className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-slate-950 hover:text-blue-600"
              >
                <span>Browse All</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {newArrivals.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={onSelectProduct}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
