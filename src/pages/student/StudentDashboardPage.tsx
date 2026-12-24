import {
  ArrowRight,
  Award,
  Bell,
  Calendar,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  IdCard,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLoadingSkeleton } from '../../components/admin/AdminPrimitives.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';

interface StudentDashboardData {
  student: {
    fullName: string;
    studentProfile?: {
      rollNumber: string;
      gradeName: string;
      sectionName: string;
    };
  };
  activeSession: { name: string };
  kpis: {
    attendancePct: number;
    overallGpa: number;
    overallPercentage: number;
    classRank: number;
    classSize: number;
    pendingTestsCount: number;
    pendingHomeworksCount: number;
  };
  todayClasses: Array<{
    id: string;
    dayOfWeek: string;
    periodNumber: number;
    startTime: string;
    endTime: string;
    subjectCode: string;
    subjectName: string;
    teacherName: string;
    roomNumber: string;
  }>;
  upcomingTests: Array<{
    id: string;
    title: string;
    subjectCode: string;
    durationMinutes: number;
    totalMarks: number;
    questionCount: number;
  }>;
  pendingHomeworks: Array<{
    id: string;
    title: string;
    subjectCode: string;
    dueDate: string;
    maxMarks: number;
  }>;
  announcements: Array<{
    id: string;
    title: string;
    body: string;
    category: string;
    publishedAt: string;
  }>;
}

export function StudentDashboardPage() {
  const { apiFetch } = useAuth();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch('/api/student/dashboard')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: StudentDashboardData | null) => {
        if (active && json) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  return (
    <WorkspaceShell sectionTitle="Scholar Overview" breadcrumb="Cornerstone School / Student">
      {loading || !data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Welcome Banner */}
          <div className="bg-[#002157] text-white rounded-md p-6 border-b-4 border-[#F4B41A] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#F4B41A]">
                {data.student.studentProfile?.rollNumber} · {data.student.studentProfile?.gradeName}{' '}
                · {data.student.studentProfile?.sectionName}
              </p>
              <h2 className="font-serif text-2xl font-medium mt-1">
                Welcome, {data.student.fullName}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                {data.activeSession.name} — Stay on top of online tests, homework submissions, report cards, and fee challans.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/student/ledger"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded text-xs font-semibold bg-[#F4B41A] text-[#002157] hover:bg-[#e5a610]"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Report Card PDF</span>
              </Link>
              <Link
                to="/student/id-card"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded text-xs font-semibold bg-white text-[#002157] hover:bg-slate-100"
              >
                <IdCard className="w-3.5 h-3.5" />
                <span>Digital ID Card</span>
              </Link>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Cumulative GPA</span>
                <Award className="w-4 h-4 text-[#002157]" />
              </div>
              <p className="font-serif text-2xl font-semibold text-[#002157] mt-2">
                {data.kpis.overallGpa.toFixed(2)}
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                {data.kpis.overallPercentage}% · Rank #{data.kpis.classRank} of {data.kpis.classSize}
              </p>
            </div>

            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Attendance Rate</span>
                <Calendar className="w-4 h-4 text-emerald-700" />
              </div>
              <p className="font-serif text-2xl font-semibold text-[#002157] mt-2">
                {data.kpis.attendancePct}%
              </p>
              <p className="text-xs text-[#64748B] mt-1">Minimum required: 75%</p>
            </div>

            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Pending Online Tests</span>
                <ClipboardCheck className="w-4 h-4 text-[#B45309]" />
              </div>
              <p className="font-serif text-2xl font-semibold text-[#002157] mt-2">
                {data.kpis.pendingTestsCount}
              </p>
              <Link
                to="/student/tests"
                className="text-xs font-semibold text-[#002157] hover:underline mt-1 inline-block"
              >
                Open Test Center
              </Link>
            </div>

            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Due Homework</span>
                <ClipboardList className="w-4 h-4 text-[#002157]" />
              </div>
              <p className="font-serif text-2xl font-semibold text-[#002157] mt-2">
                {data.kpis.pendingHomeworksCount}
              </p>
              <Link
                to="/student/assignments"
                className="text-xs font-semibold text-[#002157] hover:underline mt-1 inline-block"
              >
                Submit Homework
              </Link>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Today's Classes */}
            <div className="lg:col-span-2 bg-white border border-[#DCE3EC] rounded-md overflow-hidden">
              <div className="px-5 py-4 border-b border-[#EEF2F7] flex items-center justify-between">
                <h3 className="font-serif text-base font-semibold text-[#002157]">
                  Class Schedule
                </h3>
                <Link
                  to="/student/classes"
                  className="text-xs font-semibold text-[#002157] hover:underline inline-flex items-center gap-1"
                >
                  <span>Full Timetable & Notes</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-[#EEF2F7]">
                {data.todayClasses.map((slot) => (
                  <div
                    key={slot.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded bg-[#EEF2F7] text-[#002157]">
                        {slot.dayOfWeek.slice(0, 3)} · P{slot.periodNumber}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#002157]">
                          {slot.subjectCode} — {slot.subjectName}
                        </p>
                        <p className="text-xs text-[#64748B]">{slot.teacherName}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-xs text-[#0F172A]">
                        {slot.startTime} – {slot.endTime}
                      </p>
                      <p className="text-[11px] font-medium text-[#8A6710]">
                        Room {slot.roomNumber}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Upcoming Tests & Pending Homework */}
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#EEF2F7] flex items-center justify-between">
                  <h3 className="font-serif text-sm font-semibold text-[#002157]">
                    Ready to Take Online
                  </h3>
                  <Link to="/student/tests" className="text-xs font-semibold text-[#002157]">
                    All Tests
                  </Link>
                </div>
                <div className="divide-y divide-[#EEF2F7]">
                  {data.upcomingTests.length === 0 ? (
                    <p className="p-4 text-xs text-[#64748B]">No pending online tests.</p>
                  ) : (
                    data.upcomingTests.map((t) => (
                      <div key={t.id} className="p-4 space-y-1.5">
                        <p className="text-xs font-mono text-[#8A6710] font-semibold">
                          {t.subjectCode} · {t.durationMinutes} min · {t.totalMarks} marks
                        </p>
                        <p className="text-sm font-semibold text-[#002157]">{t.title}</p>
                        <Link
                          to="/student/tests"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#002157] hover:text-[#B91C1C]"
                        >
                          <span>Start Assessment</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-white border border-[#DCE3EC] rounded-md p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-[#002157] shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-[#002157]">Fees &amp; Online Payment</p>
                    <p className="text-xs text-[#64748B]">
                      Pay via Easypaisa / JazzCash &amp; upload slip
                    </p>
                  </div>
                </div>
                <Link
                  to="/student/fees"
                  className="px-3 py-1.5 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] shrink-0"
                >
                  Pay Now
                </Link>
              </div>
            </div>
          </div>

          {/* Recent Announcements */}
          <div className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EEF2F7] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#002157]" />
              <h3 className="font-serif text-base font-semibold text-[#002157]">
                Campus & Class Announcements
              </h3>
            </div>
            <div className="divide-y divide-[#EEF2F7]">
              {data.announcements.map((ann) => (
                <div key={ann.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#8A6710]">
                    <span>{ann.category}</span>
                    <span>{new Date(ann.publishedAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm font-semibold text-[#002157] mt-0.5">{ann.title}</p>
                  <p className="text-xs text-[#475569] mt-0.5">{ann.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
