import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { apiFetch } from '../lib/api';
import {
  SERVICE_CATEGORIES,
  SERVICE_MODES,
  type PaginatedServicesResponse,
  type RepairService,
} from '../shared/types';
import { ServiceCard } from '../components/ServiceCard';
import { EmptyState, SkeletonCard } from '../components/UiPrimitives';

const PAGE_SIZE = 9;

export function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') || '';
  const urlCategory = searchParams.get('category') || '';
  const urlMode = searchParams.get('serviceMode') || '';
  const urlSort = searchParams.get('sort') || 'newest';
  const urlPage = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [services, setServices] = useState<RepairService[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = new URLSearchParams();
    if (urlSearch) qs.set('search', urlSearch);
    if (urlCategory) qs.set('category', urlCategory);
    if (urlMode) qs.set('serviceMode', urlMode);
    if (urlSort) qs.set('sort', urlSort);
    qs.set('page', String(urlPage));
    qs.set('limit', String(PAGE_SIZE));

    apiFetch<PaginatedServicesResponse>(`/api/services?${qs.toString()}`)
      .then((res) => {
        if (!active) return;
        setServices(res.services);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      })
      .catch(() => {
        if (active) {
          setServices([]);
          setTotal(0);
          setTotalPages(1);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [urlSearch, urlCategory, urlMode, urlSort, urlPage]);

  const updateParam = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, val] of Object.entries(updates)) {
      if (!val) next.delete(key);
      else next.set(key, val);
    }
    if (!('page' in updates)) {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam({ search: searchInput.trim() || null });
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  const hasFilters = Boolean(urlSearch || urlCategory || urlMode || urlSort !== 'newest');

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Browse repair services
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Showing admin-approved, available services. Filter by category, service mode, or price.
        </p>
      </div>

      {/* Filter Toolbar (Server-Side Search, Filter & Sort persisted in URL) */}
      <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <form onSubmit={handleSearchSubmit} className="grid gap-3 md:grid-cols-12">
          <div className="flex gap-2 md:col-span-5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by title or category..."
                aria-label="Search repair services by title or category"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d5c54] focus:ring-2 focus:ring-[#0d5c54]/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="h-11 rounded-xl bg-[#ea580c] px-4 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#c2410c]"
            >
              Search
            </button>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by category"
              value={urlCategory}
              onChange={(e) => updateParam({ category: e.target.value || null })}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">All categories</option>
              {SERVICE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by service mode"
              value={urlMode}
              onChange={(e) => updateParam({ serviceMode: e.target.value || null })}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">All modes</option>
              {SERVICE_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort services"
              value={urlSort}
              onChange={(e) => updateParam({ sort: e.target.value })}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-[#0d5c54] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="newest">Newest first</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </form>

        <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
          <span className="inline-flex items-center gap-1.5 font-mono-num text-slate-600 dark:text-slate-400">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {loading ? 'Loading services...' : `${total} ${total === 1 ? 'service' : 'services'} found`}
          </span>

          {hasFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1 font-semibold text-[#ea580c] hover:text-[#c2410c] dark:text-orange-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      <div className="mt-7">
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : services.length === 0 ? (
          <EmptyState
            title="No matching repair services"
            description="Try clearing your filters or searching with a broader device keyword like AC, laptop, or screen."
            action={
              <button
                type="button"
                onClick={handleClearFilters}
                className="rounded-xl bg-[#0d5c54] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#09453f]"
              >
                Reset all filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((svc) => (
                <ServiceCard key={svc._id} service={svc} />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Services pagination"
                className="mt-10 flex items-center justify-center gap-2"
              >
                <button
                  type="button"
                  disabled={urlPage <= 1}
                  onClick={() => updateParam({ page: String(urlPage - 1) })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                {Array.from({ length: totalPages }).map((_, idx) => {
                  const p = idx + 1;
                  const active = p === urlPage;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => updateParam({ page: String(p) })}
                      aria-current={active ? 'page' : undefined}
                      className={`h-9 min-w-9 rounded-lg px-3 font-mono-num text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-[#0d5c54] text-white'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={urlPage >= totalPages}
                  onClick={() => updateParam({ page: String(urlPage + 1) })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
