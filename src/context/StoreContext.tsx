import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_CATEGORIES, DEFAULT_PRODUCTS, DEFAULT_SETTINGS } from '../data/seedCatalog';
import { fetchPublicCatalog, fetchWishlistIds, toggleWishlistItem } from '../services/firestoreService';
import type { BannerDoc, CategoryDoc, ProductDoc, ReviewDoc, StoreSettingsDoc } from '../types/store';
import { type CartEntry, getEffectivePrice } from '../utils/commerce';
import { useAuth } from './AuthContext';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  products: ProductDoc[];
  categories: CategoryDoc[];
  banners: BannerDoc[];
  reviews: ReviewDoc[];
  settings: StoreSettingsDoc;
  hasFirestoreProducts: boolean;
  loadingCatalog: boolean;
  cart: CartEntry[];
  cartCount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: ProductDoc, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  clearCart: () => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  refreshCatalog: () => Promise<void>;
  toasts: ToastItem[];
  notify: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: string) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
}

const CART_STORAGE_KEY = 'ab_panel_store_cart_v1';

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user, authReady } = useAuth();
  const [products, setProducts] = useState<ProductDoc[]>(DEFAULT_PRODUCTS);
  const [categories, setCategories] = useState<CategoryDoc[]>(DEFAULT_CATEGORIES);
  const [banners, setBanners] = useState<BannerDoc[]>([]);
  const [reviews, setReviews] = useState<ReviewDoc[]>([]);
  const [settings, setSettings] = useState<StoreSettingsDoc>(DEFAULT_SETTINGS);
  const [hasFirestoreProducts, setHasFirestoreProducts] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [cart, setCart] = useState<CartEntry[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as CartEntry[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  const notify = useCallback((message: string, type: ToastItem['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const data = await fetchPublicCatalog();
      setProducts(data.products);
      setCategories(data.categories);
      setBanners(data.banners);
      setReviews(data.reviews);
      setSettings(data.settings);
      setHasFirestoreProducts(data.hasFirestoreProducts);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setWishlistIds([]);
      return;
    }
    void fetchWishlistIds(user.uid)
      .then(setWishlistIds)
      .catch(() => setWishlistIds([]));
  }, [authReady, user]);

  const addToCart = useCallback(
    (product: ProductDoc, quantity = 1) => {
      const unitPrice = getEffectivePrice(product.price, product.salePrice);
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.productId);
        if (existing) {
          return prev.map((i) =>
            i.productId === product.productId ? { ...i, quantity: Math.min(20, i.quantity + quantity) } : i
          );
        }
        return [
          ...prev,
          {
            productId: product.productId,
            title: product.title,
            imageURL: product.imageURL,
            categoryId: product.categoryId,
            unitPrice,
            regularPrice: product.price,
            quantity: Math.max(1, Math.min(20, quantity)),
          },
        ];
      });
      notify(`Added "${product.title}" to cart.`, 'success');
      setCartOpen(true);
    },
    [notify]
  );

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const updateCartQty = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity: Math.min(20, Math.floor(quantity)) } : i))
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        notify('Sign in to save items to your wishlist.', 'info');
        return;
      }
      const saved = wishlistIds.includes(productId);
      setWishlistIds((prev) => (saved ? prev.filter((id) => id !== productId) : [...prev, productId]));
      try {
        await toggleWishlistItem(user.uid, productId, saved);
        notify(saved ? 'Removed from wishlist.' : 'Saved to wishlist.', 'success');
      } catch {
        setWishlistIds((prev) => (saved ? [...prev, productId] : prev.filter((id) => id !== productId)));
        notify('Could not update wishlist. Please retry.', 'error');
      }
    },
    [notify, user, wishlistIds]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        banners,
        reviews,
        settings,
        hasFirestoreProducts,
        loadingCatalog,
        cart,
        cartCount,
        cartOpen,
        setCartOpen,
        addToCart,
        removeFromCart,
        updateCartQty,
        clearCart,
        wishlistIds,
        toggleWishlist,
        refreshCatalog,
        toasts,
        notify,
        dismissToast,
        searchOpen,
        setSearchOpen,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
