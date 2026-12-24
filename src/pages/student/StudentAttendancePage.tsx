import { Calendar } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AdminLoadingSkeleton } from '../../components/admin/AdminPrimitives.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';
import type { AttendanceRecordItem, AttendanceStatus } from '../../shared/adminTypes.ts';

interface StudentAttendancePayload {
  month: string;
  overall: {
    percentage: number;
    present: number;
    late: number;
    absent: number;
    excused: number;
    totalDays: number;
  };
  monthSummary: {
    present: number;
    late: number;
    absent: number;
    excused: number;
    total: number;
  };
  records: AttendanceRecordItem[];
}

const STATUS_STYLE: Record<AttendanceStatus, { bg: string; label: string }> = {
  PRESENT: { bg: 'bg-emerald-100 text-emerald-900 border-emerald-300', label: 'Present' },
  LATE: { bg: 'bg-amber-100 text-amber-900 border-amber-300', label: 'Late' },
  ABSENT: { bg: 'bg-rose-100 text-rose-900 border-rose-300', label: 'Absent' },
  EXCUSED: { bg: 'bg-sky-100 text-sky-900 border-sky-300', label: 'Excused' },
};

export function StudentAttendancePage() {
  const { apiFetch } = useAuth();
  const [month, setMonth] = useState('2026-12');
  const [data, setData] = useState<StudentAttendancePayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMonth = useCallback(
    async (targetMonth: string) => {
      setLoading(true);
      try {
        const res = await apiFetch(`/api/student/attendance?month=${targetMonth}`);
        if (res.ok) {
          const json = (await res.json()) as StudentAttendancePayload;
          setData(json);
          setMonth(json.month);
        }
      } finally {
        setLoading(false);
      }
    },
    [apiFetch],
  );

  useEffect(() => {
    loadMonth(month);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Build calendar grid for the selected YYYY-MM
  const [yearNum, monthNum] = month.split('-').map(Number);
  const firstWeekday = new Date(yearNum, monthNum - 1, 1).getDay();
  const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
  const recordByDate = new Map((data?.records || []).map((r) => [r.date, r]));

  const cells: Array<{ day: number | null; dateStr?: string }> = [];
  for (let i = 0; i < firstWeekday; i++) cells.push({ day: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${yearNum}-${String(monthNum).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, dateStr });
  }

  return (
    <WorkspaceShell
      sectionTitle="Attendance Calendar & Summary"
      breadcrumb="Cornerstone School / Student / Attendance"
    >
      {loading || !data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-[#002157] text-white rounded-md p-4">
              <p className="text-xs text-slate-300">Overall Rate</p>
              <p className="font-serif text-2xl font-semibold text-[#F4B41A] mt-1">
                {data.overall.percentage}%
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs text-[#64748B]">Present (Month)</p>
              <p className="font-serif text-2xl font-semibold text-emerald-700 mt-1">
                {data.monthSummary.present}
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs text-[#64748B]">Late (Month)</p>
              <p className="font-serif text-2xl font-semibold text-amber-700 mt-1">
                {data.monthSummary.late}
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs text-[#64748B]">Absent (Month)</p>
              <p className="font-serif text-2xl font-semibold text-[#991B1B] mt-1">
                {data.monthSummary.absent}
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs text-[#64748B]">Excused (Month)</p>
              <p className="font-serif text-2xl font-semibold text-sky-700 mt-1">
                {data.monthSummary.excused}
              </p>
            </div>
          </div>

          {/* Monthly Calendar */}
          <div className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EEF2F7] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#002157]" />
                <h3 className="font-serif text-base font-semibold text-[#002157]">
                  Monthly Attendance Calendar
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="month"
                  value={month}
                  onChange={(e) => {
                    setMonth(e.target.value);
                    loadMonth(e.target.value);
                  }}
                  className="px-3 py-1.5 text-xs font-mono border border-[#DCE3EC] rounded bg-white"
                />
              </div>
            </div>

            <div className="p-5">
              <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-[#64748B] mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {cells.map((cell, idx) => {
                  if (!cell.day || !cell.dateStr) {
                    return <div key={`empty-${idx}`} className="h-16 rounded bg-[#F8FAFC]" />;
                  }
                  const rec = recordByDate.get(cell.dateStr);
                  const style = rec ? STATUS_STYLE[rec.status] : null;
                  return (
                    <div
                      key={cell.dateStr}
                      className={`h-16 p-2 rounded border flex flex-col justify-between ${
                        style ? style.bg : 'bg-white border-[#EEF2F7] text-[#64748B]'
                      }`}
                    >
                      <span className="font-mono text-xs font-semibold">{cell.day}</span>
                      {style ? (
                        <span className="text-[10px] font-semibold uppercase tracking-wide">
                          {style.label}
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#CBD5E1]">—</span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-4 pt-4 mt-4 border-t border-[#EEF2F7] text-xs">
                {Object.entries(STATUS_STYLE).map(([key, val]) => (
                  <span
                    key={key}
                    className={`px-2.5 py-1 rounded border text-[11px] font-semibold ${val.bg}`}
                  >
                    {val.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
