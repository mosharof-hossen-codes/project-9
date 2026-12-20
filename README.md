# FixMate — Smart Device & Home Appliance Repair Service Platform

FixMate is a full-stack, role-based on-demand repair service booking platform where verified technicians list device and home appliance repair services, customers submit trackable repair requests and pay only after completion, and admins moderate listings, manage users, and oversee Stripe revenue.

## Key Features

- **Role-Based Access Control (Customer, Technician, Admin)**: Custom JWT verification and role middlewares (`verifyToken`, `verifyCustomer`, `verifyTechnician`, `verifyAdmin`) with strict resource-ownership enforcement and reload-safe sessions.
- **4-Collection Data Architecture**: `users`, `services`, `bookings`, and `payments` with realistic seed data across all 7 repair categories (`Smartphone`, `Laptop & PC`, `AC`, `Refrigerator`, `TV`, `Washing Machine`, `Electrical`).
- **Server-Side Search, Filter, Sort & Pagination**: `/services` supports URL-persisted server-side search, category filter, service mode filter (`Home Visit` / `Shop Drop-off`), price/newest sort, and pagination.
- **Server-Enforced Job Status Pipeline**: Strict one-stage progression (`requested -> accepted -> in-progress -> completed`) with branching only from `requested` (`rejected` by technician or `cancelled` by customer) and final amount verification on completion.
- **Pay-After-Service Stripe Test Mode Checkout**: Payment unlocks only for `completed` + `unpaid` bookings owned by the customer, with idempotent verification (`GET /api/payments/verify`) and webhook support (`POST /api/payments/webhook`).
- **Differentiators**:
  - 5-step visual **Job Timeline Tracker** (`Requested -> Accepted -> In Progress -> Completed -> Paid`)
  - **Pro Technician Plan** (Free technicians capped at 3 listings; Pro unlocks unlimited listings + `Verified Pro` badge)
  - **Post-Payment Ratings & Reviews** aggregated onto service cards and detail pages
  - **Downloadable Repair Invoices** for every paid booking
  - **Light & Dark Mode** across public pages and dashboards

## Quick Test Accounts

Use the **Quick Demo Access** buttons on `/sign-in` (or register a brand-new Customer or Technician account on `/sign-up`):

- **Admin**: `admin@fixmate.com` (Arif Hossain — set `ADMIN_PASSWORD` in `.env` for password-based login in production)
- **Technician (Pro)**: `rahim.tech@fixmate.com` (Rahim Uddin) & `nusrat.tech@fixmate.com` (Nusrat Jahan)
- **Customer**: `customer@fixmate.com` (Farhan Ahmed)

## Tech Stack & Packages

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, `react-router-dom`, `lucide-react`
- **Backend**: Node.js, Express, `tsx`, `dotenv`
- **Payments & Media**: Stripe Checkout (Test Mode + Webhook verification), ImgBB API (with local fallback storage)

## Environment Variables

Configure secrets in `.env` (see `.env.example`):

- `JWT_SECRET` — HMAC-SHA256 signing key for auth tokens
- `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` — Stripe Test Mode keys
- `IMGBB_API_KEY` — Optional ImgBB API key for remote image uploads
- `ADMIN_PASSWORD` — Optional password override for the seeded admin account
