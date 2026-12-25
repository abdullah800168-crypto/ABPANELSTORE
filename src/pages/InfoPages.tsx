import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileText,
  HelpCircle,
  KeyRound,
  LifeBuoy,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  Settings,
  Shield,
  ShieldCheck,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { FAQ_ITEMS } from '../data/seedCatalog';
import { createSupportTicket } from '../services/firestoreService';

export function AboutPage() {
  const { settings, notify } = useStore();
  const { user, profile, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      notify('Signed out successfully.', 'success');
      navigate('/login', { replace: true });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to sign out.', 'error');
    }
  };

  const displayName = profile?.fullName || user?.displayName || 'Member';
  const initials = displayName
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const accountLinks = [
    { to: '/codes', label: 'My Codes & Purchases', desc: 'View purchased items and order references', icon: KeyRound },
    { to: '/dashboard/orders', label: 'My Orders', desc: 'Track status and submit payment proofs', icon: Package },
    { to: '/wallet', label: 'My Wallet', desc: 'Balance, verified ledger, and payment history', icon: Wallet },
    { to: '/dashboard/support', label: 'Support Tickets', desc: 'Get help with orders or referrals', icon: LifeBuoy },
    { to: '/dashboard/profile', label: 'Profile & Settings', desc: 'Manage your name, phone, and alerts', icon: Settings },
  ];

  if (isAdmin) {
    accountLinks.push({
      to: '/admin',
      label: 'Admin Panel',
      desc: 'Manage catalog, orders, payments, and users',
      icon: Shield,
    });
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-8 space-y-6 animate-fade-in">
      {/* Account Summary Card */}
      {user ? (
        <section className="p-5 sm:p-6 bg-[#181818] border border-[#292929] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {profile?.photoURL || user.photoURL ? (
              <img
                src={profile?.photoURL || user.photoURL || ''}
                alt={displayName}
                className="w-14 h-14 rounded-full object-cover border border-[#292929] shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#E50920]/15 border border-[#E50920]/40 text-white font-display text-xl font-bold flex items-center justify-center shrink-0">
                {initials || <UserIcon className="w-6 h-6" />}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-white truncate">{displayName}</h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#121212] border border-[#292929] text-[11px] font-medium text-[#A1A1AA] capitalize">
                  {isAdmin ? 'Admin' : profile?.accountStatus || 'Active'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#A1A1AA] truncate">{user.email}</p>
              <p className="inline-flex items-center gap-1 text-[11px] mt-1">
                <ShieldCheck
                  className={`w-3.5 h-3.5 ${user.emailVerified ? 'text-emerald-400' : 'text-amber-400'}`}
                />
                <span className={user.emailVerified ? 'text-emerald-300' : 'text-amber-300'}>
                  {user.emailVerified ? 'Verified Email' : 'Email not verified yet'}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#121212] border border-[#292929] hover:border-[#E50920] hover:text-[#FF263D] text-xs font-semibold text-white transition-colors self-start sm:self-auto shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </section>
      ) : (
        <section className="p-6 bg-[#181818] border border-[#292929] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-[#FF263D] font-semibold mb-1">About Us</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white">
              {settings.siteName}
            </h1>
            <p className="text-sm text-[#A1A1AA] mt-1">
              Sign in to access your Wallet, Invite code, Orders, and My Codes.
            </p>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#E50920] hover:bg-[#FF263D] text-white text-xs font-semibold shrink-0"
          >
            Login
          </Link>
        </section>
      )}

      {/* Account Shortcuts */}
      {user && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold uppercase tracking-tight text-white">
            Account Shortcuts
          </h2>
          <div className="divide-y divide-[#292929] bg-[#181818] border border-[#292929] rounded-2xl overflow-hidden">
            {accountLinks.map(({ to, label, desc, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center justify-between gap-4 p-4 hover:bg-[#1e1e1e] transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#121212] border border-[#292929] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-[#E50920]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{label}</p>
                    <p className="text-xs text-[#A1A1AA] truncate">{desc}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* About Brand Info */}
      <section className="space-y-4">
        <div>
          <p className="text-xs uppercase tracking-[0.12em] text-[#FF263D] font-semibold mb-1">
            About {settings.siteName}
          </p>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">
            {settings.tagline || 'YOUR DIGITAL WORLD, ONE STORE.'} We provide lawful FF, PUBG, and creator setup panels, 4K wallpapers, UI templates, and design resources with manual payment verification and full purchase records.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 bg-[#121212] border border-[#292929] rounded-xl space-y-1.5">
            <h3 className="text-sm font-semibold text-white">Lawful Digital Marketplace</h3>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              Every asset listed is original or properly licensed for creators and gamers. Zero cheats, hacks, or unauthorized modifications.
            </p>
          </div>
          <div className="p-5 bg-[#121212] border border-[#292929] rounded-xl space-y-1.5">
            <h3 className="text-sm font-semibold text-white">Support &amp; Hours</h3>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              Email: {settings.contactEmail}
              {settings.whatsappNumber ? ` · WhatsApp: ${settings.whatsappNumber}` : ''}
              <br />
              Hours: {settings.supportHours || 'Daily, 10 AM – 10 PM PKT'}
            </p>
          </div>
        </div>
      </section>

      {/* Help & Policies */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-tight text-white">
          Help &amp; Policies
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            { to: '/contact', label: 'Contact', icon: MessageSquare },
            { to: '/faq', label: 'FAQ', icon: HelpCircle },
            { to: '/privacy-policy', label: 'Privacy', icon: FileText },
            { to: '/terms', label: 'Terms', icon: FileText },
            { to: '/refund-policy', label: 'Refunds', icon: FileText },
          ].map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#181818] border border-[#292929] hover:border-[#404040] text-xs font-medium text-white transition-colors"
            >
              <Icon className="w-3.5 h-3.5 text-[#E50920]" />
              {label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const { settings, notify } = useStore();
  const { user, profile } = useAuth();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      notify('Sign in to open a tracked support ticket directly.', 'info');
      return;
    }
    setSending(true);
    try {
      await createSupportTicket({
        userId: user.uid,
        userName: profile?.fullName || user.displayName || 'Customer',
        userEmail: user.email || '',
        category: 'General',
        subject: subject.trim(),
        description: message.trim(),
      });
      setSubject('');
      setMessage('');
      notify('Support ticket created! Track replies inside your dashboard.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 animate-fade-in">
      <div className="max-w-xl mb-10">
        <p className="text-xs uppercase tracking-[0.14em] text-[#FF263D] font-semibold mb-2">Contact Us</p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight text-white">
          Customer Support
        </h1>
        <p className="text-sm text-[#A1A1AA] mt-2">Reach out for order updates, payment review questions, or product details.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          {[
            { icon: Mail, label: 'Email Support', value: settings.contactEmail },
            { icon: Phone, label: 'WhatsApp', value: settings.whatsappNumber || 'Not configured' },
            { icon: MapPin, label: 'Support Hours', value: settings.supportHours || 'Daily, 10 AM – 10 PM PKT' },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="p-5 bg-[#181818] border border-[#292929] rounded-xl flex items-start gap-3.5">
              <Icon className="w-5 h-5 text-[#E50920] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-[#A1A1AA] mb-0.5">{label}</p>
                <p className="text-sm font-medium text-white">{value}</p>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 p-6 sm:p-8 bg-[#181818] border border-[#292929] rounded-xl space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <MessageSquare className="w-5 h-5 text-[#E50920]" />
            <h2 className="text-base font-semibold text-white">Send a Support Inquiry</h2>
          </div>
          {!user && (
            <p className="text-xs text-[#A1A1AA] bg-[#121212] border border-[#292929] rounded-lg p-3">
              Please <Link to="/login" className="text-white underline hover:text-[#FF263D]">sign in</Link> to submit a tracked support ticket and view replies in your dashboard.
            </p>
          )}
          <div>
            <label htmlFor="contact-subject" className="block text-xs text-[#A1A1AA] mb-1.5">Subject</label>
            <input
              id="contact-subject"
              type="text"
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="How can we help?"
              className="w-full h-10 px-3.5 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#E50920]"
            />
          </div>
          <div>
            <label htmlFor="contact-message" className="block text-xs text-[#A1A1AA] mb-1.5">Message</label>
            <textarea
              id="contact-message"
              rows={5}
              required
              minLength={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Include your Order ID if asking about an existing purchase..."
              className="w-full p-3.5 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#E50920]"
            />
          </div>
          <button
            type="submit"
            disabled={sending || !user}
            className="px-6 py-2.5 bg-[#E50920] hover:bg-[#FF263D] disabled:opacity-40 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {sending ? 'Sending...' : 'Create Support Ticket'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function FaqPage() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 animate-fade-in">
      <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight text-white mb-3">
        Frequently Asked Questions
      </h1>
      <p className="text-sm text-[#A1A1AA] mb-10">Answers about accounts, manual payment review, digital delivery, and refunds.</p>
      <div className="space-y-3">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = open === idx;
          return (
            <div key={item.question} className="bg-[#181818] border border-[#292929] rounded-xl overflow-hidden">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : idx)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left text-sm font-semibold text-white hover:bg-[#1f1f1f]"
              >
                <span>{item.question}</span>
                <ChevronDown className={`w-4 h-4 text-[#A1A1AA] shrink-0 transition-transform ${isOpen ? 'rotate-180 text-[#E50920]' : ''}`} />
              </button>
              {isOpen && <p className="px-5 pb-5 pt-3.5 text-sm text-[#A1A1AA] leading-relaxed border-t border-[#292929]">{item.answer}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PolicyTemplate({ title, sections }: { title: string; sections: { heading: string; body: string }[] }) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 animate-fade-in">
      <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight text-white mb-2">{title}</h1>
      <p className="text-xs text-[#A1A1AA] mb-10">Last updated: December 2026</p>
      <div className="space-y-8">
        {sections.map((s) => (
          <section key={s.heading} className="border-t border-[#292929] pt-6">
            <h2 className="text-base font-semibold text-white mb-2">{s.heading}</h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <PolicyTemplate
      title="Privacy Policy"
      sections={[
        { heading: '1. Data We Collect', body: 'When you create an account or place an order, AB PANEL STORE stores your display name, email address, optional phone number, order history, and manual payment reference details in Cloud Firestore.' },
        { heading: '2. Payment Security', body: 'We do not store banking passwords, card PINs, or sensitive financial credentials. Manual payment submissions only store the transfer reference ID and optional proof image you voluntarily submit for verification.' },
        { heading: '3. Access Controls', body: 'Customer profile data, orders, notifications, and support tickets are restricted to your authenticated account and authorized store administrators through Firebase Security Rules.' },
        { heading: '4. Contact', body: 'To request profile deletion or privacy support, please open a support ticket from your Customer Dashboard or email us using the address listed in the footer.' },
      ]}
    />
  );
}

export function TermsPage() {
  return (
    <PolicyTemplate
      title="Terms and Conditions"
      sections={[
        { heading: '1. Lawful Digital Goods Only', body: 'AB PANEL STORE strictly offers lawful digital graphics, wallpapers, templates, design resources, and legitimate gaming desk accessories. Cheats, exploits, and unauthorized software are prohibited.' },
        { heading: '2. Orders & Verification', body: 'Orders created with Easypaisa, JazzCash, or Bank Transfer remain in Awaiting Payment or Payment Under Review until manually confirmed by an administrator. Never consider an order paid until marked Verified.' },
        { heading: '3. Account Responsibility', body: 'You are responsible for maintaining the confidentiality of your account credentials and ensuring your email address is verified for order placement.' },
        { heading: '4. Usage Rights', body: 'Digital files purchased from our store carry personal or commercial rights as stated on each product listing. Redistribution or unauthorized resale is prohibited.' },
      ]}
    />
  );
}

export function RefundPolicyPage() {
  return (
    <PolicyTemplate
      title="Refund Policy"
      sections={[
        { heading: '1. Eligible Refunds', body: 'Refunds are considered for duplicate manual transfers, verified payments where an ordered item cannot be fulfilled, or billing errors confirmed by our team.' },
        { heading: '2. Digital Asset Nature', body: 'Once a digital product has been verified and delivered, refunds are generally not issued unless the delivered file is corrupted or materially different from its description.' },
        { heading: '3. How to Request a Refund', body: 'Submit a Support Ticket under the Refund Request category with your Order ID and payment reference. Our team reviews requests during published support hours.' },
      ]}
    />
  );
}
