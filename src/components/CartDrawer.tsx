import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { calculateSubtotal, formatCurrency } from '../utils/commerce';
import { SafeImage } from './SafeImage';

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateCartQty, removeFromCart, clearCart } = useStore();
  if (!cartOpen) return null;

  const subtotal = calculateSubtotal(cart);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs"
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className="relative z-10 w-full max-w-md bg-[#121212] border-l border-[#292929] h-full flex flex-col shadow-2xl animate-fade-in"
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#292929]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#E50920]" />
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide">Your Cart</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping cart"
            className="w-9 h-9 rounded-lg border border-[#292929] text-[#A1A1AA] hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <ShoppingBag className="w-12 h-12 text-[#292929] mb-4" />
              <p className="text-base font-medium text-white mb-1">Your cart is empty</p>
              <p className="text-sm text-[#A1A1AA] mb-6 max-w-xs">
                Browse our digital graphics, wallpapers, UI templates, and gaming accessories.
              </p>
              <Link
                to="/products"
                onClick={() => setCartOpen(false)}
                className="px-5 py-2.5 bg-[#E50920] hover:bg-[#FF263D] text-white text-sm font-semibold rounded-lg transition-colors"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.productId} className="flex gap-4 p-3.5 bg-[#181818] border border-[#292929] rounded-xl">
                <SafeImage
                  src={item.imageURL}
                  alt={item.title}
                  className="w-20 h-16 rounded-lg object-cover shrink-0 bg-[#090909]"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/products/${item.productId}`}
                      onClick={() => setCartOpen(false)}
                      className="text-sm font-semibold text-white hover:text-[#FF263D] truncate"
                    >
                      {item.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      aria-label={`Remove ${item.title}`}
                      className="text-[#A1A1AA] hover:text-[#FF263D] p-1 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="font-mono text-xs text-[#A1A1AA] tabular-nums mt-0.5">
                    {formatCurrency(item.unitPrice)} each
                  </p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#292929] rounded-lg overflow-hidden bg-[#121212]">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                        aria-label={`Decrease quantity for ${item.title}`}
                        className="w-8 h-7 flex items-center justify-center text-[#A1A1AA] hover:text-white"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center font-mono text-xs tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                        aria-label={`Increase quantity for ${item.title}`}
                        className="w-8 h-7 flex items-center justify-center text-[#A1A1AA] hover:text-white"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-mono text-sm font-semibold text-white tabular-nums">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-[#292929] bg-[#090909]/80 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#A1A1AA]">Subtotal</span>
              <span className="font-mono text-lg font-semibold text-white tabular-nums">
                {formatCurrency(subtotal)}
              </span>
            </div>
            <p className="text-xs text-[#A1A1AA]">
              Discounts and coupon codes apply on the checkout screen.
            </p>
            <div className="flex flex-col gap-2.5">
              <Link
                to="/checkout"
                onClick={() => setCartOpen(false)}
                className="w-full py-3 bg-[#E50920] hover:bg-[#FF263D] text-white text-sm font-semibold rounded-lg text-center transition-colors"
              >
                Proceed to Checkout
              </Link>
              <button
                type="button"
                onClick={clearCart}
                className="w-full py-2 text-xs text-[#A1A1AA] hover:text-white transition-colors"
              >
                Clear cart
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
