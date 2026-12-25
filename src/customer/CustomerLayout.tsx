import { useState, type ReactNode } from 'react';
import {
  Bell,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  Store,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

const ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/orders', label: 'My Orders', icon: Package },
  { to: '/dashboard/wallet', label: 'My Wallet', icon: Wallet },
  { to: '/dashboard/payments', label: 'Payment History', icon: CreditCard },
  { to: '/dashboard/profile', label: 'My Profile', icon: User },
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { to: '/dashboard/support', label: 'Support', icon: LifeBuoy },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export function CustomerLayout({ children, unreadCount = 0 }: { children: ReactNode; unreadCount?: number }) {
  const { logout, isAdmin, profile, user } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 border-b border-[#292929] flex items-center justify-between">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <BrandLogo compact />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden text-[#A1A1AA] hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 border-b border-[#292929]">
        <p className="text-sm font-semibold text-white truncate">{profile?.fullName || user?.displayName || 'Customer'}</p>
        <p className="text-xs text-[#A1A1AA] truncate">{user?.email}</p>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Customer dashboard navigation">
        {ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-[#E50920] text-white' : 'text-[#A1A1AA] hover:text-white hover:bg-[#181818]'
              }`
            }
          >
            <span className="flex items-center gap-3">
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </span>
            {label === 'Notifications' && unreadCount > 0 && (
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white/15 text-white tabular-nums">
                {unreadCount}
              </span>
            )}
          </NavLink>
        ))}

        {isAdmin && (
          <Link
            to="/admin"
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#FF263D] hover:bg-[#181818] mt-3 border border-[#292929]"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            Admin Panel
          </Link>
        )}
      </nav>

      <div className="p-3 border-t border-[#292929] space-y-1">
        <Link
          to="/"
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-[#A1A1AA] hover:text-white hover:bg-[#181818]"
        >
          <Store className="w-4 h-4 shrink-0" />
          Back to Store
        </Link>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-[#A1A1AA] hover:text-[#FF263D] hover:bg-[#181818]"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090909] text-white flex">
      <aside className="hidden lg:block w-64 shrink-0 bg-[#121212] border-r border-[#292929] sticky top-0 h-screen">
        {navContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/75" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 bg-[#121212] border-r border-[#292929] h-full">{navContent}</aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden h-14 px-4 bg-[#121212] border-b border-[#292929] flex items-center justify-between sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open customer navigation"
            className="text-white p-1.5"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-display text-lg font-bold uppercase tracking-wide">Account</span>
          <Link to="/" className="text-xs text-[#A1A1AA] hover:text-white">Store</Link>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto animate-fade-in">{children}</main>
      </div>
    </div>
  );
}
