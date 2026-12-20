import type {
  Booking,
  BookingStatus,
  RepairService,
  ServiceCategory,
  ServiceMode,
  UserRole,
} from './types';

export const FREE_TECHNICIAN_SERVICE_LIMIT = 3;
export const PRO_PLAN_PRICE_USD = 19;

export interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
  hasMinLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
}

export function validatePassword(password: string): PasswordValidationResult {
  const hasMinLength = password.length >= 6;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);

  const errors: string[] = [];
  if (!hasMinLength) errors.push('Password must be at least 6 characters.');
  if (!hasUppercase) errors.push('Password must include at least one uppercase letter.');
  if (!hasLowercase) errors.push('Password must include at least one lowercase letter.');

  return {
    valid: errors.length === 0,
    errors,
    hasMinLength,
    hasUppercase,
    hasLowercase,
  };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Security rule: Nobody can sign up as 'admin'.
 * Any role other than 'customer' or 'technician' falls back to 'customer'.
 */
export function sanitizeSignupRole(role: unknown): 'customer' | 'technician' {
  if (role === 'technician') return 'technician';
  return 'customer';
}

export interface TransitionCheckResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Enforces the exact FixMate job status pipeline:
 * - requested -> accepted (technician owner)
 * - requested -> rejected (technician owner)
 * - requested -> cancelled (customer owner)
 * - accepted -> in-progress (technician owner)
 * - in-progress -> completed (technician owner, finalAmount > 0 required)
 */
export function canTransitionStatus(params: {
  currentStatus: BookingStatus;
  nextStatus: BookingStatus;
  actorRole: UserRole;
  isOwner: boolean;
  finalAmount?: number;
}): TransitionCheckResult {
  const { currentStatus, nextStatus, actorRole, isOwner, finalAmount } = params;

  if (!isOwner) {
    return { allowed: false, reason: 'You do not own this repair job.' };
  }

  if (nextStatus === 'cancelled') {
    if (actorRole !== 'customer') {
      return { allowed: false, reason: 'Only the customer can cancel a booking.' };
    }
    if (currentStatus !== 'requested') {
      return {
        allowed: false,
        reason: 'Bookings can only be cancelled while still in requested status.',
      };
    }
    return { allowed: true };
  }

  if (actorRole !== 'technician') {
    return { allowed: false, reason: 'Only the assigned technician can update job status.' };
  }

  if (currentStatus === 'requested' && (nextStatus === 'accepted' || nextStatus === 'rejected')) {
    return { allowed: true };
  }

  if (currentStatus === 'accepted' && nextStatus === 'in-progress') {
    return { allowed: true };
  }

  if (currentStatus === 'in-progress' && nextStatus === 'completed') {
    if (typeof finalAmount !== 'number' || !Number.isFinite(finalAmount) || finalAmount <= 0) {
      return {
        allowed: false,
        reason: 'A valid final amount greater than $0 is required to complete the job.',
      };
    }
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: `Invalid transition from "${currentStatus}" to "${nextStatus}".`,
  };
}

/**
 * Payment gate: Only completed and unpaid bookings owned by the logged-in customer can be paid.
 */
export function canPayBooking(
  booking: Pick<Booking, 'status' | 'paymentStatus' | 'customerEmail'>,
  customerEmail: string
): TransitionCheckResult {
  if (booking.customerEmail.toLowerCase() !== customerEmail.toLowerCase()) {
    return { allowed: false, reason: 'You can only pay for your own repair bookings.' };
  }
  if (booking.status !== 'completed') {
    return {
      allowed: false,
      reason: 'Payment is only enabled after the technician marks the repair completed.',
    };
  }
  if (booking.paymentStatus === 'paid') {
    return { allowed: false, reason: 'This repair booking has already been paid.' };
  }
  return { allowed: true };
}

export const ACTIVE_BOOKING_STATUSES: ReadonlyArray<BookingStatus> = [
  'requested',
  'accepted',
  'in-progress',
];

/**
 * Business rule: A customer cannot have two active requests (requested, accepted, in-progress)
 * for the same service at the same time.
 */
export function hasActiveRequestForService(
  bookings: Pick<Booking, 'serviceId' | 'customerEmail' | 'status'>[],
  serviceId: string,
  customerEmail: string
): boolean {
  const emailLower = customerEmail.toLowerCase();
  return bookings.some(
    (b) =>
      b.serviceId === serviceId &&
      b.customerEmail.toLowerCase() === emailLower &&
      ACTIVE_BOOKING_STATUSES.includes(b.status)
  );
}

export interface ServiceQueryParams {
  search?: string;
  category?: string;
  serviceMode?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc';
  page?: number;
  limit?: number;
}

export function queryPublicServices(
  allServices: RepairService[],
  params: ServiceQueryParams
): {
  services: RepairService[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  const search = (params.search || '').trim().toLowerCase();
  const category = (params.category || '').trim() as ServiceCategory | '';
  const serviceMode = (params.serviceMode || '').trim() as ServiceMode | '';
  const sort = params.sort || 'newest';
  const limit = Math.max(1, Math.min(50, Number(params.limit) || 9));
  const requestedPage = Math.max(1, Number(params.page) || 1);

  let filtered = allServices.filter((s) => s.approvalStatus === 'approved' && s.isAvailable);

  if (search) {
    filtered = filtered.filter(
      (s) =>
        s.title.toLowerCase().includes(search) ||
        s.category.toLowerCase().includes(search) ||
        s.serviceArea.toLowerCase().includes(search) ||
        s.description.toLowerCase().includes(search)
    );
  }

  if (category && category !== ('All' as unknown as ServiceCategory)) {
    filtered = filtered.filter((s) => s.category === category);
  }

  if (serviceMode && serviceMode !== ('All' as unknown as ServiceMode)) {
    filtered = filtered.filter((s) => s.serviceMode === serviceMode);
  }

  filtered = [...filtered].sort((a, b) => {
    if (sort === 'price_asc') return a.basePrice - b.basePrice;
    if (sort === 'price_desc') return b.basePrice - a.basePrice;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(requestedPage, totalPages);
  const start = (page - 1) * limit;

  return {
    services: filtered.slice(start, start + limit),
    total,
    page,
    limit,
    totalPages,
  };
}

export function getDashboardPathForRole(role: UserRole): string {
  switch (role) {
    case 'admin':
      return '/dashboard/admin';
    case 'technician':
      return '/dashboard/technician';
    default:
      return '/dashboard/customer';
  }
}

export function isFutureOrTodayDate(dateStr: string, now: Date = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const selected = new Date(y, m - 1, d);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return selected.getTime() >= today.getTime();
}

export function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
