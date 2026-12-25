import { type ReactNode } from 'react';
import { Gift, Home, Search, ShoppingBag, User, Wallet } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

const BOTTOM_NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/wallet', label: 'Wallet', icon: Wallet },
  { to: '/invite', label: 'Invite to earn', icon: Gift },
  { to: '/about', label: 'About', icon: User },
];

export function PublicLayout({
  children,
  hideBottomNav = false,
}: {
  children: ReactNode;
  hideBottomNav?: boolean;
}) {
  const { cartCount, setCartOpen, setSearchOpen } = useStore();
  const { user } = useAuth();
  const showBottom = !hideBottomNav && Boolean(user);

  return (
    <div className="min-h-screen flex flex-col bg-[#090909] text-white">
      {/* Minimal clean top header — navigation moved to bottom bar */}
      <header className="sticky top-0 z-40 h-14 bg-[#090909]/95 backdrop-blur-md border-b border-[#292929]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <BrandLogo compact />
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open product search"
              className="w-9 h-9 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-[#181818] flex items-center justify-center transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping cart with ${cartCount} items`}
              className="relative w-9 h-9 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-[#181818] flex items-center justify-center transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-[#E50920] text-white font-mono text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className={`flex-1 ${showBottom ? 'pb-24' : 'pb-10'}`}>{children}</main>

      {/* Fixed Bottom Navigation Bar: Home · Wallet · Invite to earn · About */}
      {showBottom && (
        <nav
          aria-label="Bottom navigation"
          className="fixed bottom-0 inset-x-0 z-40 h-16 bg-[#121212]/95 backdrop-blur-md border-t border-[#292929]"
        >
          <div className="max-w-lg mx-auto h-full grid grid-cols-4 items-center px-2">
            {BOTTOM_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 h-full px-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                    isActive ? 'text-[#E50920]' : 'text-[#A1A1AA] hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                    <span className="truncate max-w-full">{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
