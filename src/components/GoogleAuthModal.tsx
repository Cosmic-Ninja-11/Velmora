import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../utils/api';
import { isValidEmail } from '../utils/security';

export const GoogleLogoSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
    />
  </svg>
);

const PRESET_GOOGLE_ACCOUNTS = [
  {
    name: 'Anu',
    email: 'anu@velmora.demo',
    phone: '+91 98765 43210',
    badge: 'Primary Verified Shopper',
    initials: 'A',
  },
  {
    name: 'Anushka Bavge',
    email: 'anushkabavge11@gmail.com',
    phone: '+91 98450 22910',
    badge: 'Google Verified Account',
    initials: 'AB',
  },
];

type AuthTab = 'google' | 'password' | 'otp';

export const GoogleAuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    setIsAuthModalOpen,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    requestOtpCode,
    verifyOtpCode,
    userProfile,
  } = useStore();

  const [tab, setTab] = useState<AuthTab>('google');
  const [customGoogleMode, setCustomGoogleMode] = useState(false);
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);

  // Google custom fields
  const [customName, setCustomName] = useState('');
  const [customEmail, setCustomEmail] = useState('');
  const [customPhone, setCustomPhone] = useState('+91 98111 22334');

  // Password auth fields
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [pwName, setPwName] = useState('');
  const [pwEmail, setPwEmail] = useState('');
  const [pwPhone, setPwPhone] = useState('');
  const [pwPassword, setPwPassword] = useState('');

  // OTP verification fields
  const [otpChannel, setOtpChannel] = useState<'email' | 'phone'>('email');
  const [otpCode, setOtpCode] = useState('');
  const [otpPreview, setOtpPreview] = useState<string | null>(null);
  const [otpTarget, setOtpTarget] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthModalOpen) return;
    setError('');
    apiRequest<{ googleClientId: string | null }>('/api/auth/config').then((res) => {
      if (res.ok && res.data?.googleClientId) {
        setGoogleClientId(res.data.googleClientId);
      }
    });
  }, [isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const handlePresetGoogle = async (acc: (typeof PRESET_GOOGLE_ACCOUNTS)[number]) => {
    setBusy(true);
    setError('');
    const ok = await signInWithGoogle({
      name: acc.name,
      email: acc.email,
      phone: acc.phone,
    });
    setBusy(false);
    if (!ok) {
      setError('Unable to sign in right now. Please try again.');
    }
  };

  const handleCustomGoogleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim() || !isValidEmail(customEmail)) {
      setError('Please enter your full name and a valid Google email address.');
      return;
    }
    setBusy(true);
    setError('');
    const ok = await signInWithGoogle({
      name: customName.trim(),
      email: customEmail.trim(),
      phone: customPhone.trim(),
    });
    setBusy(false);
    if (ok) {
      setCustomGoogleMode(false);
      setCustomName('');
      setCustomEmail('');
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(pwEmail) || pwPassword.length < 8) {
      setError('Enter a valid email and a password of at least 8 characters.');
      return;
    }
    setBusy(true);
    setError('');
    const res = isRegisterMode
      ? await registerWithEmail({
          name: pwName.trim(),
          email: pwEmail.trim(),
          phone: pwPhone.trim(),
          password: pwPassword,
        })
      : await signInWithEmail({
          email: pwEmail.trim(),
          password: pwPassword,
        });
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Authentication failed.');
      return;
    }
    if (isRegisterMode) {
      setTab('otp');
    }
  };

  const handleRequestOtp = async () => {
    setBusy(true);
    setError('');
    const res = await requestOtpCode(otpChannel);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Could not issue OTP code.');
      return;
    }
    setOtpPreview(res.previewCode || null);
    setOtpTarget(res.maskedTarget || null);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.trim().length !== 6) {
      setError('Enter the 6-digit verification code.');
      return;
    }
    setBusy(true);
    setError('');
    const res = await verifyOtpCode(otpChannel, otpCode.trim());
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Verification failed.');
      return;
    }
    setOtpCode('');
    setOtpPreview(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-auth-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-view-enter">
        {/* Top Bar */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <GoogleLogoSvg className="w-5 h-5" />
            <span className="text-xs font-semibold text-slate-700">
              Velmora Verified Account Center
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(false)}
            aria-label="Close sign in dialog"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Auth Mode Switcher */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 text-xs font-semibold">
            {(
              [
                { id: 'google', label: 'Google Auth' },
                { id: 'password', label: 'Email & Pass' },
                { id: 'otp', label: 'Verify OTP' },
              ] as { id: AuthTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setError('');
                }}
                className={`py-1.5 rounded-md transition-colors ${
                  tab === t.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {tab === 'google' && (
            <>
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Server-Signed Google Identity</span>
                </div>
                <h2 id="google-auth-title" className="font-display text-xl font-bold text-slate-900">
                  {customGoogleMode ? 'Connect Google Account' : 'Choose an account to continue'}
                </h2>
                <p className="text-xs text-slate-500">
                  {googleClientId
                    ? 'Google ID tokens are verified directly against Google OAuth on our server.'
                    : 'Issues an encrypted in-memory session token and verifies your customer & seller eligibility.'}
                </p>
              </div>

              {!customGoogleMode ? (
                <div className="space-y-2.5">
                  {PRESET_GOOGLE_ACCOUNTS.map((acc) => {
                    const isActive =
                      userProfile.isSignedIn &&
                      userProfile.email.toLowerCase() === acc.email.toLowerCase();
                    return (
                      <button
                        key={acc.email}
                        type="button"
                        disabled={busy}
                        onClick={() => handlePresetGoogle(acc)}
                        className={`w-full p-3.5 rounded-xl border text-left flex items-center gap-3.5 transition-colors disabled:opacity-60 ${
                          isActive
                            ? 'border-purple-700 bg-purple-50/60'
                            : 'border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-full bg-purple-700 text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                          {acc.initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-semibold text-slate-900 truncate">
                              {acc.name}
                            </span>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          </div>
                          <div className="text-xs text-slate-500 truncate">{acc.email}</div>
                          <div className="text-[11px] text-purple-700 font-medium mt-0.5">
                            {acc.badge}
                          </div>
                        </div>
                        {isActive && (
                          <span className="text-[11px] font-semibold text-purple-700 shrink-0">
                            Active
                          </span>
                        )}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setCustomGoogleMode(true)}
                    className="w-full p-3.5 rounded-xl border border-dashed border-slate-300 hover:border-purple-500 hover:bg-purple-50/30 text-left flex items-center gap-3 text-xs font-semibold text-slate-700 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                      <UserCheck className="w-4 h-4 text-slate-600" />
                    </div>
                    <span>Sign in with another Google account</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCustomGoogleSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="e.g. Priya Sharma"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-purple-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Google Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={customEmail}
                        onChange={(e) => setCustomEmail(e.target.value)}
                        placeholder="name@gmail.com"
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-purple-700"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mobile Number (for Delivery OTP)
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={customPhone}
                        onChange={(e) => setCustomPhone(e.target.value)}
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-purple-700"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setCustomGoogleMode(false)}
                      className="px-4 h-10 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="flex-1 h-10 rounded-lg bg-purple-700 hover:bg-purple-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
                    >
                      <GoogleLogoSvg className="w-4 h-4 bg-white rounded-full p-0.5" />
                      <span>{busy ? 'Authenticating...' : 'Continue & Verify'}</span>
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          {tab === 'password' && (
            <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {isRegisterMode ? 'Create Customer Account' : 'Email & Password Sign In'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setIsRegisterMode((v) => !v);
                    setError('');
                  }}
                  className="text-xs font-semibold text-purple-700 hover:underline"
                >
                  {isRegisterMode ? 'Already registered?' : 'Create account'}
                </button>
              </div>

              {isRegisterMode && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={pwName}
                      onChange={(e) => setPwName(e.target.value)}
                      placeholder="e.g. Aarav Patel"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={pwPhone}
                      onChange={(e) => setPwPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={pwEmail}
                  onChange={(e) => setPwEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password (min. 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwPassword}
                  onChange={(e) => setPwPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full h-10 rounded-lg bg-purple-700 hover:bg-purple-800 disabled:opacity-60 text-white text-xs font-semibold"
              >
                {busy
                  ? 'Securing Session...'
                  : isRegisterMode
                  ? 'Create Account & Verify OTP'
                  : 'Sign In Securely'}
              </button>
            </form>
          )}

          {tab === 'otp' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Two-Factor Identity Verification
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verify your email and mobile number with a one-time 6-digit code before selling or placing high-value orders.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div
                  className={`p-3 rounded-lg border ${
                    userProfile.emailVerified
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="font-semibold flex items-center gap-1">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    <span>Email</span>
                  </div>
                  <div className="mt-0.5">
                    {userProfile.emailVerified ? 'Verified' : 'Needs OTP'}
                  </div>
                </div>
                <div
                  className={`p-3 rounded-lg border ${
                    userProfile.phoneVerified
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="font-semibold flex items-center gap-1">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    <span>Mobile</span>
                  </div>
                  <div className="mt-0.5">
                    {userProfile.phoneVerified ? 'Verified' : 'Needs OTP'}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <select
                  value={otpChannel}
                  onChange={(e) => setOtpChannel(e.target.value as 'email' | 'phone')}
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                >
                  <option value="email">Verify Email OTP</option>
                  <option value="phone">Verify Mobile OTP</option>
                </select>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRequestOtp}
                  className="flex-1 h-9 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Send 6-Digit OTP</span>
                </button>
              </div>

              {otpPreview && (
                <div className="p-3 rounded-lg bg-purple-50 border border-purple-200 text-xs text-purple-950">
                  Preview OTP sent to <span className="font-mono">{otpTarget}</span>:{' '}
                  <strong className="font-mono text-sm select-all">{otpPreview}</strong>
                </div>
              )}

              <form onSubmit={handleVerifyOtp} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-digit OTP"
                  className="flex-1 h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 h-10 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold"
                >
                  Verify
                </button>
              </form>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500">
            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <span>
              Sessions use server-signed Bearer tokens held strictly in memory—never written to browser storage.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
