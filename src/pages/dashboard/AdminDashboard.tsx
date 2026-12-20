import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CreditCard,
  ShieldAlert,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError, formatCurrency, formatShortDate } from '../../lib/api';
import type {
  Booking,
  PaymentRecord,
  RepairService,
  UserPublic,
  UserRole,
} from '../../shared/types';
import { ServiceThumbnail } from '../../components/CategoryArtwork';
import { StatCard } from '../../components/DashboardLayout';
import {
  ApprovalBadge,
  EmptyState,
  PageLoader,
  PaymentBadge,
  StatusBadge,
  StatusBarChart,
  UserAvatar,
} from '../../components/UiPrimitives';

interface AdminOverviewData {
  totalUsers: number;
  totalTechnicians: number;
  pendingServices: number;
  totalRevenue: number;
  pendingServicesQueue: RepairService[];
  statusCounts: Record<string, number>;
}

export function AdminOverviewPage() {
  const toast = useToast();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch<AdminOverviewData>('/api/admin/overview');
      setData(res);
    } catch {
      toast.error('Failed to load admin overview.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleQuickModeration = async (svcId: string, approvalStatus: 'approved' | 'rejected') => {
    setBusyId(svcId);
    try {
      await apiFetch(`/api/admin/services/${svcId}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ approvalStatus }),
      });
      toast.success(`Service ${approvalStatus}.`);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Moderation failed.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading || !data) return <PageLoader label="Loading admin overview..." />;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Users"
          value={data.totalUsers}
          icon={<Users className="h-4.5 w-4.5 text-[#0d5c54] dark:text-teal-400" />}
        />
        <StatCard
          label="Total Technicians"
          value={data.totalTechnicians}
          icon={<Wrench className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />}
        />
        <StatCard
          label="Pending Services"
          value={data.pendingServices}
          icon={<ShieldAlert className="h-4.5 w-4.5 text-[#ea580c]" />}
        />
        <StatCard
          label="Total Revenue"
          value={formatCurrency(data.totalRevenue)}
          variant="teal"
          icon={<CreditCard className="h-4.5 w-4.5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Services awaiting approval
            </h2>
            <Link
              to="/dashboard/admin/services"
              className="text-xs font-semibold text-[#0d5c54] hover:underline dark:text-teal-400"
            >
              Open moderation queue
            </Link>
          </div>

          {data.pendingServicesQueue.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              All technician service listings have been reviewed.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.pendingServicesQueue.map((svc) => (
                <div
                  key={svc._id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {svc.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {svc.technicianName} &middot; {svc.category} &middot;{' '}
                      <span className="font-mono-num">${svc.basePrice}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === svc._id}
                      onClick={() => handleQuickModeration(svc._id, 'approved')}
                      className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === svc._id}
                      onClick={() => handleQuickModeration(svc._id, 'rejected')}
                      className="rounded-lg border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-800/80 dark:bg-slate-900 dark:text-rose-400"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <StatusBarChart
            title="Platform jobs by status"
            rows={[
              {
                label: 'Requested',
                count: data.statusCounts.requested || 0,
                colorClass: 'bg-blue-500',
              },
              {
                label: 'Accepted',
                count: data.statusCounts.accepted || 0,
                colorClass: 'bg-indigo-500',
              },
              {
                label: 'In Progress',
                count: data.statusCounts['in-progress'] || 0,
                colorClass: 'bg-amber-500',
              },
              {
                label: 'Completed',
                count: data.statusCounts.completed || 0,
                colorClass: 'bg-emerald-500',
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

export function AdminUsersPage() {
  const { user: currentAdmin } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState<UserPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch<{ users: UserPublic[] }>('/api/admin/users');
      setUsers(res.users);
    } catch {
      toast.error('Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRoleChange = async (target: UserPublic, nextRole: UserRole) => {
    setUpdatingId(target._id);
    try {
      await apiFetch(`/api/admin/users/${target._id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      toast.success(`Updated ${target.name}'s role to ${nextRole}.`);
      load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Role update failed.');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <PageLoader label="Loading users..." />;

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
            <th className="px-5 py-3.5">User</th>
            <th className="px-5 py-3.5">Email</th>
            <th className="px-5 py-3.5">Area</th>
            <th className="px-5 py-3.5">Joined</th>
            <th className="px-5 py-3.5 text-right">Role</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {users.map((u) => {
            const isSelf = u._id === currentAdmin?._id;
            return (
              <tr key={u._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <UserAvatar name={u.name} image={u.image} size="sm" />
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {u.name}
                      {isSelf && (
                        <span className="ml-2 text-[11px] font-medium text-slate-400">(You)</span>
                      )}
                    </span>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{u.email}</td>
                <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400">
                  {u.area || '—'}
                </td>
                <td className="px-5 py-3.5 font-mono-num text-xs text-slate-500 dark:text-slate-400">
                  {formatShortDate(u.createdAt)}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <select
                    aria-label={`Role for ${u.name}`}
                    disabled={isSelf || updatingId === u._id}
                    value={u.role}
                    onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold capitalize text-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="customer">Customer</option>
                    <option value="technician">Technician</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const APPROVAL_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];

export function AdminServicesPage() {
  const toast = useToast();
  const [filter, setFilter] = useState('all');
  const [services, setServices] = useState<RepairService[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ services: RepairService[] }>(
        `/api/admin/services?status=${encodeURIComponent(filter)}`
      );
      setServices(res.services);
    } catch {
      toast.error('Failed to load services.');
    } finally {
      setLoading(false);
    }
  }, [filter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleApproval = async (svc: RepairService, approvalStatus: 'approved' | 'rejected') => {
    setBusyId(svc._id);
    try {
      await apiFetch(`/api/admin/services/${svc._id}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ approvalStatus }),
      });
      toast.success(`"${svc.title}" marked as ${approvalStatus}.`);
      load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {APPROVAL_FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === f.key
                ? 'bg-[#0d5c54] text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader label="Loading service moderation queue..." />
      ) : services.length === 0 ? (
        <EmptyState
          title="No services in this status"
          description="Try switching the approval filter to view other technician listings."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th className="px-5 py-3.5">Service</th>
                <th className="px-5 py-3.5">Technician</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {services.map((svc) => (
                <tr key={svc._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <ServiceThumbnail
                        image={svc.image}
                        title={svc.title}
                        category={svc.category}
                        size="sm"
                      />
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {svc.title}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {svc.technicianName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {svc.technicianEmail}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{svc.category}</td>
                  <td className="px-5 py-3.5 font-mono-num font-bold text-slate-900 dark:text-white">
                    ${svc.basePrice}
                  </td>
                  <td className="px-5 py-3.5">
                    <ApprovalBadge status={svc.approvalStatus} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      {svc.approvalStatus !== 'approved' && (
                        <button
                          type="button"
                          disabled={busyId === svc._id}
                          onClick={() => handleApproval(svc, 'approved')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </button>
                      )}
                      {svc.approvalStatus !== 'rejected' && (
                        <button
                          type="button"
                          disabled={busyId === svc._id}
                          onClick={() => handleApproval(svc, 'rejected')}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-800/80 dark:bg-slate-900 dark:text-rose-400"
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      )}
                    </div>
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

const BOOKING_FILTERS = [
  'all',
  'requested',
  'accepted',
  'in-progress',
  'completed',
  'rejected',
  'cancelled',
];

export function AdminBookingsPage() {
  const [filter, setFilter] = useState('all');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch<{ bookings: Booking[] }>(`/api/admin/bookings?status=${encodeURIComponent(filter)}`)
      .then((res) => {
        if (active) setBookings(res.bookings);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {BOOKING_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
              filter === f
                ? 'bg-[#0d5c54] text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {f === 'in-progress' ? 'In Progress' : f}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader label="Loading platform bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings match this filter"
          description="Switch to another status filter to inspect other repair jobs."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th className="px-5 py-3.5">Ticket &amp; Service</th>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Technician</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Payment</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {bookings.map((b) => (
                <tr key={b._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3.5">
                    <span className="font-mono-num text-xs font-bold text-[#0d5c54] dark:text-teal-400">
                      {b.ticketCode}
                    </span>
                    <p className="font-semibold text-slate-900 dark:text-white">{b.serviceTitle}</p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                    {b.customerName}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                    {b.technicianName}
                  </td>
                  <td className="px-5 py-3.5 font-mono-num text-xs text-slate-500 dark:text-slate-400">
                    {b.preferredDate}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-5 py-3.5">
                    <PaymentBadge status={b.paymentStatus} />
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono-num font-bold text-slate-900 dark:text-white">
                    {formatCurrency(b.status === 'completed' ? b.finalAmount : b.basePrice)}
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

export function AdminTransactionsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch<{ payments: PaymentRecord[]; totalRevenue: number }>('/api/admin/payments')
      .then((res) => {
        if (!active) return;
        setPayments(res.payments);
        setTotalRevenue(res.totalRevenue);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <PageLoader label="Loading Stripe transactions..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#0d5c54] p-6 text-white sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-teal-100">Total Platform Stripe Revenue</p>
          <p className="mt-1 font-mono-num text-3xl font-bold">{formatCurrency(totalRevenue)} USD</p>
        </div>
        <p className="font-mono-num text-xs text-teal-100">
          {payments.length} verified transactions
        </p>
      </div>

      {payments.length === 0 ? (
        <EmptyState
          title="No transactions recorded"
          description="Paid bookings and Pro subscriptions will appear here automatically."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Technician</th>
                <th className="px-5 py-3.5">Service</th>
                <th className="px-5 py-3.5">Transaction ID</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {payments.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">
                    {p.customerName}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                    {p.technicianName}
                  </td>
                  <td className="px-5 py-3.5 text-slate-700 dark:text-slate-200">
                    {p.serviceTitle}
                  </td>
                  <td className="px-5 py-3.5 font-mono-num text-xs text-slate-500 dark:text-slate-400">
                    {p.transactionId}
                  </td>
                  <td className="px-5 py-3.5 font-mono-num text-xs text-slate-500 dark:text-slate-400">
                    {formatShortDate(p.paidAt)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono-num font-bold text-slate-900 dark:text-white">
                    {formatCurrency(p.amount)}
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
