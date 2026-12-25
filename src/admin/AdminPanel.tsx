import { useCallback, useEffect, useState } from 'react';
import { Database } from 'lucide-react';
import { Link, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { fetchAdminDashboardData, formatFirestoreDate, seedStarterCatalog } from '../services/firestoreService';
import type {
  AdminLogDoc,
  CouponDoc,
  OrderDoc,
  PaymentDoc,
  SupportTicketDoc,
  TransactionDoc,
  UserProfile,
} from '../types/store';
import { formatCurrency } from '../utils/commerce';
import {
  AdminBannersView,
  AdminCategoriesView,
  AdminCouponsView,
  AdminProductsView,
  AdminReviewsView,
} from './AdminCatalogViews';
import { AdminLayout } from './AdminLayout';
import {
  AdminAnalyticsView,
  AdminCustomersView,
  AdminOrdersView,
  AdminPaymentsView,
  AdminProfileLogsView,
  AdminSettingsView,
  AdminSupportView,
  AdminTransactionsView,
} from './AdminOperationsViews';

export function AdminPanel() {
  const { user, authReady, isAdmin } = useAuth();
  const { products, hasFirestoreProducts, refreshCatalog, notify } = useStore();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [orders, setOrders] = useState<OrderDoc[]>([]);
  const [payments, setPayments] = useState<PaymentDoc[]>([]);
  const [transactions, setTransactions] = useState<TransactionDoc[]>([]);
  const [tickets, setTickets] = useState<SupportTicketDoc[]>([]);
  const [coupons, setCoupons] = useState<CouponDoc[]>([]);
  const [logs, setLogs] = useState<AdminLogDoc[]>([]);
  const [seeding, setSeeding] = useState(false);

  const loadData = useCallback(async () => {
    if (!authReady || !isAdmin) return;
    try {
      const data = await fetchAdminDashboardData();
      setUsers(data.users);
      setOrders(data.orders);
      setPayments(data.payments);
      setTransactions(data.transactions);
      setTickets(data.tickets);
      setCoupons(data.coupons);
      setLogs(data.logs);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load admin records.', 'error');
    }
  }, [authReady, isAdmin, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const pendingOrders = orders.filter((o) => ['Pending', 'Awaiting Payment', 'Payment Under Review', 'Processing'].includes(o.orderStatus)).length;
  const completedOrders = orders.filter((o) => o.orderStatus === 'Completed').length;
  const pendingPayments = payments.filter((p) => p.verificationStatus === 'Under Review').length;
  const verifiedPayments = payments.filter((p) => p.verificationStatus === 'Approved');
  const verifiedRevenue = verifiedPayments.reduce((sum, p) => sum + p.amount, 0);

  return (
    <AdminLayout>
      <Routes>
        <Route
          index
          element={
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">
                    Admin Dashboard
                  </h1>
                  <p className="text-sm text-[#A1A1AA]">Live overview of customers, orders, verified payments, and store catalog.</p>
                </div>
                {!hasFirestoreProducts && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={async () => {
                      if (!user) return;
                      setSeeding(true);
                      try {
                        await seedStarterCatalog(user.uid, user.email || '');
                        await refreshCatalog();
                        await loadData();
                        notify('Starter digital catalog initialized in Firestore.', 'success');
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Unable to seed catalog.', 'error');
                      } finally {
                        setSeeding(false);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#E50920] hover:bg-[#FF263D] text-white text-xs font-semibold rounded-lg"
                  >
                    <Database className="w-4 h-4" />
                    {seeding ? 'Initializing...' : 'Load Starter Catalog to Firestore'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Customers', value: String(users.length) },
                  { label: 'Total Products', value: String(products.length) },
                  { label: 'Total Orders', value: String(orders.length) },
                  { label: 'Pending Orders', value: String(pendingOrders) },
                  { label: 'Completed Orders', value: String(completedOrders) },
                  { label: 'Pending Payments', value: String(pendingPayments) },
                  { label: 'Verified Payments', value: String(verifiedPayments.length) },
                  { label: 'Verified Revenue', value: formatCurrency(verifiedRevenue) },
                ].map((k) => (
                  <div key={k.label} className="p-5 bg-[#181818] border border-[#292929] rounded-xl">
                    <p className="text-xs text-[#A1A1AA] mb-1.5">{k.label}</p>
                    <p className="font-mono text-2xl font-semibold text-white tabular-nums">{k.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[#181818] border border-[#292929] rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#292929] flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-white">Recent Orders</h2>
                    <Link to="/admin/orders" className="text-xs text-[#A1A1AA] hover:text-white">Manage</Link>
                  </div>
                  {orders.length === 0 ? (
                    <p className="p-8 text-xs text-[#A1A1AA] text-center">No orders placed yet.</p>
                  ) : (
                    <div className="divide-y divide-[#292929]">
                      {orders.slice(0, 5).map((o) => (
                        <div key={o.orderId} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                          <div>
                            <p className="font-mono text-white font-semibold">{o.orderId}</p>
                            <p className="text-[#A1A1AA]">{o.customerName} · {o.orderStatus}</p>
                          </div>
                          <span className="font-mono text-white tabular-nums">{formatCurrency(o.total)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#181818] border border-[#292929] rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#292929] flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-white">Recent Customers</h2>
                    <Link to="/admin/customers" className="text-xs text-[#A1A1AA] hover:text-white">Manage</Link>
                  </div>
                  {users.length === 0 ? (
                    <p className="p-8 text-xs text-[#A1A1AA] text-center">No customer signups yet.</p>
                  ) : (
                    <div className="divide-y divide-[#292929]">
                      {users.slice(0, 5).map((u) => (
                        <div key={u.uid} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <p className="text-white font-medium truncate">{u.fullName}</p>
                            <p className="text-[#A1A1AA] truncate">{u.email}</p>
                          </div>
                          <span className="text-[#A1A1AA] shrink-0">{formatFirestoreDate(u.createdAt)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          }
        />
        <Route path="products" element={<AdminProductsView onReload={loadData} />} />
        <Route path="categories" element={<AdminCategoriesView />} />
        <Route path="orders" element={<AdminOrdersView orders={orders} onReload={loadData} />} />
        <Route path="payments" element={<AdminPaymentsView payments={payments} orders={orders} onReload={loadData} />} />
        <Route path="transactions" element={<AdminTransactionsView transactions={transactions} />} />
        <Route path="customers" element={<AdminCustomersView users={users} onReload={loadData} />} />
        <Route path="coupons" element={<AdminCouponsView coupons={coupons} onReload={loadData} />} />
        <Route path="reviews" element={<AdminReviewsView />} />
        <Route path="banners" element={<AdminBannersView />} />
        <Route path="support" element={<AdminSupportView tickets={tickets} onReload={loadData} />} />
        <Route path="analytics" element={<AdminAnalyticsView orders={orders} payments={payments} />} />
        <Route path="settings" element={<AdminSettingsView />} />
        <Route path="profile" element={<AdminProfileLogsView logs={logs} />} />
      </Routes>
    </AdminLayout>
  );
}
