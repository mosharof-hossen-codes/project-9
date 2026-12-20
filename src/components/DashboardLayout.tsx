import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ClipboardList,
  CreditCard,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  ShieldCheck,
  Sun,
  UserCircle2,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { apiFetch, ApiError } from '../lib/api';
import { PRO_PLAN_PRICE_USD } from '../shared/rules';
import { BrandLogo, UserAvatar, VerifiedProBadge } from './UiPrimitives';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

const TITLE_MAP: Record<string, string> = {
  '/dashboard/customer': 'Customer Overview',
  '/dashboard/customer/bookings': 'My Bookings',
  '/dashboard/customer/payments': 'Payment History',
  '/dashboard/technician': 'Technician Overview',
  '/dashboard/technician/add-service': 'Add a Service',
  '/dashboard/technician/my-services': 'My Services',
  '/dashboard/technician/requests': 'Manage Requests',
  '/dashboard/admin': 'Admin Overview',
  '/dashboard/admin/users': 'Manage Users',
  '/dashboard/admin/services': 'Service Approval',
  '/dashboard/admin/bookings': 'All Bookings',
  '/dashboard/admin/transactions': 'Transactions',
  '/dashboard/profile': 'Update Profile',
};

export function StatCard({
  label,
  value,
  icon,
  variant = 'default',
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  variant?: 'default' | 'teal';
}) {
  if (variant === 'teal') {
    return (
      <div className="rounded-2xl bg-[#0d5c54] p-5 text-white shadow-xs">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-teal-100">
          <span>{label}</span>
          <span className="opacity-85">{icon}</span>
        </div>
        <p className="mt-3 font-mono-num text-2xl font-bold tracking-tight sm:text-3xl">{value}</p>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
        <span>{label}</span>
        <span>{icon}</span>
      </div>
      <p className="mt-3 font-mono-num text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
        {value}
      </p>
    </div>
  );
}

export function DashboardLayout() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [upgrading, setUpgrading] = useState(false);

  if (!user) return null;

  const navItems: NavItem[] =
    user.role === 'admin'
      ? [
          { to: '/dashboard/admin', label: 'Overview', icon: <LayoutGrid className="h-4 w-4" />, end: true },
          { to: '/dashboard/admin/users', label: 'Manage Users', icon: <Users className="h-4 w-4" /> },
          { to: '/dashboard/admin/services', label: 'Service Approval', icon: <ShieldCheck className="h-4 w-4" /> },
          { to: '/dashboard/admin/bookings', label: 'All Bookings', icon: <ClipboardList className="h-4 w-4" /> },
          { to: '/dashboard/admin/transactions', label: 'Transactions', icon: <CreditCard className="h-4 w-4" /> },
          { to: '/dashboard/profile', label: 'Update Profile', icon: <UserCircle2 className="h-4 w-4" /> },
        ]
      : user.role === 'technician'
      ? [
          { to: '/dashboard/technician', label: 'Overview', icon: <LayoutGrid className="h-4 w-4" />, end: true },
          { to: '/dashboard/technician/add-service', label: 'Add a Service', icon: <PlusCircle className="h-4 w-4" /> },
          { to: '/dashboard/technician/my-services', label: 'My Services', icon: <Wrench className="h-4 w-4" /> },
          { to: '/dashboard/technician/requests', label: 'Manage Requests', icon: <ClipboardList className="h-4 w-4" /> },
          { to: '/dashboard/profile', label: 'Update Profile', icon: <UserCircle2 className="h-4 w-4" /> },
        ]
      : [
          { to: '/dashboard/customer', label: 'Overview', icon: <LayoutGrid className="h-4 w-4" />, end: true },
          { to: '/dashboard/customer/bookings', label: 'My Bookings', icon: <ClipboardList className="h-4 w-4" /> },
          { to: '/dashboard/customer/payments', label: 'Payment History', icon: <CreditCard className="h-4 w-4" /> },
          { to: '/dashboard/profile', label: 'Update Profile', icon: <UserCircle2 className="h-4 w-4" /> },
        ];

  const pageTitle = TITLE_MAP[location.pathname] || 'Dashboard';

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out successfully');
    navigate('/');
  };

  const handleUpgradePro = async () => {
    setUpgrading(true);
    try {
      const res = await apiFetch<{ url: string }>('/api/payments/create-pro-session', {
        method: 'POST',
      });
      navigate(res.url);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not start Pro upgrade.');
    } finally {
      setUpgrading(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0d5c54] text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <BrandLogo inverted />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-teal-100 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* User Identity */}
      <div className="border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-3">
          <UserAvatar name={user.name} image={user.image} size="md" tone="sidebar" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">{user.name}</p>
            <span className="mt-1 inline-flex rounded border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] font-semibold capitalize text-teal-50">
              {user.role}
            </span>
          </div>
        </div>
      </div>

      {/* Nav Links */}
      <nav aria-label="Dashboard navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-white text-[#0d5c54] shadow-xs'
                  : 'text-teal-50/90 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            {item.icon}
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}

        {user.role === 'technician' && (
          <div className="mt-5 rounded-xl border border-white/15 bg-white/10 p-3.5">
            {user.plan === 'pro' ? (
              <>
                <VerifiedProBadge />
                <p className="mt-2 text-xs leading-relaxed text-teal-100">
                  Unlimited service listings and Verified Pro badge active.
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-bold text-white">Free Technician Plan</p>
                <p className="mt-1 text-[11px] leading-relaxed text-teal-100">
                  List up to 3 services. Upgrade for unlimited listings &amp; Verified Pro badge.
                </p>
                <button
                  type="button"
                  disabled={upgrading}
                  onClick={handleUpgradePro}
                  className="mt-3 w-full rounded-lg bg-[#ea580c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c2410c] disabled:opacity-60"
                >
                  {upgrading ? 'Starting checkout...' : `Upgrade Pro ($${PRO_PLAN_PRICE_USD})`}
                </button>
              </>
            )}
          </div>
        )}
      </nav>

      {/* Bottom Links */}
      <div className="space-y-1 border-t border-white/10 px-3 py-4">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-teal-100 hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to site
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-teal-100 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f8f9f7] text-slate-900 dark:bg-[#0b1120] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] shadow-2xl">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open dashboard menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden dark:border-slate-700 dark:text-slate-200"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate font-display text-lg font-extrabold text-slate-900 sm:text-xl dark:text-white">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Home className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Home</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/dashboard/profile"
              className="hidden items-center gap-2.5 rounded-xl pl-1 sm:flex"
            >
              <UserAvatar name={user.name} image={user.image} size="sm" />
              <div className="text-left leading-tight">
                <p className="max-w-[130px] truncate text-xs font-bold text-slate-900 dark:text-white">
                  {user.name}
                </p>
                <p className="text-[11px] capitalize text-slate-500 dark:text-slate-400">
                  {user.role}
                </p>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
