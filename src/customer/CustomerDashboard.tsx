import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  Clock,
  CreditCard,
  MailWarning,
  Send,
  Upload,
} from 'lucide-react';
import { Link, Route, Routes, useParams } from 'react-router-dom';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  cancelCustomerOrder,
  createSupportTicket,
  fetchCustomerOrders,
  fetchCustomerPayments,
  fetchCustomerTickets,
  fetchCustomerTransactions,
  fetchOrderById,
  fetchTicketMessages,
  fetchUserNotifications,
  formatFirestoreDate,
  markNotificationRead,
  sendTicketMessage,
  submitManualPayment,
  uploadImageAsset,
} from '../services/firestoreService';
import type {
  NotificationDoc,
  OrderDoc,
  PaymentDoc,
  SupportTicketDoc,
  TicketCategory,
  TicketMessageDoc,
  TransactionDoc,
} from '../types/store';
import { canCustomerCancelOrder, canCustomerSubmitPayment, formatCurrency } from '../utils/commerce';
import { CustomerLayout } from './CustomerLayout';

export function CustomerDashboard() {
  const { user, profile, authReady, sendVerification, refreshProfile, updateCustomerProfile, resetPassword } = useAuth();
  const { settings, notify } = useStore();

  const [orders, setOrders] = useState<OrderDoc[]>([]);
  const [payments, setPayments] = useState<PaymentDoc[]>([]);
  const [transactions, setTransactions] = useState<TransactionDoc[]>([]);
  const [notifications, setNotifications] = useState<NotificationDoc[]>([]);
  const [tickets, setTickets] = useState<SupportTicketDoc[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    if (!authReady || !user) return;
    setLoading(true);
    try {
      const [o, p, tx, n, t] = await Promise.all([
        fetchCustomerOrders(user.uid),
        fetchCustomerPayments(user.uid),
        fetchCustomerTransactions(user.uid),
        fetchUserNotifications(user.uid),
        fetchCustomerTickets(user.uid),
      ]);
      setOrders(o);
      setPayments(p);
      setTransactions(tx);
      setNotifications(n);
      setTickets(t);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load account records.', 'error');
    } finally {
      setLoading(false);
    }
  }, [authReady, notify, user]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const pendingOrders = orders.filter((o) => ['Pending', 'Awaiting Payment', 'Payment Under Review', 'Processing'].includes(o.orderStatus)).length;
  const completedOrders = orders.filter((o) => o.orderStatus === 'Completed').length;

  return (
    <CustomerLayout unreadCount={unreadCount}>
      {user && !user.emailVerified && (
        <div className="mb-6 p-4 rounded-xl bg-[#181818] border border-[#E50920]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-white">
            <MailWarning className="w-4 h-4 text-[#FF263D] shrink-0 mt-0.5" />
            <span>Your email is not yet verified. Verify it before placing new orders or submitting payment references.</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                await sendVerification();
                notify('Verification email sent.', 'success');
              }}
              className="px-3 py-1.5 rounded-lg bg-[#E50920] text-white text-xs font-semibold"
            >
              Resend Email
            </button>
            <button
              type="button"
              onClick={() => void refreshProfile()}
              className="px-3 py-1.5 rounded-lg border border-[#292929] text-xs text-[#A1A1AA] hover:text-white"
            >
              Refresh
            </button>
          </div>
        </div>
      )}

      <Routes>
        <Route
          index
          element={
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <SafeImage
                    src={profile?.photoURL || user?.photoURL || ''}
                    alt={profile?.fullName || 'Customer avatar'}
                    className="w-14 h-14 rounded-full object-cover border border-[#292929]"
                  />
                  <div>
                    <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">
                      Welcome, {profile?.fullName || user?.displayName || 'Customer'}
                    </h1>
                    <p className="text-sm text-[#A1A1AA]">Manage your orders, payments, wallet, and support requests.</p>
                  </div>
                </div>
                <Link
                  to="/products"
                  className="px-5 py-2.5 bg-[#E50920] hover:bg-[#FF263D] text-white text-sm font-semibold rounded-lg whitespace-nowrap self-start sm:self-auto"
                >
                  Browse Store
                </Link>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Orders', value: String(orders.length) },
                  { label: 'Pending / Active', value: String(pendingOrders) },
                  { label: 'Completed', value: String(completedOrders) },
                  { label: 'Wallet Balance', value: formatCurrency(profile?.walletBalance ?? 0) },
                ].map((stat) => (
                  <div key={stat.label} className="p-5 bg-[#181818] border border-[#292929] rounded-xl">
                    <p className="text-xs text-[#A1A1AA] mb-1.5">{stat.label}</p>
                    <p className="font-mono text-2xl font-semibold text-white tabular-nums">{stat.value}</p>
                  </div>
                ))}
              </div>

              <div className="bg-[#181818] border border-[#292929] rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-[#292929] flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">Recent Orders</h2>
                  <Link to="/dashboard/orders" className="text-xs text-[#A1A1AA] hover:text-white">View all</Link>
                </div>
                {loading ? (
                  <p className="p-6 text-sm text-[#A1A1AA]">Loading orders...</p>
                ) : orders.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#A1A1AA]">
                    You haven’t placed any orders yet.{' '}
                    <Link to="/products" className="text-white underline hover:text-[#FF263D]">Explore products</Link>.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="text-xs text-[#A1A1AA] border-b border-[#292929]">
                        <tr>
                          <th className="px-6 py-3 font-medium">Order ID</th>
                          <th className="px-6 py-3 font-medium">Date</th>
                          <th className="px-6 py-3 font-medium">Total</th>
                          <th className="px-6 py-3 font-medium">Payment</th>
                          <th className="px-6 py-3 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#292929]">
                        {orders.slice(0, 5).map((o) => (
                          <tr key={o.orderId} className="hover:bg-[#121212]/60">
                            <td className="px-6 py-3.5 font-mono text-xs text-white">
                              <Link to={`/dashboard/orders/${o.orderId}`} className="hover:text-[#FF263D] underline">
                                {o.orderId}
                              </Link>
                            </td>
                            <td className="px-6 py-3.5 text-xs text-[#A1A1AA]">{formatFirestoreDate(o.createdAt)}</td>
                            <td className="px-6 py-3.5 font-mono text-xs text-white tabular-nums">{formatCurrency(o.total)}</td>
                            <td className="px-6 py-3.5 text-xs text-[#A1A1AA]">{o.paymentStatus}</td>
                            <td className="px-6 py-3.5 text-xs text-white">{o.orderStatus}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          }
        />

        <Route
          path="orders"
          element={
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">My Orders</h1>
                <p className="text-sm text-[#A1A1AA] mt-1">Select any order to submit manual payment details or inspect status history.</p>
              </div>
              <div className="bg-[#181818] border border-[#292929] rounded-xl overflow-hidden">
                {orders.length === 0 ? (
                  <div className="p-12 text-center text-sm text-[#A1A1AA]">No orders found.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="text-xs text-[#A1A1AA] border-b border-[#292929]">
                        <tr>
                          <th className="px-5 py-3 font-medium">Order ID</th>
                          <th className="px-5 py-3 font-medium">Items</th>
                          <th className="px-5 py-3 font-medium">Date</th>
                          <th className="px-5 py-3 font-medium">Total</th>
                          <th className="px-5 py-3 font-medium">Payment</th>
                          <th className="px-5 py-3 font-medium">Order Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#292929]">
                        {orders.map((o) => (
                          <tr key={o.orderId} className="hover:bg-[#121212]/60">
                            <td className="px-5 py-3.5 font-mono text-xs">
                              <Link to={`/dashboard/orders/${o.orderId}`} className="text-white hover:text-[#FF263D] underline">
                                {o.orderId}
                              </Link>
                            </td>
                            <td className="px-5 py-3.5 text-xs text-[#A1A1AA] max-w-[200px] truncate">
                              {o.items.map((i) => i.title).join(', ')}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-[#A1A1AA] whitespace-nowrap">{formatFirestoreDate(o.createdAt)}</td>
                            <td className="px-5 py-3.5 font-mono text-xs text-white tabular-nums whitespace-nowrap">{formatCurrency(o.total)}</td>
                            <td className="px-5 py-3.5 text-xs text-[#A1A1AA] whitespace-nowrap">{o.paymentStatus}</td>
                            <td className="px-5 py-3.5 text-xs text-white whitespace-nowrap">{o.orderStatus}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          }
        />

        <Route
          path="orders/:orderId"
          element={
            <CustomerOrderDetailView
              settings={settings}
              onUpdated={loadAll}
            />
          }
        />

        <Route
          path="wallet"
          element={
            <div className="space-y-6">
              <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">My Wallet</h1>
              <div className="p-7 bg-[#181818] border border-[#292929] rounded-xl">
                <p className="text-xs text-[#A1A1AA] mb-1">Available Store Balance</p>
                <p className="font-mono text-4xl font-semibold text-white tabular-nums">
                  {formatCurrency(profile?.walletBalance ?? 0)}
                </p>
                <p className="text-xs text-[#A1A1AA] mt-2">
                  Wallet credits and refunds are posted exclusively by store administrators after verification.
                </p>
              </div>
              <div className="bg-[#181818] border border-[#292929] rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-[#292929] text-sm font-semibold text-white">Wallet &amp; Verified Ledger</div>
                {transactions.length === 0 ? (
                  <p className="p-8 text-sm text-[#A1A1AA] text-center">No verified transactions recorded yet.</p>
                ) : (
                  <div className="divide-y divide-[#292929]">
                    {transactions.map((tx) => (
                      <div key={tx.transactionId} className="px-6 py-4 flex items-center justify-between gap-4 text-sm">
                        <div>
                          <p className="text-white font-medium">{tx.description}</p>
                          <p className="text-xs text-[#A1A1AA] font-mono mt-0.5">{tx.transactionId} · {formatFirestoreDate(tx.createdAt)}</p>
                        </div>
                        <span className="font-mono text-white tabular-nums shrink-0">{formatCurrency(tx.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          }
        />

        <Route
          path="payments"
          element={
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">Payment History</h1>
                <p className="text-sm text-[#A1A1AA] mt-1">Review all manual transfer references you submitted for verification.</p>
              </div>
              <div className="bg-[#181818] border border-[#292929] rounded-xl overflow-hidden">
                {payments.length === 0 ? (
                  <p className="p-10 text-sm text-[#A1A1AA] text-center">No manual payment submissions yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="text-xs text-[#A1A1AA] border-b border-[#292929]">
                        <tr>
                          <th className="px-5 py-3 font-medium">Payment ID</th>
                          <th className="px-5 py-3 font-medium">Order</th>
                          <th className="px-5 py-3 font-medium">Method</th>
                          <th className="px-5 py-3 font-medium">Reference</th>
                          <th className="px-5 py-3 font-medium">Amount</th>
                          <th className="px-5 py-3 font-medium">Verification</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#292929]">
                        {payments.map((p) => (
                          <tr key={p.paymentId}>
                            <td className="px-5 py-3.5 font-mono text-xs text-white">{p.paymentId}</td>
                            <td className="px-5 py-3.5 font-mono text-xs">
                              <Link to={`/dashboard/orders/${p.orderId}`} className="text-[#A1A1AA] hover:text-white underline">
                                {p.orderId}
                              </Link>
                            </td>
                            <td className="px-5 py-3.5 text-xs text-[#A1A1AA]">{p.method}</td>
                            <td className="px-5 py-3.5 font-mono text-xs text-white">{p.transactionReference}</td>
                            <td className="px-5 py-3.5 font-mono text-xs text-white tabular-nums">{formatCurrency(p.amount)}</td>
                            <td className="px-5 py-3.5 text-xs text-white">{p.verificationStatus}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          }
        />

        <Route
          path="profile"
          element={
            <CustomerProfileView
              onSave={async (data) => {
                await updateCustomerProfile(data);
                notify('Profile updated.', 'success');
              }}
            />
          }
        />

        <Route
          path="notifications"
          element={
            <div className="space-y-6">
              <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">Notifications</h1>
              <div className="bg-[#181818] border border-[#292929] rounded-xl divide-y divide-[#292929]">
                {notifications.length === 0 ? (
                  <p className="p-10 text-sm text-[#A1A1AA] text-center">No notifications right now.</p>
                ) : (
                  notifications.map((n) => (
                    <div key={n.notificationId} className={`p-5 flex items-start justify-between gap-4 ${n.isRead ? 'opacity-70' : ''}`}>
                      <div className="flex items-start gap-3">
                        <Bell className={`w-4 h-4 mt-1 shrink-0 ${n.isRead ? 'text-[#A1A1AA]' : 'text-[#E50920]'}`} />
                        <div>
                          <p className="text-sm font-semibold text-white">{n.title}</p>
                          <p className="text-xs text-[#A1A1AA] mt-0.5 leading-relaxed">{n.message}</p>
                          <p className="text-[11px] text-[#A1A1AA]/70 mt-1">{formatFirestoreDate(n.createdAt)}</p>
                        </div>
                      </div>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={async () => {
                            await markNotificationRead(n.notificationId);
                            await loadAll();
                          }}
                          className="text-xs text-white hover:text-[#FF263D] whitespace-nowrap shrink-0"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          }
        />

        <Route
          path="support"
          element={<CustomerSupportView tickets={tickets} onRefresh={loadAll} />}
        />

        <Route
          path="settings"
          element={
            <div className="space-y-6 max-w-2xl">
              <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">Account Settings</h1>
              <div className="p-6 bg-[#181818] border border-[#292929] rounded-xl space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-white">Order Update Notifications</p>
                    <p className="text-xs text-[#A1A1AA]">Receive in-app updates when order or payment status changes.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={profile?.notifyOrders ?? true}
                    onChange={async (e) => {
                      await updateCustomerProfile({ notifyOrders: e.target.checked });
                      notify('Preference saved.', 'success');
                    }}
                    className="w-4 h-4 accent-[#E50920]"
                  />
                </div>
                <div className="flex items-center justify-between gap-4 pt-4 border-t border-[#292929]">
                  <div>
                    <p className="text-sm font-semibold text-white">Store Offer Updates</p>
                    <p className="text-xs text-[#A1A1AA]">Allow promotional notifications inside your account.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={profile?.notifyOffers ?? false}
                    onChange={async (e) => {
                      await updateCustomerProfile({ notifyOffers: e.target.checked });
                      notify('Preference saved.', 'success');
                    }}
                    className="w-4 h-4 accent-[#E50920]"
                  />
                </div>
                <div className="pt-4 border-t border-[#292929] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-white">Password Reset</p>
                    <p className="text-xs text-[#A1A1AA]">Send a password reset email to {user?.email}.</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!user?.email) return;
                      try {
                        await resetPassword(user.email);
                        notify('Password reset link sent to your email.', 'success');
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Unable to send reset link.', 'error');
                      }
                    }}
                    className="px-4 py-2 rounded-lg bg-[#121212] border border-[#292929] hover:border-[#404040] text-xs font-semibold text-white whitespace-nowrap"
                  >
                    Send Reset Email
                  </button>
                </div>
              </div>
            </div>
          }
        />
      </Routes>
    </CustomerLayout>
  );
}

function CustomerOrderDetailView({
  settings,
  onUpdated,
}: {
  settings: ReturnType<typeof useStore>['settings'];
  onUpdated: () => Promise<void>;
}) {
  const { orderId } = useParams();
  const { user, profile } = useAuth();
  const { notify } = useStore();
  const [order, setOrder] = useState<OrderDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [txRef, setTxRef] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    try {
      const data = await fetchOrderById(orderId);
      setOrder(data);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  if (loading) return <p className="text-sm text-[#A1A1AA]">Loading order details...</p>;
  if (!order) {
    return (
      <div className="p-8 bg-[#181818] border border-[#292929] rounded-xl text-center">
        <p className="text-white font-semibold mb-2">Order not found</p>
        <Link to="/dashboard/orders" className="text-sm text-[#FF263D] underline">Back to My Orders</Link>
      </div>
    );
  }

  const payConfig = settings.paymentMethods?.find((m) => m.name === order.paymentMethod);

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (txRef.trim().length < 4) {
      notify('Enter a valid transaction reference ID (at least 4 characters).', 'error');
      return;
    }
    setSubmitting(true);
    try {
      let proofURL = '';
      if (proofFile) {
        proofURL = await uploadImageAsset(`payment-proofs/${user.uid}`, proofFile);
      }
      await submitManualPayment({
        orderId: order.orderId,
        userId: user.uid,
        customerName: profile?.fullName || user.displayName || 'Customer',
        method: order.paymentMethod,
        transactionReference: txRef.trim(),
        amount: order.total,
        proofURL,
        existingHistory: order.statusHistory,
      });
      setTxRef('');
      setProofFile(null);
      await loadOrder();
      await onUpdated();
      notify('Payment reference submitted! Your order is now Payment Under Review.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not submit payment reference.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/dashboard/orders" className="inline-flex items-center gap-1.5 text-sm text-[#A1A1AA] hover:text-white">
        <ArrowLeft className="w-4 h-4" />
        Back to Orders
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-mono text-2xl sm:text-3xl font-bold text-white">{order.orderId}</h1>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Placed {formatFirestoreDate(order.createdAt)} · Method: {order.paymentMethod}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="text-[#A1A1AA]">Payment: <strong className="text-white">{order.paymentStatus}</strong></span>
          <span aria-hidden="true">·</span>
          <span className="text-[#A1A1AA]">Status: <strong className="text-white">{order.orderStatus}</strong></span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="p-6 bg-[#181818] border border-[#292929] rounded-xl space-y-4">
            <h2 className="text-sm font-semibold text-white">Ordered Items</h2>
            <div className="divide-y divide-[#292929]">
              {order.items.map((item) => (
                <div key={item.productId} className="py-3 flex items-center gap-3">
                  <SafeImage src={item.imageURL} alt={item.title} className="w-14 h-11 rounded object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{item.title}</p>
                    <p className="text-xs text-[#A1A1AA] tabular-nums">Qty {item.quantity} × {formatCurrency(item.unitPrice)}</p>
                  </div>
                  <span className="font-mono text-sm text-white tabular-nums">{formatCurrency(item.unitPrice * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-[#292929] space-y-1.5 text-sm">
              <div className="flex justify-between text-[#A1A1AA]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatCurrency(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                  <span className="font-mono tabular-nums">-{formatCurrency(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-white font-semibold pt-1.5">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatCurrency(order.total)}</span>
              </div>
            </div>
          </div>

          <div className="p-6 bg-[#181818] border border-[#292929] rounded-xl space-y-4">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#E50920]" />
              Order Status History
            </h2>
            <div className="space-y-3">
              {(order.statusHistory ?? []).map((ev, i) => (
                <div key={`${ev.at}-${i}`} className="text-xs border-b border-[#292929] last:border-0 pb-3 last:pb-0">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="font-semibold text-white">{ev.status}</span>
                    <span className="text-[#A1A1AA]">{formatFirestoreDate(ev.at)}</span>
                  </div>
                  <p className="text-[#A1A1AA]">{ev.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          {canCustomerSubmitPayment(order.orderStatus) ? (
            <form onSubmit={handlePaymentSubmit} className="p-6 bg-[#181818] border border-[#292929] rounded-xl space-y-4">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#E50920]" />
                <h2 className="text-sm font-semibold text-white">Submit {order.paymentMethod} Payment</h2>
              </div>

              {payConfig && (
                <div className="p-3.5 rounded-lg bg-[#121212] border border-[#292929] text-xs space-y-1">
                  <p className="text-[#A1A1AA]">Account: <span className="text-white font-medium">{payConfig.accountTitle}</span></p>
                  <p className="text-[#A1A1AA]">Number / IBAN: <span className="font-mono text-white">{payConfig.accountNumber}</span></p>
                  <p className="text-[#A1A1AA] pt-1 leading-relaxed">{payConfig.instructions}</p>
                </div>
              )}

              <div>
                <label htmlFor="tx-ref" className="block text-xs text-[#A1A1AA] mb-1.5">Transaction Reference / TID *</label>
                <input
                  id="tx-ref"
                  type="text"
                  required
                  minLength={4}
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                  placeholder="Enter exact TID from receipt"
                  className="w-full h-10 px-3.5 rounded-lg bg-[#121212] border border-[#292929] font-mono text-xs text-white focus:outline-none focus:border-[#E50920]"
                />
              </div>

              <div>
                <label htmlFor="proof-upload" className="block text-xs text-[#A1A1AA] mb-1.5">Payment Screenshot (Optional)</label>
                <label
                  htmlFor="proof-upload"
                  className="flex items-center justify-center gap-2 h-11 rounded-lg bg-[#121212] border border-dashed border-[#292929] hover:border-[#404040] text-xs text-[#A1A1AA] cursor-pointer px-3"
                >
                  <Upload className="w-4 h-4" />
                  <span className="truncate">{proofFile ? proofFile.name : 'Choose JPG, PNG, or WebP (max 5 MB)'}</span>
                </label>
                <input
                  id="proof-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 bg-[#E50920] hover:bg-[#FF263D] disabled:opacity-50 text-white text-sm font-semibold rounded-lg"
              >
                {submitting ? 'Submitting...' : 'Submit for Manual Review'}
              </button>

              <p className="text-[11px] text-[#A1A1AA] flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-[#E50920] shrink-0 mt-0.5" />
                <span>Submission moves your order to Payment Under Review. It is not automatically verified.</span>
              </p>
            </form>
          ) : (
            <div className="p-6 bg-[#181818] border border-[#292929] rounded-xl text-sm">
              <div className="flex items-center gap-2 text-white font-semibold mb-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#E50920]" />
                Payment Status: {order.paymentStatus}
              </div>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                {order.orderStatus === 'Payment Under Review'
                  ? 'Your transfer reference has been received and is awaiting admin review.'
                  : order.orderStatus === 'Completed'
                    ? 'This order is completed. Contact support if you need assistance.'
                    : `Current order status: ${order.orderStatus}.`}
              </p>
            </div>
          )}

          {canCustomerCancelOrder(order.orderStatus) && (
            <button
              type="button"
              onClick={async () => {
                await cancelCustomerOrder(order);
                await loadOrder();
                await onUpdated();
                notify('Order cancelled.', 'info');
              }}
              className="w-full py-2.5 rounded-lg border border-[#292929] text-xs text-[#A1A1AA] hover:text-[#FF263D] hover:border-[#E50920]/40"
            >
              Cancel Pending Order
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function CustomerProfileView({
  onSave,
}: {
  onSave: (data: { fullName?: string; phone?: string; photoURL?: string }) => Promise<void>;
}) {
  const { user, profile } = useAuth();
  const { notify } = useStore();
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    try {
      const url = await uploadImageAsset(`avatars/${user.uid}`, file);
      await onSave({ photoURL: url });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to upload avatar.', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">My Profile</h1>
      <div className="p-6 bg-[#181818] border border-[#292929] rounded-xl space-y-6">
        <div className="flex items-center gap-4">
          <SafeImage
            src={profile?.photoURL || user?.photoURL || ''}
            alt="Profile avatar"
            className="w-16 h-16 rounded-full object-cover border border-[#292929]"
          />
          <div>
            <label htmlFor="avatar-upload" className="inline-block px-4 py-2 rounded-lg bg-[#121212] border border-[#292929] hover:border-[#404040] text-xs font-semibold text-white cursor-pointer">
              {uploading ? 'Uploading...' : 'Change Avatar'}
            </label>
            <input id="avatar-upload" type="file" accept="image/*" className="hidden" onChange={handleAvatar} />
            <p className="text-[11px] text-[#A1A1AA] mt-1">JPG, PNG, or WebP under 5 MB.</p>
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            try {
              await onSave({ fullName: fullName.trim(), phone: phone.trim() });
            } finally {
              setSaving(false);
            }
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="prof-name" className="block text-xs text-[#A1A1AA] mb-1.5">Display Name</label>
            <input
              id="prof-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-10 px-3.5 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white focus:outline-none focus:border-[#E50920]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1.5">Email Address</label>
            <input
              type="email"
              readOnly
              value={user?.email || ''}
              className="w-full h-10 px-3.5 rounded-lg bg-[#121212]/60 border border-[#292929] text-sm text-[#A1A1AA]"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs text-[#A1A1AA] mb-1.5">Phone / WhatsApp</label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03XX-XXXXXXX"
              className="w-full h-10 px-3.5 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white focus:outline-none focus:border-[#E50920]"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#E50920] hover:bg-[#FF263D] disabled:opacity-50 text-white text-sm font-semibold rounded-lg"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}

function CustomerSupportView({
  tickets,
  onRefresh,
}: {
  tickets: SupportTicketDoc[];
  onRefresh: () => Promise<void>;
}) {
  const { user, profile } = useAuth();
  const { notify } = useStore();
  const [category, setCategory] = useState<TicketCategory>('Order Issue');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [selected, setSelected] = useState<SupportTicketDoc | null>(null);
  const [messages, setMessages] = useState<TicketMessageDoc[]>([]);
  const [reply, setReply] = useState('');

  const openTicket = async (t: SupportTicketDoc) => {
    setSelected(t);
    const msgs = await fetchTicketMessages(t.ticketId);
    setMessages(msgs);
  };

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">Support Tickets</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!user) return;
              await createSupportTicket({
                userId: user.uid,
                userName: profile?.fullName || user.displayName || 'Customer',
                userEmail: user.email || '',
                category,
                subject: subject.trim(),
                description: description.trim(),
              });
              setSubject('');
              setDescription('');
              await onRefresh();
              notify('Support ticket opened.', 'success');
            }}
            className="p-5 bg-[#181818] border border-[#292929] rounded-xl space-y-3.5"
          >
            <h2 className="text-sm font-semibold text-white">Open New Ticket</h2>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TicketCategory)}
              className="w-full h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white"
            >
              {['Order Issue', 'Payment Verification', 'Product Question', 'Account Help', 'Refund Request', 'General'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="text"
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Ticket subject"
              className="w-full h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white"
            />
            <textarea
              rows={3}
              required
              minLength={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your issue..."
              className="w-full p-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white"
            />
            <button type="submit" className="w-full py-2.5 bg-[#E50920] hover:bg-[#FF263D] text-white text-sm font-semibold rounded-lg">
              Submit Ticket
            </button>
          </form>

          <div className="bg-[#181818] border border-[#292929] rounded-xl divide-y divide-[#292929]">
            {tickets.length === 0 ? (
              <p className="p-6 text-xs text-[#A1A1AA] text-center">No support tickets yet.</p>
            ) : (
              tickets.map((t) => (
                <button
                  key={t.ticketId}
                  type="button"
                  onClick={() => void openTicket(t)}
                  className={`w-full p-4 text-left hover:bg-[#121212] transition-colors ${selected?.ticketId === t.ticketId ? 'bg-[#121212]' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#A1A1AA] mb-1">
                    <span className="font-mono">{t.ticketId}</span>
                    <span className="text-white">{t.status}</span>
                  </div>
                  <p className="text-sm font-medium text-white truncate">{t.subject}</p>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#181818] border border-[#292929] rounded-xl p-6 min-h-[340px] flex flex-col">
          {!selected ? (
            <div className="flex-1 flex items-center justify-center text-sm text-[#A1A1AA]">
              Select a ticket to view conversation history.
            </div>
          ) : (
            <>
              <div className="pb-4 border-b border-[#292929]">
                <p className="font-mono text-xs text-[#A1A1AA]">{selected.ticketId} · {selected.category} · {selected.status}</p>
                <h3 className="text-lg font-semibold text-white mt-1">{selected.subject}</h3>
                <p className="text-sm text-[#A1A1AA] mt-2">{selected.description}</p>
              </div>
              <div className="flex-1 py-4 space-y-3 overflow-y-auto max-h-80">
                {messages.map((m) => (
                  <div
                    key={m.messageId}
                    className={`p-3.5 rounded-lg text-sm ${
                      m.senderRole === 'admin'
                        ? 'bg-[#E50920]/10 border border-[#E50920]/30'
                        : 'bg-[#121212] border border-[#292929]'
                    }`}
                  >
                    <p className="text-xs text-[#A1A1AA] mb-1">
                      <strong className="text-white">{m.senderName}</strong> · {m.senderRole === 'admin' ? 'Support' : 'You'}
                    </p>
                    <p className="text-white/90">{m.body}</p>
                  </div>
                ))}
              </div>
              {selected.status !== 'Closed' && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!user || !reply.trim()) return;
                    await sendTicketMessage({
                      ticketId: selected.ticketId,
                      senderId: user.uid,
                      senderName: profile?.fullName || user.displayName || 'Customer',
                      senderRole: 'customer',
                      body: reply.trim(),
                    });
                    setReply('');
                    setMessages(await fetchTicketMessages(selected.ticketId));
                  }}
                  className="pt-3 border-t border-[#292929] flex gap-2"
                >
                  <input
                    type="text"
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Write a reply..."
                    className="flex-1 h-10 px-3.5 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white"
                  />
                  <button
                    type="submit"
                    aria-label="Send reply"
                    className="h-10 px-4 rounded-lg bg-[#E50920] hover:bg-[#FF263D] text-white inline-flex items-center gap-1.5 text-sm font-semibold"
                  >
                    <Send className="w-4 h-4" />
                    Send
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
