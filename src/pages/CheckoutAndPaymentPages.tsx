import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Download,
  Lock,
  ShieldCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch, ApiError, downloadPaymentInvoice, formatCurrency } from '../lib/api';
import type { PaymentRecord } from '../shared/types';
import { BrandLogo, PageLoader } from '../components/UiPrimitives';

interface SessionInfo {
  sessionId: string;
  mode: 'repair' | 'pro_subscription';
  serviceTitle: string;
  customerEmail: string;
  customerName: string;
  amount: number;
  currency: string;
  status: string;
}

export function TestCheckoutPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [session, setSession] = useState<SessionInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvc, setCvc] = useState('424');
  const [cardholderName, setCardholderName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    apiFetch<{ session: SessionInfo }>(`/api/payments/session/${encodeURIComponent(sessionId)}`)
      .then((res) => {
        if (!active) return;
        setSession(res.session);
        setCardholderName(res.session.customerName || user?.name || '');
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Checkout session not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sessionId, user?.name]);

  if (loading) return <PageLoader label="Opening Stripe Checkout..." />;

  if (!session) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-sm text-rose-600">{error || 'Checkout session expired.'}</p>
        <Link
          to="/dashboard/customer/bookings"
          className="mt-4 inline-block rounded-xl bg-[#0d5c54] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Return to My Bookings
        </Link>
      </div>
    );
  }

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiFetch('/api/payments/complete-test-session', {
        method: 'POST',
        body: JSON.stringify({
          sessionId: session.sessionId,
          cardNumber,
          expiry,
          cvc,
          cardholderName,
        }),
      });
      await refreshUser();
      toast.success('Payment verified and saved!');
      navigate(`/payment/success?session_id=${encodeURIComponent(session.sessionId)}`, {
        replace: true,
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Payment failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9f7] px-4 py-10 dark:bg-[#0b1120]">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link
            to="/payment/cancel"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Cancel &amp; return
          </Link>
          <span className="rounded-md bg-amber-100 px-2.5 py-1 font-mono-num text-[11px] font-bold tracking-wider text-amber-900 dark:bg-amber-950 dark:text-amber-300">
            STRIPE TEST MODE
          </span>
        </div>

        <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg md:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
          {/* Deep Teal Invoice Summary */}
          <div className="flex flex-col justify-between bg-[#0d5c54] p-7 text-white md:col-span-5">
            <div>
              <BrandLogo inverted />
              <p className="mt-7 text-[11px] font-semibold tracking-wider text-teal-200 uppercase">
                {session.mode === 'pro_subscription' ? 'Pro Plan Upgrade' : 'Repair Invoice Total'}
              </p>
              <p className="mt-1 font-mono-num text-4xl font-bold tracking-tight">
                {formatCurrency(session.amount)}
              </p>

              <div className="mt-6 rounded-xl border border-white/15 bg-white/5 p-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-teal-100">Service</span>
                  <span className="text-right font-semibold">{session.serviceTitle}</span>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="text-teal-100">Qty</span>
                  <span className="font-mono-num font-semibold">1</span>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 font-semibold">
                  <span>Total due</span>
                  <span className="font-mono-num">{formatCurrency(session.amount)} USD</span>
                </div>
              </div>
            </div>

            <div className="mt-8 flex items-start gap-2 text-xs leading-relaxed text-teal-100">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>
                Pay-after-service guarantee: you are paying only after your technician marked this
                repair completed.
              </span>
            </div>
          </div>

          {/* Card Form */}
          <div className="p-7 md:col-span-7">
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Pay with card
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Test card: <span className="font-mono-num font-semibold">4242 4242 4242 4242</span>{' '}
              &middot; Any future MM/YY &middot; Any CVC
            </p>

            <form onSubmit={handlePay} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Customer email
                </label>
                <input
                  type="email"
                  readOnly
                  value={session.customerEmail}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                />
              </div>

              <div>
                <label
                  htmlFor="card-num"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Card number
                </label>
                <div className="relative">
                  <CreditCard className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="card-num"
                    type="text"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 font-mono-num text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="card-exp"
                    className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Expiry date
                  </label>
                  <input
                    id="card-exp"
                    type="text"
                    required
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    placeholder="MM/YY"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono-num text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="card-cvc"
                    className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    CVC
                  </label>
                  <input
                    id="card-cvc"
                    type="text"
                    required
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value)}
                    placeholder="424"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono-num text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="card-holder"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Cardholder name
                </label>
                <input
                  id="card-holder"
                  type="text"
                  required
                  value={cardholderName}
                  onChange={(e) => setCardholderName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#ea580c] text-sm font-semibold text-white transition-colors hover:bg-[#c2410c] disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                {submitting ? 'Processing payment...' : `Pay ${formatCurrency(session.amount)}`}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PaymentSuccessPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id') || '';
  const { user } = useAuth();
  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sessionId) {
      setError('Missing payment session ID.');
      setLoading(false);
      return;
    }
    let active = true;
    apiFetch<{ payment: PaymentRecord }>(
      `/api/payments/verify?session_id=${encodeURIComponent(sessionId)}`
    )
      .then((res) => {
        if (active) setPayment(res.payment);
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Could not verify payment.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sessionId]);

  if (loading) return <PageLoader label="Verifying payment with Stripe..." />;

  const backHref =
    user?.role === 'technician' ? '/dashboard/technician' : '/dashboard/customer/bookings';

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {payment ? (
          <>
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              Payment Successful
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Thank you! Your payment for <strong>{payment.serviceTitle}</strong> has been confirmed
              and saved.
            </p>

            <div className="mt-6 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm dark:border-slate-700 dark:bg-slate-800/60">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Amount Paid</span>
                <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                  {formatCurrency(payment.amount)} USD
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Transaction ID</span>
                <span className="truncate font-mono-num text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {payment.transactionId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Status</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">Paid</span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => downloadPaymentInvoice(payment)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Download className="h-4 w-4" />
                Download Invoice
              </button>
              <Link
                to={backHref}
                className="inline-flex items-center justify-center rounded-xl bg-[#0d5c54] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#09453f]"
              >
                {user?.role === 'technician' ? 'Back to Dashboard' : 'Back to My Bookings'}
              </Link>
            </div>
          </>
        ) : (
          <>
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <XCircle className="h-8 w-8" />
            </span>
            <h1 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
              Could not verify payment
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error}</p>
            <Link
              to={backHref}
              className="mt-6 inline-block rounded-xl bg-[#0d5c54] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Return to Dashboard
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export function PaymentCancelPage() {
  const { user } = useAuth();
  const backHref =
    user?.role === 'technician' ? '/dashboard/technician' : '/dashboard/customer/bookings';

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
          <XCircle className="h-8 w-8" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
          Payment cancelled
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          No charges were made and nothing changed on your booking. You can complete payment anytime
          from your bookings page.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to={backHref}
            className="rounded-xl bg-[#ea580c] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#c2410c]"
          >
            Try Again
          </Link>
          <Link
            to="/"
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-teal-50 text-[#0d5c54] dark:bg-teal-950/60 dark:text-teal-300">
        <Wrench className="h-10 w-10" />
      </div>
      <p className="mt-5 font-mono-num text-sm font-bold text-[#ea580c]">404 &middot; NOT FOUND</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
        This page needs a quick repair
      </h1>
      <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        The service or route you&apos;re looking for doesn&apos;t exist or is no longer available.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          to="/"
          className="rounded-xl bg-[#0d5c54] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#09453f]"
        >
          Back to Home
        </Link>
        <Link
          to="/services"
          className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          Browse Services
        </Link>
      </div>
    </div>
  );
}
