import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, MailCheck, RefreshCw } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.7-5.4 3.7-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12Z" />
      <path fill="#34A853" d="M3.5 7.3l3.2 2.3C7.6 7.5 9.6 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4c-3.7 0-6.9 2.1-8.5 4.9Z" />
      <path fill="#FBBC05" d="M12 21.6c2.6 0 4.8-.9 6.4-2.4l-3-2.5c-.8.6-1.9 1.1-3.4 1.1-3.8 0-5.2-2.4-5.4-3.7l-3.2 2.5C4.9 19.4 8.2 21.6 12 21.6Z" />
      <path fill="#4285F4" d="M21.2 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.2-1 2.2-2 2.9l3 2.5c1.8-1.6 2.8-4.1 2.8-7.7Z" />
    </svg>
  );
}

export function LoginPage() {
  const { loginWithEmail, loginWithGoogle } = useAuth();
  const { notify } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginWithEmail(email, password, remember);
      notify('Signed in successfully.', 'success');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle();
      notify('Signed in with Google.', 'success');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-14 animate-fade-in">
      <div className="w-full max-w-md bg-[#181818] border border-[#292929] rounded-2xl p-7 sm:p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-7">
          <BrandLogo />
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-white mt-5">
            Welcome Back
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">Sign in to manage orders, wallet, and support.</p>
        </div>

        {error && (
          <div role="alert" className="mb-4 p-3 rounded-lg bg-[#E50920]/10 border border-[#E50920]/40 text-xs text-[#FF263D] leading-relaxed">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full h-11 rounded-lg bg-white hover:bg-neutral-100 text-[#090909] text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors mb-5 disabled:opacity-60"
        >
          <GoogleIcon />
          Continue with Google
        </button>

        <div className="relative mb-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#292929]" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-[#181818] px-3 text-[#A1A1AA]">or sign in with email</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs text-[#A1A1AA] mb-1.5">Email Address</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#E50920]"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs text-[#A1A1AA] mb-1.5">Password</label>
            <div className="relative">
              <input
                id="login-password"
                type={showPass ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-11 pl-3.5 pr-10 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#E50920]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-white"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex items-center gap-2 text-[#A1A1AA] cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="rounded border-[#292929] bg-[#121212] accent-[#E50920]"
              />
              Remember me
            </label>
            <Link to="/forgot-password" className="text-[#A1A1AA] hover:text-white transition-colors">
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-lg bg-[#E50920] hover:bg-[#FF263D] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {loading ? 'Signing in...' : 'Login'}
          </button>
        </form>

        <p className="text-center text-xs text-[#A1A1AA] mt-6">
          New to AB PANEL STORE?{' '}
          <Link to="/register" className="text-white font-semibold hover:text-[#FF263D]">
            Create Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { registerWithEmail, loginWithGoogle } = useAuth();
  const { notify } = useStore();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (!accepted) {
      setError('Please accept the Terms and Conditions to continue.');
      return;
    }
    setLoading(true);
    try {
      await registerWithEmail(fullName.trim(), email, password);
      notify('Account created! Please check your email for verification.', 'success');
      navigate('/verify-email');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-14 animate-fade-in">
      <div className="w-full max-w-md bg-[#181818] border border-[#292929] rounded-2xl p-7 sm:p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-7">
          <BrandLogo />
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-white mt-5">
            Create Account
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">Join AB PANEL STORE to place and track orders.</p>
        </div>

        {error && (
          <div role="alert" className="mb-4 p-3 rounded-lg bg-[#E50920]/10 border border-[#E50920]/40 text-xs text-[#FF263D] leading-relaxed">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={async () => {
            setError('');
            setLoading(true);
            try {
              await loginWithGoogle();
              navigate('/');
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Google sign-in failed.');
            } finally {
              setLoading(false);
            }
          }}
          disabled={loading}
          className="w-full h-11 rounded-lg bg-white hover:bg-neutral-100 text-[#090909] text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors mb-5 disabled:opacity-60"
        >
          <GoogleIcon />
          Continue with Google
        </button>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs text-[#A1A1AA] mb-1.5">Full Name</label>
            <input
              id="reg-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="w-full h-11 px-3.5 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#E50920]"
            />
          </div>
          <div>
            <label htmlFor="reg-email" className="block text-xs text-[#A1A1AA] mb-1.5">Email Address</label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#E50920]"
            />
          </div>
          <div>
            <label htmlFor="reg-pass" className="block text-xs text-[#A1A1AA] mb-1.5">Password</label>
            <div className="relative">
              <input
                id="reg-pass"
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full h-11 pl-3.5 pr-10 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#E50920]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-white"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="reg-confirm" className="block text-xs text-[#A1A1AA] mb-1.5">Confirm Password</label>
            <input
              id="reg-confirm"
              type={showPass ? 'text' : 'password'}
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full h-11 px-3.5 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#E50920]"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#A1A1AA] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-0.5 accent-[#E50920]"
            />
            <span>
              I accept the{' '}
              <Link to="/terms" className="text-white underline hover:text-[#FF263D]">Terms &amp; Conditions</Link>
              {' '}and{' '}
              <Link to="/privacy-policy" className="text-white underline hover:text-[#FF263D]">Privacy Policy</Link>.
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-lg bg-[#E50920] hover:bg-[#FF263D] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-[#A1A1AA] mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-white font-semibold hover:text-[#FF263D]">Login</Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-14 animate-fade-in">
      <div className="w-full max-w-md bg-[#181818] border border-[#292929] rounded-2xl p-8">
        <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-white mb-2">Reset Password</h1>
        <p className="text-sm text-[#A1A1AA] mb-6">Enter your email address and we will send a Firebase password reset link.</p>
        {sent ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300 flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <span>Password reset email sent to {email}. Check your inbox and spam folder.</span>
            </div>
            <Link to="/login" className="block w-full py-2.5 text-center bg-[#E50920] text-white text-sm font-semibold rounded-lg">
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div className="p-3 rounded-lg bg-[#E50920]/10 border border-[#E50920]/40 text-xs text-[#FF263D]">{error}</div>}
            <div>
              <label htmlFor="reset-email" className="block text-xs text-[#A1A1AA] mb-1.5">Email Address</label>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#E50920]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-[#E50920] hover:bg-[#FF263D] text-white text-sm font-semibold rounded-lg"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
            <Link to="/login" className="block text-center text-xs text-[#A1A1AA] hover:text-white pt-2">
              Back to Login
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}

export function EmailVerificationPage() {
  const { user, sendVerification, refreshProfile } = useAuth();
  const { notify } = useStore();
  const [sending, setSending] = useState(false);

  const handleResend = async () => {
    setSending(true);
    try {
      await sendVerification();
      notify('Verification email sent. Please check your inbox.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send email.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-14 animate-fade-in">
      <div className="w-full max-w-md bg-[#181818] border border-[#292929] rounded-2xl p-8 text-center">
        <MailCheck className="w-12 h-12 text-[#E50920] mx-auto mb-4" />
        <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-white mb-2">
          Email Verification
        </h1>
        {!user ? (
          <>
            <p className="text-sm text-[#A1A1AA] mb-6">Sign in to check your email verification status.</p>
            <Link to="/login" className="inline-block px-6 py-2.5 bg-[#E50920] text-white text-sm font-semibold rounded-lg">
              Login
            </Link>
          </>
        ) : user.emailVerified ? (
          <>
            <p className="text-sm text-emerald-300 mb-6">Your email ({user.email}) is verified and ready for checkout.</p>
            <Link to="/dashboard" className="inline-block px-6 py-2.5 bg-[#E50920] text-white text-sm font-semibold rounded-lg">
              Go to Dashboard
            </Link>
          </>
        ) : (
          <>
            <p className="text-sm text-[#A1A1AA] mb-6 leading-relaxed">
              We sent a verification link to <strong className="text-white">{user.email}</strong>. Verify your email before placing orders or submitting payments.
            </p>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => void refreshProfile()}
                className="w-full h-11 bg-[#E50920] hover:bg-[#FF263D] text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                I have verified my email
              </button>
              <button
                type="button"
                onClick={handleResend}
                disabled={sending}
                className="w-full h-11 bg-[#121212] border border-[#292929] hover:border-[#404040] text-white text-sm font-medium rounded-lg"
              >
                {sending ? 'Sending...' : 'Resend verification email'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
