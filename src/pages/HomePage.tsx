import { useState } from 'react';
import { ArrowRight, KeyRound, Package, ShieldCheck, ShoppingBag, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { filterAndSortProducts, formatCurrency } from '../utils/commerce';

type PanelFilter = 'all' | 'ff-panels' | 'pubg-panels' | 'creator-panels';

export function HomePage() {
  const { products, addToCart } = useStore();
  const { profile, user } = useAuth();
  const [filter, setFilter] = useState<PanelFilter>('all');

  const panelProducts = filterAndSortProducts(products, {
    categoryId: filter === 'all' ? undefined : filter,
    sort: 'newest',
  });

  const featuredPanels = panelProducts.slice(0, 6);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-8 animate-fade-in">
      {/* Compact Welcome & Quick Account Summary (No big hero photo banner!) */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#292929]">
        <div>
          <p className="text-xs uppercase tracking-[0.12em] text-[#FF263D] font-semibold mb-1">
            AB PANEL STORE
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">
            Welcome, {profile?.fullName || user?.displayName || 'Member'}
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Browse lawful FF, PUBG, and creator setup panels with verified manual checkout.
          </p>
        </div>

        <Link
          to="/wallet"
          className="inline-flex items-center gap-3 px-4 py-3 rounded-xl bg-[#181818] border border-[#292929] hover:border-[#404040] transition-colors shrink-0 self-start sm:self-auto"
        >
          <Wallet className="w-5 h-5 text-[#E50920]" />
          <div>
            <p className="text-[11px] text-[#A1A1AA]">Wallet Balance</p>
            <p className="font-mono text-base font-semibold text-white tabular-nums">
              {formatCurrency(profile?.walletBalance ?? 0)}
            </p>
          </div>
        </Link>
      </section>

      {/* Quick Action Bar */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          to="/codes"
          className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#181818] border border-[#292929] hover:border-[#E50920]/60 transition-colors"
        >
          <KeyRound className="w-4 h-4 text-[#E50920] shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-white truncate">My Codes</span>
        </Link>
        <Link
          to="/dashboard/orders"
          className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#181818] border border-[#292929] hover:border-[#E50920]/60 transition-colors"
        >
          <Package className="w-4 h-4 text-[#E50920] shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-white truncate">My Orders</span>
        </Link>
        <Link
          to="/wallet"
          className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#181818] border border-[#292929] hover:border-[#E50920]/60 transition-colors"
        >
          <Wallet className="w-4 h-4 text-[#E50920] shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-white truncate">Wallet History</span>
        </Link>
        <Link
          to="/products"
          className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#181818] border border-[#292929] hover:border-[#E50920]/60 transition-colors"
        >
          <ShoppingBag className="w-4 h-4 text-[#E50920] shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-white truncate">All Store Items</span>
        </Link>
      </section>

      {/* Panels Catalog Grid */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-white">
              Available Panels
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1AA] mt-0.5">
              Setup guides, HUD layouts, stream overlays, and tournament kits.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter panels"
            className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-1 bg-[#121212] border border-[#292929] rounded-lg w-full sm:w-auto"
          >
            {(
              [
                ['all', 'All'],
                ['ff-panels', 'FF'],
                ['pubg-panels', 'PUBG'],
                ['creator-panels', 'Creator'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                role="tab"
                type="button"
                aria-selected={filter === key}
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold text-center whitespace-nowrap transition-colors ${
                  filter === key ? 'bg-[#E50920] text-white' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Highlighted Quick Panel List */}
        {featuredPanels.length === 0 ? (
          <div className="p-10 text-center bg-[#121212] border border-[#292929] rounded-xl text-sm text-[#A1A1AA]">
            No panels match this filter yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredPanels.map((product) => (
              <ProductCard key={product.productId} product={product} />
            ))}
          </div>
        )}

        {/* Compact Buy Strip for FF & PUBG Panels */}
        <div className="p-5 bg-[#121212] border border-[#292929] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#E50920] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">100% Lawful Digital Resources</p>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                Sensitivity guides, HUD layouts, creator overlays, and tournament panels only. Zero cheats, hacks, or unauthorized mods.
              </p>
            </div>
          </div>
          {products[0] && (
            <button
              type="button"
              onClick={() => addToCart(products[0])}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E50920] hover:bg-[#FF263D] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Order Top Panel
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
