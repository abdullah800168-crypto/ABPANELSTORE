import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AdminPanel } from './admin/AdminPanel';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SearchOverlay } from './components/SearchOverlay';
import { ToastContainer } from './components/ToastContainer';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import { CustomerDashboard } from './customer/CustomerDashboard';
import { PublicLayout } from './layouts/PublicLayout';
import { EmailVerificationPage, ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages';
import { CategoriesPage } from './pages/CategoriesPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { CodesPage } from './pages/CodesPage';
import { HomePage } from './pages/HomePage';
import { AboutPage, ContactPage, FaqPage, PrivacyPolicyPage, RefundPolicyPage, TermsPage } from './pages/InfoPages';
import { InvitePage } from './pages/InvitePage';
import { OffersPage } from './pages/OffersPage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { ProductsPage } from './pages/ProductsPage';
import { WalletPage } from './pages/WalletPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function RootGate() {
  const { user, authReady } = useAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#090909] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#E50920] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <PublicLayout hideBottomNav>
        <LoginPage />
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <HomePage />
    </PublicLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <StoreProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              {/* Start on Login when signed out; show Home panels when signed in */}
              <Route path="/" element={<RootGate />} />

              {/* Bottom Nav & Protected Member Pages */}
              <Route
                path="/wallet"
                element={
                  <ProtectedRoute>
                    <PublicLayout>
                      <WalletPage />
                    </PublicLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/invite"
                element={
                  <ProtectedRoute>
                    <PublicLayout>
                      <InvitePage />
                    </PublicLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/codes"
                element={
                  <ProtectedRoute>
                    <PublicLayout>
                      <CodesPage />
                    </PublicLayout>
                  </ProtectedRoute>
                }
              />

              {/* Public Storefront */}
              <Route path="/products" element={<PublicLayout><ProductsPage /></PublicLayout>} />
              <Route path="/products/:productId" element={<PublicLayout><ProductDetailsPage /></PublicLayout>} />
              <Route path="/categories" element={<PublicLayout><CategoriesPage /></PublicLayout>} />
              <Route path="/offers" element={<PublicLayout><OffersPage /></PublicLayout>} />
              <Route path="/about" element={<PublicLayout><AboutPage /></PublicLayout>} />
              <Route path="/contact" element={<PublicLayout><ContactPage /></PublicLayout>} />
              <Route path="/faq" element={<PublicLayout><FaqPage /></PublicLayout>} />
              <Route path="/privacy-policy" element={<PublicLayout><PrivacyPolicyPage /></PublicLayout>} />
              <Route path="/terms" element={<PublicLayout><TermsPage /></PublicLayout>} />
              <Route path="/refund-policy" element={<PublicLayout><RefundPolicyPage /></PublicLayout>} />
              <Route path="/checkout" element={<PublicLayout><CheckoutPage /></PublicLayout>} />

              {/* Auth */}
              <Route path="/login" element={<PublicLayout hideBottomNav><LoginPage /></PublicLayout>} />
              <Route path="/register" element={<PublicLayout hideBottomNav><RegisterPage /></PublicLayout>} />
              <Route path="/forgot-password" element={<PublicLayout hideBottomNav><ForgotPasswordPage /></PublicLayout>} />
              <Route path="/verify-email" element={<PublicLayout hideBottomNav><EmailVerificationPage /></PublicLayout>} />

              {/* Protected Customer Dashboard */}
              <Route
                path="/dashboard/*"
                element={
                  <ProtectedRoute>
                    <CustomerDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Protected Admin Panel */}
              <Route
                path="/admin/*"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminPanel />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>

            <CartDrawer />
            <SearchOverlay />
            <ToastContainer />
          </BrowserRouter>
        </StoreProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
