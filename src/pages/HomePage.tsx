import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Wrench,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { SERVICE_CATEGORIES, type PaginatedServicesResponse, type RepairService } from '../shared/types';
import { CategoryIcon } from '../components/CategoryArtwork';
import { ServiceCard } from '../components/ServiceCard';
import { SkeletonCard } from '../components/UiPrimitives';

interface PublicStats {
  approvedServices: number;
  technicians: number;
  completedRepairs: number;
  categoryCounts: Record<string, number>;
}

const DEMO_PIPELINE = [
  { label: 'Requested', sub: 'Ticket submitted by Farhan' },
  { label: 'Accepted', sub: 'Rahim Uddin accepted job' },
  { label: 'In Progress', sub: 'Replacing OLED display' },
  { label: 'Completed', sub: 'Final bill set to $55' },
  { label: 'Paid', sub: '$55 paid securely via Stripe' },
];

const HOW_IT_WORKS_STEPS = [
  {
    num: '01',
    title: 'Find a Service',
    desc: 'Search verified local technicians by device category, neighborhood, service mode, and upfront starting price.',
  },
  {
    num: '02',
    title: 'Send a Request',
    desc: 'Describe the fault, choose your preferred date, and submit a repair ticket in under a minute — no upfront payment.',
  },
  {
    num: '03',
    title: 'Technician Fixes It',
    desc: 'Follow live status updates from Accepted to In Progress to Completed as your technician diagnoses and repairs your item.',
  },
  {
    num: '04',
    title: 'Pay After Completion',
    desc: 'Once the technician marks the job Completed with the final invoice, pay securely online with Stripe and download your receipt.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Sadia Rahman',
    role: 'Product Designer · Banani',
    quote:
      'My split AC stopped cooling mid-summer. Nusrat arrived on time, cleaned both coils, and I only paid after testing the airflow.',
  },
  {
    name: 'Tanvir Hasan',
    role: 'Software Engineer · Mohammadpur',
    quote:
      'Instead of guessing what was happening with my LED TV at a local shop, I watched every status step update live and got a clean receipt.',
  },
  {
    name: 'Farhan Ahmed',
    role: 'Homeowner · Uttara',
    quote:
      'Knowing that payment stays locked until the repair is actually completed completely removed the stress of booking an appliance tech.',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');
  const [services, setServices] = useState<RepairService[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<PublicStats>({
    approvedServices: 13,
    technicians: 2,
    completedRepairs: 5,
    categoryCounts: {},
  });
  const [activeStage, setActiveStage] = useState(4);
  const [replaying, setReplaying] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<PaginatedServicesResponse>('/api/services?limit=6&sort=newest'),
      apiFetch<PublicStats>('/api/stats/public'),
    ])
      .then(([svcRes, statsRes]) => {
        if (!active) return;
        setServices(svcRes.services);
        setStats(statsRes);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!replaying) return;
    if (activeStage >= 4) {
      setReplaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setActiveStage((prev) => prev + 1);
    }, 650);
    return () => clearTimeout(timer);
  }, [replaying, activeStage]);

  const handleReplay = () => {
    setActiveStage(0);
    setReplaying(true);
  };

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    navigate(q ? `/services?search=${encodeURIComponent(q)}` : '/services');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200/80 bg-[#f8f9f7] py-14 sm:py-20 dark:border-slate-800 dark:bg-[#0b1120]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50/90 px-3 py-1.5 text-xs font-semibold text-[#0d5c54] dark:border-teal-800/80 dark:bg-teal-950/60 dark:text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Pay only after your repair is completed
            </div>

            <h1
              className="mt-5 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08] dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              Broken device? Get it fixed by a{' '}
              <span className="text-[#0d5c54] dark:text-teal-400">verified technician.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Smartphone screens, laptops, ACs, refrigerators, and home wiring. Book vetted local
              technicians, track every stage in real time, and pay securely via Stripe after
              completion.
            </p>

            <form
              onSubmit={handleHeroSearch}
              className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1 sm:max-w-md">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search iPhone screen, AC servicing, laptop..."
                  aria-label="Search repair services"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d5c54] focus:ring-2 focus:ring-[#0d5c54]/20 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="h-12 rounded-xl bg-[#ea580c] px-6 text-sm font-semibold text-white whitespace-nowrap shadow-xs transition-colors hover:bg-[#c2410c]"
              >
                Find a technician
              </button>
            </form>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
              <span>
                <strong className="font-mono-num font-bold text-slate-900 dark:text-white">
                  {stats.approvedServices}+
                </strong>{' '}
                approved services
              </span>
              <span className="hidden text-slate-300 sm:inline dark:text-slate-700" aria-hidden="true">
                &middot;
              </span>
              <span>
                <strong className="font-mono-num font-bold text-slate-900 dark:text-white">
                  {stats.technicians}
                </strong>{' '}
                verified technicians
              </span>
              <span className="hidden text-slate-300 sm:inline dark:text-slate-700" aria-hidden="true">
                &middot;
              </span>
              <span>
                <strong className="font-mono-num font-bold text-slate-900 dark:text-white">
                  {stats.completedRepairs}+
                </strong>{' '}
                completed repairs
              </span>
            </div>
          </div>

          {/* Interactive Live Job Pipeline Preview */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-num whitespace-nowrap rounded bg-teal-50 px-2 py-0.5 font-semibold text-[#0d5c54] dark:bg-teal-950/70 dark:text-teal-300">
                      Ticket #FM-1045
                    </span>
                    <span className="whitespace-nowrap text-slate-500 dark:text-slate-400">
                      Dhanmondi &middot; 45 min
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                    Samsung A54 screen
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Technician: Rahim Uddin
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="whitespace-nowrap text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Final total
                  </p>
                  <p className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
                    $55
                  </p>
                </div>
              </div>

              <ol className="mt-4 space-y-3.5">
                {DEMO_PIPELINE.map((stage, idx) => {
                  const done = idx <= activeStage;
                  const current = idx === activeStage && replaying;
                  return (
                    <li key={stage.label} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${
                            done
                              ? 'bg-[#0d5c54] text-white dark:bg-teal-500 dark:text-slate-950'
                              : 'border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </span>
                        <div>
                          <p
                            className={`text-sm font-semibold ${
                              done
                                ? 'text-slate-900 dark:text-white'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {stage.label}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{stage.sub}</p>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          done
                            ? 'text-[#0d5c54] dark:text-teal-400'
                            : 'text-slate-400 dark:text-slate-600'
                        }`}
                      >
                        {current ? 'Updating...' : done ? 'Done' : 'Pending'}
                      </span>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Live job pipeline preview
                </span>
                <button
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Replay the job
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Featured Services Section (6 Latest Approved & Available) */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Newest repair services
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Admin-approved repair listings from verified technicians ready to book today.
              </p>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0d5c54] whitespace-nowrap hover:text-[#09453f] dark:text-teal-400 dark:hover:text-teal-300"
            >
              View all services
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {loading
              ? Array.from({ length: 6 }).map((_, idx) => <SkeletonCard key={idx} />)
              : services.map((service) => <ServiceCard key={service._id} service={service} />)}
          </div>
        </div>
      </section>

      {/* Extra Section 1: How FixMate Works */}
      <section className="border-y border-slate-200/80 bg-white py-16 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              How FixMate works
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              A transparent four-stage workflow designed so you always know who has your device and
              never pay before the repair is verified complete.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <div
                key={step.num}
                className="flex flex-col rounded-2xl border border-slate-200 bg-[#f8f9f7] p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="font-mono-num text-sm font-bold text-[#ea580c]">{step.num}.</span>
                <h3 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Extra Section 2: Popular Categories & Why Choose Us */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Popular repair categories
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Jump straight into admin-verified technicians specialized in your exact appliance or
              device.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-7">
            {SERVICE_CATEGORIES.map((category) => (
              <Link
                key={category}
                to={`/services?category=${encodeURIComponent(category)}`}
                className="group flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-4 py-5 text-center transition-all duration-200 hover:border-[#0d5c54] hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-500"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#0d5c54] transition-colors group-hover:bg-[#0d5c54] group-hover:text-white dark:bg-teal-950/60 dark:text-teal-300 dark:group-hover:bg-teal-500 dark:group-hover:text-slate-950">
                  <CategoryIcon category={category} className="h-5 w-5" />
                </span>
                <span className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                  {category}
                </span>
                <span className="mt-0.5 font-mono-num text-xs text-slate-500 dark:text-slate-400">
                  {stats.categoryCounts[category] ?? 0} services
                </span>
              </Link>
            ))}
          </div>

          {/* Trust & Testimonials */}
          <div className="mt-14 grid gap-6 lg:grid-cols-12">
            <div className="rounded-2xl bg-[#0d5c54] p-7 text-white lg:col-span-5">
              <h3 className="font-display text-2xl font-extrabold tracking-tight">
                Why customers trust FixMate
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-teal-100">
                Built to end opaque repair shops and risky advance payments with clear accountability
                at every handoff.
              </p>
              <ul className="mt-6 space-y-4 text-sm">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-orange-300" />
                  <span>
                    <strong className="font-semibold">Admin-moderated listings:</strong> Every
                    service and price update is reviewed before appearing publicly.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-orange-300" />
                  <span>
                    <strong className="font-semibold">Strict pay-after-service gate:</strong> Stripe
                    Checkout unlocks only once your technician marks the job Completed.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Wrench className="mt-0.5 h-5 w-5 shrink-0 text-orange-300" />
                  <span>
                    <strong className="font-semibold">Verified Pro specialists:</strong> Clear
                    profiles, service areas, and real customer reviews from paid jobs.
                  </span>
                </li>
              </ul>
              <div className="mt-7">
                <Link
                  to="/services"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#ea580c] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#c2410c]"
                >
                  Explore repair services
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-3 lg:col-span-7">
              {TESTIMONIALS.map((t) => (
                <div
                  key={t.name}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-center gap-0.5 text-amber-400" aria-label="5 out of 5 stars">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </div>
                  <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{t.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
