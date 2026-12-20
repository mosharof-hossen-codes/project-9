import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { DashboardLayout } from './components/DashboardLayout';
import { PublicLayout } from './components/PublicLayout';
import { AppErrorBoundary, ProtectedRoute } from './components/RouteGuards';
import { AboutPage } from './pages/AboutPage';
import { SignInPage, SignUpPage } from './pages/AuthPages';
import {
  NotFoundPage,
  PaymentCancelPage,
  PaymentSuccessPage,
  TestCheckoutPage,
} from './pages/CheckoutAndPaymentPages';
import {
  AdminBookingsPage,
  AdminOverviewPage,
  AdminServicesPage,
  AdminTransactionsPage,
  AdminUsersPage,
} from './pages/dashboard/AdminDashboard';
import {
  CustomerBookingsPage,
  CustomerOverviewPage,
  CustomerPaymentsPage,
} from './pages/dashboard/CustomerDashboard';
import { ProfilePage } from './pages/dashboard/ProfilePage';
import {
  AddServicePage,
  ManageRequestsPage,
  MyServicesPage,
  TechnicianOverviewPage,
} from './pages/dashboard/TechnicianDashboard';
import { HomePage } from './pages/HomePage';
import { ServiceDetailsPage } from './pages/ServiceDetailsPage';
import { ServicesPage } from './pages/ServicesPage';

export default function App() {
  return (
    <AppErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                {/* Public Pages with Navbar + Footer */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/services" element={<ServicesPage />} />
                  <Route path="/services/:id" element={<ServiceDetailsPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/sign-in" element={<SignInPage />} />
                  <Route path="/sign-up" element={<SignUpPage />} />

                  {/* Payment result routes (protected) */}
                  <Route element={<ProtectedRoute allowedRoles={['customer', 'technician', 'admin']} />}>
                    <Route path="/payment/success" element={<PaymentSuccessPage />} />
                    <Route path="/payment/cancel" element={<PaymentCancelPage />} />
                  </Route>

                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Dedicated Stripe Test Mode Checkout Screen */}
                <Route element={<ProtectedRoute allowedRoles={['customer', 'technician']} />}>
                  <Route path="/checkout/:sessionId" element={<TestCheckoutPage />} />
                </Route>

                {/* Customer Dashboard */}
                <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
                  <Route path="/dashboard/customer" element={<DashboardLayout />}>
                    <Route index element={<CustomerOverviewPage />} />
                    <Route path="bookings" element={<CustomerBookingsPage />} />
                    <Route path="payments" element={<CustomerPaymentsPage />} />
                  </Route>
                </Route>

                {/* Technician Dashboard */}
                <Route element={<ProtectedRoute allowedRoles={['technician']} />}>
                  <Route path="/dashboard/technician" element={<DashboardLayout />}>
                    <Route index element={<TechnicianOverviewPage />} />
                    <Route path="add-service" element={<AddServicePage />} />
                    <Route path="my-services" element={<MyServicesPage />} />
                    <Route path="requests" element={<ManageRequestsPage />} />
                  </Route>
                </Route>

                {/* Admin Dashboard */}
                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route path="/dashboard/admin" element={<DashboardLayout />}>
                    <Route index element={<AdminOverviewPage />} />
                    <Route path="users" element={<AdminUsersPage />} />
                    <Route path="services" element={<AdminServicesPage />} />
                    <Route path="bookings" element={<AdminBookingsPage />} />
                    <Route path="transactions" element={<AdminTransactionsPage />} />
                  </Route>
                </Route>

                {/* Shared Profile Route (All Logged-in Roles) */}
                <Route element={<ProtectedRoute allowedRoles={['customer', 'technician', 'admin']} />}>
                  <Route path="/dashboard/profile" element={<DashboardLayout />}>
                    <Route index element={<ProfilePage />} />
                  </Route>
                </Route>

                {/* Redirect bare /dashboard to sign-in or role dashboard */}
                <Route path="/dashboard" element={<Navigate to="/sign-in" replace />} />
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </AppErrorBoundary>
  );
}
