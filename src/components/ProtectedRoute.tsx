import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

function AuthLoadingScreen() {
  return (
    <div className="min-h-screen bg-[#090909] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-[#292929] border-t-[#E50920] rounded-full animate-spin" />
        <p className="text-sm text-[#A1A1AA]">Verifying session...</p>
      </div>
    </div>
  );
}

export function ProtectedRoute({ children, requireAdmin = false }: { children: ReactNode; requireAdmin?: boolean }) {
  const { user, authReady, isAdmin } = useAuth();
  const location = useLocation();

  if (!authReady) {
    return <AuthLoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#090909] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#181818] border border-[#292929] rounded-xl p-8 text-center">
          <ShieldAlert className="w-10 h-10 text-[#E50920] mx-auto mb-4" />
          <h1 className="font-display text-2xl font-bold uppercase tracking-wide mb-2">Admin Access Required</h1>
          <p className="text-sm text-[#A1A1AA] mb-6 leading-relaxed">
            Your account does not have administrator permissions to view this section.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link
              to="/dashboard"
              className="px-5 py-2.5 bg-[#E50920] hover:bg-[#FF263D] text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Customer Dashboard
            </Link>
            <Link
              to="/"
              className="px-5 py-2.5 bg-[#121212] border border-[#292929] hover:border-[#404040] text-white text-sm font-medium rounded-lg transition-colors"
            >
              Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
