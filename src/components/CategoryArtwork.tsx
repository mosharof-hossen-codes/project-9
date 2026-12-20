import React, { useState } from 'react';
import {
  AirVent,
  Laptop,
  Refrigerator,
  Smartphone,
  Tv,
  WashingMachine,
  Zap,
} from 'lucide-react';
import type { ServiceCategory } from '../shared/types';

interface CategoryPalette {
  bgLight: string;
  bgDark: string;
  stroke: string;
  ringBg: string;
  iconColor: string;
}

const PALETTE: Record<ServiceCategory, CategoryPalette> = {
  Smartphone: {
    bgLight: 'bg-teal-50',
    bgDark: 'dark:bg-teal-950/60',
    stroke: 'text-[#0d5c54] dark:text-teal-300',
    ringBg: 'bg-teal-100/70 dark:bg-teal-900/40',
    iconColor: 'text-[#0d5c54] dark:text-teal-300',
  },
  'Laptop & PC': {
    bgLight: 'bg-amber-50',
    bgDark: 'dark:bg-amber-950/50',
    stroke: 'text-amber-600 dark:text-amber-300',
    ringBg: 'bg-amber-100/70 dark:bg-amber-900/40',
    iconColor: 'text-amber-600 dark:text-amber-300',
  },
  AC: {
    bgLight: 'bg-sky-50',
    bgDark: 'dark:bg-sky-950/60',
    stroke: 'text-sky-600 dark:text-sky-300',
    ringBg: 'bg-sky-100/70 dark:bg-sky-900/40',
    iconColor: 'text-sky-600 dark:text-sky-300',
  },
  Refrigerator: {
    bgLight: 'bg-blue-50',
    bgDark: 'dark:bg-blue-950/60',
    stroke: 'text-blue-600 dark:text-blue-300',
    ringBg: 'bg-blue-100/70 dark:bg-blue-900/40',
    iconColor: 'text-blue-600 dark:text-blue-300',
  },
  TV: {
    bgLight: 'bg-indigo-50',
    bgDark: 'dark:bg-indigo-950/60',
    stroke: 'text-indigo-600 dark:text-indigo-300',
    ringBg: 'bg-indigo-100/70 dark:bg-indigo-900/40',
    iconColor: 'text-indigo-600 dark:text-indigo-300',
  },
  'Washing Machine': {
    bgLight: 'bg-emerald-50',
    bgDark: 'dark:bg-emerald-950/60',
    stroke: 'text-emerald-600 dark:text-emerald-300',
    ringBg: 'bg-emerald-100/70 dark:bg-emerald-900/40',
    iconColor: 'text-emerald-600 dark:text-emerald-300',
  },
  Electrical: {
    bgLight: 'bg-orange-50',
    bgDark: 'dark:bg-orange-950/60',
    stroke: 'text-orange-600 dark:text-orange-300',
    ringBg: 'bg-orange-100/70 dark:bg-orange-900/40',
    iconColor: 'text-orange-600 dark:text-orange-300',
  },
};

export function CategoryIcon({
  category,
  className = 'h-5 w-5',
}: {
  category: ServiceCategory;
  className?: string;
}) {
  switch (category) {
    case 'Smartphone':
      return <Smartphone className={className} />;
    case 'Laptop & PC':
      return <Laptop className={className} />;
    case 'AC':
      return <AirVent className={className} />;
    case 'Refrigerator':
      return <Refrigerator className={className} />;
    case 'TV':
      return <Tv className={className} />;
    case 'Washing Machine':
      return <WashingMachine className={className} />;
    case 'Electrical':
      return <Zap className={className} />;
  }
}

function CategoryIllustration({ category }: { category: ServiceCategory }) {
  switch (category) {
    case 'AC':
      return (
        <svg viewBox="0 0 120 84" className="h-24 w-36" fill="none" aria-hidden="true">
          <rect x="16" y="12" width="88" height="36" rx="8" stroke="currentColor" strokeWidth="3" />
          <line x1="28" y1="36" x2="92" y2="36" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="88" cy="23" r="3" fill="currentColor" />
          <path d="M36 56 C36 63 31 66 31 72" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M60 56 C60 63 55 66 55 72" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M84 56 C84 63 79 66 79 72" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'Smartphone':
      return (
        <svg viewBox="0 0 88 96" className="h-24 w-24" fill="none" aria-hidden="true">
          <rect x="20" y="8" width="48" height="80" rx="10" stroke="currentColor" strokeWidth="3" />
          <line x1="37" y1="16" x2="51" y2="16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="36" y1="78" x2="52" y2="78" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M34 44 L44 34 L54 44 L44 54 Z" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      );
    case 'Laptop & PC':
      return (
        <svg viewBox="0 0 120 84" className="h-24 w-36" fill="none" aria-hidden="true">
          <rect x="22" y="14" width="76" height="48" rx="6" stroke="currentColor" strokeWidth="3" />
          <path d="M12 68 H108" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M48 34 L56 42 L72 28" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'Refrigerator':
      return (
        <svg viewBox="0 0 88 96" className="h-24 w-24" fill="none" aria-hidden="true">
          <rect x="22" y="8" width="44" height="80" rx="8" stroke="currentColor" strokeWidth="3" />
          <line x1="22" y1="38" x2="66" y2="38" stroke="currentColor" strokeWidth="2.8" />
          <line x1="32" y1="20" x2="32" y2="30" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <line x1="32" y1="48" x2="32" y2="62" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'TV':
      return (
        <svg viewBox="0 0 120 88" className="h-24 w-36" fill="none" aria-hidden="true">
          <rect x="16" y="14" width="88" height="52" rx="7" stroke="currentColor" strokeWidth="3" />
          <line x1="42" y1="76" x2="78" y2="76" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <line x1="60" y1="66" x2="60" y2="76" stroke="currentColor" strokeWidth="3" />
          <polygon points="52,31 52,49 70,40" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
        </svg>
      );
    case 'Washing Machine':
      return (
        <svg viewBox="0 0 92 96" className="h-24 w-24" fill="none" aria-hidden="true">
          <rect x="16" y="10" width="60" height="76" rx="8" stroke="currentColor" strokeWidth="3" />
          <line x1="16" y1="28" x2="76" y2="28" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="28" cy="19" r="2.5" fill="currentColor" />
          <circle cx="38" cy="19" r="2.5" fill="currentColor" />
          <circle cx="46" cy="56" r="18" stroke="currentColor" strokeWidth="3" />
          <path d="M35 58 C40 53 52 63 57 56" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'Electrical':
      return (
        <svg viewBox="0 0 92 96" className="h-24 w-24" fill="none" aria-hidden="true">
          <rect x="18" y="12" width="56" height="72" rx="10" stroke="currentColor" strokeWidth="3" />
          <path
            d="M50 26 L36 50 H48 L42 70 L58 44 H46 L50 26 Z"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function ServiceBannerMedia({
  image,
  title,
  category,
  className = 'h-48',
}: {
  image?: string;
  title: string;
  category: ServiceCategory;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const p = PALETTE[category] || PALETTE.Smartphone;

  if (image && !imgFailed) {
    return (
      <div className={`relative w-full overflow-hidden bg-slate-100 dark:bg-slate-800 ${className}`}>
        <img
          src={image}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex w-full items-center justify-center overflow-hidden ${p.bgLight} ${p.bgDark} ${className}`}
    >
      <div
        className={`flex h-28 w-28 items-center justify-center rounded-full border border-dashed border-current/25 ${p.ringBg} ${p.stroke}`}
      >
        <CategoryIllustration category={category} />
      </div>
    </div>
  );
}

export function ServiceThumbnail({
  image,
  title,
  category,
  size = 'md',
}: {
  image?: string;
  title: string;
  category: ServiceCategory;
  size?: 'sm' | 'md';
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const p = PALETTE[category] || PALETTE.Smartphone;
  const dims = size === 'sm' ? 'h-9 w-9 rounded-lg' : 'h-12 w-12 rounded-xl';

  if (image && !imgFailed) {
    return (
      <img
        src={image}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${dims} shrink-0 border border-slate-200 object-cover dark:border-slate-700`}
      />
    );
  }

  return (
    <div
      className={`${dims} flex shrink-0 items-center justify-center border border-slate-200/70 dark:border-slate-700/80 ${p.bgLight} ${p.bgDark} ${p.iconColor}`}
    >
      <CategoryIcon category={category} className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
    </div>
  );
}
