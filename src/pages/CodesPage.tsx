import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { fetchCustomerOrders, formatFirestoreDate } from '../services/firestoreService';
import type { OrderDoc } from '../types/store';
import { formatCurrency } from '../utils/commerce';

interface PurchasedEntry {
  key: string;
  orderId: string;
  productId: string;
  title: string;
  imageURL: string;
  quantity: number;
  unitPrice: number;
  orderTotal: number;
  paymentStatus: OrderDoc['paymentStatus'];
  orderStatus: OrderDoc['orderStatus'];
  paymentMethod: OrderDoc['paymentMethod'];
  dateLabel: string;
  deliveryNote: string;
}

function getStatusBadgeClass(status: OrderDoc['orderStatus']): string {
  switch (status) {
    case 'Completed':
      return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300';
    case 'Processing':
      return 'bg-sky-500/10 border-sky-500/30 text-sky-300';
    case 'Cancelled':
    case 'Refunded':
      return 'bg-[#E50920]/10 border-[#E50920]/30 text-[#FF263D]';
    default:
      return 'bg-amber-500/10 border-amber-500/30 text-amber-300';
  }
}

export function CodesPage() {
  const { user } = useAuth();
  const { notify } = useStore();
  const [orders, setOrders] = useState<OrderDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [queryText, setQueryText] = useState('');

  const loadOrders = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const list = await fetchCustomerOrders(user.uid);
      setOrders(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load purchase history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, [user?.uid]);

  const entries = useMemo<PurchasedEntry[]>(() => {
    const rows: PurchasedEntry[] = [];
    for (const order of orders) {
      const dateLabel = formatFirestoreDate(order.createdAt);
      const deliveryNote =
        order.paymentStatus === 'Verified' || order.orderStatus === 'Completed'
          ? order.internalNote || 'Verified order — open Order Details for delivery info.'
          : order.orderStatus === 'Payment Under Review'
            ? 'Payment submitted and awaiting manual admin verification.'
            : order.orderStatus === 'Cancelled' || order.orderStatus === 'Refunded'
              ? 'No active access code issued for this order.'
              : 'Submit payment reference on Order Details to start review.';

      for (const item of order.items ?? []) {
        rows.push({
          key: `${order.orderId}-${item.productId}`,
          orderId: order.orderId,
          productId: item.productId,
          title: item.title,
          imageURL: item.imageURL,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          orderTotal: order.total,
          paymentStatus: order.paymentStatus,
          orderStatus: order.orderStatus,
          paymentMethod: order.paymentMethod,
          dateLabel,
          deliveryNote,
        });
      }
    }
    return rows;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.orderId.toLowerCase().includes(q) ||
        item.orderStatus.toLowerCase().includes(q)
    );
  }, [entries, queryText]);

  const verifiedCount = orders.filter(
    (o) => o.paymentStatus === 'Verified' || o.orderStatus === 'Completed'
  ).length;

  const copyRef = async (orderId: string) => {
    try {
      await navigator.clipboard.writeText(orderId);
      notify(`Order reference ${orderId} copied.`, 'success');
    } catch {
      notify('Unable to copy reference.', 'error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.12em] text-[#FF263D] font-semibold mb-1">
            Purchase Record
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">
            My Codes &amp; Purchases
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            See everything you have ordered so far, along with payment status and verified order references.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadOrders()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#181818] border border-[#292929] hover:border-[#404040] text-xs font-medium text-white self-start sm:self-auto transition-colors disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <section className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="p-4 bg-[#181818] border border-[#292929] rounded-xl">
          <p className="text-[11px] sm:text-xs text-[#A1A1AA]">Total Orders</p>
          <p className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums mt-1">
            {orders.length}
          </p>
        </div>
        <div className="p-4 bg-[#181818] border border-[#292929] rounded-xl">
          <p className="text-[11px] sm:text-xs text-[#A1A1AA]">Items Purchased</p>
          <p className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums mt-1">
            {entries.reduce((sum, e) => sum + e.quantity, 0)}
          </p>
        </div>
        <div className="p-4 bg-[#181818] border border-[#292929] rounded-xl">
          <p className="text-[11px] sm:text-xs text-[#A1A1AA]">Verified</p>
          <p className="font-mono text-xl sm:text-2xl font-bold text-emerald-300 tabular-nums mt-1">
            {verifiedCount}
          </p>
        </div>
      </section>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Search by product name, order ID, or status..."
          aria-label="Search purchased items"
          className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#121212] border border-[#292929] text-sm text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#E50920]"
        />
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#E50920]/10 border border-[#E50920]/40 text-xs text-[#FF263D]">
          {error}
        </div>
      )}

      {/* Purchased Items List */}
      {loading ? (
        <div className="p-10 text-center bg-[#181818] border border-[#292929] rounded-xl text-sm text-[#A1A1AA]">
          Loading your purchase history...
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-10 text-center bg-[#181818] border border-[#292929] rounded-xl space-y-3">
          <KeyRound className="w-9 h-9 text-[#A1A1AA] mx-auto" />
          <p className="text-base font-semibold text-white">
            {entries.length === 0 ? 'No purchases yet' : 'No matching purchases found'}
          </p>
          <p className="text-xs text-[#A1A1AA] max-w-sm mx-auto">
            {entries.length === 0
              ? 'Every panel or digital resource you order will appear here with its verified order reference and status.'
              : 'Try clearing your search term to see all past orders.'}
          </p>
          {entries.length === 0 && (
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E50920] hover:bg-[#FF263D] text-white text-xs font-semibold transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Browse Panels
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => {
            const isVerified =
              entry.paymentStatus === 'Verified' || entry.orderStatus === 'Completed';
            return (
              <article
                key={entry.key}
                className="p-4 sm:p-5 bg-[#181818] border border-[#292929] rounded-2xl flex flex-col sm:flex-row gap-4"
              >
                <div className="w-full sm:w-20 h-36 sm:h-20 rounded-xl overflow-hidden bg-[#121212] border border-[#292929] shrink-0">
                  <SafeImage
                    src={entry.imageURL}
                    alt={entry.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-sm sm:text-base font-semibold text-white truncate">
                        {entry.title}
                      </h2>
                      <p className="text-xs text-[#A1A1AA] mt-0.5">
                        {entry.dateLabel} · Qty {entry.quantity} · {entry.paymentMethod}
                      </p>
                    </div>
                    <p className="font-mono text-sm font-semibold text-white tabular-nums shrink-0">
                      {formatCurrency(entry.unitPrice * entry.quantity)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${getStatusBadgeClass(
                        entry.orderStatus
                      )}`}
                    >
                      {isVerified ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {entry.orderStatus}
                    </span>

                    <button
                      type="button"
                      onClick={() => void copyRef(entry.orderId)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#121212] border border-[#292929] hover:border-[#404040] font-mono text-[11px] text-white tabular-nums transition-colors"
                    >
                      <span>{entry.orderId}</span>
                      <Copy className="w-3 h-3 text-[#A1A1AA]" />
                    </button>
                  </div>

                  <div className="p-3 rounded-xl bg-[#121212] border border-[#292929] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <p className="text-xs text-[#A1A1AA] leading-relaxed">{entry.deliveryNote}</p>
                    <Link
                      to={`/dashboard/orders/${entry.orderId}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF263D] hover:text-white whitespace-nowrap shrink-0"
                    >
                      <Package className="w-3.5 h-3.5" />
                      Order Details
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
