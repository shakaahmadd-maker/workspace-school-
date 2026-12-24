import { CheckCheck, Download, Save } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AdminLoadingSkeleton } from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';
import type { AttendanceStatus } from '../../shared/adminTypes.ts';

interface AttendanceRosterItem {
  studentId: string;
  studentName: string;
  rollNumber: string;
  status: AttendanceStatus;
  remarks: string;
  isRecorded: boolean;
  overallPct: number;
}

interface AttendanceResponse {
  date: string;
  activeSectionId: string;
  sections: Array<{ id: string; label: string }>;
  roster: AttendanceRosterItem[];
}

const STATUS_BUTTONS: Array<{
  value: AttendanceStatus;
  label: string;
  activeClass: string;
}> = [
  { value: 'PRESENT', label: 'Present', activeClass: 'bg-emerald-700 text-white border-emerald-700' },
  { value: 'ABSENT', label: 'Absent', activeClass: 'bg-[#991B1B] text-white border-[#991B1B]' },
  { value: 'LATE', label: 'Late', activeClass: 'bg-amber-600 text-white border-amber-600' },
  { value: 'EXCUSED', label: 'Excused', activeClass: 'bg-sky-700 text-white border-sky-700' },
];

export function TeacherAttendancePage() {
  const { apiFetch } = useAuth();
  const { toast } = useToast();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sectionId, setSectionId] = useState('');
  const [sections, setSections] = useState<Array<{ id: string; label: string }>>([]);
  const [roster, setRoster] = useState<AttendanceRosterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const loadRoster = useCallback(
    async (targetDate: string, targetSection?: string) => {
      setLoading(true);
      try {
        const qs = new URLSearchParams({ date: targetDate });
        if (targetSection) qs.set('sectionId', targetSection);
        const res = await apiFetch(`/api/teacher/attendance?${qs.toString()}`);
        if (!res.ok) throw new Error('Failed to load attendance sheet.');
        const json = (await res.json()) as AttendanceResponse;
        setSections(json.sections);
        setSectionId(json.activeSectionId);
        setRoster(json.roster);
      } catch (err) {
        toast('error', err instanceof Error ? err.message : 'Unable to fetch roster.');
      } finally {
        setLoading(false);
      }
    },
    [apiFetch, toast],
  );

  useEffect(() => {
    loadRoster(date, sectionId || undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setRoster((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, status } : r)));
  };

  const setStudentRemarks = (studentId: string, remarks: string) => {
    setRoster((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, remarks } : r)));
  };

  const markAllPresent = () => {
    setRoster((prev) => prev.map((r) => ({ ...r, status: 'PRESENT' })));
    toast('info', 'All students marked Present. Click Save Roll Call to persist.');
  };

  const handleSave = async () => {
    if (roster.length === 0) return;
    setSaving(true);
    try {
      const res = await apiFetch('/api/teacher/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date,
          entries: roster.map((r) => ({
            studentId: r.studentId,
            status: r.status,
            remarks: r.remarks || undefined,
          })),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Failed to save attendance.');
      toast('success', `Attendance saved for ${roster.length} scholars (${date}).`);
      await loadRoster(date, sectionId);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportMonthlyExcel = async () => {
    setExporting(true);
    try {
      const month = date.slice(0, 7);
      const qs = new URLSearchParams({ month });
      if (sectionId) qs.set('sectionId', sectionId);
      const res = await apiFetch(`/api/teacher/attendance/export-xlsx?${qs.toString()}`);
      if (!res.ok) throw new Error('Monthly Excel export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cornerstone-attendance-${month}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('success', `Downloaded monthly attendance sheet for ${month}.`);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Excel export failed.');
    } finally {
      setExporting(false);
    }
  };

  const presentCount = roster.filter((r) => r.status === 'PRESENT').length;
  const absentCount = roster.filter((r) => r.status === 'ABSENT').length;
  const lateCount = roster.filter((r) => r.status === 'LATE').length;
  const excusedCount = roster.filter((r) => r.status === 'EXCUSED').length;

  return (
    <WorkspaceShell
      sectionTitle="Daily Roll Call & Attendance"
      breadcrumb="Cornerstone School / Teacher / Attendance"
    >
      <div className="space-y-6">
        {/* Controls Toolbar */}
        <div className="bg-white border border-[#DCE3EC] rounded-md p-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#002157] mb-1">
                Assigned Section
              </label>
              <select
                value={sectionId}
                onChange={(e) => {
                  setSectionId(e.target.value);
                  loadRoster(date, e.target.value);
                }}
                className="px-3 py-2 text-sm border border-[#DCE3EC] rounded bg-white text-[#0F172A] focus:outline-none focus:border-[#002157]"
              >
                {sections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#002157] mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="px-3 py-2 text-sm border border-[#DCE3EC] rounded bg-white text-[#0F172A] focus:outline-none focus:border-[#002157]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={markAllPresent}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold border border-[#DCE3EC] text-[#002157] hover:bg-[#F6F8FB] cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark All Present</span>
            </button>
            <button
              type="button"
              onClick={handleExportMonthlyExcel}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold border border-[#002157] text-[#002157] hover:bg-[#EEF2F7] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exporting ? 'Exporting...' : `Export ${date.slice(0, 7)} Excel`}</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || roster.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Roll Call'}</span>
            </button>
          </div>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-[#DCE3EC] rounded-md px-4 py-3">
            <p className="text-xs text-[#64748B]">Present</p>
            <p className="font-serif text-xl font-semibold text-emerald-700">{presentCount}</p>
          </div>
          <div className="bg-white border border-[#DCE3EC] rounded-md px-4 py-3">
            <p className="text-xs text-[#64748B]">Absent</p>
            <p className="font-serif text-xl font-semibold text-[#991B1B]">{absentCount}</p>
          </div>
          <div className="bg-white border border-[#DCE3EC] rounded-md px-4 py-3">
            <p className="text-xs text-[#64748B]">Late</p>
            <p className="font-serif text-xl font-semibold text-amber-700">{lateCount}</p>
          </div>
          <div className="bg-white border border-[#DCE3EC] rounded-md px-4 py-3">
            <p className="text-xs text-[#64748B]">Excused</p>
            <p className="font-serif text-xl font-semibold text-sky-700">{excusedCount}</p>
          </div>
        </div>

        {/* Roll Call Table */}
        {loading ? (
          <AdminLoadingSkeleton rows={5} />
        ) : (
          <div className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F6F8FB] border-b border-[#DCE3EC] text-xs uppercase text-[#475569]">
                  <tr>
                    <th className="px-5 py-3">Roll No</th>
                    <th className="px-5 py-3">Scholar Name</th>
                    <th className="px-5 py-3">Term %</th>
                    <th className="px-5 py-3">One-Click Roll Call</th>
                    <th className="px-5 py-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F7]">
                  {roster.map((student) => (
                    <tr key={student.studentId} className="hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-[#002157]">
                        {student.rollNumber}
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-semibold text-[#002157]">{student.studentName}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {student.isRecorded ? 'Recorded for this date' : 'Not saved yet'}
                        </p>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`text-xs font-mono font-semibold ${
                            student.overallPct < 75 ? 'text-[#991B1B]' : 'text-emerald-700'
                          }`}
                        >
                          {student.overallPct}%
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {STATUS_BUTTONS.map((btn) => {
                            const active = student.status === btn.value;
                            return (
                              <button
                                key={btn.value}
                                type="button"
                                onClick={() => setStudentStatus(student.studentId, btn.value)}
                                className={`px-2.5 py-1 rounded text-xs font-semibold border transition-colors cursor-pointer ${
                                  active
                                    ? btn.activeClass
                                    : 'bg-white text-[#475569] border-[#DCE3EC] hover:border-[#002157]'
                                }`}
                              >
                                {btn.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <input
                          type="text"
                          value={student.remarks}
                          onChange={(e) => setStudentRemarks(student.studentId, e.target.value)}
                          placeholder="Optional note..."
                          className="w-full min-w-[150px] px-2.5 py-1 text-xs border border-[#DCE3EC] rounded focus:outline-none focus:border-[#002157]"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
