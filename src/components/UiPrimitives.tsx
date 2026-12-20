import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { getUserInitials } from '../shared/rules';
import type {
  ApprovalStatus,
  Booking,
  BookingStatus,
  PaymentStatus,
} from '../shared/types';
import { formatMonthDay } from '../lib/api';

export function BrandLogo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ea580c] text-white shadow-xs">
        <Wrench className="h-4.5 w-4.5" aria-hidden="true" />
      </span>
      <span
        className={`font-display text-lg font-extrabold tracking-tight ${
          inverted ? 'text-white' : 'text-slate-900 dark:text-white'
        }`}
      >
        FixMate
      </span>
    </span>
  );
}

export function UserAvatar({
  name,
  image,
  size = 'md',
  tone = 'teal',
}: {
  name: string;
  image?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  tone?: 'teal' | 'sidebar';
}) {
  const [failed, setFailed] = useState(false);
  const sizeClass =
    size === 'xs'
      ? 'h-7 w-7 text-[11px]'
      : size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'lg'
      ? 'h-16 w-16 text-lg'
      : 'h-9 w-9 text-xs';

  if (image && !failed) {
    return (
      <img
        src={image}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold tracking-tight ${
        tone === 'sidebar'
          ? 'bg-white/15 text-white ring-1 ring-white/20'
          : 'bg-[#0d5c54] text-white dark:bg-teal-700'
      }`}
    >
      {getUserInitials(name)}
    </span>
  );
}

const BOOKING_STATUS_STYLE: Record<BookingStatus, { label: string; cls: string }> = {
  requested: {
    label: 'Requested',
    cls: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/80 dark:bg-blue-950/60 dark:text-blue-300',
  },
  accepted: {
    label: 'Accepted',
    cls: 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800/80 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  'in-progress': {
    label: 'In Progress',
    cls: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/80 dark:bg-amber-950/60 dark:text-amber-300',
  },
  completed: {
    label: 'Completed',
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  rejected: {
    label: 'Rejected',
    cls: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/80 dark:bg-rose-950/60 dark:text-rose-300',
  },
  cancelled: {
    label: 'Cancelled',
    cls: 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const cfg = BOOKING_STATUS_STYLE[status] || BOOKING_STATUS_STYLE.requested;
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold ${cfg.cls}`}
    >
      {cfg.label}
    </span>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  if (status === 'paid') {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
        <Check className="h-3 w-3" />
        Paid
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:border-amber-800/80 dark:bg-amber-950/60 dark:text-amber-300">
      <Clock className="h-3 w-3" />
      Unpaid
    </span>
  );
}

export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
        Approved
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:border-rose-800/80 dark:bg-rose-950/60 dark:text-rose-300">
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:border-amber-800/80 dark:bg-amber-950/60 dark:text-amber-300">
      Pending
    </span>
  );
}

export function VerifiedProBadge() {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300">
      <ShieldCheck className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
      Verified Pro
    </span>
  );
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  confirmTone = 'danger',
  loading = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  confirmTone?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                confirmTone === 'danger'
                  ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                  : 'bg-teal-50 text-[#0d5c54] dark:bg-teal-950/60 dark:text-teal-300'
              }`}
            >
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h3
                id="confirm-modal-title"
                className="font-display text-base font-bold text-slate-900 dark:text-white"
              >
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Keep it
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-60 ${
              confirmTone === 'danger'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-[#0d5c54] hover:bg-[#09453f]'
            }`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="h-48 bg-slate-200/70 dark:bg-slate-800" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="flex items-center justify-between pt-3">
          <div className="h-6 w-16 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-9 w-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}

export function PageLoader({ label = 'Loading FixMate...' }: { label?: string }) {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3 p-8">
      <div className="h-9 w-9 animate-spin rounded-full border-3 border-slate-200 border-t-[#0d5c54] dark:border-slate-700 dark:border-t-teal-400" />
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-[#0d5c54] dark:bg-teal-950/60 dark:text-teal-300">
        <Wrench className="h-6 w-6" />
      </span>
      <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function StatusBarChart({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; count: number; colorClass: string }[];
}) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">{title}</h2>
      <div className="mt-5 space-y-4">
        {rows.map((row) => {
          const pct = row.count === 0 ? 0 : Math.max(8, Math.round((row.count / max) * 100));
          return (
            <div key={row.label}>
              <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
                <span className="text-slate-600 dark:text-slate-300">{row.label}</span>
                <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                  {row.count}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${row.colorClass}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const PIPELINE_STEPS: { key: 'requested' | 'accepted' | 'in-progress' | 'completed' | 'paid'; label: string }[] = [
  { key: 'requested', label: 'Requested' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
  { key: 'paid', label: 'Paid' },
];

export function BookingTimelineTracker({ booking }: { booking: Booking }) {
  if (booking.status === 'cancelled' || booking.status === 'rejected') {
    const endEntry = booking.statusHistory.find((h) => h.status === booking.status);
    return (
      <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
        <span>
          This repair request was{' '}
          <strong className="font-semibold text-slate-900 dark:text-white">{booking.status}</strong>.
        </span>
        {endEntry && (
          <span className="font-mono-num text-slate-500 dark:text-slate-400">
            {formatMonthDay(endEntry.changedAt)}
          </span>
        )}
      </div>
    );
  }

  const reachedIndex =
    booking.paymentStatus === 'paid'
      ? 4
      : booking.status === 'completed'
      ? 3
      : booking.status === 'in-progress'
      ? 2
      : booking.status === 'accepted'
      ? 1
      : 0;

  return (
    <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/60 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/40">
      <div className="grid grid-cols-5 gap-2">
        {PIPELINE_STEPS.map((step, idx) => {
          const done = idx <= reachedIndex;
          const hist = booking.statusHistory.find((h) => h.status === step.key);
          return (
            <div key={step.key} className="relative flex flex-col">
              <div className="flex items-center">
                <span
                  className={`z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    done
                      ? 'bg-[#0d5c54] text-white dark:bg-teal-500 dark:text-slate-950'
                      : 'border border-slate-300 bg-white text-slate-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-400'
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                </span>
                {idx < PIPELINE_STEPS.length - 1 && (
                  <span
                    className={`ml-1.5 h-0.5 flex-1 rounded-full ${
                      idx < reachedIndex
                        ? 'bg-[#0d5c54] dark:bg-teal-500'
                        : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  />
                )}
              </div>
              <span
                className={`mt-2 text-xs font-semibold ${
                  done
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {step.label}
              </span>
              <span className="font-mono-num text-[11px] text-slate-400 dark:text-slate-500">
                {hist ? formatMonthDay(hist.changedAt) : '—'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
