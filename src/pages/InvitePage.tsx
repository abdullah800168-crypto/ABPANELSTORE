import { Copy, Gift, Share2, ShieldCheck, UserPlus, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { formatCurrency } from '../utils/commerce';

export function InvitePage() {
  const { user, profile } = useAuth();
  const { notify } = useStore();

  const inviteCode = user ? `AB-${user.uid.slice(0, 6).toUpperCase()}` : 'AB-MEMBER';
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const inviteUrl = `${origin}/register?ref=${encodeURIComponent(inviteCode)}`;
  const shareMessage = `Join AB PANEL STORE using my invite code ${inviteCode}: ${inviteUrl}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      notify(`${label} copied!`, 'success');
    } catch {
      notify('Unable to copy right now.', 'error');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <p className="text-xs uppercase tracking-[0.12em] text-[#FF263D] font-semibold mb-1">
          Referral Program
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">
          Invite to Earn
        </h1>
        <p className="text-sm text-[#A1A1AA] mt-1">
          Share your invite code with friends. Verified referral rewards are credited directly to your Wallet by our team.
        </p>
      </div>

      {/* Invite Code & Share Card */}
      <section className="p-6 sm:p-7 bg-[#181818] border border-[#292929] rounded-2xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#E50920]/10 border border-[#E50920]/30 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-[#E50920]" />
            </div>
            <div>
              <p className="text-xs text-[#A1A1AA]">Your Personal Invite Code</p>
              <p className="font-mono text-2xl font-bold text-white tracking-wider tabular-nums">
                {inviteCode}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void copyText(inviteCode, 'Invite code')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#E50920] hover:bg-[#FF263D] text-white text-xs font-semibold transition-colors shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Code
          </button>
        </div>

        <div className="space-y-2 pt-4 border-t border-[#292929]">
          <label htmlFor="invite-link-input" className="block text-xs text-[#A1A1AA]">
            Invite Link
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="invite-link-input"
              type="text"
              readOnly
              value={inviteUrl}
              className="flex-1 h-11 px-3.5 rounded-lg bg-[#121212] border border-[#292929] font-mono text-xs text-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void copyText(inviteUrl, 'Invite link')}
              className="inline-flex items-center justify-center gap-2 px-4 h-11 rounded-lg bg-[#121212] border border-[#292929] hover:border-[#404040] text-white text-xs font-semibold transition-colors shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Link
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share on WhatsApp
          </a>
          <Link
            to="/wallet"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#121212] border border-[#292929] hover:border-[#404040] text-white text-xs font-semibold transition-colors"
          >
            <Wallet className="w-3.5 h-3.5 text-[#E50920]" />
            Wallet Balance: {formatCurrency(profile?.walletBalance ?? 0)}
          </Link>
        </div>
      </section>

      {/* How It Works */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 bg-[#121212] border border-[#292929] rounded-2xl space-y-2">
          <UserPlus className="w-5 h-5 text-[#E50920]" />
          <h2 className="text-sm font-semibold text-white">1. Share Your Link</h2>
          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            Send your personal code or link to friends interested in lawful FF, PUBG, and creator setup panels.
          </p>
        </div>

        <div className="p-5 bg-[#121212] border border-[#292929] rounded-2xl space-y-2">
          <ShieldCheck className="w-5 h-5 text-[#E50920]" />
          <h2 className="text-sm font-semibold text-white">2. Admin Verification</h2>
          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            When your friend places a verified order and shares your code in support, our team checks eligibility manually.
          </p>
        </div>

        <div className="p-5 bg-[#121212] border border-[#292929] rounded-2xl space-y-2">
          <Wallet className="w-5 h-5 text-[#E50920]" />
          <h2 className="text-sm font-semibold text-white">3. Credited to Wallet</h2>
          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            Approved referral rewards appear as verified Wallet Credit entries in your Wallet History.
          </p>
        </div>
      </section>
    </div>
  );
}
