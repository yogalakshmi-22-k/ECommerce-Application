import type { AppView } from '../types';

interface FooterProps {
  onNavigate: (view: AppView, category?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <span className="font-display text-lg font-extrabold tracking-tight text-white">
              MONOLITH
            </span>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              Precision-engineered desktop instruments, studio audio gear, and everyday carry
              essentials built with honest materials and serviceable hardware.
            </p>
            <p className="mt-4 text-xs text-slate-400">
              Free shipping on orders over $150 · Cash on Delivery available nationwide
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Collections
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', 'Audio')}
                  className="cursor-pointer text-slate-400 transition-colors hover:text-white"
                >
                  Audio
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', 'Workspace')}
                  className="cursor-pointer text-slate-400 transition-colors hover:text-white"
                >
                  Workspace
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', 'Lighting')}
                  className="cursor-pointer text-slate-400 transition-colors hover:text-white"
                >
                  Lighting
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', 'Carry')}
                  className="cursor-pointer text-slate-400 transition-colors hover:text-white"
                >
                  Carry &amp; Travel
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Account &amp; Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog')}
                  className="cursor-pointer text-slate-400 transition-colors hover:text-white"
                >
                  All Products
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('orders')}
                  className="cursor-pointer text-slate-400 transition-colors hover:text-white"
                >
                  Track Orders
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="cursor-pointer text-slate-400 transition-colors hover:text-white"
                >
                  Account Profile
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="cursor-pointer text-slate-400 transition-colors hover:text-white"
                >
                  Admin Portal
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} MONOLITH Hardware Co. All rights reserved.</p>
          <p>Express Delivery · Cash on Delivery · 2-Year Hardware Warranty</p>
        </div>
      </div>
    </footer>
  );
}
