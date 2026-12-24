import { AlertTriangle, Check, Save, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  AdminLoadingSkeleton,
  hasModuleAccess,
  ModuleAccessDenied,
  statusColorClass,
} from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth, usePageMeta } from '../../lib/auth.tsx';
import type {
  AttendanceRecordItem,
  AttendanceStatus,
  LeaveRequestItem,
} from '../../shared/adminTypes.ts';

interface AttendancePayload {
  selectedDate: string;
  summary: {
    totalStudents: number;
    presentCount: number;
    absentCount: number;
    lateOrExcusedCount: number;
    attendancePct: number;
  };
  dayRecords: AttendanceRecordItem[];
  lowAttendanceAlerts: Array<{
    studentId: string;
    studentName: string;
    rollNumber: string;
    gradeName: string;
    sectionName: string;
    guardianPhone: string;
    totalDays: number;
    absents: number;
    attendancePct: number;
  }>;
  leaveRequests: LeaveRequestItem[];
}

export function AdminAttendancePage() {
  usePageMeta('Attendance & Leave Oversight | Cornerstone School ERP');
  const { user, apiFetch } = useAuth();
  const { pushToast } = useToast();

  const canRead = hasModuleAccess(user, 'ATTENDANCE', 'read');
  const canWrite = hasModuleAccess(user, 'ATTENDANCE', 'write');

  const [data, setData] = useState<AttendancePayload | null>(null);
  const [selectedDate, setSelectedDate] = useState('2026-12-24');
  const [draftEntries, setDraftEntries] = useState<
    Record<string, { status: AttendanceStatus; remarks: string }>
  >({});
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(
    async (dateStr: string) => {
      if (!canRead) return;
      const res = await apiFetch(`/api/admin/attendance?date=${encodeURIComponent(dateStr)}`);
      if (res.ok) {
        const payload = (await res.json()) as AttendancePayload;
        setData(payload);
        const nextDraft: Record<string, { status: AttendanceStatus; remarks: string }> = {};
        payload.dayRecords.forEach((r) => {
          nextDraft[r.studentId] = { status: r.status, remarks: r.remarks || '' };
        });
        setDraftEntries(nextDraft);
      }
    },
    [apiFetch, canRead],
  );

  useEffect(() => {
    void loadData(selectedDate);
  }, [loadData, selectedDate]);

  const handleSaveAttendance = async () => {
    if (!data) return;
    setSaving(true);
    try {
      const entries = data.dayRecords.map((r) => ({
        studentId: r.studentId,
        status: draftEntries[r.studentId]?.status || r.status,
        remarks: draftEntries[r.studentId]?.remarks || undefined,
      }));
      const res = await apiFetch('/api/admin/attendance/mark', {
        method: 'POST',
        body: JSON.stringify({ date: selectedDate, entries }),
      });
      if (!res.ok) {
        pushToast({ tone: 'error', title: 'Could not save attendance' });
        return;
      }
      const updated = (await res.json()) as AttendancePayload;
      setData(updated);
      pushToast({
        tone: 'success',
        title: 'Daily attendance saved',
        description: `Recorded attendance for ${entries.length} scholars on ${selectedDate}.`,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLeaveDecision = async (leave: LeaveRequestItem, status: 'APPROVED' | 'REJECTED') => {
    const res = await apiFetch(`/api/admin/leaves/${leave.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        reviewNote:
          status === 'APPROVED'
            ? 'Approved by administrative office.'
            : 'Unable to approve requested dates.',
      }),
    });
    if (res.ok) {
      pushToast({
        tone: status === 'APPROVED' ? 'success' : 'info',
        title: `Leave ${status.toLowerCase()}`,
        description: `${leave.requesterName} (${leave.startDate} to ${leave.endDate})`,
      });
      await loadData(selectedDate);
    }
  };

  return (
    <WorkspaceShell
      sectionTitle="Attendance & Leave Oversight"
      breadcrumb="Admin ERP / Attendance & Leaves"
    >
      {!canRead ? (
        <ModuleAccessDenied moduleName="Attendance & Leaves" />
      ) : !data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs font-mono text-[#64748B]">DAILY ATTENDANCE</p>
              <p className="font-serif text-3xl font-semibold text-[#15803D] tabular-nums mt-1">
                {data.summary.attendancePct}%
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs font-mono text-[#64748B]">PRESENT</p>
              <p className="font-serif text-3xl font-semibold text-[#002157] tabular-nums mt-1">
                {data.summary.presentCount} / {data.summary.totalStudents}
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs font-mono text-[#64748B]">ABSENT TODAY</p>
              <p className="font-serif text-3xl font-semibold text-[#991B1B] tabular-nums mt-1">
                {data.summary.absentCount}
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs font-mono text-[#64748B]">BELOW 75% ALERTS</p>
              <p className="font-serif text-3xl font-semibold text-[#8A6710] tabular-nums mt-1">
                {data.lowAttendanceAlerts.length}
              </p>
            </div>
          </div>

          {/* Low Attendance Alert List (<75%) */}
          {data.lowAttendanceAlerts.length > 0 && (
            <section className="bg-[#FEF2F2] border border-[#DC2626]/30 rounded-md p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#991B1B]">
                <AlertTriangle className="w-4 h-4" />
                <h2 className="text-sm font-semibold">
                  Low-Attendance Alert List (Below 75% Threshold)
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.lowAttendanceAlerts.map((alert) => (
                  <div
                    key={alert.studentId}
                    className="bg-white border border-[#DC2626]/25 rounded p-3.5 flex items-center justify-between gap-4 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#002157]">
                        {alert.studentName}{' '}
                        <span className="font-mono text-[#8A6710]">({alert.rollNumber})</span>
                      </p>
                      <p className="text-[#475569]">
                        {alert.gradeName} · Guardian: {alert.guardianPhone}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono font-bold text-sm text-[#991B1B] tabular-nums">
                        {alert.attendancePct}%
                      </p>
                      <p className="font-mono text-[10px] text-[#64748B]">
                        {alert.absents} absent / {alert.totalDays} days
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Daily Attendance Roster */}
            <section className="lg:col-span-7 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#002157]">
                    School-Wide Daily Attendance Register
                  </h2>
                  <p className="text-xs text-[#64748B]">Select a school date to inspect or update entries.</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-[#DCE3EC] rounded font-mono"
                  />
                  {canWrite && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSaveAttendance()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#002157] text-white text-xs font-semibold hover:bg-[#0B2D6B] cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{saving ? 'Saving...' : 'Save Register'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE3EC] font-mono text-[#64748B]">
                      <th className="py-2 pr-3">Scholar</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 pl-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F7]">
                    {data.dayRecords.map((rec) => {
                      const entry = draftEntries[rec.studentId] || {
                        status: rec.status,
                        remarks: rec.remarks || '',
                      };
                      return (
                        <tr key={rec.studentId}>
                          <td className="py-2.5 pr-3">
                            <p className="font-semibold text-[#002157]">{rec.studentName}</p>
                            <p className="font-mono text-[10px] text-[#64748B]">
                              {rec.rollNumber} · {rec.sectionName}
                            </p>
                          </td>
                          <td className="py-2.5 px-3">
                            <select
                              disabled={!canWrite}
                              value={entry.status}
                              onChange={(e) =>
                                setDraftEntries((prev) => ({
                                  ...prev,
                                  [rec.studentId]: {
                                    ...entry,
                                    status: e.target.value as AttendanceStatus,
                                  },
                                }))
                              }
                              className={`px-2 py-1 rounded border text-xs font-mono ${statusColorClass(entry.status)}`}
                            >
                              <option value="PRESENT">PRESENT</option>
                              <option value="ABSENT">ABSENT</option>
                              <option value="LATE">LATE</option>
                              <option value="EXCUSED">EXCUSED</option>
                            </select>
                          </td>
                          <td className="py-2.5 pl-3">
                            <input
                              disabled={!canWrite}
                              value={entry.remarks}
                              onChange={(e) =>
                                setDraftEntries((prev) => ({
                                  ...prev,
                                  [rec.studentId]: { ...entry, remarks: e.target.value },
                                }))
                              }
                              placeholder="Optional note"
                              className="w-full px-2.5 py-1 border border-[#DCE3EC] rounded text-xs"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Leave Requests Approval Workflow */}
            <section className="lg:col-span-5 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-4">
              <h2 className="font-serif text-lg font-semibold text-[#002157]">
                Leave Request Approval Queue
              </h2>
              <div className="divide-y divide-[#EEF2F7] text-xs">
                {data.leaveRequests.map((lv) => (
                  <div key={lv.id} className="py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#002157]">
                          {lv.requesterName}{' '}
                          <span className="font-mono text-[10px] text-[#8A6710]">({lv.requesterRole})</span>
                        </p>
                        <p className="text-[11px] text-[#64748B]">{lv.gradeOrDept}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded border font-mono text-[10px] ${statusColorClass(lv.status)}`}>
                        {lv.status}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-[#002157]">
                      {lv.startDate} → {lv.endDate}
                    </p>
                    <p className="text-[#475569] leading-relaxed">{lv.reason}</p>
                    {lv.status === 'PENDING' && canWrite && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => void handleLeaveDecision(lv, 'APPROVED')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#15803D] text-white font-semibold hover:bg-[#166534] cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleLeaveDecision(lv, 'REJECTED')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#DC2626] text-[#991B1B] font-semibold hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    )}
                    {lv.reviewedBy && (
                      <p className="text-[10px] text-[#64748B]">
                        Reviewed by {lv.reviewedBy} {lv.reviewNote ? `· ${lv.reviewNote}` : ''}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
