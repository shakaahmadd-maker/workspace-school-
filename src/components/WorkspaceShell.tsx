import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  DollarSign,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  Globe,
  GraduationCap,
  IdCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Shield,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.tsx';
import type { PermissionModule, UserPublic } from '../shared/types.ts';
import { hasModuleAccess } from './admin/AdminPrimitives.tsx';
import { CornerstoneCrest } from './CornerstoneCrest.tsx';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  requiredModule?: PermissionModule;
  superAdminOnly?: boolean;
}

function getNavForUser(user: UserPublic, pathname: string): NavItem[] {
  const showTeacherNav =
    user.role === 'TEACHER' || (user.role === 'SUPER_ADMIN' && pathname.startsWith('/teacher'));
  const showStudentNav =
    user.role === 'STUDENT' || (user.role === 'SUPER_ADMIN' && pathname.startsWith('/student'));

  if (showTeacherNav) {
    return [
      { label: 'Faculty Overview', to: '/teacher', icon: LayoutDashboard },
      { label: 'Classes & Rosters', to: '/teacher/classes', icon: Users },
      { label: 'Daily Roll Call', to: '/teacher/attendance', icon: UserCheck },
      { label: 'Excel Grade Ledger', to: '/teacher/ledger', icon: FileSpreadsheet },
      { label: 'Bulk PDF Results', to: '/admin/results', icon: Award },
      { label: 'Visual & AI Tests', to: '/teacher/tests', icon: Sparkles },
      { label: 'Resources & Homework', to: '/teacher/resources', icon: FolderOpen },
    ];
  }
  if (showStudentNav) {
    return [
      { label: 'Scholar Overview', to: '/student', icon: LayoutDashboard },
      { label: 'Classes & Notes', to: '/student/classes', icon: BookOpen },
      { label: 'Online Tests', to: '/student/tests', icon: ClipboardCheck },
      { label: 'Homework', to: '/student/assignments', icon: ClipboardList },
      { label: 'Progress & Report Card', to: '/student/ledger', icon: Award },
      { label: 'Attendance Calendar', to: '/student/attendance', icon: Calendar },
      { label: 'Fees & Online Pay', to: '/student/fees', icon: CreditCard },
      { label: 'Digital ID Card', to: '/student/id-card', icon: IdCard },
    ];
  }

  const adminNav: NavItem[] = [
    { label: 'Overview', to: '/admin', icon: LayoutDashboard },
    { label: 'Users & RBAC', to: '/admin/users', icon: Users, requiredModule: 'USERS' },
    { label: 'Academics & Promotion', to: '/admin/academics', icon: GraduationCap, requiredModule: 'ACADEMICS' },
    { label: 'Master Bulk PDF Results', to: '/admin/results', icon: FileSpreadsheet },
    { label: 'Sections & House Points', to: '/admin/points', icon: Award },
    { label: 'Admissions & CRM', to: '/admin/admissions', icon: ClipboardCheck, requiredModule: 'ADMISSIONS' },
    { label: 'Timetable Builder', to: '/admin/timetable', icon: CalendarClock, requiredModule: 'TIMETABLE' },
    { label: 'Attendance & Leaves', to: '/admin/attendance', icon: UserCheck, requiredModule: 'ATTENDANCE' },
    { label: 'Fees & Finance', to: '/admin/fees', icon: DollarSign, requiredModule: 'FEES' },
    { label: 'Event Gallery & CMS', to: '/admin/cms', icon: Globe, requiredModule: 'CMS' },
    { label: 'Audit Logs', to: '/admin/audit-logs', icon: Shield, superAdminOnly: true },
  ];

  return adminNav.filter((item) => {
    if (item.superAdminOnly) return user.role === 'SUPER_ADMIN';
    if (item.requiredModule) return hasModuleAccess(user, item.requiredModule, 'read');
    return true;
  });
}

interface SearchHit {
  type: string;
  title: string;
  subtitle: string;
  href: string;
}

interface WorkspaceShellProps {
  sectionTitle: string;
  breadcrumb: string;
  children: React.ReactNode;
}

export function WorkspaceShell({ sectionTitle, breadcrumb, children }: WorkspaceShellProps) {
  const { user, logout, apiFetch } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const navItems = user ? getNavForUser(user, location.pathname) : [];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((open) => !open);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    } else {
      setSearchQuery('');
      setSearchResults([]);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await apiFetch(`/api/workspace/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = (await res.json()) as { results: SearchHit[] };
          setSearchResults(data.results || []);
        }
      } finally {
        setSearching(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen, apiFetch]);

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const isNavItemActive = (to: string) => {
    if (to.includes('#')) {
      return location.pathname + location.hash === to;
    }
    if (to === '/admin' || to === '/teacher' || to === '/student') {
      return location.pathname === to && !location.hash;
    }
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-[#0F172A] flex">
      {/* Deep Collegiate Navy Sticky Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-[#002157] text-white sticky top-0 h-screen border-r border-[#001840]">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-white/10">
          <CornerstoneCrest className="w-6 h-7 shrink-0" />
          <Link to="/" className="font-serif text-base font-semibold text-white whitespace-nowrap">
            Cornerstone School
          </Link>
        </div>

        <div className="p-4 flex-1 overflow-y-auto space-y-5">
          <div className="px-3 py-2.5 rounded bg-[#0B2D6B] border border-white/10">
            <p className="text-[11px] font-mono text-[#F4B41A]">
              {user?.role.replace('_', ' ')} Workspace
            </p>
            <p className="text-xs text-slate-200 font-medium mt-0.5">Session 2026–2027</p>
          </div>

          <nav className="space-y-1" aria-label="Workspace navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(item.to);
              return (
                <a
                  key={item.to}
                  href={item.to}
                  onClick={(e) => {
                    if (!item.to.includes('#')) {
                      e.preventDefault();
                      navigate(item.to);
                    }
                  }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#F4B41A] text-[#002157] font-semibold'
                      : 'text-slate-200 hover:bg-[#0B2D6B] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </a>
              );
            })}
          </nav>

          {user?.role === 'SUPER_ADMIN' && (
            <div className="pt-3 border-t border-white/10 space-y-1">
              <p className="px-3 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Workspace Switcher
              </p>
              <Link
                to="/admin"
                className="flex items-center gap-3 px-3 py-2 rounded text-xs font-medium text-slate-300 hover:bg-[#0B2D6B] hover:text-white"
              >
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span>Admin Workspace</span>
              </Link>
              <Link
                to="/teacher"
                className="flex items-center gap-3 px-3 py-2 rounded text-xs font-medium text-slate-300 hover:bg-[#0B2D6B] hover:text-white"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>Teacher Workspace</span>
              </Link>
              <Link
                to="/student"
                className="flex items-center gap-3 px-3 py-2 rounded text-xs font-medium text-slate-300 hover:bg-[#0B2D6B] hover:text-white"
              >
                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                <span>Student Workspace</span>
              </Link>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/10">
          <Link
            to="/"
            className="flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-300 hover:text-white rounded hover:bg-[#0B2D6B]"
          >
            <span>Public School Website</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#002157]/60 flex"
          onClick={() => setSidebarOpen(false)}
        >
          <div
            className="w-64 bg-[#002157] text-white h-full p-4 flex flex-col justify-between overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="font-serif text-base font-semibold">Cornerstone School</span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close sidebar"
                  className="p-1.5 rounded hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(item.to);
                  return (
                    <a
                      key={item.to}
                      href={item.to}
                      onClick={(e) => {
                        setSidebarOpen(false);
                        if (!item.to.includes('#')) {
                          e.preventDefault();
                          navigate(item.to);
                        }
                      }}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium ${
                        active
                          ? 'bg-[#F4B41A] text-[#002157] font-semibold'
                          : 'text-slate-200 hover:bg-[#0B2D6B] hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </a>
                  );
                })}
              </nav>
            </div>
            <Link
              to="/"
              className="flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-300 border-t border-white/10 pt-3"
            >
              <span>Public Website</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b border-[#DCE3EC] bg-white/95 backdrop-blur px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar navigation"
              className="lg:hidden p-2 rounded border border-[#DCE3EC] text-[#002157]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-[#64748B] truncate">{breadcrumb}</p>
              <h1 className="font-serif text-lg font-semibold text-[#002157] truncate leading-tight">
                {sectionTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2.5 px-3 py-1.5 text-xs text-[#475569] bg-[#F6F8FB] border border-[#DCE3EC] rounded hover:border-[#002157] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Quick search</span>
              <kbd className="hidden sm:inline font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#DCE3EC] text-[#475569]">
                Ctrl K
              </kbd>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setUserMenuOpen(false);
                }}
                aria-label="Open notifications"
                className="w-9 h-9 rounded border border-[#DCE3EC] bg-white hover:bg-[#F6F8FB] flex items-center justify-center text-[#002157] cursor-pointer"
              >
                <Bell className="w-4 h-4" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#DCE3EC] border-t-2 border-t-[#F4B41A] rounded-md shadow-lg p-4 space-y-3 z-50">
                  <div className="flex items-center justify-between border-b border-[#EEF2F7] pb-2">
                    <span className="text-xs font-semibold text-[#002157]">Campus Notices</span>
                    <span className="text-[11px] font-mono text-[#8A6710]">2026–27</span>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div className="pb-2.5 border-b border-[#EEF2F7]">
                      <p className="font-semibold text-[#002157]">Admissions Open (2027–2028)</p>
                      <p className="text-[#475569] mt-0.5">
                        Online portal accepting early-decision applications.
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#002157]">Attendance &amp; Fee Alerts</p>
                      <p className="text-[#475569] mt-0.5">
                        Review pending leave requests and December overdue fee notices in Admin.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded border border-[#DCE3EC] bg-white hover:bg-[#F6F8FB] text-left cursor-pointer"
              >
                <span className="w-6 h-6 rounded-full bg-[#002157] text-[#F4B41A] text-xs font-semibold flex items-center justify-center shrink-0">
                  {user?.fullName.slice(0, 1) || 'U'}
                </span>
                <span className="hidden md:block text-xs font-semibold text-[#002157] max-w-[120px] truncate">
                  {user?.fullName}
                </span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-[#DCE3EC] border-t-2 border-t-[#F4B41A] rounded-md shadow-lg p-2 z-50">
                  <div className="px-3 py-2 border-b border-[#EEF2F7]">
                    <p className="text-xs font-semibold text-[#002157]">{user?.fullName}</p>
                    <p className="text-[11px] text-[#475569] truncate">{user?.email}</p>
                    <p className="text-[10px] font-mono text-[#8A6710] mt-1">
                      {user?.role.replace('_', ' ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full mt-1 flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2] rounded cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Global Ctrl+K Quick Search Modal */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick workspace search"
          className="fixed inset-0 z-50 bg-[#002157]/65 flex items-start justify-center pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="max-w-xl w-full bg-white border border-[#DCE3EC] border-t-4 border-t-[#F4B41A] rounded-md shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#DCE3EC]">
              <Search className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search students, admission IDs, articles, or assessments..."
                className="flex-1 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-xs font-mono text-[#64748B] px-1.5 py-0.5 rounded border border-[#DCE3EC] cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {!searchQuery.trim() ? (
                <p className="px-3 py-6 text-center text-xs text-[#64748B]">
                  Type a student name (e.g. “Amina”), reference ID (“CS-2026”), or subject (“PHY-10”).
                </p>
              ) : searching ? (
                <p className="px-3 py-6 text-center text-xs font-mono text-[#64748B]">
                  Searching directory...
                </p>
              ) : searchResults.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-[#64748B]">
                  No records matched “{searchQuery}”.
                </p>
              ) : (
                <ul className="divide-y divide-[#EEF2F7]">
                  {searchResults.map((hit, idx) => (
                    <li key={`${hit.href}-${idx}`}>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(hit.href);
                        }}
                        className="w-full text-left px-3.5 py-3 hover:bg-[#F6F8FB] rounded flex items-center justify-between gap-4 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#002157] truncate">{hit.title}</p>
                          <p className="text-xs text-[#475569] truncate">{hit.subtitle}</p>
                        </div>
                        <span className="font-mono text-[11px] text-[#8A6710] shrink-0">
                          {hit.type}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
