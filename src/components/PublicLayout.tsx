import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Moon,
  Phone,
  Sun,
  UserCircle2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { getDashboardPathForRole } from '../shared/rules';
import { SERVICE_CATEGORIES } from '../shared/types';
import { BrandLogo, UserAvatar } from './UiPrimitives';

function XBrandIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function PublicLayout() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    setMenuOpen(false);
    setMobileOpen(false);
    toast.success('Signed out successfully');
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
      isActive
        ? 'text-[#ea580c] dark:text-orange-400 after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:bg-[#ea580c] dark:after:bg-orange-400'
        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#f8f9f7] text-slate-900 dark:bg-[#0b1120] dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d5c54] rounded-lg">
            <BrandLogo />
          </Link>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-8">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/services" className={navLinkClass}>
              Services
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              How it works
            </NavLink>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user ? (
              <div ref={dropdownRef} className="relative hidden md:block">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-expanded={menuOpen}
                  aria-label="Account menu"
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1 pr-2.5 pl-1.5 text-left transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
                >
                  <UserAvatar name={user.name} image={user.image} size="sm" />
                  <span className="max-w-[120px] truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {user.name}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                      <span className="mt-1.5 inline-flex rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-[#0d5c54] dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                        {user.role}
                      </span>
                    </div>
                    <div className="p-1.5">
                      <Link
                        to={getDashboardPathForRole(user.role)}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <LayoutDashboard className="h-4 w-4 text-slate-500" />
                        Dashboard
                      </Link>
                      <Link
                        to="/dashboard/profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <UserCircle2 className="h-4 w-4 text-slate-500" />
                        Update Profile
                      </Link>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2.5">
                <Link
                  to="/sign-in"
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Sign in
                </Link>
                <Link
                  to="/sign-up"
                  className="rounded-lg bg-[#ea580c] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#c2410c]"
                >
                  Sign up
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 md:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {mobileOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden dark:border-slate-800 dark:bg-slate-950">
            <nav className="flex flex-col gap-1">
              <NavLink
                to="/"
                end
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-sm font-semibold ${
                    isActive
                      ? 'bg-orange-50 text-[#ea580c] dark:bg-orange-950/40 dark:text-orange-400'
                      : 'text-slate-700 dark:text-slate-200'
                  }`
                }
              >
                Home
              </NavLink>
              <NavLink
                to="/services"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-sm font-semibold ${
                    isActive
                      ? 'bg-orange-50 text-[#ea580c] dark:bg-orange-950/40 dark:text-orange-400'
                      : 'text-slate-700 dark:text-slate-200'
                  }`
                }
              >
                Services
              </NavLink>
              <NavLink
                to="/about"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-sm font-semibold ${
                    isActive
                      ? 'bg-orange-50 text-[#ea580c] dark:bg-orange-950/40 dark:text-orange-400'
                      : 'text-slate-700 dark:text-slate-200'
                  }`
                }
              >
                How it works
              </NavLink>
            </nav>

            <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
              {user ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-3 px-2 py-1">
                    <UserAvatar name={user.name} image={user.image} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {user.name}
                      </p>
                      <p className="text-xs capitalize text-slate-500 dark:text-slate-400">
                        {user.role}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={getDashboardPathForRole(user.role)}
                    onClick={() => setMobileOpen(false)}
                    className="block w-full rounded-lg bg-[#0d5c54] px-4 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Open Dashboard
                  </Link>
                  <Link
                    to="/dashboard/profile"
                    onClick={() => setMobileOpen(false)}
                    className="block w-full rounded-lg border border-slate-200 px-4 py-2 text-center text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    Update Profile
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="block w-full rounded-lg px-4 py-2 text-center text-sm font-semibold text-rose-600 dark:text-rose-400"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/sign-in"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-slate-200 py-2.5 text-center text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/sign-up"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-[#ea580c] py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <BrandLogo />
              <p className="mt-3.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Trusted on-demand device and home appliance repairs across Dhaka. Track every stage
                live and pay securely via Stripe only after completion.
              </p>
              <div className="mt-5 flex items-center gap-3">
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="FixMate on X"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-white"
                >
                  <XBrandIcon className="h-4 w-4" />
                </a>
                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="FixMate on LinkedIn"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-xs font-bold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-white"
                >
                  in
                </a>
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="FixMate on Facebook"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-xs font-bold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-white"
                >
                  fb
                </a>
              </div>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Quick Links
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <Link to="/" className="hover:text-[#0d5c54] dark:hover:text-teal-300">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/services" className="hover:text-[#0d5c54] dark:hover:text-teal-300">
                    Browse Services
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[#0d5c54] dark:hover:text-teal-300">
                    How It Works &amp; About
                  </Link>
                </li>
                <li>
                  <Link to="/sign-up" className="hover:text-[#0d5c54] dark:hover:text-teal-300">
                    Join as a Technician
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Popular Categories
              </h3>
              <ul className="mt-3.5 grid grid-cols-1 gap-2 text-sm text-slate-600 dark:text-slate-400">
                {SERVICE_CATEGORIES.slice(0, 6).map((cat) => (
                  <li key={cat}>
                    <Link
                      to={`/services?category=${encodeURIComponent(cat)}`}
                      className="hover:text-[#0d5c54] dark:hover:text-teal-300"
                    >
                      {cat}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Contact
              </h3>
              <ul className="mt-3.5 space-y-3 text-sm text-slate-600 dark:text-slate-400">
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#0d5c54] dark:text-teal-400" />
                  <span>support@fixmate.com</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#0d5c54] dark:text-teal-400" />
                  <span>+880 1711-000100</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0d5c54] dark:text-teal-400" />
                  <span>House 18, Road 11, Banani, Dhaka 1213</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-800 dark:text-slate-400">
            <p>&copy; {new Date().getFullYear()} FixMate Technologies. All rights reserved.</p>
            <p>Pay-after-service protection on every verified repair.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
