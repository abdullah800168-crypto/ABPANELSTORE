import { useState } from 'react';
import { CheckCircle2, Info, ShieldCheck, ShoppingBag, Tag } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { createCustomerOrder, fetchCouponByCode } from '../services/firestoreService';
import type { CouponDoc } from '../types/store';
import { calculateOrderTotals, formatCurrency, type PaymentMethodName } from '../utils/commerce';

export function CheckoutPage() {
  const { cart, clearCart, settings, notify } = useStore();
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const paymentOptions = (settings.paymentMethods ?? []).filter((m) => m.enabled);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodName>(
    paymentOptions[0]?.name || 'Easypaisa'
  );
  const [customerName, setCustomerName] = useState(profile?.fullName || user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponDoc | null>(null);
  const [couponMsg, setCouponMsg] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [placing, setPlacing] = useState(false);

  const totals = calculateOrderTotals(cart, appliedCoupon);
  const activePaymentInfo = paymentOptions.find((m) => m.name === selectedMethod);

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <ShoppingBag className="w-12 h-12 text-[#292929] mx-auto mb-4" />
        <h1 className="font-display text-3xl font-bold uppercase text-white mb-2">Your Cart Is Empty</h1>
        <p className="text-sm text-[#A1A1AA] mb-6">Add products before proceeding to checkout.</p>
        <Link to="/products" className="inline-block px-6 py-3 bg-[#E50920] hover:bg-[#FF263D] text-white text-sm font-semibold rounded-lg">
          Explore Products
        </Link>
      </div>
    );
  }

  const handleApplyCoupon = async () => {
    if (!user) {
      notify('Please sign in before applying a coupon code.', 'info');
      return;
    }
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    setCouponMsg('');
    try {
      const coupon = await fetchCouponByCode(couponInput);
      const next = calculateOrderTotals(cart, coupon);
      if (coupon && next.couponValid) {
        setAppliedCoupon(coupon);
        setCouponMsg(next.couponMessage);
        notify(next.couponMessage, 'success');
      } else {
        setAppliedCoupon(null);
        setCouponMsg(next.couponMessage || 'Invalid or expired coupon code.');
      }
    } catch {
      setCouponMsg('Could not verify coupon code right now.');
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    if (!user.emailVerified) {
      notify('Please verify your email address before placing an order.', 'error');
      navigate('/verify-email');
      return;
    }
    if (!customerName.trim()) {
      notify('Please enter your full name.', 'error');
      return;
    }
    setPlacing(true);
    try {
      const orderId = await createCustomerOrder({
        userId: user.uid,
        customerName: customerName.trim(),
        customerEmail: user.email || '',
        customerPhone: customerPhone.trim(),
        items: cart.map((i) => ({
          productId: i.productId,
          title: i.title,
          imageURL: i.imageURL,
          unitPrice: i.unitPrice,
          quantity: i.quantity,
        })),
        subtotal: totals.subtotal,
        discount: totals.discount,
        couponCode: appliedCoupon && totals.couponValid ? appliedCoupon.code : undefined,
        total: totals.total,
        paymentMethod: selectedMethod,
      });
      clearCart();
      notify(`Order ${orderId} created! Submit your payment reference to start review.`, 'success');
      navigate(`/dashboard/orders/${orderId}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create order.', 'error');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 animate-fade-in">
      <div className="mb-8">
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight text-white">Checkout</h1>
        <p className="text-sm text-[#A1A1AA] mt-1">
          Orders remain in Awaiting Payment until you submit your transfer reference and an admin verifies it.
        </p>
      </div>

      <form onSubmit={handleConfirmOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Customer Details */}
          <div className="p-6 bg-[#181818] border border-[#292929] rounded-xl space-y-4">
            <h2 className="text-base font-semibold text-white">1. Customer Details</h2>
            {!user && (
              <div className="p-3.5 rounded-lg bg-[#121212] border border-[#292929] text-xs text-[#A1A1AA]">
                Please <Link to="/login" state={{ from: '/checkout' }} className="text-white underline hover:text-[#FF263D]">sign in</Link> to place an order and track payment verification.
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-name" className="block text-xs text-[#A1A1AA] mb-1.5">Full Name</label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full h-10 px-3.5 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white focus:outline-none focus:border-[#E50920]"
                />
              </div>
              <div>
                <label htmlFor="chk-phone" className="block text-xs text-[#A1A1AA] mb-1.5">Phone / WhatsApp</label>
                <input
                  id="chk-phone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="w-full h-10 px-3.5 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white focus:outline-none focus:border-[#E50920]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1.5">Email Address</label>
              <input
                type="email"
                readOnly
                value={user?.email || 'Sign in required'}
                className="w-full h-10 px-3.5 rounded-lg bg-[#121212]/60 border border-[#292929] text-sm text-[#A1A1AA]"
              />
            </div>
          </div>

          {/* Payment Method Selection */}
          <div className="p-6 bg-[#181818] border border-[#292929] rounded-xl space-y-4">
            <h2 className="text-base font-semibold text-white">2. Select Manual Payment Method (Pakistan)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {paymentOptions.map((method) => {
                const active = selectedMethod === method.name;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setSelectedMethod(method.name)}
                    className={`p-3.5 rounded-lg border text-left transition-colors ${
                      active
                        ? 'bg-[#E50920]/10 border-[#E50920] text-white'
                        : 'bg-[#121212] border-[#292929] text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    <p className="text-sm font-semibold">{method.name}</p>
                    <p className="text-[11px] opacity-80 mt-0.5">Manual review</p>
                  </button>
                );
              })}
            </div>

            {activePaymentInfo && (
              <div className="p-4 rounded-lg bg-[#121212] border border-[#292929] space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#A1A1AA]">Account Holder</span>
                  <span className="text-white font-medium">{activePaymentInfo.accountTitle}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#A1A1AA]">Account / IBAN</span>
                  <span className="font-mono text-white tabular-nums">{activePaymentInfo.accountNumber}</span>
                </div>
                {activePaymentInfo.bankName && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#A1A1AA]">Bank</span>
                    <span className="text-white">{activePaymentInfo.bankName}</span>
                  </div>
                )}
                <p className="text-[#A1A1AA] pt-2 border-t border-[#292929] leading-relaxed flex items-start gap-2">
                  <Info className="w-4 h-4 text-[#E50920] shrink-0 mt-0.5" />
                  <span>{activePaymentInfo.instructions}</span>
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5 p-6 bg-[#181818] border border-[#292929] rounded-xl space-y-5 lg:sticky lg:top-24">
          <h2 className="text-base font-semibold text-white">Order Summary</h2>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.productId} className="flex items-center gap-3">
                <SafeImage src={item.imageURL} alt={item.title} className="w-12 h-10 rounded-md object-cover shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-white truncate">{item.title}</p>
                  <p className="text-[11px] text-[#A1A1AA] tabular-nums">Qty {item.quantity}</p>
                </div>
                <span className="font-mono text-xs text-white tabular-nums">
                  {formatCurrency(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon */}
          <div className="pt-4 border-t border-[#292929] space-y-2">
            <label htmlFor="coupon-code" className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
              <Tag className="w-3.5 h-3.5" />
              Coupon Code
            </label>
            <div className="flex gap-2">
              <input
                id="coupon-code"
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="ENTER CODE"
                className="flex-1 h-9 px-3 rounded-lg bg-[#121212] border border-[#292929] font-mono text-xs text-white uppercase focus:outline-none focus:border-[#E50920]"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={checkingCoupon}
                className="h-9 px-4 rounded-lg bg-[#121212] border border-[#292929] hover:border-[#404040] text-xs font-semibold text-white"
              >
                {checkingCoupon ? '...' : 'Apply'}
              </button>
            </div>
            {couponMsg && (
              <p className={`text-xs flex items-center gap-1.5 ${totals.couponValid ? 'text-emerald-400' : 'text-[#FF263D]'}`}>
                {totals.couponValid && <CheckCircle2 className="w-3.5 h-3.5" />}
                {couponMsg}
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-[#292929] space-y-2 text-sm">
            <div className="flex justify-between text-[#A1A1AA]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatCurrency(totals.subtotal)}</span>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount</span>
                <span className="font-mono tabular-nums">-{formatCurrency(totals.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-white font-semibold pt-2 border-t border-[#292929] text-base">
              <span>Final Total</span>
              <span className="font-mono tabular-nums">{formatCurrency(totals.total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={placing}
            className="w-full py-3 bg-[#E50920] hover:bg-[#FF263D] disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {placing ? 'Creating Order...' : 'Confirm Order'}
          </button>

          <p className="text-[11px] text-[#A1A1AA] flex items-start gap-2 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[#E50920] shrink-0 mt-0.5" />
            <span>After confirming, you will submit your transaction reference on the order page. Orders are never marked paid automatically.</span>
          </p>
        </div>
      </form>
    </div>
  );
}
