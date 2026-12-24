import { useEffect, useMemo, useState } from 'react';
import { EditorialImage } from '../../components/EditorialImage.tsx';
import { PageBanner } from '../../components/PageBanner.tsx';
import { PublicLayout } from '../../components/PublicLayout.tsx';
import { usePageMeta } from '../../lib/auth.tsx';
import { CAMPUS_MEDIA } from '../../lib/media.ts';
import type { AchievementCategory, AchievementItem } from '../../shared/types.ts';

type FilterCategory = 'ALL' | AchievementCategory;

const CATEGORY_LABELS: Record<FilterCategory, string> = {
  ALL: 'All Laureates',
  ACADEMIC: 'Academic Toppers',
  OLYMPIAD: 'Olympiads & Debate',
  SPORTS: 'Sports Trophies',
  ALUMNI: 'Alumni Spotlights',
};

export function AchievementsPage() {
  usePageMeta(
    'Hall of Fame & Achievements | Cornerstone School',
    'Celebrate Cornerstone School academic toppers, Olympiad gold medalists, varsity sports championships, and distinguished alumni.',
  );

  const [items, setItems] = useState<AchievementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<FilterCategory>('ALL');
  const [year, setYear] = useState<'ALL' | number>('ALL');

  useEffect(() => {
    let active = true;
    fetch('/api/public/achievements')
      .then((res) => (res.ok ? res.json() : { achievements: [] }))
      .then((data: { achievements: AchievementItem[] }) => {
        if (active) setItems(data.achievements || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const years = useMemo(() => {
    return Array.from(new Set(items.map((i) => i.year))).sort((a, b) => b - a);
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (category !== 'ALL' && item.category !== category) return false;
      if (year !== 'ALL' && item.year !== year) return false;
      return true;
    });
  }, [items, category, year]);

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="Hall of Fame & Institutional Honours"
        title="Celebrating scholarship, sportsmanship, and alumni stewardship."
        description="Filter honors across Cambridge & Matric board distinctions, national STEM Olympiads, inter-school athletics shields, and distinguished Cornerstone alumni."
        backgroundImage={CAMPUS_MEDIA.scienceLab}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#132E54] border border-white/15 rounded-md">
            {(Object.keys(CATEGORY_LABELS) as FilterCategory[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key)}
                className={`px-3.5 py-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  category === key
                    ? 'bg-[#C59B27] text-[#0B1F3A] font-semibold'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {CATEGORY_LABELS[key]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-300">Year:</span>
            <select
              aria-label="Filter achievements by year"
              value={String(year)}
              onChange={(e) => setYear(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
              className="px-3 py-2 rounded border border-white/25 bg-[#132E54] text-white font-mono text-xs"
            >
              <option value="ALL">All Years</option>
              {years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </PageBanner>

      <section className="max-w-7xl mx-auto px-6 py-16">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 rounded-md bg-[#E7EDF5]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white border border-[#DCE3EC] rounded-md">
            <p className="font-serif text-xl text-[#0B1F3A]">No honors matched the selected filter.</p>
            <button
              type="button"
              onClick={() => {
                setCategory('ALL');
                setYear('ALL');
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold rounded bg-[#0B1F3A] text-white cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3]">
                  <EditorialImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-[#475569]">
                      <span className="font-semibold text-[#8A6710]">{item.awardLevel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{CATEGORY_LABELS[item.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.year}</span>
                    </div>
                    <h2 className="font-serif text-xl font-semibold text-[#0B1F3A] leading-snug">
                      {item.title}
                    </h2>
                    <p className="text-sm text-[#475569] leading-relaxed">{item.summary}</p>
                  </div>
                  <p className="text-xs font-semibold text-[#0B1F3A] pt-4 border-t border-[#EEF2F7]">
                    {item.recipientName}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
