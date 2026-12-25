import { useState, type ReactNode } from 'react';
import {
  BarChart3,
  CreditCard,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  Receipt,
  Settings,
  ShoppingBag,
  Star,
  Store,
  Tag,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderKanban },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/transactions', label: 'Transactions', icon: Receipt },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/coupons', label: 'Coupons', icon: Tag },
  { to: '/admin/reviews', label: 'Reviews', icon: Star },
  { to: '/admin/banners', label: 'Banners', icon: ImageIcon },
  { to: '/admin/support', label: 'Support', icon: LifeBuoy },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
  { to: '/admin/profile', label: 'Admin Profile', icon: UserCog },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 border-b border-[#292929] flex items-center justify-between">
        <Link to="/admin" onClick={() => setOpen(false)}>
          <BrandLogo compact />
        </Link>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close admin sidebar" className="lg:hidden text-[#A1A1AA]">
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="px-5 py-3 border-b border-[#292929]">
        <p className="text-[11px] uppercase tracking-wider text-[#FF263D] font-semibold">Administrator</p>
        <p className="text-xs text-[#A1A1AA] truncate mt-0.5">{user?.email}</p>
      </div>
      <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-[#E50920] text-white' : 'text-[#A1A1AA] hover:text-white hover:bg-[#181818]'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-t border-[#292929] space-y-1">
        <Link to="/" className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-[#A1A1AA] hover:text-white hover:bg-[#181818]">
          <Store className="w-4 h-4" />
          View Storefront
        </Link>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/');
          }}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-[#A1A1AA] hover:text-[#FF263D] hover:bg-[#181818]"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090909] text-white flex">
      <aside className="hidden lg:block w-64 shrink-0 bg-[#121212] border-r border-[#292929] sticky top-0 h-screen">
        {sidebar}
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/75" onClick={() => setOpen(false)} />
          <aside className="relative z-10 w-64 bg-[#121212] border-r border-[#292929] h-full">{sidebar}</aside>
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden h-14 px-4 bg-[#121212] border-b border-[#292929] flex items-center justify-between sticky top-0 z-30">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open admin menu" className="p-1.5 text-white">
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-display text-lg font-bold uppercase tracking-wide">Admin Panel</span>
          <Link to="/" className="text-xs text-[#A1A1AA]">Store</Link>
        </header>
        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto animate-fade-in">{children}</main>
      </div>
    </div>
  );
}
