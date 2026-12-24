import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CornerstoneCrest } from '../../components/CornerstoneCrest.tsx';
import { EditorialImage } from '../../components/EditorialImage.tsx';
import { PublicLayout } from '../../components/PublicLayout.tsx';
import { usePageMeta } from '../../lib/auth.tsx';
import { CAMPUS_MEDIA } from '../../lib/media.ts';
import type {
  AcademicSessionItem,
  AchievementItem,
  AnnouncementItem,
  BlogPostItem,
} from '../../shared/types.ts';

interface HomePayload {
  activeSession: AcademicSessionItem;
  stats: {
    studentsEnrolled: number;
    facultyScholars: number;
    boardDistinctionRate: string;
    yearsOfHeritage: number;
  };
  announcements: AnnouncementItem[];
  featuredAchievements: AchievementItem[];
  latestPosts: BlogPostItem[];
}

const HERO_SLIDES = [
  {
    image: CAMPUS_MEDIA.heroCourtyard,
    eyebrow: 'Academic Session 2026–2027 · Est. 1988',
    headline: 'A Tradition of Academic Distinction & Enduring Character',
    subtext:
      'Independent K–12 education from Pre-School through Cambridge O-Level and National Matriculation — uniting scholarly rigor, laboratories, and sporting spirit.',
    caption: 'The Main Quadrangle — Cornerstone School Campus',
  },
  {
    image: CAMPUS_MEDIA.scienceLab,
    eyebrow: 'West Wing Science & Robotics Studios',
    headline: 'Inquiry-Led Sciences & Hands-On Laboratory Mastery',
    subtext:
      'Four sunlit physics, chemistry, biology, and robotics studios equip Middle and Senior School scholars for national and international distinction.',
    caption: 'West Wing Physics & Fabrication Studio',
  },
  {
    image: CAMPUS_MEDIA.sportsComplex,
    eyebrow: 'Athletics, Grounds & Co-Curricular Excellence',
    headline: 'Shaping Leadership Across Fields, Courts & Societies',
    subtext:
      'Expansive playing fields, a 400m athletics track, archival library halls, and eighteen student societies build resilience and fellowship.',
    caption: 'Cornerstone Athletics Pavilion & Grounds',
  },
];

const CAMPUS_LIFE_SLIDES = [
  {
    image: CAMPUS_MEDIA.libraryHall,
    alt: 'Archival reading hall and quiet study library at Cornerstone School',
  },
  {
    image: CAMPUS_MEDIA.scienceLab,
    alt: 'Scholars working in the West Wing science and robotics studio',
  },
  {
    image: CAMPUS_MEDIA.artsStudio,
    alt: 'Fine arts atelier, debate auditorium, and society studio',
  },
  {
    image: CAMPUS_MEDIA.heroCourtyard,
    alt: 'Limestone quadrangle and shaded academic walkways',
  },
  {
    image: CAMPUS_MEDIA.sportsComplex,
    alt: 'Athletics complex and championship running track',
  },
];

const SPORTS_SHOWCASE = [
  { title: 'Cricket', image: CAMPUS_MEDIA.sportsComplex, to: '/services' },
  { title: 'Athletics', image: CAMPUS_MEDIA.heroCourtyard, to: '/services' },
  { title: 'Football', image: CAMPUS_MEDIA.sportsComplex, to: '/services' },
  { title: 'Robotics', image: CAMPUS_MEDIA.scienceLab, to: '/services' },
  { title: 'Fine Arts', image: CAMPUS_MEDIA.artsStudio, to: '/gallery' },
  { title: 'Debating', image: CAMPUS_MEDIA.libraryHall, to: '/achievements' },
  { title: 'Badminton', image: CAMPUS_MEDIA.sportsComplex, to: '/services' },
];

export function HomePage() {
  usePageMeta(
    'Cornerstone School — Academic Excellence & Campus Portal',
    'Independent K–12 academy offering Pre-School through O-Level and Matric education, expansive campus facilities, online admissions, and integrated academic portals.',
  );

  const [data, setData] = useState<HomePayload | null>(null);
  const [heroIdx, setHeroIdx] = useState(0);
  const [tickerIdx, setTickerIdx] = useState(0);
  const [discoverIdx, setDiscoverIdx] = useState(0);
  const [campusIdx, setCampusIdx] = useState(1);
  const [sportsOffset, setSportsOffset] = useState(0);

  useEffect(() => {
    let active = true;
    fetch('/api/public/home')
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: HomePayload | null) => {
        if (active && payload) setData(payload);
      })
      .catch(() => {
        // Keep page responsive on transient error
      });
    return () => {
      active = false;
    };
  }, []);

  // Gentle auto-advance for hero banner
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 7500);
    return () => window.clearInterval(id);
  }, []);

  const discoverSlides = [
    {
      figure: `${(data?.stats.studentsEnrolled ?? 1240).toLocaleString()}`,
      title: 'Enrolled Scholars',
      subtitle: 'Pre-School through O-Level & Matric',
      image: CAMPUS_MEDIA.heroCourtyard,
    },
    {
      figure: '4',
      title: 'Science & Robotics Labs',
      subtitle: 'Physics, Chemistry, Biology & Fabrication',
      image: CAMPUS_MEDIA.scienceLab,
    },
    {
      figure: '24K',
      title: 'Archival Library Volumes',
      subtitle: 'Clerestory Reading Hall & Study Alcoves',
      image: CAMPUS_MEDIA.libraryHall,
    },
    {
      figure: '2',
      title: 'Sports Fields & Track',
      subtitle: '400m Synthetic Track and Pavilion',
      image: CAMPUS_MEDIA.sportsComplex,
    },
    {
      figure: `${data?.stats.facultyScholars ?? 94}`,
      title: 'Faculty Mentors',
      subtitle: 'Subject Specialists & Academic Advisors',
      image: CAMPUS_MEDIA.principalPortrait,
    },
    {
      figure: `${data?.stats.boardDistinctionRate ?? '98.6%'}`,
      title: 'Board Distinction Rate',
      subtitle: 'Cambridge O-Level & Matric Honours',
      image: CAMPUS_MEDIA.artsStudio,
    },
  ];

  // Build the 5 Campus Highlights cards cleanly from live posts + fallback highlights
  const posts = data?.latestPosts ?? [];
  const featuredHighlight = posts[0]
    ? {
        title: posts[0].title,
        excerpt: posts[0].excerpt,
        image: posts[0].coverImage,
        to: `/blog/${posts[0].slug}`,
      }
    : {
        title: 'Heritage Reunited: Academic Distinction & Founders’ Assembly',
        excerpt:
          'Cornerstone School commemorated its founding legacy with a morning quadrangle assembly celebrating board toppers, Olympiad laureates, and faculty mentors.',
        image: CAMPUS_MEDIA.heroCourtyard,
        to: '/blog',
      };

  const sideHighlights = [
    posts[1]
      ? {
          title: posts[1].title,
          image: posts[1].coverImage,
          to: `/blog/${posts[1].slug}`,
        }
      : {
          title: 'Events and Activities — This Week at a Glance',
          image: CAMPUS_MEDIA.artsStudio,
          to: '/blog',
        },
    posts[2]
      ? {
          title: posts[2].title,
          image: posts[2].coverImage,
          to: `/blog/${posts[2].slug}`,
        }
      : {
          title: 'Young Scholars, Outstanding Olympiad Achievements',
          image: CAMPUS_MEDIA.scienceLab,
          to: '/achievements',
        },
    posts[3]
      ? {
          title: posts[3].title,
          image: posts[3].coverImage,
          to: `/blog/${posts[3].slug}`,
        }
      : {
          title: 'Cornerstone Students Excel at National Robotics Challenge',
          image: CAMPUS_MEDIA.libraryHall,
          to: '/achievements',
        },
    {
      title: 'Inter-House Athletics & Annual Sports Championship',
      image: CAMPUS_MEDIA.sportsComplex,
      to: '/services',
    },
  ];

  const currentSlide = HERO_SLIDES[heroIdx];
  const currentDiscover = discoverSlides[discoverIdx % discoverSlides.length];
  const announcements = data?.announcements ?? [];
  const currentNotice = announcements[tickerIdx % Math.max(1, announcements.length)];

  // Compute the 3 adjacent panels for the Campus Life kinetic gallery strip
  const leftCampusSlide =
    CAMPUS_LIFE_SLIDES[(campusIdx - 1 + CAMPUS_LIFE_SLIDES.length) % CAMPUS_LIFE_SLIDES.length];
  const mainCampusSlide = CAMPUS_LIFE_SLIDES[campusIdx % CAMPUS_LIFE_SLIDES.length];
  const rightCampusSlide = CAMPUS_LIFE_SLIDES[(campusIdx + 1) % CAMPUS_LIFE_SLIDES.length];

  // Compute 5 visible sports tiles for the overlapping carousel
  const visibleSports = Array.from({ length: 5 }, (_, idx) => {
    return SPORTS_SHOWCASE[(sportsOffset + idx) % SPORTS_SHOWCASE.length];
  });

  return (
    <PublicLayout>
      {/* 1. BIG FULL-BLEED ARCHITECTURAL HERO BANNER */}
      <section className="relative w-full min-h-[78vh] lg:min-h-[86vh] bg-[#001840] flex items-end overflow-hidden">
        <img
          key={currentSlide.image}
          src={currentSlide.image}
          alt={currentSlide.caption}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500"
        />

        {/* Measured Royal-Navy Contrast Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#001840]/92 via-[#002157]/45 to-[#001840]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#001840]/82 via-[#002157]/32 to-transparent"
        />

        <div className="relative z-10 max-w-7xl w-full mx-auto px-6 pt-28 pb-16 lg:pb-22">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
            <div className="max-w-2xl space-y-5">
              <div className="flex items-center gap-3">
                <span className="h-[2px] w-10 bg-[#F4B41A]" aria-hidden="true" />
                <p className="text-xs sm:text-sm font-mono text-[#F6C445] tracking-wider uppercase">
                  {currentSlide.eyebrow}
                </p>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.65rem] font-light leading-[1.08] tracking-tight text-white">
                {currentSlide.headline}
              </h1>

              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl font-normal">
                {currentSlide.subtext}
              </p>

              {/* Signature Boxed-Arrow Dual CTAs */}
              <div className="flex flex-wrap items-center gap-4 pt-3">
                <Link
                  to="/admissions"
                  className="inline-flex items-center gap-4 pl-5 pr-2 py-2 rounded-md bg-white text-[#002157] hover:bg-slate-100 text-xs font-bold uppercase tracking-wider transition-colors shadow-lg whitespace-nowrap"
                >
                  <span>Admissions Open 2027–28</span>
                  <span className="w-8 h-8 rounded bg-[#002157] text-white flex items-center justify-center">
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </Link>

                <Link
                  to="/login"
                  className="inline-flex items-center gap-4 pl-5 pr-2 py-2 rounded-md bg-[#002157]/85 border border-white/30 text-white hover:bg-[#002157] text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap"
                >
                  <span>Portal Login</span>
                  <span className="w-8 h-8 rounded bg-[#F4B41A] text-[#002157] flex items-center justify-center">
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </Link>
              </div>
            </div>

            {/* Banner Slide Controls */}
            <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
              <p className="text-xs font-mono text-slate-300">{currentSlide.caption}</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setHeroIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                  }
                  aria-label="Previous campus banner"
                  className="w-10 h-10 rounded border border-white/30 bg-[#001840]/50 text-white hover:border-[#F4B41A] hover:text-[#F4B41A] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-2 px-2">
                  {HERO_SLIDES.map((s, idx) => (
                    <button
                      key={s.caption}
                      type="button"
                      onClick={() => setHeroIdx(idx)}
                      aria-label={`View banner ${idx + 1}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === heroIdx
                          ? 'w-7 bg-[#F4B41A]'
                          : 'w-2 bg-white/45 hover:bg-white/80'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
                  aria-label="Next campus banner"
                  className="w-10 h-10 rounded border border-white/30 bg-[#001840]/50 text-white hover:border-[#F4B41A] hover:text-[#F4B41A] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Formal Circulars & Notices Ticker Bar */}
      <div className="bg-[#001B47] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono font-semibold text-[#F4B41A] uppercase tracking-wider shrink-0">
              {currentNotice ? currentNotice.category : 'Notice'}
            </span>
            <span aria-hidden="true" className="text-white/30">
              |
            </span>
            <p className="text-slate-100 truncate">
              {currentNotice ? (
                <>
                  <strong className="font-semibold text-white">{currentNotice.title}:</strong>{' '}
                  {currentNotice.body}
                </>
              ) : (
                'Admissions Open for Academic Session 2027–2028 — Pre-School through O-Level & Matric.'
              )}
            </p>
          </div>
          <div className="flex items-center gap-5 shrink-0">
            {announcements.length > 1 && (
              <button
                type="button"
                onClick={() => setTickerIdx((i) => (i + 1) % announcements.length)}
                className="text-xs font-mono text-[#F4B41A] hover:underline cursor-pointer whitespace-nowrap"
              >
                Next ({(tickerIdx % announcements.length) + 1}/{announcements.length})
              </button>
            )}
            <Link
              to="/admissions?tab=track"
              className="text-xs font-semibold text-white hover:text-[#F4B41A] whitespace-nowrap"
            >
              Track Application →
            </Link>
          </div>
        </div>
      </div>

      {/* 2. CAMPUS HIGHLIGHTS — Exact 3-Column Bento Grid with Subtle Crest Watermark */}
      <section className="relative bg-white py-20 lg:py-24 overflow-hidden">
        {/* Faint Centered Collegiate Crest Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.045]"
        >
          <CornerstoneCrest className="w-[460px] h-[520px] grayscale" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#64748B]">
                HEAR STORIES FROM CORNERSTONE
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-light text-[#002157] tracking-tight">
                Campus Highlights
              </h2>
            </div>

            <Link
              to="/blog"
              className="inline-flex items-center gap-4 pl-5 pr-2 py-2 rounded-md bg-[#002157] hover:bg-[#0B2D6B] text-white text-xs font-bold uppercase tracking-wider transition-colors self-start sm:self-auto whitespace-nowrap"
            >
              <span>Visit News Section</span>
              <span className="w-8 h-8 rounded bg-white text-[#002157] flex items-center justify-center">
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </Link>
          </div>

          {/* 3-Column Asymmetric Bento Grid (3 cols | 6 cols | 3 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Stack (2 Cards) */}
            <div className="lg:col-span-3 flex flex-col gap-6 justify-between">
              {sideHighlights.slice(0, 2).map((item) => (
                <Link key={item.title} to={item.to} className="group block space-y-3">
                  <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-[#EEF2F7]">
                    <EditorialImage
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                    <span className="absolute bottom-0 right-0 bg-white pt-2 pl-2 rounded-tl-2xl">
                      <span className="w-9 h-9 rounded-full border border-[#DCE3EC] bg-white text-[#002157] group-hover:bg-[#002157] group-hover:text-white flex items-center justify-center transition-colors">
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#002157] leading-snug group-hover:text-[#0B2D6B] transition-colors">
                    {item.title}
                  </h3>
                </Link>
              ))}
            </div>

            {/* Center Hero Story Card */}
            <Link
              to={featuredHighlight.to}
              className="lg:col-span-6 group flex flex-col gap-4"
            >
              <div className="relative flex-1 min-h-[280px] sm:min-h-[340px] rounded-2xl overflow-hidden bg-[#EEF2F7]">
                <EditorialImage
                  src={featuredHighlight.image}
                  alt={featuredHighlight.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>

              <div className="relative rounded-2xl bg-white border border-[#E2E8F0] p-6 pr-16 shadow-xs group-hover:border-[#002157]/30 transition-colors">
                <h3 className="text-lg sm:text-xl font-bold text-[#002157] leading-snug">
                  {featuredHighlight.title}
                </h3>
                <p className="text-sm text-[#64748B] leading-relaxed mt-2 line-clamp-2">
                  {featuredHighlight.excerpt}
                </p>
                <span className="absolute bottom-4 right-4 w-9 h-9 rounded-full border border-[#DCE3EC] bg-white text-[#002157] group-hover:bg-[#002157] group-hover:text-white flex items-center justify-center transition-colors">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
            </Link>

            {/* Right Stack (2 Cards) */}
            <div className="lg:col-span-3 flex flex-col gap-6 justify-between">
              {sideHighlights.slice(2, 4).map((item) => (
                <Link key={item.title} to={item.to} className="group block space-y-3">
                  <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-[#EEF2F7]">
                    <EditorialImage
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                    <span className="absolute bottom-0 right-0 bg-white pt-2 pl-2 rounded-tl-2xl">
                      <span className="w-9 h-9 rounded-full border border-[#DCE3EC] bg-white text-[#002157] group-hover:bg-[#002157] group-hover:text-white flex items-center justify-center transition-colors">
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#002157] leading-snug group-hover:text-[#0B2D6B] transition-colors">
                    {item.title}
                  </h3>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. DISCOVER US — Full-Width Split 40/60 Royal-Blue Counter + Full-Bleed Campus Photo */}
      <section className="w-full grid grid-cols-1 lg:grid-cols-12 min-h-[460px] lg:min-h-[520px] bg-[#002566]">
        {/* Left 40% (5 cols): Deep Royal Blue Numbered Counter Panel */}
        <div className="lg:col-span-5 relative overflow-hidden bg-[#002566] text-white flex flex-col items-center justify-center text-center px-8 py-16">
          <img
            src={currentDiscover.image}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-15 blur-sm scale-110"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[#002566]/82"
          />

          <div className="relative z-10 max-w-sm mx-auto flex flex-col items-center">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#F4B41A]">
              DISCOVER US
            </p>

            <p
              key={currentDiscover.figure}
              className="font-display font-light text-7xl sm:text-8xl lg:text-[126px] leading-none text-white tabular-nums my-6"
            >
              {currentDiscover.figure}
            </p>

            <h3 className="font-display text-2xl sm:text-3xl font-normal text-white tracking-tight">
              {currentDiscover.title}
            </h3>
            <p className="text-sm text-slate-200 mt-2">{currentDiscover.subtitle}</p>

            {/* Signature Bottom Pagination Dots with Gold Ring on Active */}
            <div className="flex items-center justify-center gap-3 mt-10" role="tablist" aria-label="Discover Cornerstone metrics">
              {discoverSlides.map((slide, idx) => {
                const active = idx === discoverIdx;
                return (
                  <button
                    key={slide.title}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`${slide.figure} ${slide.title}`}
                    onClick={() => setDiscoverIdx(idx)}
                    className={`rounded-full transition-all cursor-pointer ${
                      active
                        ? 'w-3 h-3 bg-transparent ring-2 ring-[#F4B41A]'
                        : 'w-2 h-2 bg-white/80 hover:bg-white'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 60% (7 cols): Full-Bleed Campus Photography */}
        <div className="lg:col-span-7 relative min-h-[320px] lg:min-h-full overflow-hidden bg-[#001840]">
          <img
            key={currentDiscover.image}
            src={currentDiscover.image}
            alt={currentDiscover.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center transition-opacity duration-500"
          />
        </div>
      </section>

      {/* 4. CAMPUS LIFE & ACADEMICS — 2-Column Editorial Split + 3-Panel Kinetic Photo Strip */}
      <section className="bg-white py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-5 space-y-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#64748B]">
              ACADEMIC &amp; CAMPUS LIFE
            </p>

            <h2 className="font-display font-light text-4xl sm:text-[2.85rem] leading-[1.12] text-[#002157] tracking-tight">
              Holistic learning adds value to the quality of education
            </h2>

            {/* Signature Short Gold Horizontal Accent Rule */}
            <div className="w-14 h-[2.5px] bg-[#F4B41A]" aria-hidden="true" />

            <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed">
              Across our four progressive academic divisions — Early Years, Junior School,
              Preparatory School, and Senior School (Cambridge O-Level &amp; Matric) — every scholar
              experiences dedicated mentorship, hands-on science laboratories, quiet reading hours
              in our 24,000-volume library, and inter-house fellowship.
            </p>

            <div className="pt-2">
              <Link
                to="/classes"
                className="inline-flex items-center gap-4 pl-5 pr-2 py-2 rounded-md bg-[#002157] hover:bg-[#0B2D6B] text-white text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                <span>Explore Our Schools</span>
                <span className="w-8 h-8 rounded bg-white text-[#002157] flex items-center justify-center">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </Link>
            </div>
          </div>

          {/* Right 3-Panel Asymmetric Horizontal Photo Strip + Bottom-Right Sleek Arrows */}
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-12 gap-3 h-[320px] sm:h-[420px]">
              {/* Left Narrow Slice */}
              <div className="col-span-2 h-full overflow-hidden bg-[#EEF2F7]">
                <img
                  src={leftCampusSlide.image}
                  alt={leftCampusSlide.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>

              {/* Center Wide Focal Panel */}
              <div className="col-span-7 h-full overflow-hidden bg-[#EEF2F7]">
                <img
                  src={mainCampusSlide.image}
                  alt={mainCampusSlide.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>

              {/* Right Peek Slice */}
              <div className="col-span-3 h-full overflow-hidden bg-[#EEF2F7]">
                <img
                  src={rightCampusSlide.image}
                  alt={rightCampusSlide.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>

            {/* Bottom-Right Thin Long Directional Arrows */}
            <div className="flex items-center justify-end gap-5">
              <button
                type="button"
                onClick={() =>
                  setCampusIdx(
                    (prev) => (prev - 1 + CAMPUS_LIFE_SLIDES.length) % CAMPUS_LIFE_SLIDES.length,
                  )
                }
                aria-label="Previous campus life photograph"
                className="inline-flex items-center gap-1 text-[#002157] hover:text-[#CE1126] transition-colors cursor-pointer p-1"
              >
                <ArrowLeft className="w-7 h-5 stroke-[1.5]" />
              </button>
              <button
                type="button"
                onClick={() => setCampusIdx((prev) => (prev + 1) % CAMPUS_LIFE_SLIDES.length)}
                aria-label="Next campus life photograph"
                className="inline-flex items-center gap-1 text-[#002157] hover:text-[#CE1126] transition-colors cursor-pointer p-1"
              >
                <ArrowRight className="w-7 h-5 stroke-[1.5]" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SPORTS AT CORNERSTONE — Full-Width Dark Navy Atmospheric Banner + Overlapping 5-Card Gold-Arrow Strip */}
      <section className="bg-white pb-24">
        <div className="relative bg-[#081F44] pt-20 pb-36 sm:pb-44 overflow-hidden">
          {/* Atmospheric Sports Background Photography */}
          <img
            src={CAMPUS_MEDIA.sportsComplex}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#081F44]/92 via-[#081F44]/72 to-[#081F44]/95"
          />

          <div className="relative z-10 max-w-3xl mx-auto px-6 text-center space-y-5">
            <h2 className="font-display font-light text-4xl sm:text-5xl text-white tracking-tight">
              Sports at Cornerstone
            </h2>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl mx-auto">
              We build learning communities that shape character and inspire students. We educate
              young minds through rigorous academics and holistic athletic development — nurturing
              leaders who serve society and redefine excellence.
            </p>
            <div className="pt-3">
              <Link
                to="/services"
                className="inline-flex items-center gap-4 pl-5 pr-2 py-2 rounded-md bg-white hover:bg-slate-100 text-[#002157] text-xs font-bold uppercase tracking-wider transition-colors shadow-lg whitespace-nowrap"
              >
                <span>Know More</span>
                <span className="w-8 h-8 rounded bg-[#002157] text-white flex items-center justify-center">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </Link>
            </div>
          </div>
        </div>

        {/* Overlapping 5-Card Square Photo Carousel Flanked by Golden Chevron Bars */}
        <div className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 -mt-28 sm:-mt-32">
          <div className="flex items-stretch shadow-xl bg-white">
            {/* Left Gold Arrow Strip */}
            <button
              type="button"
              onClick={() =>
                setSportsOffset(
                  (prev) => (prev - 1 + SPORTS_SHOWCASE.length) % SPORTS_SHOWCASE.length,
                )
              }
              aria-label="Previous sport"
              className="w-8 sm:w-10 shrink-0 bg-[#F4B41A] hover:bg-[#E0A10E] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
            </button>

            {/* 5 Adjacent Photographic Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-[2px] bg-white flex-1">
              {visibleSports.map((sport, index) => (
                <Link
                  key={`${sport.title}-${index}`}
                  to={sport.to}
                  className={`group relative aspect-square overflow-hidden bg-[#001840] ${
                    index >= 2 ? 'hidden sm:block' : ''
                  } ${index >= 3 ? 'sm:hidden lg:block' : ''}`}
                >
                  <img
                    src={sport.image}
                    alt={sport.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[#081F44]/45 group-hover:bg-[#081F44]/30 transition-colors"
                  />
                  <div className="absolute inset-0 flex items-center justify-center px-3 text-center">
                    <span className="font-display text-base sm:text-lg font-semibold text-white tracking-wide drop-shadow-sm">
                      {sport.title}
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Right Gold Arrow Strip */}
            <button
              type="button"
              onClick={() => setSportsOffset((prev) => (prev + 1) % SPORTS_SHOWCASE.length)}
              aria-label="Next sport"
              className="w-8 sm:w-10 shrink-0 bg-[#F4B41A] hover:bg-[#E0A10E] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </section>

      {/* 6. ADMISSIONS & CAMPUS CONTACT STRIP */}
      <section className="bg-[#F6F8FB] border-t border-[#DCE3EC] py-16">
        <div className="max-w-7xl mx-auto px-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8A6710]">
              ADMISSIONS OFFICE · SESSION 2027–2028
            </p>
            <h2 className="font-display font-light text-2xl sm:text-3xl text-[#002157]">
              Begin an Online Application or Schedule a Guided Campus Tour
            </h2>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs text-[#475569] font-mono">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#002157]" aria-hidden="true" />
                +1 (555) 210-4000
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#002157]" aria-hidden="true" />
                admissions@cornerstoneschool.edu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#002157]" aria-hidden="true" />
                420 Heritage Quadrangle
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/admissions"
              className="inline-flex items-center gap-4 pl-5 pr-2 py-2 rounded-md bg-[#002157] hover:bg-[#0B2D6B] text-white text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap"
            >
              <span>Apply Online</span>
              <span className="w-8 h-8 rounded bg-white text-[#002157] flex items-center justify-center">
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </Link>
            <Link
              to="/location"
              className="px-5 py-3 text-xs font-bold uppercase tracking-wider rounded-md border border-[#002157] text-[#002157] hover:bg-[#002157] hover:text-white transition-colors whitespace-nowrap"
            >
              Contact &amp; Map
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
