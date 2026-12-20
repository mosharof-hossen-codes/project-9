import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Edit3,
  Plus,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError, formatCurrency, uploadImageFile } from '../../lib/api';
import { FREE_TECHNICIAN_SERVICE_LIMIT, PRO_PLAN_PRICE_USD } from '../../shared/rules';
import {
  SERVICE_CATEGORIES,
  SERVICE_MODES,
  type Booking,
  type RepairService,
  type ServiceCategory,
  type ServiceMode,
} from '../../shared/types';
import { ServiceThumbnail } from '../../components/CategoryArtwork';
import { StatCard } from '../../components/DashboardLayout';
import {
  ApprovalBadge,
  ConfirmModal,
  EmptyState,
  PageLoader,
  PaymentBadge,
  StatusBadge,
  StatusBarChart,
  VerifiedProBadge,
} from '../../components/UiPrimitives';

export function TechnicianOverviewPage() {
  const { user } = useAuth();
  const [services, setServices] = useState<RepairService[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ services: RepairService[] }>('/api/services/mine'),
      apiFetch<{ bookings: Booking[] }>('/api/bookings/technician'),
    ])
      .then(([sRes, bRes]) => {
        if (!active) return;
        setServices(sRes.services);
        setBookings(bRes.bookings);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <PageLoader label="Loading technician overview..." />;

  const approvedCount = services.filter((s) => s.approvalStatus === 'approved').length;
  const pendingReqCount = bookings.filter((b) => b.status === 'requested').length;
  const earnedTotal = bookings
    .filter((b) => b.paymentStatus === 'paid')
    .reduce((sum, b) => sum + b.finalAmount, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Services"
          value={services.length}
          icon={<Wrench className="h-4.5 w-4.5 text-[#0d5c54] dark:text-teal-400" />}
        />
        <StatCard
          label="Approved Services"
          value={approvedCount}
          icon={<CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />}
        />
        <StatCard
          label="Pending Requests"
          value={pendingReqCount}
          icon={<ClipboardList className="h-4.5 w-4.5 text-[#ea580c]" />}
        />
        <StatCard
          label="Earned Revenue"
          value={formatCurrency(earnedTotal)}
          variant="teal"
          icon={<CreditCard className="h-4.5 w-4.5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <StatusBarChart
            title="Your jobs by status"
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
                count: bookings.filter((b) => b.status === 'completed').length,
                colorClass: 'bg-emerald-500',
              },
            ]}
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Incoming repair queue
              </h2>
              {user?.plan === 'pro' && <VerifiedProBadge />}
            </div>
            <Link
              to="/dashboard/technician/requests"
              className="text-xs font-semibold text-[#0d5c54] hover:underline dark:text-teal-400"
            >
              Manage all
            </Link>
          </div>

          {bookings.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              No repair requests yet. Make sure your services are approved and marked available.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {bookings.slice(0, 4).map((b) => (
                <div
                  key={b._id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      <span className="font-mono-num mr-2 text-xs text-[#0d5c54] dark:text-teal-400">
                        {b.ticketCode}
                      </span>
                      {b.serviceTitle}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {b.customerName} &middot; {b.preferredDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={b.status} />
                    <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                      ${b.status === 'completed' ? b.finalAmount : b.basePrice}
                    </span>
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

export function AddServicePage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('Smartphone');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [estimatedDuration, setEstimatedDuration] = useState('1-2 hours');
  const [serviceMode, setServiceMode] = useState<ServiceMode>('Home Visit');
  const [serviceArea, setServiceArea] = useState(user?.area || '');
  const [image, setImage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [existingCount, setExistingCount] = useState(0);

  useEffect(() => {
    apiFetch<{ services: RepairService[] }>('/api/services/mine')
      .then((res) => setExistingCount(res.services.length))
      .catch(() => {});
  }, []);

  const atFreeLimit = user?.plan !== 'pro' && existingCount >= FREE_TECHNICIAN_SERVICE_LIMIT;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file);
      setImage(url);
      toast.success('Service banner uploaded!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleUpgrade = async () => {
    try {
      const res = await apiFetch<{ url: string }>('/api/payments/create-pro-session', {
        method: 'POST',
      });
      navigate(res.url);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not start upgrade.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const priceNum = Number(basePrice);
    if (title.trim().length < 4) {
      setError('Title must be at least 4 characters.');
      return;
    }
    if (description.trim().length < 15) {
      setError('Description must be at least 15 characters.');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError('Base price must be a positive number.');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch('/api/services', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          category,
          description: description.trim(),
          basePrice: priceNum,
          estimatedDuration: estimatedDuration.trim(),
          serviceMode,
          serviceArea: serviceArea.trim(),
          image,
        }),
      });
      toast.success('Service submitted! It is now waiting for admin approval.');
      navigate('/dashboard/technician/my-services');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not add service.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {atFreeLimit && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center dark:border-amber-800 dark:bg-amber-950/40">
          <div>
            <p className="text-sm font-bold text-amber-950 dark:text-amber-200">
              Free plan limit reached ({FREE_TECHNICIAN_SERVICE_LIMIT} services)
            </p>
            <p className="text-xs text-amber-800 dark:text-amber-300">
              Upgrade to Verified Pro for unlimited listings and a Verified Pro badge.
            </p>
          </div>
          <button
            type="button"
            onClick={handleUpgrade}
            className="rounded-xl bg-[#ea580c] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#c2410c]"
          >
            Upgrade to Pro (${PRO_PLAN_PRICE_USD})
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          New Repair Service Listing
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          New listings stay in Pending status until reviewed and approved by an Admin.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Technician Name
              </label>
              <input
                type="text"
                readOnly
                value={user?.name || ''}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Technician Email
              </label>
              <input
                type="email"
                readOnly
                value={user?.email || ''}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="svc-title"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Service Title
              </label>
              <input
                id="svc-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. iPhone 15 OLED Screen Replacement"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="svc-cat"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Category
              </label>
              <select
                id="svc-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="svc-desc"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Service Description
            </label>
            <textarea
              id="svc-desc"
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what diagnostics, replacement parts, and warranty are included..."
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="svc-price"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Starting Price (USD)
              </label>
              <input
                id="svc-price"
                type="number"
                min="1"
                step="1"
                required
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                placeholder="45"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono-num text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="svc-duration"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Estimated Duration
              </label>
              <input
                id="svc-duration"
                type="text"
                required
                value={estimatedDuration}
                onChange={(e) => setEstimatedDuration(e.target.value)}
                placeholder="2-3 hours"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="svc-mode"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Service Mode
              </label>
              <select
                id="svc-mode"
                value={serviceMode}
                onChange={(e) => setServiceMode(e.target.value as ServiceMode)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {SERVICE_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="svc-area"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Service Area
              </label>
              <input
                id="svc-area"
                type="text"
                required
                value={serviceArea}
                onChange={(e) => setServiceArea(e.target.value)}
                placeholder="e.g. Dhanmondi, Mirpur, Dhaka"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="svc-image"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Service Banner Image (ImgBB / Upload)
              </label>
              <label
                htmlFor="svc-image"
                className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:border-[#0d5c54] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : image ? 'Image uploaded (click to replace)' : 'Upload PNG / JPG / WebP'}
              </label>
              <input
                id="svc-image"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || uploading || atFreeLimit}
              className="inline-flex items-center gap-2 rounded-xl bg-[#ea580c] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#c2410c] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {submitting ? 'Submitting...' : 'Submit Service for Approval'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function MyServicesPage() {
  const toast = useToast();
  const [services, setServices] = useState<RepairService[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<RepairService | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [editTarget, setEditTarget] = useState<RepairService | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    category: 'Smartphone' as ServiceCategory,
    description: '',
    basePrice: '',
    estimatedDuration: '',
    serviceMode: 'Home Visit' as ServiceMode,
    serviceArea: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchMine = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ services: RepairService[] }>('/api/services/mine');
      setServices(res.services);
    } catch {
      toast.error('Failed to load your services.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchMine();
  }, [fetchMine]);

  const handleToggleAvailability = async (svc: RepairService) => {
    try {
      await apiFetch(`/api/services/${svc._id}/availability`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: !svc.isAvailable }),
      });
      toast.success(
        !svc.isAvailable ? 'Service is now visible publicly.' : 'Service paused from public listing.'
      );
      fetchMine();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to toggle availability.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/services/${deleteTarget._id}`, { method: 'DELETE' });
      toast.success(`Deleted "${deleteTarget.title}"`);
      setDeleteTarget(null);
      fetchMine();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to delete service.');
    } finally {
      setDeleting(false);
    }
  };

  const openEditModal = (svc: RepairService) => {
    setEditTarget(svc);
    setEditForm({
      title: svc.title,
      category: svc.category,
      description: svc.description,
      basePrice: String(svc.basePrice),
      estimatedDuration: svc.estimatedDuration,
      serviceMode: svc.serviceMode,
      serviceArea: svc.serviceArea,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    try {
      await apiFetch(`/api/services/${editTarget._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...editForm,
          basePrice: Number(editForm.basePrice),
        }),
      });
      toast.success('Service updated and returned to pending admin approval.');
      setEditTarget(null);
      fetchMine();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Update failed.');
    } finally {
      setSavingEdit(false);
    }
  };

  if (loading) return <PageLoader label="Loading your services..." />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {services.length} repair {services.length === 1 ? 'listing' : 'listings'} created
        </p>
        <Link
          to="/dashboard/technician/add-service"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#ea580c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#c2410c]"
        >
          <Plus className="h-4 w-4" />
          Add a Service
        </Link>
      </div>

      {services.length === 0 ? (
        <EmptyState
          title="No services listed yet"
          description="Create your first repair service so local customers can find and book you."
          action={
            <Link
              to="/dashboard/technician/add-service"
              className="rounded-xl bg-[#0d5c54] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Add Your First Service
            </Link>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <th className="px-5 py-3.5">Service</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Approval</th>
                <th className="px-5 py-3.5">Available</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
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
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{svc.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {svc.serviceMode} &middot; {svc.serviceArea}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{svc.category}</td>
                  <td className="px-5 py-3.5 font-mono-num font-bold text-slate-900 dark:text-white">
                    ${svc.basePrice}
                  </td>
                  <td className="px-5 py-3.5">
                    <ApprovalBadge status={svc.approvalStatus} />
                  </td>
                  <td className="px-5 py-3.5">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={svc.isAvailable}
                      aria-label={`Toggle availability for ${svc.title}`}
                      onClick={() => handleToggleAvailability(svc)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        svc.isAvailable ? 'bg-[#0d5c54]' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          svc.isAvailable ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(svc)}
                        aria-label={`Edit ${svc.title}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(svc)}
                        aria-label={`Delete ${svc.title}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-800/80 dark:bg-slate-900 dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title || ''}"?`}
        description="This removes the service from your catalog. Existing customer bookings keep a copy of the service details."
        confirmLabel="Delete Service"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      {editTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-svc-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between">
              <div>
                <h2
                  id="edit-svc-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-white"
                >
                  Edit Service
                </h2>
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  Saving changes returns this listing to pending admin approval.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                aria-label="Close edit modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={editForm.title}
                  onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Category
                  </label>
                  <select
                    value={editForm.category}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, category: e.target.value as ServiceCategory }))
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Starting Price (USD)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editForm.basePrice}
                    onChange={(e) => setEditForm((f) => ({ ...f, basePrice: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono-num text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Service Mode
                  </label>
                  <select
                    value={editForm.serviceMode}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, serviceMode: e.target.value as ServiceMode }))
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {SERVICE_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Duration
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.estimatedDuration}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, estimatedDuration: e.target.value }))
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Service Area
                </label>
                <input
                  type="text"
                  required
                  value={editForm.serviceArea}
                  onChange={(e) => setEditForm((f) => ({ ...f, serviceArea: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={editForm.description}
                  onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-lg bg-[#0d5c54] px-4 py-2 text-sm font-semibold text-white hover:bg-[#09453f] disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const TECH_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'requested', label: 'Requested' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
];

export function ManageRequestsPage() {
  const toast = useToast();
  const [filter, setFilter] = useState('all');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<Booking | null>(null);
  const [completeTarget, setCompleteTarget] = useState<Booking | null>(null);
  const [finalAmount, setFinalAmount] = useState('');

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ bookings: Booking[] }>(
        `/api/bookings/technician?status=${encodeURIComponent(filter)}`
      );
      setBookings(res.bookings);
    } catch {
      toast.error('Failed to load repair requests.');
    } finally {
      setLoading(false);
    }
  }, [filter, toast]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const updateStatus = async (booking: Booking, status: string, amount?: number) => {
    setBusyId(booking._id);
    try {
      await apiFetch(`/api/bookings/${booking._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify(amount !== undefined ? { status, finalAmount: amount } : { status }),
      });
      toast.success(`Job ${booking.ticketCode} marked as ${status}.`);
      setRejectTarget(null);
      setCompleteTarget(null);
      fetchRequests();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Status update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCompleteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeTarget) return;
    const num = Number(finalAmount);
    if (!Number.isFinite(num) || num <= 0) {
      toast.error('Enter a valid final amount greater than $0.');
      return;
    }
    updateStatus(completeTarget, 'completed', num);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {TECH_FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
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
        <PageLoader label="Loading incoming requests..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No requests in this queue"
          description="Incoming customer repair requests matching this status will show up here."
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div
              key={b._id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-num text-xs font-bold text-[#0d5c54] dark:text-teal-400">
                    {b.ticketCode}
                  </span>
                  <StatusBadge status={b.status} />
                  {b.status === 'completed' && <PaymentBadge status={b.paymentStatus} />}
                </div>
                <h2 className="mt-1.5 font-display text-base font-bold text-slate-900 dark:text-white">
                  {b.serviceTitle}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Customer: <strong className="text-slate-700 dark:text-slate-200">{b.customerName}</strong>{' '}
                  ({b.customerPhone}) &middot; Date: <span className="font-mono-num">{b.preferredDate}</span>
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Address: {b.address}
                </p>
                <p className="mt-2.5 text-sm italic text-slate-600 dark:text-slate-300">
                  &ldquo;{b.problemDescription}&rdquo;
                </p>
              </div>

              <div className="flex flex-row items-center justify-between gap-4 sm:flex-row sm:items-center shrink-0">
                <div className="text-left sm:text-right">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {b.status === 'completed' ? 'Final amount' : 'Base price'}
                  </p>
                  <p className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
                    ${b.status === 'completed' ? b.finalAmount : b.basePrice}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {b.status === 'requested' && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === b._id}
                        onClick={() => updateStatus(b, 'accepted')}
                        className="rounded-lg bg-[#0d5c54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09453f] disabled:opacity-60"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={busyId === b._id}
                        onClick={() => setRejectTarget(b)}
                        className="rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-800/80 dark:bg-slate-900 dark:text-rose-400"
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {b.status === 'accepted' && (
                    <button
                      type="button"
                      disabled={busyId === b._id}
                      onClick={() => updateStatus(b, 'in-progress')}
                      className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                    >
                      Start Work
                    </button>
                  )}

                  {b.status === 'in-progress' && (
                    <button
                      type="button"
                      disabled={busyId === b._id}
                      onClick={() => {
                        setCompleteTarget(b);
                        setFinalAmount(String(b.basePrice));
                      }}
                      className="rounded-lg bg-[#ea580c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#c2410c] disabled:opacity-60"
                    >
                      Mark completed
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(rejectTarget)}
        title={`Reject repair request ${rejectTarget?.ticketCode || ''}?`}
        description="Rejecting is final and informs the customer you cannot take this job."
        confirmLabel="Yes, reject request"
        loading={busyId === rejectTarget?._id}
        onConfirm={() => rejectTarget && updateStatus(rejectTarget, 'rejected')}
        onClose={() => setRejectTarget(null)}
      />

      {/* Mark Completed Modal */}
      {completeTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="complete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <h2
              id="complete-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              Complete {completeTarget.ticketCode}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Set the final repair bill in USD. Once completed, the customer&apos;s Pay Now button
              unlocks.
            </p>

            <form onSubmit={handleCompleteSubmit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="final-amount-input"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Final Amount (USD)
                </label>
                <input
                  id="final-amount-input"
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={finalAmount}
                  onChange={(e) => setFinalAmount(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 font-mono-num text-base font-bold text-slate-900 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCompleteTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === completeTarget._id}
                  className="rounded-lg bg-[#ea580c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c2410c] disabled:opacity-60"
                >
                  Confirm &amp; Complete
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
