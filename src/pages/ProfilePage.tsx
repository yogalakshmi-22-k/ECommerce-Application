import { LogOut, Package, Shield, User as UserIcon } from 'lucide-react';
import type { AppView, User } from '../types';

interface ProfilePageProps {
  user: User | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onNavigate: (view: AppView) => void;
}

export function ProfilePage({
  user,
  onOpenAuth,
  onLogout,
  onNavigate,
}: ProfilePageProps) {
  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <UserIcon className="mx-auto h-10 w-10 text-slate-300" />
        <h1 className="font-display mt-4 text-2xl font-extrabold text-slate-950">
          Your Account Profile
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in or register an account to manage your profile, saved cart, and orders.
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
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              {user.role === 'admin' ? 'Administrator Account' : 'Customer Account'}
            </p>
            <h1 className="font-display mt-1 text-2xl font-extrabold text-slate-950">
              {user.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{user.email}</p>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-slate-200 p-4 text-left transition-colors hover:border-blue-600 hover:bg-slate-50"
          >
            <Package className="mt-0.5 h-5 w-5 text-blue-600" />
            <div>
              <h2 className="font-display text-sm font-bold text-slate-950">Order History</h2>
              <p className="mt-1 text-xs text-slate-600">
                Track shipments, view Cash on Delivery receipts, and inspect order items.
              </p>
            </div>
          </button>

          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-slate-200 p-4 text-left transition-colors hover:border-blue-600 hover:bg-slate-50"
            >
              <Shield className="mt-0.5 h-5 w-5 text-blue-600" />
              <div>
                <h2 className="font-display text-sm font-bold text-slate-950">Admin Dashboard</h2>
                <p className="mt-1 text-xs text-slate-600">
                  Manage catalog products, stock inventory, categories, and customer orders.
                </p>
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
