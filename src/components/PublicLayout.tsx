import { Menu, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { roleHomePath, useAuth } from '../lib/auth.tsx';
import { CornerstoneCrest } from './CornerstoneCrest.tsx';

interface PublicLayoutProps {
  children: React.ReactNode;
}

const ABOUT_MENU_POINTS = [
  { to: '/about', label: 'About Cornerstone' },
  { to: '/about#principal', label: 'Principal’s Office' },
  { to: '/classes', label: 'Academics & Classes' },
  { to: '/services', label: 'Campus Facilities & Sports' },
  { to: '/achievements', label: 'Hall of Fame & Honors' },
];

const DIRECTORY_MENU_POINTS = [
  { to: '/', label: 'HOME' },
  { to: '/classes', label: 'OUR SCHOOLS' },
  { to: '/services', label: 'SPORTS & FACILITIES' },
  { to: '/achievements', label: 'ACHIEVEMENTS' },
  { to: '/gallery', label: 'GALLERY' },
  { to: '/blog', label: 'NEWS & EVENTS' },
  { to: '/admissions', label: 'ADMISSIONS' },
  { to: '/location', label: 'CONTACT & LOCATION' },
];

export function PublicLayout({ children }: PublicLayoutProps) {
  const { user } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const portalHref = user ? roleHomePath(user.role) : '/login';

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      {/* Stately Collegiate Navy 3-Zone Top Bar with Signature Crimson MENU Trigger */}
      <header className="sticky top-0 z-40 h-16 bg-[#002157]/96 backdrop-blur-md border-b-2 border-[#F4B41A] text-white">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3 sm:gap-6">
          {/* Zone 1: Heraldic Crest + Single-Line Brand Wordmark */}
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-serif text-sm sm:text-xl font-semibold tracking-tight text-white hover:text-[#F4B41A] transition-colors whitespace-nowrap shrink-0"
          >
            <CornerstoneCrest className="w-5 h-6 sm:w-7 sm:h-8 shrink-0" />
            <span className="truncate max-w-[130px] sm:max-w-none">Cornerstone School</span>
          </Link>

          {/* Zone 2: Concise Direct Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-200"
          >
            {[
              { to: '/about', label: 'About Us' },
              { to: '/classes', label: 'Our Schools' },
              { to: '/services', label: 'Sports & Facilities' },
              { to: '/gallery', label: 'Event Gallery' },
              { to: '/blog', label: 'News & Events' },
              { to: '/admissions', label: 'Admissions' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  isActive(item.to)
                    ? 'text-white border-[#F4B41A]'
                    : 'border-transparent hover:text-white hover:border-[#F4B41A]/60'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Zone 3: Portal Access + Signature Aitchison Crimson MENU Button */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to={portalHref}
              className="inline-flex items-center justify-center px-2.5 sm:px-4 py-1.5 sm:py-2 text-[10px] sm:text-xs font-semibold uppercase tracking-wider rounded-sm bg-[#F4B41A] text-[#002157] hover:bg-[#F6C445] transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Portal' : 'Login'}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-controls="cornerstone-megamenu"
              className="inline-flex items-center gap-1.5 sm:gap-2.5 px-2.5 sm:px-4 py-1.5 sm:py-2.5 bg-[#CE1126] hover:bg-[#B00E20] text-white text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>MENU</span>
              <Menu className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Structured White Mega-Menu Overlay (Aitchison Style — Essential Points Only) */}
      {menuOpen && (
        <div
          id="cornerstone-megamenu"
          role="dialog"
          aria-modal="true"
          aria-label="Cornerstone School Site Directory"
          className="fixed inset-0 z-50 bg-white text-[#1E293B] overflow-y-auto"
        >
          {/* Top Bar Inside Overlay */}
          <div className="max-w-7xl mx-auto px-6 pt-8 pb-6 flex items-center justify-between gap-4 border-b border-[#E5E9F0]">
            <div className="w-24 hidden sm:block" aria-hidden="true" />
            <div className="flex items-center gap-3">
              <CornerstoneCrest className="w-7 h-8 shrink-0" />
              <h2 className="font-display text-xl sm:text-2xl font-normal text-[#1E293B] tracking-tight">
                Welcome to Cornerstone School
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center gap-2.5 px-4 py-2.5 bg-[#CE1126] hover:bg-[#B00E20] text-white text-xs font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer shrink-0"
            >
              <span>MENU</span>
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* 3-Column Essential Directory Grid */}
          <div className="max-w-7xl mx-auto px-6 py-10 lg:py-14 grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-14">
            {/* Left Column: About & Academics Essentials */}
            <div className="md:col-span-3 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#CE1126]">
                ABOUT US
              </h3>
              <ul className="border-t border-[#CBD5E1]">
                {ABOUT_MENU_POINTS.map((item) => (
                  <li key={item.to} className="border-b border-[#CBD5E1]">
                    <Link
                      to={item.to}
                      onClick={() => setMenuOpen(false)}
                      className="block py-2.5 text-sm text-[#1E293B] hover:text-[#002157] hover:pl-1.5 transition-all"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Center Column: Essential Institutional Notices & Direct Action Links */}
            <div className="md:col-span-6 space-y-8">
              <div className="pb-6 border-b border-[#CBD5E1] space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#CE1126]">
                  ADMISSIONS
                </h3>
                <p className="text-sm text-[#334155] leading-relaxed">
                  <Link
                    to="/admissions"
                    onClick={() => setMenuOpen(false)}
                    className="font-bold text-[#002157] hover:underline"
                  >
                    Admission information
                  </Link>{' '}
                  for the 2026–27 &amp; 2027–28 sessions is now open from Pre-School through
                  Cambridge O-Level and Matric.
                </p>
                <p className="text-sm text-[#334155]">
                  Already applied?{' '}
                  <Link
                    to="/admissions?tab=track"
                    onClick={() => setMenuOpen(false)}
                    className="font-bold text-[#002157] hover:underline"
                  >
                    Track Application Status
                  </Link>
                </p>
              </div>

              <div className="pb-6 border-b border-[#CBD5E1] space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#CE1126]">
                  MY CORNERSTONE PORTAL (LMS &amp; ERP)
                </h3>
                <p className="text-sm text-[#334155] leading-relaxed">
                  Students, faculty, and school administrators can sign in to view timetables,
                  attendance, assessments, academic ledgers, and institutional circulars.
                </p>
                <p className="text-sm text-[#334155]">
                  Proceed to{' '}
                  <Link
                    to={portalHref}
                    onClick={() => setMenuOpen(false)}
                    className="font-bold text-[#002157] hover:underline"
                  >
                    {user ? 'Open Your Active Workspace' : 'Cornerstone Portal Login'}
                  </Link>
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#CE1126]">
                  CAMPUS NEWS &amp; INQUIRIES
                </h3>
                <p className="text-sm text-[#334155] leading-relaxed">
                  Stay informed with Principal’s letters, Olympiad results, and campus announcements,
                  or schedule a guided campus tour with our admissions office.
                </p>
                <div className="flex flex-wrap items-center gap-6 pt-1 text-sm">
                  <Link
                    to="/blog"
                    onClick={() => setMenuOpen(false)}
                    className="font-bold text-[#002157] hover:underline"
                  >
                    Visit News Section
                  </Link>
                  <Link
                    to="/location"
                    onClick={() => setMenuOpen(false)}
                    className="font-bold text-[#002157] hover:underline"
                  >
                    Campus Map &amp; Inquiry Desk
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Column: Primary Crimson Directory Links */}
            <div className="md:col-span-3 space-y-6">
              <ul className="border-t border-[#CBD5E1]">
                {DIRECTORY_MENU_POINTS.map((item) => (
                  <li key={item.to} className="border-b border-[#CBD5E1]">
                    <Link
                      to={item.to}
                      onClick={() => setMenuOpen(false)}
                      className="block py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-[#CE1126] hover:text-[#002157] hover:pl-1.5 transition-all"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li className="border-b border-[#CBD5E1]">
                  <Link
                    to={portalHref}
                    onClick={() => setMenuOpen(false)}
                    className="block py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-[#002157] hover:text-[#CE1126] hover:pl-1.5 transition-all"
                  >
                    {user ? 'OPEN WORKSPACE PORTAL' : 'MY CORNERSTONE LOGIN'}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>

      {/* Formal Dark Collegiate Navy Multi-Column Footer */}
      <footer className="bg-[#002157] text-slate-200 border-t-4 border-[#F4B41A]">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-white/15">
            <div className="md:col-span-5 space-y-4">
              <Link to="/" className="inline-flex items-center gap-3 text-white">
                <CornerstoneCrest className="w-9 h-10 shrink-0" />
                <div>
                  <span className="font-serif text-2xl font-semibold tracking-tight block leading-none">
                    Cornerstone School
                  </span>
                  <span className="text-[11px] font-mono text-[#F4B41A] tracking-wider block mt-1">
                    EST. 1988 · INDEPENDENT K–12 ACADEMY
                  </span>
                </div>
              </Link>
              <p className="text-sm text-slate-300 leading-relaxed max-w-md">
                Committed to academic distinction, sporting spirit, and ethical leadership from
                Early Years through Cambridge O-Level and National Matriculation.
              </p>
              <div className="text-xs text-slate-300 space-y-1 pt-2 font-mono">
                <p>420 Heritage Quadrangle, Oakridge Academic District</p>
                <p>Admissions Office: +1 (555) 210-4000 · Mon–Fri 07:45–16:00</p>
                <p>admissions@cornerstoneschool.edu</p>
              </div>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h3 className="text-xs font-mono tracking-wider text-[#F4B41A] uppercase">
                Our Schools
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                <li>
                  <Link to="/classes" className="hover:text-white transition-colors">
                    Pre-School &amp; Primary
                  </Link>
                </li>
                <li>
                  <Link to="/classes" className="hover:text-white transition-colors">
                    Middle School
                  </Link>
                </li>
                <li>
                  <Link to="/classes" className="hover:text-white transition-colors">
                    O-Level &amp; Matric
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-white transition-colors">
                    Principal’s Office
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h3 className="text-xs font-mono tracking-wider text-[#F4B41A] uppercase">
                Campus Life
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                <li>
                  <Link to="/services" className="hover:text-white transition-colors">
                    Sports &amp; Facilities
                  </Link>
                </li>
                <li>
                  <Link to="/achievements" className="hover:text-white transition-colors">
                    Hall of Fame
                  </Link>
                </li>
                <li>
                  <Link to="/gallery" className="hover:text-white transition-colors">
                    Photo Gallery
                  </Link>
                </li>
                <li>
                  <Link to="/blog" className="hover:text-white transition-colors">
                    News &amp; Events
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="text-xs font-mono tracking-wider text-[#F4B41A] uppercase">
                Admissions &amp; Portals
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                <li>
                  <Link to="/admissions" className="hover:text-white transition-colors">
                    Online Admission Portal
                  </Link>
                </li>
                <li>
                  <Link to="/admissions?tab=track" className="hover:text-white transition-colors">
                    Track Application Status
                  </Link>
                </li>
                <li>
                  <Link to={portalHref} className="hover:text-white transition-colors">
                    My Cornerstone Portal
                  </Link>
                </li>
                <li>
                  <Link to="/location" className="hover:text-white transition-colors">
                    Contact &amp; Campus Map
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
            <p>© {new Date().getFullYear()} Cornerstone School. All Rights Reserved.</p>
            <div className="flex items-center gap-4">
              <Link to="/about" className="hover:text-white">
                Accreditation
              </Link>
              <span aria-hidden="true">·</span>
              <Link to="/location" className="hover:text-white">
                Campus Safety
              </Link>
              <span aria-hidden="true">·</span>
              <Link to="/forgot-password" className="hover:text-white">
                Account Recovery
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
