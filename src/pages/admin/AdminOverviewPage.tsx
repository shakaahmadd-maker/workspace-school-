import {
  ArrowRight,
  Award,
  CalendarClock,
  ClipboardCheck,
  DollarSign,
  FileSpreadsheet,
  Globe,
  GraduationCap,
  ImagePlus,
  Shield,
  UserCheck,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AdminLoadingSkeleton,
  hasModuleAccess,
  statusColorClass,
} from '../../components/admin/AdminPrimitives.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth, usePageMeta } from '../../lib/auth.tsx';
import type {
  AcademicSessionItem,
  AdmissionRecord,
  AuditLogRecord,
} from '../../shared/types.ts';

interface OverviewPayload {
  activeSession: AcademicSessionItem;
  kpis: {
    totalStudents: number;
    activeTeachers: number;
    todayAttendancePct: number;
    latestAttendanceDate: string;
    pendingAdmissions: number;
    pendingLeaves: number;
    monthlyCollected: number;
    monthlyOverdue: number;
  };
  attendanceSeries: Array<{ date: string; attendancePct: number; present: number; total: number }>;
  feeSeries: Array<{ month: string; collected: number; overdue: number }>;
  recentAdmissions: AdmissionRecord[];
  recentAuditLogs: AuditLogRecord[];
}

export function AdminOverviewPage() {
  usePageMeta('Admin Overview | Cornerstone School ERP');
  const { user, apiFetch } = useAuth();
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch('/api/admin/overview')
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load administrative dashboard.');
        return (await res.json()) as OverviewPayload;
      })
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Load failed');
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const shortcuts = [
    { label: 'Users & Siblings', to: '/admin/users', icon: Users, mod: 'USERS' as const },
    { label: 'Academics & Promotion', to: '/admin/academics', icon: GraduationCap, mod: 'ACADEMICS' as const },
    { label: 'Master Bulk PDF Results', to: '/admin/results', icon: FileSpreadsheet, mod: 'ALWAYS' as const },
    { label: '20 Sections & Points', to: '/admin/points', icon: Award, mod: 'ALWAYS' as const },
    { label: 'Admissions CRM', to: '/admin/admissions', icon: ClipboardCheck, mod: 'ADMISSIONS' as const },
    { label: 'Timetable Builder', to: '/admin/timetable', icon: CalendarClock, mod: 'TIMETABLE' as const },
    { label: 'Attendance & Leaves', to: '/admin/attendance', icon: UserCheck, mod: 'ATTENDANCE' as const },
    { label: 'Fees & Challans', to: '/admin/fees', icon: DollarSign, mod: 'FEES' as const },
    { label: 'Event Image Upload', to: '/admin/cms?tab=gallery', icon: ImagePlus, mod: 'CMS' as const },
    { label: 'Website CMS', to: '/admin/cms', icon: Globe, mod: 'CMS' as const },
    { label: 'Audit Logs', to: '/admin/audit-logs', icon: Shield, mod: 'AUDIT_LOGS' as const },
  ].filter((s) =>
    s.mod === 'ALWAYS'
      ? true
      : s.mod === 'AUDIT_LOGS'
        ? user?.role === 'SUPER_ADMIN'
        : hasModuleAccess(user, s.mod, 'read'),
  );

  return (
    <WorkspaceShell
      sectionTitle="Administrative Command Overview"
      breadcrumb={`Cornerstone ERP / ${data?.activeSession?.name || '2026–2027'}`}
    >
      {error && (
        <div role="alert" className="mb-6 p-4 rounded-md bg-[#FEF2F2] border border-[#DC2626]/30 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {!data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-8">
          {/* Live KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white border border-[#DCE3EC] rounded-md p-5">
              <p className="text-xs font-mono text-[#64748B] uppercase">Total Students</p>
              <p className="font-serif text-3xl font-semibold text-[#002157] mt-1 tabular-nums">
                {data.kpis.totalStudents}
              </p>
              <p className="text-xs text-[#475569] mt-1">Active scholars enrolled</p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-5">
              <p className="text-xs font-mono text-[#64748B] uppercase">Active Teachers</p>
              <p className="font-serif text-3xl font-semibold text-[#002157] mt-1 tabular-nums">
                {data.kpis.activeTeachers}
              </p>
              <p className="text-xs text-[#475569] mt-1">Assigned campus faculty</p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-5">
              <p className="text-xs font-mono text-[#64748B] uppercase">Today’s Attendance</p>
              <p className="font-serif text-3xl font-semibold text-[#15803D] mt-1 tabular-nums">
                {data.kpis.todayAttendancePct}%
              </p>
              <p className="text-xs text-[#475569] mt-1 font-mono">{data.kpis.latestAttendanceDate}</p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-5">
              <p className="text-xs font-mono text-[#64748B] uppercase">Pending Admissions</p>
              <p className="font-serif text-3xl font-semibold text-[#8A6710] mt-1 tabular-nums">
                {data.kpis.pendingAdmissions}
              </p>
              <p className="text-xs text-[#475569] mt-1">{data.kpis.pendingLeaves} pending leaves</p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-5">
              <p className="text-xs font-mono text-[#64748B] uppercase">Dec Fee Collected</p>
              <p className="font-serif text-2xl font-semibold text-[#002157] mt-1 tabular-nums">
                ${data.kpis.monthlyCollected.toLocaleString()}
              </p>
              <p className="text-xs text-[#991B1B] mt-1 font-mono tabular-nums">
                ${data.kpis.monthlyOverdue.toLocaleString()} outstanding
              </p>
            </div>
          </section>

          {/* Quick-Action Shortcuts */}
          <section className="bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-mono uppercase tracking-wider text-[#64748B]">
                Permitted Quick Actions ({user?.role.replace('_', ' ')})
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {shortcuts.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex items-center justify-between gap-2 px-3.5 py-3 rounded border border-[#DCE3EC] bg-[#F6F8FB] hover:bg-white hover:border-[#002157] transition-colors group"
                  >
                    <span className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#002157] min-w-0">
                      <Icon className="w-4 h-4 text-[#8A6710] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#64748B] group-hover:text-[#002157] shrink-0" />
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Recharts Visualizations */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#DCE3EC] rounded-md p-6 space-y-4">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#002157]">
                  Monthly Fee Collection vs. Outstanding
                </h2>
                <p className="text-xs text-[#64748B]">USD billing ledger trend across Autumn Term</p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.feeSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="collected" name="Collected ($)" fill="#002157" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="overdue" name="Outstanding ($)" fill="#F4B41A" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-[#DCE3EC] rounded-md p-6 space-y-4">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#002157]">
                  School-Wide Daily Attendance Trend
                </h2>
                <p className="text-xs text-[#64748B]">Percentage of enrolled scholars present per school day</p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.attendanceSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="attendancePct"
                      name="Attendance %"
                      stroke="#002157"
                      fill="#002157"
                      fillOpacity={0.14}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Bottom Split: Recent Admissions & Recent Audit Activity */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#DCE3EC] rounded-md p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg font-semibold text-[#002157]">
                  Recent Admission Applications
                </h2>
                {hasModuleAccess(user, 'ADMISSIONS', 'read') && (
                  <Link to="/admin/admissions" className="text-xs font-semibold text-[#002157] hover:underline">
                    Manage CRM →
                  </Link>
                )}
              </div>
              <div className="divide-y divide-[#EEF2F7]">
                {data.recentAdmissions.map((adm) => (
                  <div key={adm.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#002157] truncate">
                        {adm.applicantName}{' '}
                        <span className="font-mono font-normal text-[#8A6710]">({adm.referenceId})</span>
                      </p>
                      <p className="text-[#475569] truncate mt-0.5">{adm.applyingForGrade}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded border font-mono text-[11px] shrink-0 ${statusColorClass(adm.status)}`}
                    >
                      {adm.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-[#DCE3EC] rounded-md p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg font-semibold text-[#002157]">
                  Recent Audit Activity
                </h2>
                {user?.role === 'SUPER_ADMIN' && (
                  <Link to="/admin/audit-logs" className="text-xs font-semibold text-[#002157] hover:underline">
                    Full Trail →
                  </Link>
                )}
              </div>
              <div className="divide-y divide-[#EEF2F7]">
                {data.recentAuditLogs.map((log) => (
                  <div key={log.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-[#002157] font-semibold truncate">
                        {log.action}
                      </p>
                      <p className="text-[#475569] truncate">
                        {log.actorName} · {log.entityType}
                        {log.entityId ? ` (${log.entityId})` : ''}
                      </p>
                    </div>
                    <span className="font-mono text-[10px] text-[#64748B] shrink-0 tabular-nums">
                      {new Date(log.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </WorkspaceShell>
  );
}
