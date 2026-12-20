export type UserRole = 'customer' | 'technician' | 'admin';
export type TechnicianPlan = 'free' | 'pro';

export type ServiceCategory =
  | 'Smartphone'
  | 'Laptop & PC'
  | 'AC'
  | 'Refrigerator'
  | 'TV'
  | 'Washing Machine'
  | 'Electrical';

export type ServiceMode = 'Home Visit' | 'Shop Drop-off';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export type BookingStatus =
  | 'requested'
  | 'accepted'
  | 'rejected'
  | 'in-progress'
  | 'completed'
  | 'cancelled';

export type PaymentStatus = 'unpaid' | 'paid';

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  'Smartphone',
  'Laptop & PC',
  'AC',
  'Refrigerator',
  'TV',
  'Washing Machine',
  'Electrical',
];

export const SERVICE_MODES: ServiceMode[] = ['Home Visit', 'Shop Drop-off'];

export interface UserPublic {
  _id: string;
  name: string;
  email: string;
  image: string;
  role: UserRole;
  phone: string;
  area: string;
  bio: string;
  plan: TechnicianPlan;
  createdAt: string;
}

export interface RepairService {
  _id: string;
  title: string;
  category: ServiceCategory;
  description: string;
  image: string;
  basePrice: number;
  estimatedDuration: string;
  serviceMode: ServiceMode;
  serviceArea: string;
  technicianName: string;
  technicianEmail: string;
  technicianImage?: string;
  technicianPlan?: TechnicianPlan;
  approvalStatus: ApprovalStatus;
  isAvailable: boolean;
  averageRating?: number;
  reviewCount?: number;
  createdAt: string;
}

export interface StatusHistoryEntry {
  status: BookingStatus | 'paid';
  changedAt: string;
}

export interface BookingReview {
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Booking {
  _id: string;
  ticketCode: string;
  serviceId: string;
  serviceTitle: string;
  serviceImage: string;
  category: ServiceCategory;
  basePrice: number;
  technicianName: string;
  technicianEmail: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  preferredDate: string;
  problemDescription: string;
  status: BookingStatus;
  finalAmount: number;
  paymentStatus: PaymentStatus;
  statusHistory: StatusHistoryEntry[];
  review?: BookingReview;
  createdAt: string;
}

export interface PaymentRecord {
  _id: string;
  bookingId: string;
  ticketCode?: string;
  type: 'repair' | 'pro_subscription';
  serviceTitle: string;
  customerName: string;
  customerEmail: string;
  technicianName: string;
  technicianEmail: string;
  amount: number;
  currency: string;
  transactionId: string;
  stripeSessionId: string;
  paymentStatus: 'paid';
  paidAt: string;
}

export interface PaginatedServicesResponse {
  services: RepairService[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
