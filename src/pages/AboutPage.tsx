import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, CreditCard, ShieldCheck, Users, Wrench } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0d5c54] dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Built for transparent repairs
        </span>
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          How FixMate connects households with verified technicians
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          Handing over a broken phone, laptop, or air conditioner shouldn&apos;t mean guessing what
          happens next or paying upfront before any work begins. FixMate gives every job a strict,
          trackable status pipeline and unlocks online payment only after completion.
        </p>
      </div>

      {/* 3 Stakeholders */}
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0d5c54] dark:bg-teal-950/60 dark:text-teal-300">
            <Users className="h-5 w-5" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
            For Customers
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0d5c54] dark:text-teal-400" />
              Browse admin-approved listings with upfront starting prices
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0d5c54] dark:text-teal-400" />
              Cancel any request while it is still in Requested status
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0d5c54] dark:text-teal-400" />
              Pay via Stripe after completion, rate your tech, and download an invoice
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#ea580c] dark:bg-orange-950/50 dark:text-orange-400">
            <Wrench className="h-5 w-5" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
            For Technicians
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#ea580c]" />
              List Home Visit or Shop Drop-off services with clear areas &amp; durations
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#ea580c]" />
              Advance incoming jobs step by step and enter the final amount on completion
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#ea580c]" />
              Upgrade to Verified Pro for unlimited service listings and badge visibility
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
            <CreditCard className="h-5 w-5" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
            Platform Safeguards
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
              Admins moderate every new or edited service before it goes live
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
              Server-enforced status pipeline prevents skipped steps or tampering
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
              Idempotent Stripe verification guarantees no job is ever charged twice
            </li>
          </ul>
        </div>
      </div>

      {/* CTA Banner */}
      <div className="mt-12 flex flex-col justify-between gap-6 rounded-2xl bg-[#0d5c54] p-8 text-white sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold">Ready to book your next repair?</h2>
          <p className="mt-1.5 text-sm text-teal-100">
            Browse verified technicians or create a free customer or technician account today.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to="/services"
            className="inline-flex items-center gap-2 rounded-xl bg-[#ea580c] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#c2410c]"
          >
            Browse Services
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/sign-up"
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
          >
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}
