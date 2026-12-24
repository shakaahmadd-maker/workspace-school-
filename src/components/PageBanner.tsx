import React from 'react';

interface PageBannerProps {
  eyebrow: string;
  title: string;
  description: string;
  backgroundImage?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Stately Aitchison-inspired Deep Collegiate Navy institutional header banner for inner pages.
 */
export function PageBanner({
  eyebrow,
  title,
  description,
  backgroundImage,
  action,
  children,
}: PageBannerProps) {
  return (
    <section className="relative bg-[#0B1F3A] text-white border-b-4 border-[#C59B27] overflow-hidden">
      {backgroundImage && (
        <>
          <img
            src={backgroundImage}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-20"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0B1F3A] via-[#0B1F3A]/90 to-[#0B1F3A]/75"
          />
        </>
      )}

      <div className="relative z-10 max-w-7xl mx-auto px-6 pt-14 pb-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-4">
            <div className="flex items-center gap-3">
              <span className="h-[2px] w-8 bg-[#C59B27]" aria-hidden="true" />
              <p className="text-xs font-mono text-[#D8B041] uppercase tracking-wider">{eyebrow}</p>
            </div>
            <h1 className="font-serif text-3xl sm:text-5xl font-medium text-white leading-tight">
              {title}
            </h1>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              {description}
            </p>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
        {children && <div className="mt-8">{children}</div>}
      </div>
    </section>
  );
}
