import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  FolderOpen,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLoadingSkeleton } from '../../components/admin/AdminPrimitives.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';

interface TeacherDashboardData {
  teacher: { fullName: string; email: string };
  activeSession: { name: string };
  kpis: {
    assignedSections: number;
    totalStudents: number;
    pendingSubjectiveChecks: number;
    activeHomeworks: number;
    pendingHomeworkReviews: number;
    publishedTests: number;
  };
  todaySchedule: Array<{
    id: string;
    dayOfWeek: string;
    periodNumber: number;
    startTime: string;
    endTime: string;
    subjectCode: string;
    subjectName: string;
    sectionLabel: string;
    roomNumber: string;
  }>;
  pendingGradingQueue: Array<{
    submissionId: string;
    testId: string;
    testTitle: string;
    subjectCode: string;
    studentName: string;
    rollNumber: string;
    submittedAt: string | null;
    ungradedQuestions: number;
  }>;
  upcomingDeadlines: Array<{
    id: string;
    title: string;
    subjectCode: string;
    sectionLabel: string;
    dueDate: string;
    maxMarks: number;
    submissionCount: number;
  }>;
  aiUsage: { generateCount: number; gradeCount: number; dailyLimit: number };
}

export function TeacherDashboardPage() {
  const { apiFetch } = useAuth();
  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch('/api/teacher/dashboard')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: TeacherDashboardData | null) => {
        if (active && json) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const aiUsed = data ? data.aiUsage.generateCount + data.aiUsage.gradeCount : 0;

  return (
    <WorkspaceShell sectionTitle="Faculty Overview" breadcrumb="Cornerstone School / Teacher">
      {loading || !data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Welcome Banner */}
          <div className="bg-[#002157] text-white rounded-md p-6 border-b-4 border-[#F4B41A] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#F4B41A]">
                {data.activeSession.name} · FACULTY WORKSPACE
              </p>
              <h2 className="font-serif text-2xl font-medium mt-1">
                Welcome back, {data.teacher.fullName}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Manage roll calls, Excel-style gradebooks, AI-assisted assessments, and class resources from one desk.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/teacher/attendance"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded text-xs font-semibold bg-white text-[#002157] hover:bg-slate-100"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Take Roll Call</span>
              </Link>
              <Link
                to="/teacher/tests"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded text-xs font-semibold bg-[#F4B41A] text-[#002157] hover:bg-[#e5a610]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Test Composer</span>
              </Link>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <div className="flex items-center justify-between text-[#64748B] text-xs font-medium">
                <span>Assigned Students</span>
                <Users className="w-4 h-4 text-[#002157]" />
              </div>
              <p className="font-serif text-2xl font-semibold text-[#002157] mt-2">
                {data.kpis.totalStudents}
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                Across {data.kpis.assignedSections} assigned sections
              </p>
            </div>

            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <div className="flex items-center justify-between text-[#64748B] text-xs font-medium">
                <span>Pending Subjective Checks</span>
                <ClipboardCheck className="w-4 h-4 text-[#B45309]" />
              </div>
              <p className="font-serif text-2xl font-semibold text-[#002157] mt-2">
                {data.kpis.pendingSubjectiveChecks}
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                {data.kpis.publishedTests} active published tests
              </p>
            </div>

            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <div className="flex items-center justify-between text-[#64748B] text-xs font-medium">
                <span>Homework Reviews</span>
                <FolderOpen className="w-4 h-4 text-[#002157]" />
              </div>
              <p className="font-serif text-2xl font-semibold text-[#002157] mt-2">
                {data.kpis.pendingHomeworkReviews}
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                {data.kpis.activeHomeworks} total active assignments
              </p>
            </div>

            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <div className="flex items-center justify-between text-[#64748B] text-xs font-medium">
                <span>Daily Gemini AI Quota</span>
                <Sparkles className="w-4 h-4 text-[#8A6710]" />
              </div>
              <p className="font-serif text-2xl font-semibold text-[#002157] mt-2">
                {aiUsed} / {data.aiUsage.dailyLimit}
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                {data.aiUsage.generateCount} builds · {data.aiUsage.gradeCount} grading assists
              </p>
            </div>
          </div>

          {/* Quick Actions Bar */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                to: '/teacher/ledger',
                icon: FileSpreadsheet,
                title: 'Excel Grade Ledger',
                desc: 'Inline cell entry, .xlsx import & PDF result sheets',
              },
              {
                to: '/teacher/tests',
                icon: Sparkles,
                title: 'Compose & Publish Test',
                desc: 'Manual or Gemini AI paper + rubric generator',
              },
              {
                to: '/teacher/classes',
                icon: Users,
                title: 'Student Rosters',
                desc: 'Guardian contacts & performance profiles',
              },
              {
                to: '/teacher/resources',
                icon: FolderOpen,
                title: 'Study Materials & Homework',
                desc: 'Upload PDFs, assign homework & post notices',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="bg-white border border-[#DCE3EC] hover:border-[#002157] rounded-md p-4 transition-colors group flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <Icon className="w-5 h-5 text-[#002157]" />
                    <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#002157] transition-colors" />
                  </div>
                  <div className="mt-3">
                    <p className="text-sm font-semibold text-[#002157]">{item.title}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">{item.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Teaching Schedule */}
            <div className="lg:col-span-2 bg-white border border-[#DCE3EC] rounded-md overflow-hidden">
              <div className="px-5 py-4 border-b border-[#EEF2F7] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-[#002157]" />
                  <h3 className="font-serif text-base font-semibold text-[#002157]">
                    Teaching Schedule
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#64748B]">
                  {data.todaySchedule.length} Scheduled Periods
                </span>
              </div>
              <div className="divide-y divide-[#EEF2F7]">
                {data.todaySchedule.length === 0 ? (
                  <p className="p-6 text-sm text-[#64748B] text-center">
                    No timetable periods assigned yet.
                  </p>
                ) : (
                  data.todaySchedule.map((slot) => (
                    <div
                      key={slot.id}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded bg-[#EEF2F7] text-[#002157]">
                          {slot.dayOfWeek.slice(0, 3)} · P{slot.periodNumber}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-[#002157]">
                            {slot.subjectCode} — {slot.subjectName}
                          </p>
                          <p className="text-xs text-[#64748B]">{slot.sectionLabel}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-mono text-[#0F172A]">
                          {slot.startTime} – {slot.endTime}
                        </p>
                        <p className="text-[11px] text-[#8A6710] font-medium">
                          Room {slot.roomNumber}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Pending Subjective Grading Queue */}
            <div className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden">
              <div className="px-5 py-4 border-b border-[#EEF2F7] flex items-center justify-between">
                <h3 className="font-serif text-base font-semibold text-[#002157]">
                  Pending Subjective Checks
                </h3>
                <Link
                  to="/teacher/tests"
                  className="text-xs font-semibold text-[#002157] hover:underline"
                >
                  All Tests
                </Link>
              </div>
              <div className="divide-y divide-[#EEF2F7]">
                {data.pendingGradingQueue.length === 0 ? (
                  <div className="p-6 text-center space-y-2">
                    <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
                    <p className="text-xs text-[#64748B]">All submitted tests are graded.</p>
                  </div>
                ) : (
                  data.pendingGradingQueue.map((item) => (
                    <div key={item.submissionId} className="px-5 py-3.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#002157] truncate">
                          {item.studentName}
                        </p>
                        <span className="text-[11px] font-mono text-[#B45309] shrink-0">
                          {item.ungradedQuestions} to review
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] truncate">
                        {item.subjectCode} · {item.testTitle}
                      </p>
                      <Link
                        to={`/teacher/tests/${item.testId}/grading`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#002157] hover:text-[#B91C1C]"
                      >
                        <span>Open AI Grading Desk</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Upcoming Homework Deadlines */}
          <div className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EEF2F7] flex items-center justify-between">
              <h3 className="font-serif text-base font-semibold text-[#002157]">
                Upcoming Assignment Deadlines
              </h3>
              <Link
                to="/teacher/resources"
                className="text-xs font-semibold text-[#002157] hover:underline"
              >
                Manage Assignments
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F6F8FB] border-b border-[#DCE3EC] text-xs uppercase text-[#475569]">
                  <tr>
                    <th className="px-5 py-3">Assignment</th>
                    <th className="px-5 py-3">Class / Section</th>
                    <th className="px-5 py-3">Due Date</th>
                    <th className="px-5 py-3">Submissions</th>
                    <th className="px-5 py-3 text-right">Max Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F7]">
                  {data.upcomingDeadlines.map((hw) => (
                    <tr key={hw.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-[#002157]">{hw.title}</p>
                        <p className="text-xs font-mono text-[#64748B]">{hw.subjectCode}</p>
                      </td>
                      <td className="px-5 py-3 text-xs text-[#475569]">{hw.sectionLabel}</td>
                      <td className="px-5 py-3 font-mono text-xs text-[#0F172A]">{hw.dueDate}</td>
                      <td className="px-5 py-3 text-xs font-semibold text-[#002157]">
                        {hw.submissionCount} received
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs">{hw.maxMarks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
