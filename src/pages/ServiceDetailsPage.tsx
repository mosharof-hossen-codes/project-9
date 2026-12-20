import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Star,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch, ApiError, formatShortDate } from '../lib/api';
import { isFutureOrTodayDate } from '../shared/rules';
import type { RepairService, TechnicianPlan } from '../shared/types';
import { ServiceBannerMedia } from '../components/CategoryArtwork';
import { PageLoader, UserAvatar, VerifiedProBadge } from '../components/UiPrimitives';
import { NotFoundPage } from './CheckoutAndPaymentPages';

interface ServiceDetailResponse {
  service: RepairService;
  technician: {
    name: string;
    email: string;
    image: string;
    area: string;
    bio: string;
    plan: TechnicianPlan;
  } | null;
  reviews: {
    _id: string;
    customerName: string;
    rating: number;
    comment: string;
    createdAt: string;
  }[];
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ServiceDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState<ServiceDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [preferredDate, setPreferredDate] = useState(getTodayDateString());
  const [problemDescription, setProblemDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    apiFetch<ServiceDetailResponse>(`/api/services/${encodeURIComponent(id)}`)
      .then((res) => {
        if (!active) return;
        setData(res);
        setNotFound(false);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (user) {
      setPhone((prev) => prev || user.phone || '');
      setAddress((prev) => prev || user.area || '');
    }
  }, [user]);

  if (loading) return <PageLoader label="Loading service details..." />;
  if (notFound || !data) return <NotFoundPage />;

  const { service, technician, reviews } = data;
  const minDate = getTodayDateString();

  const handleRequestClick = () => {
    if (!user) {
      navigate(`/sign-in?redirect=${encodeURIComponent(`/services/${service._id}`)}`);
      return;
    }
    if (user.role !== 'customer') return;
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (phone.trim().length < 6) {
      setFormError('Please enter a valid phone number.');
      return;
    }
    if (address.trim().length < 6) {
      setFormError('Please enter your full service or pickup address.');
      return;
    }
    if (!isFutureOrTodayDate(preferredDate)) {
      setFormError('Preferred date must be today or a future date.');
      return;
    }
    if (problemDescription.trim().length < 20) {
      setFormError('Please describe the issue in at least 20 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ booking: { ticketCode: string } }>('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          serviceId: service._id,
          customerPhone: phone.trim(),
          address: address.trim(),
          preferredDate,
          problemDescription: problemDescription.trim(),
        }),
      });
      setModalOpen(false);
      setProblemDescription('');
      setCreatedTicket(res.booking.ticketCode);
      toast.success(`Repair request ${res.booking.ticketCode} submitted!`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to submit repair request.';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/services"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all services
      </Link>

      {createdTicket && (
        <div className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center dark:border-emerald-800 dark:bg-emerald-950/50">
          <div className="flex items-center gap-3 text-sm text-emerald-900 dark:text-emerald-200">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              Repair request <strong className="font-mono-num">{createdTicket}</strong> has been sent
              to {service.technicianName}.
            </span>
          </div>
          <Link
            to="/dashboard/customer/bookings"
            className="rounded-lg bg-[#0d5c54] px-4 py-2 text-center text-xs font-semibold text-white whitespace-nowrap hover:bg-[#09453f]"
          >
            Go to My Bookings
          </Link>
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Left Main Content */}
        <div className="space-y-6 lg:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <ServiceBannerMedia
              image={service.image}
              title={service.title}
              category={service.category}
              className="h-64 sm:h-80"
            />
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="text-[#0d5c54] dark:text-teal-400">{service.category}</span>
                <span className="text-slate-300 dark:text-slate-700">&middot;</span>
                <span className="text-slate-600 dark:text-slate-300">{service.serviceMode}</span>
                {service.averageRating !== undefined && (
                  <>
                    <span className="text-slate-300 dark:text-slate-700">&middot;</span>
                    <span className="inline-flex items-center gap-1 font-mono-num text-slate-800 dark:text-slate-200">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {service.averageRating.toFixed(1)} ({service.reviewCount} reviews)
                    </span>
                  </>
                )}
              </div>

              <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                {service.title}
              </h1>

              <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {service.description}
              </p>

              <div className="mt-6 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3 dark:border-slate-800">
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4.5 w-4.5 text-[#0d5c54] dark:text-teal-400" />
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Estimated Duration</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {service.estimatedDuration}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Wrench className="mt-0.5 h-4.5 w-4.5 text-[#0d5c54] dark:text-teal-400" />
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Service Mode</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {service.serviceMode}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4.5 w-4.5 text-[#0d5c54] dark:text-teal-400" />
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Service Area</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {service.serviceArea}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Customer Reviews */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Verified Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                No reviews yet. Customers can rate this service right after paying for a completed
                repair.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {reviews.map((rev) => (
                  <div key={rev._id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {rev.customerName}
                      </p>
                      <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                        {formatShortDate(rev.createdAt)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < rev.rating ? 'fill-current' : 'text-slate-300 dark:text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sticky Booking & Technician Sidebar */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Starting price</p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono-num text-3xl font-bold text-slate-900 dark:text-white">
                ${service.basePrice}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">USD base estimate</span>
            </div>

            <div className="mt-4 rounded-xl border border-teal-200/80 bg-teal-50/70 p-3.5 text-xs leading-relaxed text-[#0d5c54] dark:border-teal-800/80 dark:bg-teal-950/50 dark:text-teal-300">
              <div className="flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                Pay-after-service guarantee
              </div>
              <p className="mt-1">
                No card needed today. Pay online via Stripe only after your repair is marked
                Completed.
              </p>
            </div>

            <div className="mt-5">
              {user && user.role !== 'customer' ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-center text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  Only customers can request a repair. You are currently signed in as{' '}
                  <strong className="capitalize">{user.role}</strong>.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleRequestClick}
                  className="w-full rounded-xl bg-[#ea580c] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#c2410c]"
                >
                  {user ? 'Request Repair' : 'Sign in to Request Repair'}
                </button>
              )}
            </div>
          </div>

          {technician && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Assigned Technician
              </h2>
              <div className="mt-4 flex items-center gap-3">
                <UserAvatar name={technician.name} image={technician.image} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {technician.name}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {technician.area || service.serviceArea}
                  </p>
                </div>
              </div>
              {technician.plan === 'pro' && (
                <div className="mt-3">
                  <VerifiedProBadge />
                </div>
              )}
              {technician.bio && (
                <p className="mt-3.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {technician.bio}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Repair Request Modal */}
      {modalOpen && user && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="request-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="request-modal-title"
                  className="font-display text-xl font-bold text-slate-900 dark:text-white"
                >
                  Request Repair
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {service.title} &middot; Est. ${service.basePrice} with {service.technicianName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close repair request modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleSubmitBooking} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Your Name
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={user.name}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Your Email
                  </label>
                  <input
                    type="email"
                    readOnly
                    value={user.email}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="req-phone"
                    className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Phone Number
                  </label>
                  <input
                    id="req-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01711-000000"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="req-date"
                    className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Preferred Date
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="req-date"
                      type="date"
                      required
                      min={minDate}
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="req-address"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Service / Pickup Address
                </label>
                <input
                  id="req-address"
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House, Road, Block, Area, Dhaka"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="req-problem"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Problem Description (min. 20 characters)
                </label>
                <textarea
                  id="req-problem"
                  rows={4}
                  required
                  value={problemDescription}
                  onChange={(e) => setProblemDescription(e.target.value)}
                  placeholder="Describe the exact symptoms, model name, and when the issue started..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <p className="mt-1 font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                  {problemDescription.trim().length} / 20 minimum characters
                </p>
              </div>

              {formError && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-[#ea580c] px-5 py-2 text-sm font-semibold text-white hover:bg-[#c2410c] disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Repair Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
