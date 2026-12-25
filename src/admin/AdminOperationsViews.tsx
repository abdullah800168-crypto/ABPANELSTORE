import { useState } from 'react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Check, ExternalLink, Send, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  adminReviewPayment,
  adminSaveSettings,
  adminToggleUserStatus,
  adminUpdateOrderStatus,
  fetchTicketMessages,
  formatFirestoreDate,
  sendTicketMessage,
} from '../services/firestoreService';
import type {
  AdminLogDoc,
  OrderDoc,
  PaymentDoc,
  StoreSettingsDoc,
  SupportTicketDoc,
  TicketMessageDoc,
  TicketStatus,
  TransactionDoc,
  UserProfile,
} from '../types/store';
import { formatCurrency, type OrderStatus } from '../utils/commerce';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Awaiting Payment',
  'Payment Under Review',
  'Processing',
  'Completed',
  'Cancelled',
  'Refunded',
];

export function AdminOrdersView({ orders, onReload }: { orders: OrderDoc[]; onReload: () => Promise<void> }) {
  const { user } = useAuth();
  const { notify } = useStore();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const filtered = orders.filter((o) => {
    if (filter !== 'all' && o.orderStatus !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return o.orderId.toLowerCase().includes(q) || o.customerEmail.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-white">Manage Orders</h1>
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order ID or customer..."
          className="flex-1 min-w-[200px] h-10 px-3.5 rounded-lg bg-[#181818] border border-[#292929] text-sm text-white"
        />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-10 px-3 rounded-lg bg-[#181818] border border-[#292929] text-sm text-white">
          <option value="all">All Statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="bg-[#181818] border border-[#292929] rounded-xl overflow-x-auto">
        {filtered.length === 0 ? (
          <p className="p-10 text-sm text-[#A1A1AA] text-center">No matching orders found.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-[#A1A1AA] border-b border-[#292929]">
              <tr>
                <th className="px-5 py-3 font-medium">Order ID</th>
                <th className="px-5 py-3 font-medium">Customer</th>
                <th className="px-5 py-3 font-medium">Total</th>
                <th className="px-5 py-3 font-medium">Payment</th>
                <th className="px-5 py-3 font-medium">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#292929]">
              {filtered.map((o) => (
                <tr key={o.orderId}>
                  <td className="px-5 py-3 font-mono text-xs text-white whitespace-nowrap">{o.orderId}</td>
                  <td className="px-5 py-3 text-xs">
                    <p className="text-white">{o.customerName}</p>
                    <p className="text-[#A1A1AA]">{o.customerEmail}</p>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-white tabular-nums">{formatCurrency(o.total)}</td>
                  <td className="px-5 py-3 text-xs text-[#A1A1AA]">{o.paymentStatus} · {o.paymentMethod}</td>
                  <td className="px-5 py-3">
                    <select
                      aria-label={`Order status for ${o.orderId}`}
                      value={o.orderStatus}
                      onChange={async (e) => {
                        if (!user) return;
                        await adminUpdateOrderStatus({
                          order: o,
                          orderStatus: e.target.value as OrderStatus,
                          actorUid: user.uid,
                          actorEmail: user.email || '',
                        });
                        await onReload();
                        notify(`Order ${o.orderId} updated.`, 'success');
                      }}
                      className="h-9 px-2.5 rounded bg-[#121212] border border-[#292929] text-xs text-white"
                    >
                      {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function AdminPaymentsView({
  payments,
  orders,
  onReload,
}: {
  payments: PaymentDoc[];
  orders: OrderDoc[];
  onReload: () => Promise<void>;
}) {
  const { user } = useAuth();
  const { notify } = useStore();
  const [notes, setNotes] = useState<Record<string, string>>({});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-white">Manage Payments</h1>
        <p className="text-sm text-[#A1A1AA]">Review submitted Easypaisa, JazzCash, and Bank Transfer references.</p>
      </div>
      <div className="space-y-4">
        {payments.length === 0 ? (
          <p className="p-10 bg-[#181818] border border-[#292929] rounded-xl text-sm text-[#A1A1AA] text-center">No payment submissions yet.</p>
        ) : (
          payments.map((p) => {
            const linkedOrder = orders.find((o) => o.orderId === p.orderId);
            return (
              <div key={p.paymentId} className="p-5 bg-[#181818] border border-[#292929] rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-sm font-semibold text-white">{p.paymentId} · Order {p.orderId}</p>
                    <p className="text-xs text-[#A1A1AA]">
                      {p.method} · Ref: <strong className="font-mono text-white">{p.transactionReference}</strong> · {formatCurrency(p.amount)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-white">{p.verificationStatus}</span>
                </div>
                {p.proofURL && (
                  <a href={p.proofURL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-[#FF263D] underline">
                    View Receipt Proof
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {p.verificationStatus === 'Under Review' && (
                  <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-[#292929]">
                    <input
                      type="text"
                      value={notes[p.paymentId] || ''}
                      onChange={(e) => setNotes({ ...notes, [p.paymentId]: e.target.value })}
                      placeholder="Optional admin verification note..."
                      className="flex-1 h-9 px-3 rounded-lg bg-[#121212] border border-[#292929] text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!user) return;
                        await adminReviewPayment({
                          payment: p,
                          order: linkedOrder,
                          decision: 'Approved',
                          adminNote: notes[p.paymentId] || '',
                          actorUid: user.uid,
                          actorEmail: user.email || '',
                        });
                        await onReload();
                        notify(`Payment ${p.paymentId} approved.`, 'success');
                      }}
                      className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!user) return;
                        await adminReviewPayment({
                          payment: p,
                          order: linkedOrder,
                          decision: 'Rejected',
                          adminNote: notes[p.paymentId] || '',
                          actorUid: user.uid,
                          actorEmail: user.email || '',
                        });
                        await onReload();
                        notify(`Payment ${p.paymentId} rejected.`, 'info');
                      }}
                      className="h-9 px-4 rounded-lg bg-[#E50920] hover:bg-[#FF263D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function AdminTransactionsView({ transactions }: { transactions: TransactionDoc[] }) {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-white">Verified Transactions</h1>
      <div className="bg-[#181818] border border-[#292929] rounded-xl overflow-x-auto">
        {transactions.length === 0 ? (
          <p className="p-10 text-sm text-[#A1A1AA] text-center">No verified ledger entries yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-[#A1A1AA] border-b border-[#292929]">
              <tr>
                <th className="px-5 py-3 font-medium">Transaction ID</th>
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">Description</th>
                <th className="px-5 py-3 font-medium">Amount</th>
                <th className="px-5 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#292929]">
              {transactions.map((tx) => (
                <tr key={tx.transactionId}>
                  <td className="px-5 py-3 font-mono text-xs text-white">{tx.transactionId}</td>
                  <td className="px-5 py-3 text-xs text-[#A1A1AA]">{tx.type}</td>
                  <td className="px-5 py-3 text-xs text-white">{tx.description}</td>
                  <td className="px-5 py-3 font-mono text-xs text-white tabular-nums">{formatCurrency(tx.amount)}</td>
                  <td className="px-5 py-3 text-xs text-[#A1A1AA]">{formatFirestoreDate(tx.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function AdminCustomersView({ users, onReload }: { users: UserProfile[]; onReload: () => Promise<void> }) {
  const { user } = useAuth();
  const { notify } = useStore();
  const [search, setSearch] = useState('');
  const filtered = users.filter((u) =>
    `${u.fullName} ${u.email}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-white">Manage Customers</h1>
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search customers by name or email..."
        className="w-full max-w-md h-10 px-3.5 rounded-lg bg-[#181818] border border-[#292929] text-sm text-white"
      />
      <div className="bg-[#181818] border border-[#292929] rounded-xl overflow-x-auto">
        {filtered.length === 0 ? (
          <p className="p-10 text-sm text-[#A1A1AA] text-center">No customer records found.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-[#A1A1AA] border-b border-[#292929]">
              <tr>
                <th className="px-5 py-3 font-medium">Customer</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Wallet</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#292929]">
              {filtered.map((u) => (
                <tr key={u.uid}>
                  <td className="px-5 py-3">
                    <p className="text-sm font-medium text-white">{u.fullName}</p>
                    <p className="text-xs text-[#A1A1AA]">{u.email}</p>
                  </td>
                  <td className="px-5 py-3 text-xs text-[#A1A1AA]">{u.role}</td>
                  <td className="px-5 py-3 font-mono text-xs text-white tabular-nums">{formatCurrency(u.walletBalance)}</td>
                  <td className="px-5 py-3 text-xs text-white">{u.accountStatus}</td>
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      onClick={async () => {
                        if (!user) return;
                        await adminToggleUserStatus(u, user.uid, user.email || '');
                        await onReload();
                        notify('Account status updated.', 'success');
                      }}
                      className="px-3 py-1.5 rounded border border-[#292929] text-xs text-[#A1A1AA] hover:text-white"
                    >
                      {u.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function AdminSupportView({ tickets, onReload }: { tickets: SupportTicketDoc[]; onReload: () => Promise<void> }) {
  const { user } = useAuth();
  const { notify } = useStore();
  const [selected, setSelected] = useState<SupportTicketDoc | null>(null);
  const [messages, setMessages] = useState<TicketMessageDoc[]>([]);
  const [reply, setReply] = useState('');
  const [status, setStatus] = useState<TicketStatus>('In Progress');

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-white">Manage Support</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-[#181818] border border-[#292929] rounded-xl divide-y divide-[#292929]">
          {tickets.length === 0 ? <p className="p-8 text-sm text-[#A1A1AA] text-center">No tickets found.</p> : tickets.map((t) => (
            <button
              key={t.ticketId}
              type="button"
              onClick={async () => {
                setSelected(t);
                setStatus(t.status);
                setMessages(await fetchTicketMessages(t.ticketId));
              }}
              className={`w-full p-4 text-left hover:bg-[#121212] ${selected?.ticketId === t.ticketId ? 'bg-[#121212]' : ''}`}
            >
              <p className="font-mono text-xs text-[#A1A1AA]">{t.ticketId} · {t.status}</p>
              <p className="text-sm font-semibold text-white truncate">{t.subject}</p>
              <p className="text-xs text-[#A1A1AA] truncate">{t.userName || t.userEmail}</p>
            </button>
          ))}
        </div>
        <div className="lg:col-span-7 bg-[#181818] border border-[#292929] rounded-xl p-6 min-h-[340px] flex flex-col">
          {!selected ? <p className="m-auto text-sm text-[#A1A1AA]">Select a ticket to respond.</p> : (
            <>
              <div className="pb-4 border-b border-[#292929] flex flex-wrap justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-white">{selected.subject}</h2>
                  <p className="text-xs text-[#A1A1AA] mt-1">{selected.description}</p>
                </div>
                <select value={status} onChange={(e) => setStatus(e.target.value as TicketStatus)} className="h-9 px-2.5 rounded bg-[#121212] border border-[#292929] text-xs text-white">
                  {['Open', 'In Progress', 'Waiting for Customer', 'Resolved', 'Closed'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="flex-1 py-4 space-y-2.5 max-h-72 overflow-y-auto">
                {messages.map((m) => (
                  <div key={m.messageId} className={`p-3 rounded-lg text-sm ${m.senderRole === 'admin' ? 'bg-[#E50920]/10 border border-[#E50920]/30' : 'bg-[#121212] border border-[#292929]'}`}>
                    <p className="text-xs text-[#A1A1AA] mb-1"><strong className="text-white">{m.senderName}</strong></p>
                    <p>{m.body}</p>
                  </div>
                ))}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!user || !reply.trim()) return;
                  await sendTicketMessage({
                    ticketId: selected.ticketId,
                    senderId: user.uid,
                    senderName: 'AB Panel Support',
                    senderRole: 'admin',
                    body: reply.trim(),
                    newStatus: status,
                    ticketOwnerUid: selected.userId,
                  });
                  setReply('');
                  setMessages(await fetchTicketMessages(selected.ticketId));
                  await onReload();
                  notify('Reply sent.', 'success');
                }}
                className="pt-3 border-t border-[#292929] flex gap-2"
              >
                <input type="text" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type support reply..." className="flex-1 h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
                <button type="submit" className="h-10 px-4 rounded-lg bg-[#E50920] text-white text-sm font-semibold inline-flex items-center gap-1.5"><Send className="w-4 h-4" /> Reply</button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsView() {
  const { settings, refreshCatalog, notify } = useStore();
  const { user } = useAuth();
  const [draft, setDraft] = useState<StoreSettingsDoc>(settings);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!user) return;
        await adminSaveSettings(draft, user.uid, user.email || '');
        await refreshCatalog();
        notify('Website and payment settings saved.', 'success');
      }}
      className="space-y-6 max-w-4xl"
    >
      <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-white">Website Settings</h1>
      <div className="p-6 bg-[#181818] border border-[#292929] rounded-xl space-y-4">
        <h2 className="text-sm font-semibold text-white">Brand &amp; Announcement Bar</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input type="text" value={draft.siteName} onChange={(e) => setDraft({ ...draft, siteName: e.target.value })} placeholder="Site Name" className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
          <input type="text" value={draft.tagline || ''} onChange={(e) => setDraft({ ...draft, tagline: e.target.value })} placeholder="Tagline" className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
          <input type="email" value={draft.contactEmail} onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })} placeholder="Contact Email" className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
          <input type="text" value={draft.whatsappNumber || ''} onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })} placeholder="WhatsApp Number" className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
        </div>
        <input type="text" value={draft.announcementText} onChange={(e) => setDraft({ ...draft, announcementText: e.target.value })} placeholder="Top announcement bar message" className="w-full h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
      </div>

      <div className="p-6 bg-[#181818] border border-[#292929] rounded-xl space-y-5">
        <h2 className="text-sm font-semibold text-white">Pakistan Manual Payment Accounts</h2>
        {(draft.paymentMethods ?? []).map((m, idx) => (
          <div key={m.id} className="p-4 rounded-lg bg-[#121212] border border-[#292929] space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white text-sm">{m.name}</span>
              <label className="text-xs text-[#A1A1AA] inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={m.enabled}
                  onChange={(e) => {
                    const next = [...(draft.paymentMethods ?? [])];
                    next[idx] = { ...m, enabled: e.target.checked };
                    setDraft({ ...draft, paymentMethods: next });
                  }}
                  className="accent-[#E50920]"
                />
                Enabled
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={m.accountTitle}
                onChange={(e) => {
                  const next = [...(draft.paymentMethods ?? [])];
                  next[idx] = { ...m, accountTitle: e.target.value };
                  setDraft({ ...draft, paymentMethods: next });
                }}
                placeholder="Account Holder Name"
                className="h-9 px-3 rounded bg-[#181818] border border-[#292929] text-xs text-white"
              />
              <input
                type="text"
                value={m.accountNumber}
                onChange={(e) => {
                  const next = [...(draft.paymentMethods ?? [])];
                  next[idx] = { ...m, accountNumber: e.target.value };
                  setDraft({ ...draft, paymentMethods: next });
                }}
                placeholder="Account Number / IBAN"
                className="h-9 px-3 rounded bg-[#181818] border border-[#292929] font-mono text-xs text-white"
              />
            </div>
            <textarea
              rows={2}
              value={m.instructions}
              onChange={(e) => {
                const next = [...(draft.paymentMethods ?? [])];
                next[idx] = { ...m, instructions: e.target.value };
                setDraft({ ...draft, paymentMethods: next });
              }}
              className="w-full p-2.5 rounded bg-[#181818] border border-[#292929] text-xs text-white"
            />
          </div>
        ))}
      </div>

      <button type="submit" className="px-6 py-3 bg-[#E50920] hover:bg-[#FF263D] text-white text-sm font-semibold rounded-lg">
        Save All Settings
      </button>
    </form>
  );
}

export function AdminAnalyticsView({ orders, payments }: { orders: OrderDoc[]; payments: PaymentDoc[] }) {
  const statusMap = new Map<string, number>();
  orders.forEach((o) => statusMap.set(o.orderStatus, (statusMap.get(o.orderStatus) ?? 0) + 1));
  const statusData = Array.from(statusMap.entries()).map(([name, value]) => ({ name, value }));

  const methodMap = new Map<string, number>();
  payments.filter((p) => p.verificationStatus === 'Approved').forEach((p) => {
    methodMap.set(p.method, (methodMap.get(p.method) ?? 0) + p.amount);
  });
  const methodData = Array.from(methodMap.entries()).map(([name, amount]) => ({ name, amount }));
  const colors = ['#E50920', '#FF263D', '#A1A1AA', '#52525B', '#FFFFFF'];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-white">Reports &amp; Analytics</h1>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 bg-[#181818] border border-[#292929] rounded-xl">
          <h2 className="text-sm font-semibold text-white mb-4">Verified Revenue by Payment Method</h2>
          {methodData.length === 0 ? (
            <p className="py-16 text-center text-xs text-[#A1A1AA]">Approve payments to populate verified revenue charts.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={methodData}>
                  <XAxis dataKey="name" stroke="#A1A1AA" fontSize={12} />
                  <YAxis stroke="#A1A1AA" fontSize={12} />
                  <Tooltip contentStyle={{ backgroundColor: '#121212', border: '1px solid #292929', color: '#fff' }} />
                  <Bar dataKey="amount" fill="#E50920" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
        <div className="p-6 bg-[#181818] border border-[#292929] rounded-xl">
          <h2 className="text-sm font-semibold text-white mb-4">Order Status Distribution</h2>
          {statusData.length === 0 ? (
            <p className="py-16 text-center text-xs text-[#A1A1AA]">No orders recorded yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" outerRadius={85} label>
                    {statusData.map((entry, idx) => <Cell key={entry.name} fill={colors[idx % colors.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#121212', border: '1px solid #292929', color: '#fff' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminProfileLogsView({ logs }: { logs: AdminLogDoc[] }) {
  const { user, profile } = useAuth();
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-white">Admin Profile &amp; Audit Logs</h1>
      <div className="p-6 bg-[#181818] border border-[#292929] rounded-xl">
        <p className="text-sm font-semibold text-white">{profile?.fullName || user?.displayName || 'Administrator'}</p>
        <p className="text-xs text-[#A1A1AA] mt-0.5">{user?.email} · Email Verified: {user?.emailVerified ? 'Yes' : 'No'}</p>
      </div>
      <div className="bg-[#181818] border border-[#292929] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#292929] text-sm font-semibold text-white">Recent Admin Activity</div>
        {logs.length === 0 ? (
          <p className="p-8 text-xs text-[#A1A1AA] text-center">No audit log entries yet.</p>
        ) : (
          <div className="divide-y divide-[#292929]">
            {logs.map((l) => (
              <div key={l.logId} className="px-6 py-3.5 text-xs flex flex-wrap justify-between gap-2">
                <div>
                  <span className="font-mono text-white font-semibold">{l.action}</span>
                  <span className="text-[#A1A1AA] mx-2">→</span>
                  <span className="text-[#A1A1AA]">{l.target}</span>
                </div>
                <span className="text-[#A1A1AA]">{formatFirestoreDate(l.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
