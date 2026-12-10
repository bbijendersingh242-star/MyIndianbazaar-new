import React, {useEffect, useState} from 'react';
import {ConfirmationResult} from 'firebase/auth';
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {useToast} from '../contexts/ToastContext';
import {INDIAN_CITIES} from '../constants/marketplace';
import {BrandLogo} from '../components/BrandLogo';
import type {AppRoute} from '../types/marketplace';

interface AuthPageProps {
  mode: 'login' | 'signup' | 'forgot-password';
  onNavigate: (route: AppRoute) => void;
  onSuccess: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({mode, onNavigate, onSuccess}) => {
  const {
    user,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    resetPassword,
    sendPhoneOtp,
    verifyPhoneOtp,
  } = useAuth();
  const {showToast} = useToast();

  const [authTab, setAuthTab] = useState<'email' | 'phone'>('email');
  const [name, setName] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resetSent, setResetSent] = useState(false);

  // Clear stale error/OTP state when switching between login, signup, and forgot-password
  useEffect(() => {
    setErrorMsg('');
    setResetSent(false);
    setConfirmationResult(null);
    setOtp('');
  }, [mode]);

  // If user is already authenticated (e.g., via redirect sign-in), return to marketplace
  useEffect(() => {
    if (user && mode !== 'forgot-password') {
      onSuccess();
    }
  }, [user, mode, onSuccess]);

  const mapAuthError = (err: unknown): string => {
    const code = (err as {code?: string})?.code || '';
    const msg = err instanceof Error ? err.message : String(err);

    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      msg.includes('auth/invalid-credential') ||
      msg.includes('auth/wrong-password')
    ) {
      return 'Incorrect email or password. Please check your credentials or reset your password.';
    }
    if (code === 'auth/user-not-found' || msg.includes('auth/user-not-found')) {
      return 'No account found with this email. Please create a free account.';
    }
    if (code === 'auth/invalid-email' || msg.includes('auth/invalid-email')) {
      return 'Please enter a valid email address.';
    }
    if (code === 'auth/email-already-in-use' || msg.includes('auth/email-already-in-use')) {
      return 'This email is already registered. Please sign in instead.';
    }
    if (code === 'auth/weak-password' || msg.includes('auth/weak-password')) {
      return 'Password must be at least 6 characters long.';
    }
    if (
      code === 'auth/operation-not-allowed' ||
      msg.includes('auth/operation-not-allowed') ||
      msg.includes('CONFIGURATION_NOT_FOUND')
    ) {
      return 'This sign-in method is not enabled in Firebase Console yet. Please use "Continue with Google" above, or enable Email/Password & Phone under Firebase Console → Authentication → Sign-in method.';
    }
    if (code === 'auth/unauthorized-domain' || msg.includes('auth/unauthorized-domain')) {
      return `This domain (${window.location.hostname}) is not in Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    if (code === 'auth/popup-closed-by-user' || msg.includes('auth/popup-closed-by-user')) {
      return 'Google Sign-In popup was closed before completing sign-in.';
    }
    if (code === 'auth/cancelled-popup-request' || msg.includes('auth/cancelled-popup-request')) {
      return 'Another sign-in popup is already open. Please finish or close it first.';
    }
    if (
      code === 'auth/account-exists-with-different-credential' ||
      msg.includes('auth/account-exists-with-different-credential')
    ) {
      return 'An account already exists with this email using a different sign-in method.';
    }
    if (code === 'auth/user-disabled' || msg.includes('auth/user-disabled')) {
      return 'This account has been disabled. Contact support for assistance.';
    }
    if (code === 'auth/too-many-requests' || msg.includes('auth/too-many-requests')) {
      return 'Too many attempts. Please wait a few minutes and try again.';
    }
    if (code === 'auth/network-request-failed' || msg.includes('auth/network-request-failed')) {
      return 'Network error while contacting Firebase. Check your internet connection and retry.';
    }
    if (code === 'auth/invalid-phone-number' || msg.includes('auth/invalid-phone-number')) {
      return 'Enter a valid 10-digit Indian mobile number (e.g., 9876543210 or +919876543210).';
    }
    if (code === 'auth/invalid-verification-code' || msg.includes('auth/invalid-verification-code')) {
      return 'Invalid OTP code. Please check the 6-digit SMS code and try again.';
    }
    if (code === 'auth/code-expired' || msg.includes('auth/code-expired')) {
      return 'This OTP has expired. Please request a new OTP.';
    }
    return msg;
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'forgot-password') {
        await resetPassword(cleanEmail);
        setResetSent(true);
        showToast('Password reset link sent to your email.', 'success');
      } else if (mode === 'signup') {
        if (name.trim().length < 2) {
          throw new Error('Please enter your full name (minimum 2 characters).');
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters long.');
        }
        await signUpWithEmail({name, city, email: cleanEmail, password, phone});
        showToast('Welcome to Indian Bazaar!', 'success');
        onSuccess();
      } else {
        await signInWithEmail(cleanEmail, password);
        showToast('Signed in successfully.', 'success');
        onSuccess();
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      await signInWithGoogle();
      showToast('Signed in with Google.', 'success');
      onSuccess();
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setErrorMsg('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (mode === 'signup' && name.trim().length < 2) {
      setErrorMsg('Please enter your full name before requesting an OTP.');
      return;
    }

    setLoading(true);
    try {
      const result = await sendPhoneOtp(phone, 'recaptcha-container');
      setConfirmationResult(result);
      showToast('OTP sent to your mobile number.', 'success');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult) return;
    setErrorMsg('');
    if (otp.trim().length < 6) {
      setErrorMsg('Please enter the 6-digit OTP.');
      return;
    }
    setLoading(true);
    try {
      await verifyPhoneOtp(confirmationResult, otp, name.trim() || undefined, city);
      showToast('Mobile verified & signed in!', 'success');
      onSuccess();
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 sm:p-8 shadow-sm border border-slate-200">
        <div className="text-center">
          <div className="flex justify-center">
            <BrandLogo size="md" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-[#0F1E3C]">
            {mode === 'login'
              ? 'Welcome Back'
              : mode === 'signup'
                ? 'Create Your Account'
                : 'Reset Password'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {mode === 'forgot-password'
              ? 'Enter your email to receive a password reset link'
              : "India's Apna Buy & Sell Market"}
          </p>
        </div>

        {mode !== 'forgot-password' && (
          <>
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleGoogleSignIn()}
              className="mt-6 flex w-full min-h-[46px] items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F1E3C] hover:bg-slate-50 transition-colors disabled:opacity-60"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs font-medium text-slate-400">or use</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('email');
                  setErrorMsg('');
                  setConfirmationResult(null);
                }}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  authTab === 'email' ? 'bg-white text-[#0F1E3C] shadow-xs' : 'text-slate-600'
                }`}
              >
                Email & Password
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('phone');
                  setErrorMsg('');
                }}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  authTab === 'phone' ? 'bg-white text-[#0F1E3C] shadow-xs' : 'text-slate-600'
                }`}
              >
                Mobile OTP
              </button>
            </div>
          </>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#D92B2B] leading-relaxed"
          >
            {errorMsg}
          </div>
        )}

        {resetSent && mode === 'forgot-password' && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
            Reset email dispatched. Please check your inbox and spam folder.
          </div>
        )}

        {(authTab === 'email' || mode === 'forgot-password') && (
          <form onSubmit={(e) => void handleEmailSubmit(e)} className="mt-5 space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      autoComplete="name"
                      minLength={2}
                      maxLength={80}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Rahul Verma"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 pl-10 pr-3.5 text-sm text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">City</label>
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
                    >
                      {INDIAN_CITIES.filter((c) => c !== 'All India').map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 pl-10 pr-3.5 text-sm text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
                />
              </div>
            </div>

            {mode !== 'forgot-password' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => onNavigate({name: 'forgot-password'})}
                      className="text-xs font-semibold text-[#D92B2B] hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 pl-10 pr-11 text-sm text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:text-[#0F1E3C]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#D92B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B82020] transition-colors disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  {mode === 'login'
                    ? 'Sign In'
                    : mode === 'signup'
                      ? 'Create Account'
                      : 'Send Reset Link'}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}

        {authTab === 'phone' && mode !== 'forgot-password' && (
          <div className="mt-5 space-y-4">
            <div id="recaptcha-container" />
            {!confirmationResult ? (
              <form onSubmit={(e) => void handleSendOtp(e)} className="space-y-4">
                {mode === 'signup' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          minLength={2}
                          maxLength={80}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g., Rahul Verma"
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 pl-10 pr-3.5 text-sm text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        City
                      </label>
                      <div className="relative">
                        <MapPin className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                        <select
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
                        >
                          {INDIAN_CITIES.filter((c) => c !== 'All India').map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Indian Mobile Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="tel"
                      required
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 pl-10 pr-3.5 text-sm text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#0F1E3C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#192F59] transition-colors disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Send OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Enter 6-Digit OTP
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmationResult(null);
                        setOtp('');
                        setErrorMsg('');
                      }}
                      className="text-xs font-semibold text-[#D92B2B] hover:underline"
                    >
                      Change number
                    </button>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-center font-price text-lg tracking-widest text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#D92B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B82020] transition-colors disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify & Continue'}
                </button>
              </form>
            )}
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-600">
          {mode === 'login' ? (
            <>
              New to Indian Bazaar?{' '}
              <button
                type="button"
                onClick={() => onNavigate({name: 'signup'})}
                className="font-bold text-[#0F1E3C] hover:text-[#D92B2B]"
              >
                Create free account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => onNavigate({name: 'login'})}
                className="font-bold text-[#0F1E3C] hover:text-[#D92B2B]"
              >
                Sign in
              </button>
            </>
          )}
        </div>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-amber-500" />
          <span>Secured by Firebase Authentication</span>
        </div>
      </div>
    </div>
  );
};
