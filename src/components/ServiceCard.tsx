import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star } from 'lucide-react';
import type { RepairService } from '../shared/types';
import { ServiceBannerMedia } from './CategoryArtwork';
import { UserAvatar, VerifiedProBadge } from './UiPrimitives';

export function ServiceCard({ service }: { service: RepairService }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <Link to={`/services/${service._id}`} className="block">
        <ServiceBannerMedia
          image={service.image}
          title={service.title}
          category={service.category}
          className="h-44 sm:h-48"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs font-medium">
          <span className="font-semibold text-[#0d5c54] dark:text-teal-400">{service.category}</span>
          <span className="text-slate-500 dark:text-slate-400">{service.serviceMode}</span>
        </div>

        <h3 className="mt-1.5 font-display text-base font-bold leading-snug text-slate-900 dark:text-white">
          <Link
            to={`/services/${service._id}`}
            className="hover:text-[#0d5c54] dark:hover:text-teal-300"
          >
            {service.title}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {service.description}
        </p>

        <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{service.serviceArea}</span>
          </span>
          {service.averageRating !== undefined && (
            <span className="inline-flex items-center gap-1 font-mono-num font-semibold text-slate-700 dark:text-slate-200">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {service.averageRating.toFixed(1)} ({service.reviewCount})
            </span>
          )}
        </div>

        <div className="mt-4 flex items-end justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Starts from</p>
            <p className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
              ${service.basePrice}
            </p>
          </div>
          <Link
            to={`/services/${service._id}`}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 whitespace-nowrap transition-colors hover:border-[#0d5c54] hover:bg-teal-50/50 hover:text-[#0d5c54] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-teal-500 dark:hover:text-teal-300"
          >
            View details
          </Link>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-2">
            <UserAvatar name={service.technicianName} image={service.technicianImage} size="xs" />
            <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-300">
              {service.technicianName}
            </span>
          </div>
          {service.technicianPlan === 'pro' && <VerifiedProBadge />}
        </div>
      </div>
    </article>
  );
}
