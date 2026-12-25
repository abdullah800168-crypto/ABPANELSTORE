import { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Copy,
  KeyRound,
  Package,
  RefreshCw,
  ShieldCheck,
  Wallet as WalletIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  fetchCustomerPayments,
  fetchCustomerTransactions,
  formatFirestoreDate,
} from '../services/firestoreService';
import type { PaymentDoc, TransactionDoc } from '../types/store';
import { formatCurrency } from '../utils/commerce';

type HistoryTab = 'transactions' | 'payments';

function getPaymentStatusStyle(status: PaymentDoc['verificationStatus']): string {
  switch (status) {
    case 'Approved':
      return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300';
    case 'Rejected':
      return 'bg-[#E50920]/10 border-[#E50920]/30 text-[#FF263D]';
    default:
      return 'bg-amber-500/10 border-amber-500/30 text-amber-300';
  }
}

function getTxLabel(type: TransactionDoc['type']): string {
  switch (type) {
    case 'wallet_credit':
      return 'Wallet Credit';
    case 'wallet_debit':
      return 'Wallet Debit';
    case 'refund':
      return 'Refund';
    case 'payment_verified':
    default:
      return 'Payment Verified';
  }
}

export function WalletPage() {
  const { user, profile } = useAuth();
  const { settings, notify } = useStore();
  const [transactions, setTransactions] = useState<TransactionDoc[]>([]);
  const [payments, setPayments] = useState<PaymentDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<HistoryTab>('transactions');

  const loadHistory = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [txList, payList] = await Promise.all([
        fetchCustomerTransactions(user.uid),
        fetchCustomerPayments(user.uid),
      ]);
      setTransactions(txList);
      setPayments(payList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load wallet history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHistory();
  }, [user?.uid]);

  const activeMethods = (settings.paymentMethods ?? []).filter((m) => m.enabled);

  const totalVerified = transactions
    .filter((t) => t.type === 'payment_verified' || t.type === 'wallet_credit' || t.type === 'refund')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  const pendingPaymentsCount = payments.filter((p) => p.verificationStatus === 'Under Review').length;

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      notify(`${label} copied.`, 'success');
    } catch {
      notify('Unable to copy to clipboard.', 'error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.12em] text-[#FF263D] font-semibold mb-1">
            Balance &amp; Ledger
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">
            My Wallet
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Track your balance, verified transactions, and manual payment reviews.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadHistory()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#181818] border border-[#292929] hover:border-[#404040] text-xs font-medium text-white self-start sm:self-auto transition-colors disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Balance & Quick Summary */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-6 p-6 bg-[#181818] border border-[#292929] rounded-2xl flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-[#A1A1AA] mb-1">Available Wallet Balance</p>
              <p className="font-mono text-3xl sm:text-4xl font-bold text-white tabular-nums">
                {formatCurrency(profile?.walletBalance ?? 0)}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#E50920]/10 border border-[#E50920]/30 flex items-center justify-center shrink-0">
              <WalletIcon className="w-5 h-5 text-[#E50920]" />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2 border-t border-[#292929]">
            <Link
              to="/codes"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E50920] hover:bg-[#FF263D] text-white text-xs font-semibold transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5" />
              My Codes &amp; Purchases
            </Link>
            <Link
              to="/dashboard/orders"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#121212] border border-[#292929] hover:border-[#404040] text-white text-xs font-semibold transition-colors"
            >
              <Package className="w-3.5 h-3.5" />
              My Orders
            </Link>
          </div>
        </div>

        <div className="md:col-span-6 grid grid-cols-2 gap-4">
          <div className="p-5 bg-[#121212] border border-[#292929] rounded-2xl flex flex-col justify-between">
            <p className="text-xs text-[#A1A1AA]">Verified Total</p>
            <p className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums mt-2">
              {formatCurrency(totalVerified)}
            </p>
            <p className="text-[11px] text-[#A1A1AA] mt-2">
              {transactions.length} recorded {transactions.length === 1 ? 'entry' : 'entries'}
            </p>
          </div>

          <div className="p-5 bg-[#121212] border border-[#292929] rounded-2xl flex flex-col justify-between">
            <p className="text-xs text-[#A1A1AA]">Payments Under Review</p>
            <p className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums mt-2">
              {pendingPaymentsCount}
            </p>
            <p className="text-[11px] text-[#A1A1AA] mt-2">
              {payments.length} total {payments.length === 1 ? 'submission' : 'submissions'}
            </p>
          </div>
        </div>
      </section>

      {/* Manual Payment Channels */}
      {activeMethods.length > 0 && (
        <section className="p-5 sm:p-6 bg-[#121212] border border-[#292929] rounded-2xl space-y-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#E50920] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-white">
                Manual Payment Methods (Admin Verified)
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5 leading-relaxed">
                Send your order transfer using one of the official accounts below, then submit the transaction reference on your order page for manual review.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {activeMethods.map((method) => (
              <div
                key={method.id}
                className="p-4 bg-[#181818] border border-[#292929] rounded-xl space-y-1.5"
              >
                <p className="text-xs font-semibold text-[#FF263D] uppercase tracking-wider">
                  {method.name}
                </p>
                <p className="text-xs text-[#A1A1AA] truncate">
                  {method.bankName ? `${method.bankName} · ` : ''}
                  {method.accountTitle}
                </p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="font-mono text-xs text-white tabular-nums truncate">
                    {method.accountNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy(method.accountNumber, `${method.name} number`)}
                    aria-label={`Copy ${method.name} account number`}
                    className="p-1.5 rounded-md text-[#A1A1AA] hover:text-white hover:bg-[#292929] transition-colors shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Ledger & Submissions History */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-white">
            History
          </h2>
          <div
            role="tablist"
            aria-label="Wallet history tabs"
            className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-[#121212] border border-[#292929] rounded-lg w-full sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'transactions'}
              onClick={() => setActiveTab('transactions')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'transactions' ? 'bg-[#E50920] text-white' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Transactions ({transactions.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'payments'}
              onClick={() => setActiveTab('payments')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'payments' ? 'bg-[#E50920] text-white' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Payments ({payments.length})
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-[#E50920]/10 border border-[#E50920]/40 text-xs text-[#FF263D]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-10 text-center bg-[#181818] border border-[#292929] rounded-xl text-sm text-[#A1A1AA]">
            Loading wallet history...
          </div>
        ) : activeTab === 'transactions' ? (
          transactions.length === 0 ? (
            <div className="p-10 text-center bg-[#181818] border border-[#292929] rounded-xl space-y-2">
              <Clock className="w-8 h-8 text-[#A1A1AA] mx-auto" />
              <p className="text-sm font-semibold text-white">No verified transactions yet</p>
              <p className="text-xs text-[#A1A1AA] max-w-sm mx-auto">
                Verified payments, wallet credits, and refunds approved by our team will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#292929] bg-[#181818] border border-[#292929] rounded-xl overflow-hidden">
              {transactions.map((tx) => {
                const isDebit = tx.type === 'wallet_debit';
                return (
                  <div
                    key={tx.transactionId}
                    className="p-4 flex items-center justify-between gap-4 hover:bg-[#1e1e1e] transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                          isDebit
                            ? 'bg-[#E50920]/10 border-[#E50920]/30 text-[#FF263D]'
                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        }`}
                      >
                        {isDebit ? (
                          <ArrowUpRight className="w-4 h-4" />
                        ) : (
                          <ArrowDownLeft className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {getTxLabel(tx.type)}
                        </p>
                        <p className="text-xs text-[#A1A1AA] truncate">{tx.description}</p>
                        <p className="font-mono text-[11px] text-[#A1A1AA] mt-0.5 tabular-nums">
                          {tx.transactionId} · {formatFirestoreDate(tx.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          isDebit ? 'text-[#FF263D]' : 'text-emerald-300'
                        }`}
                      >
                        {isDebit ? '-' : '+'}
                        {formatCurrency(tx.amount)}
                      </p>
                      {tx.orderId && (
                        <Link
                          to={`/dashboard/orders/${tx.orderId}`}
                          className="text-[11px] text-[#A1A1AA] hover:text-white underline"
                        >
                          View order
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : payments.length === 0 ? (
          <div className="p-10 text-center bg-[#181818] border border-[#292929] rounded-xl space-y-2">
            <Clock className="w-8 h-8 text-[#A1A1AA] mx-auto" />
            <p className="text-sm font-semibold text-white">No payment submissions yet</p>
            <p className="text-xs text-[#A1A1AA] max-w-sm mx-auto">
              When you place an order and submit a transfer reference ID, its review status shows here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#292929] bg-[#181818] border border-[#292929] rounded-xl overflow-hidden">
            {payments.map((pay) => (
              <div
                key={pay.paymentId}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#1e1e1e] transition-colors"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-white">{pay.method}</p>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${getPaymentStatusStyle(
                        pay.verificationStatus
                      )}`}
                    >
                      {pay.verificationStatus}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-[#A1A1AA] tabular-nums truncate">
                    Ref: {pay.transactionReference} · Order: {pay.orderId}
                  </p>
                  {pay.adminNote && (
                    <p className="text-xs text-[#A1A1AA]">Note: {pay.adminNote}</p>
                  )}
                  <p className="text-[11px] text-[#A1A1AA]">{formatFirestoreDate(pay.createdAt)}</p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                  <p className="font-mono text-sm font-semibold text-white tabular-nums">
                    {formatCurrency(pay.amount)}
                  </p>
                  <Link
                    to={`/dashboard/orders/${pay.orderId}`}
                    className="text-[11px] text-[#FF263D] hover:text-white underline"
                  >
                    Open order
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
