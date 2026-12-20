import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, ShieldCheck, User, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';
import { getDashboardPathForRole, isValidEmail, validatePassword } from '../shared/rules';
import { BrandLogo, PageLoader } from '../components/UiPrimitives';

const DEMO_ACCOUNTS = [
  { email: 'customer@fixmate.com', label: 'Customer', name: 'Farhan Ahmed' },
  { email: 'rahim.tech@fixmate.com', label: 'Technician', name: 'Rahim Uddin' },
  { email: 'nusrat.tech@fixmate.com', label: 'Technician', name: 'Nusrat Jahan' },
  { email: 'admin@fixmate.com', label: 'Admin', name: 'Arif Hossain' },
];

export function SignInPage() {
  const { user, loading, signIn, demoSignIn } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <PageLoader label="Checking session..." />;
  if (user) {
    return <Navigate to={redirectParam || getDashboardPathForRole(user.role)} replace />;
  }

  const afterAuthNavigate = (signedInRole: 'customer' | 'technician' | 'admin', name: string) => {
    toast.success(`Signed in as ${name} (${signedInRole})`);
    const safeRedirect =
      redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
        ? redirectParam
        : getDashboardPathForRole(signedInRole);
    navigate(safeRedirect, { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const signedIn = await signIn(email.trim(), password);
      afterAuthNavigate(signedIn.role, signedIn.name);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Sign in failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string) => {
    setError('');
    setSubmitting(true);
    try {
      const signedIn = await demoSignIn(demoEmail);
      afterAuthNavigate(signedIn.role, signedIn.name);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Demo sign in failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <h1 className="mt-5 text-center font-display text-2xl font-extrabold text-slate-900 dark:text-white">
          Sign in to FixMate
        </h1>
        <p className="mt-1.5 text-center text-sm text-slate-500 dark:text-slate-400">
          Track active repairs, manage listings, or oversee platform jobs.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="signin-email"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Email address
            </label>
            <input
              id="signin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="signin-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Password
            </label>
            <input
              id="signin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-xl bg-[#ea580c] text-sm font-semibold text-white transition-colors hover:bg-[#c2410c] disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        {/* Quick Demo Access */}
        <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
          <p className="text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
            Quick Demo Access (1-click test roles)
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => handleDemoLogin(acc.email)}
                className="flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-left transition-colors hover:border-[#0d5c54] hover:bg-teal-50/40 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-teal-500"
              >
                <span className="text-[11px] font-bold text-[#0d5c54] dark:text-teal-400">
                  {acc.label}
                </span>
                <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {acc.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
          Don&apos;t have an account?{' '}
          <Link to="/sign-up" className="font-semibold text-[#0d5c54] hover:underline dark:text-teal-400">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}

export function SignUpPage() {
  const { user, loading, signUp } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'customer' | 'technician'>('customer');
  const [touchedPwd, setTouchedPwd] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <PageLoader label="Checking session..." />;
  if (user) return <Navigate to={getDashboardPathForRole(user.role)} replace />;

  const pwdCheck = validatePassword(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setTouchedPwd(true);

    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!pwdCheck.valid) {
      setError(pwdCheck.errors[0]);
      return;
    }

    setSubmitting(true);
    try {
      const created = await signUp({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });
      toast.success(`Welcome to FixMate, ${created.name}!`);
      navigate(getDashboardPathForRole(created.role), { replace: true });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Sign up failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <h1 className="mt-5 text-center font-display text-2xl font-extrabold text-slate-900 dark:text-white">
          Create your account
        </h1>
        <p className="mt-1.5 text-center text-sm text-slate-500 dark:text-slate-400">
          Choose how you want to use FixMate — book repairs or offer services.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <fieldset>
            <legend className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Account Role
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('customer')}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                  role === 'customer'
                    ? 'border-[#0d5c54] bg-teal-50/70 ring-1 ring-[#0d5c54] dark:border-teal-400 dark:bg-teal-950/50 dark:ring-teal-400'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950'
                }`}
              >
                <User className="h-4.5 w-4.5 text-[#0d5c54] dark:text-teal-400" />
                <span className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                  Customer
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Book &amp; track repairs
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRole('technician')}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                  role === 'technician'
                    ? 'border-[#0d5c54] bg-teal-50/70 ring-1 ring-[#0d5c54] dark:border-teal-400 dark:bg-teal-950/50 dark:ring-teal-400'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950'
                }`}
              >
                <Wrench className="h-4.5 w-4.5 text-[#ea580c]" />
                <span className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                  Technician
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  List repair services
                </span>
              </button>
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="signup-name"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Full Name
            </label>
            <input
              id="signup-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Nadia Islam"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="signup-email"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nadia@example.com"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="signup-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Password
            </label>
            <input
              id="signup-password"
              type="password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setTouchedPwd(true);
              }}
              placeholder="Min. 6 chars with uppercase & lowercase"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />

            <ul className="mt-2.5 space-y-1 text-xs">
              {[
                { ok: pwdCheck.hasMinLength, text: 'At least 6 characters' },
                { ok: pwdCheck.hasUppercase, text: 'At least one uppercase letter (A-Z)' },
                { ok: pwdCheck.hasLowercase, text: 'At least one lowercase letter (a-z)' },
              ].map((rule) => (
                <li
                  key={rule.text}
                  className={`flex items-center gap-1.5 ${
                    rule.ok
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : touchedPwd
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span>{rule.text}</span>
                </li>
              ))}
            </ul>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-xl bg-[#ea580c] text-sm font-semibold text-white transition-colors hover:bg-[#c2410c] disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-[#0d5c54] dark:text-teal-400" />
          Admin accounts are provisioned internally and cannot be self-registered.
        </div>

        <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/sign-in" className="font-semibold text-[#0d5c54] hover:underline dark:text-teal-400">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
