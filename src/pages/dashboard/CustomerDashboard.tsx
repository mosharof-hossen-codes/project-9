import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  Star,
  Wrench,
  X,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  apiFetch,
  ApiError,
  downloadPaymentInvoice,
  formatCurrency,
  formatShortDate,
} from '../../lib/api';
import type { Booking, PaymentRecord } from '../../shared/types';
import { ServiceThumbnail } from '../../components/CategoryArtwork';
import { StatCard } from '../../components/DashboardLayout';
import {
  BookingTimelineTracker,
  ConfirmModal,
  EmptyState,
  PageLoader,
  PaymentBadge,
  StatusBadge,
  StatusBarChart,
} from '../../components/UiPrimitives';

export function CustomerOverviewPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ bookings: Booking[] }>('/api/bookings/my'),
      apiFetch<{ payments: PaymentRecord[] }>('/api/payments/my'),
    ])
      .then(([bRes, pRes]) => {
        if (!active) return;
        setBookings(bRes.bookings);
        setPayments(pRes.payments);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <PageLoader label="Loading your overview..." />;

  const activeCount = bookings.filter((b) =>
    ['requested', 'accepted', 'in-progress'].includes(b.status)
  ).length;
  const completedCount = bookings.filter((b) => b.status === 'completed').length;
  const unpaidCompleted = bookings.filter(
    (b) => b.status === 'completed' && b.paymentStatus === 'unpaid'
  );
  const totalSpent = payments.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Requests"
          value={bookings.length}
          icon={<ClipboardList className="h-4.5 w-4.5 text-blue-600 dark:text-blue-400" />}
        />
        <StatCard
          label="Active Jobs"
          value={activeCount}
          icon={<Wrench className="h-4.5 w-4.5 text-[#ea580c]" />}
        />
        <StatCard
          label="Completed Jobs"
          value={completedCount}
          icon={<CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />}
        />
        <StatCard
          label="Total Spent"
          value={formatCurrency(totalSpent)}
          variant="teal"
          icon={<CreditCard className="h-4.5 w-4.5" />}
        />
      </div>

      {unpaidCompleted.length > 0 && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/90 px-5 py-4 sm:flex-row sm:items-center dark:border-amber-800/80 dark:bg-amber-950/40">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="text-sm font-bold text-amber-950 dark:text-amber-200">
                {unpaidCompleted.length} completed{' '}
                {unpaidCompleted.length === 1 ? 'repair' : 'repairs'} awaiting payment
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-300/90">
                Review the final amount and pay securely via Stripe Checkout.
              </p>
            </div>
          </div>
          <Link
            to="/dashboard/customer/bookings?filter=completed"
            className="rounded-xl bg-[#ea580c] px-4 py-2 text-center text-xs font-semibold text-white whitespace-nowrap hover:bg-[#c2410c]"
          >
            Go to pay
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <StatusBarChart
            title="Repair status breakdown"
            rows={[
              {
                label: 'Requested',
                count: bookings.filter((b) => b.status === 'requested').length,
                colorClass: 'bg-blue-500',
              },
              {
                label: 'Accepted',
                count: bookings.filter((b) => b.status === 'accepted').length,
                colorClass: 'bg-indigo-500',
              },
              {
                label: 'In Progress',
                count: bookings.filter((b) => b.status === 'in-progress').length,
                colorClass: 'bg-amber-500',
              },
              {
                label: 'Completed',
                count: completedCount,
                colorClass: 'bg-emerald-500',
              },
            ]}
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Recent bookings
            </h2>
            <Link
              to="/dashboard/customer/bookings"
              className="text-xs font-semibold text-[#0d5c54] hover:underline dark:text-teal-400"
            >
              View all
            </Link>
          </div>

          {bookings.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              No repair requests yet. Browse approved services to book your first technician.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {bookings.slice(0, 4).map((b) => (
                <div
                  key={b._id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      <span className="font-mono-num mr-2 text-xs font-semibold text-[#0d5c54] dark:text-teal-400">
                        {b.ticketCode}
                      </span>
                      {b.serviceTitle}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Technician: {b.technicianName} &middot; {b.preferredDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={b.status} />
                    <PaymentBadge status={b.paymentStatus} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const CUSTOMER_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'requested', label: 'Requested' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

export function CustomerBookingsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialFilter = searchParams.get('filter') || 'all';
  const [filter, setFilter] = useState(
    CUSTOMER_FILTERS.some((f) => f.key === initialFilter) ? initialFilter : 'all'
  );
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);

  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ bookings: Booking[] }>(
        `/api/bookings/my?status=${encodeURIComponent(filter)}`
      );
      setBookings(res.bookings);
    } catch {
      toast.error('Failed to load your bookings.');
    } finally {
      setLoading(false);
    }
  }, [filter, toast]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await apiFetch(`/api/bookings/${cancelTarget._id}/cancel`, { method: 'PATCH' });
      toast.success(`Booking ${cancelTarget.ticketCode} cancelled.`);
      setCancelTarget(null);
      fetchBookings();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not cancel booking.');
    } finally {
      setCancelling(false);
    }
  };

  const handlePayNow = async (booking: Booking) => {
    setPayingId(booking._id);
    try {
      const res = await apiFetch<{ url: string; external?: boolean }>(
        '/api/payments/create-checkout-session',
        {
          method: 'POST',
          body: JSON.stringify({ bookingId: booking._id }),
        }
      );
      if (res.external) {
        window.location.href = res.url;
      } else {
        navigate(res.url);
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not start Stripe Checkout.');
      setPayingId(null);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    if (reviewComment.trim().length < 5) {
      toast.error('Please enter a short review (min 5 characters).');
      return;
    }
    setSubmittingReview(true);
    try {
      await apiFetch(`/api/bookings/${reviewTarget._id}/review`, {
        method: 'POST',
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment.trim() }),
      });
      toast.success('Thanks for reviewing your technician!');
      setReviewTarget(null);
      setReviewComment('');
      fetchBookings();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          {CUSTOMER_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                filter === f.key
                  ? 'bg-[#0d5c54] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <Link
          to="/services"
          className="rounded-xl bg-[#ea580c] px-4 py-2 text-center text-xs font-semibold text-white whitespace-nowrap hover:bg-[#c2410c]"
        >
          Book new repair
        </Link>
      </div>

      {loading ? (
        <PageLoader label="Loading your bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings found"
          description="You don't have any repair requests in this status yet."
          action={
            <Link
              to="/services"
              className="rounded-xl bg-[#0d5c54] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#09453f]"
            >
              Browse Repair Services
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div
              key={b._id}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="flex items-start gap-4">
                  <ServiceThumbnail
                    image={b.serviceImage}
                    title={b.serviceTitle}
                    category={b.category}
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-xs font-bold text-[#0d5c54] dark:text-teal-400">
                        {b.ticketCode}
                      </span>
                      <StatusBadge status={b.status} />
                      <PaymentBadge status={b.paymentStatus} />
                    </div>
                    <h2 className="mt-1.5 font-display text-base font-bold text-slate-900 dark:text-white">
                      {b.serviceTitle}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Technician: <strong className="text-slate-700 dark:text-slate-200">{b.technicianName}</strong>{' '}
                      &middot; Preferred date: <span className="font-mono-num">{b.preferredDate}</span>
                    </p>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                      {b.problemDescription}
                    </p>
                  </div>
                </div>

                <div className="flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-end shrink-0">
                  <div className="sm:text-right">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {b.status === 'completed' ? 'Final amount' : 'Base estimate'}
                    </p>
                    <p className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
                      {formatCurrency(b.status === 'completed' ? b.finalAmount : b.basePrice)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {b.status === 'requested' && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(b)}
                        className="rounded-lg border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-800/80 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        Cancel request
                      </button>
                    )}

                    {b.status === 'completed' && b.paymentStatus === 'unpaid' && (
                      <button
                        type="button"
                        disabled={payingId === b._id}
                        onClick={() => handlePayNow(b)}
                        className="rounded-lg bg-[#ea580c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#c2410c] disabled:opacity-60"
                      >
                        {payingId === b._id ? 'Redirecting...' : 'Pay Now'}
                      </button>
                    )}

                    {b.status === 'completed' && b.paymentStatus === 'paid' && !b.review && (
                      <button
                        type="button"
                        onClick={() => {
                          setReviewTarget(b);
                          setReviewRating(5);
                          setReviewComment('');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                      >
                        <Star className="h-3.5 w-3.5" />
                        Rate Repair
                      </button>
                    )}

                    {b.review && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        Rated {b.review.rating}/5
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <BookingTimelineTracker booking={b} />
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title={`Cancel repair ${cancelTarget?.ticketCode || ''}?`}
        description="Are you sure you want to cancel this request? Once cancelled, it cannot be reopened."
        confirmLabel="Yes, cancel request"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelTarget(null)}
      />

      {/* Review Modal */}
      {reviewTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between">
              <div>
                <h2
                  id="review-modal-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-white"
                >
                  Rate your repair
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {reviewTarget.serviceTitle} by {reviewTarget.technicianName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                aria-label="Close review modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="mt-5 space-y-4">
              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Star Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="rounded-lg p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`h-7 w-7 ${
                          star <= reviewRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-comment"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Your Feedback
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="How was the technician's punctuality, diagnosis, and repair quality?"
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-lg bg-[#0d5c54] px-4 py-2 text-sm font-semibold text-white hover:bg-[#09453f] disabled:opacity-60"
                >
                  {submittingReview ? 'Saving...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function CustomerPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch<{ payments: PaymentRecord[] }>('/api/payments/my')
      .then((res) => {
        if (active) setPayments(res.payments);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <PageLoader label="Loading payment history..." />;

  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#0d5c54] p-6 text-white sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-teal-100">Total paid on FixMate</p>
          <p className="mt-1 font-mono-num text-3xl font-bold">{formatCurrency(totalPaid)} USD</p>
        </div>
        <p className="text-xs text-teal-100">
          {payments.length} completed Stripe {payments.length === 1 ? 'transaction' : 'transactions'}
        </p>
      </div>

      {payments.length === 0 ? (
        <EmptyState
          title="No payments yet"
          description="Paid repair invoices and downloadable receipts will appear here after you complete payment."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th className="px-5 py-3.5">Service</th>
                <th className="px-5 py-3.5">Technician</th>
                <th className="px-5 py-3.5">Transaction ID</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
                <th className="px-5 py-3.5 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {payments.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-4 font-semibold text-slate-900 dark:text-white">
                    {p.serviceTitle}
                  </td>
                  <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                    {p.technicianName}
                  </td>
                  <td className="px-5 py-4 font-mono-num text-xs text-slate-500 dark:text-slate-400">
                    {p.transactionId}
                  </td>
                  <td className="px-5 py-4 font-mono-num text-xs text-slate-500 dark:text-slate-400">
                    {formatShortDate(p.paidAt)}
                  </td>
                  <td className="px-5 py-4 text-right font-mono-num font-bold text-slate-900 dark:text-white">
                    {formatCurrency(p.amount)}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => downloadPaymentInvoice(p)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
