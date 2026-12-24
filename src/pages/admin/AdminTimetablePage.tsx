import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AdminLoadingSkeleton,
  hasModuleAccess,
  ModuleAccessDenied,
} from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth, usePageMeta } from '../../lib/auth.tsx';
import type { DayOfWeek, SubjectItem, TimetableSlotItem } from '../../shared/adminTypes.ts';
import type { UserPublic } from '../../shared/types.ts';

interface TimetablePayload {
  slots: TimetableSlotItem[];
  sections: Array<{ id: string; label: string; roomNumber: string }>;
  subjects: SubjectItem[];
  teachers: UserPublic[];
  periodTimes: Record<number, { start: string; end: string }>;
}

const DAYS: DayOfWeek[] = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'];
const PERIODS = [1, 2, 3, 4, 5, 6];

export function AdminTimetablePage() {
  usePageMeta('Timetable & Conflict Detector | Cornerstone School ERP');
  const { user, apiFetch } = useAuth();
  const { pushToast } = useToast();

  const canRead = hasModuleAccess(user, 'TIMETABLE', 'read');
  const canWrite = hasModuleAccess(user, 'TIMETABLE', 'write');

  const [data, setData] = useState<TimetablePayload | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [form, setForm] = useState({
    dayOfWeek: 'MONDAY' as DayOfWeek,
    periodNumber: 1,
    subjectId: '',
    teacherId: '',
    roomNumber: 'SCI-301',
  });

  const loadData = useCallback(async () => {
    if (!canRead) return;
    const res = await apiFetch('/api/admin/timetable');
    if (res.ok) {
      const payload = (await res.json()) as TimetablePayload;
      setData(payload);
      if (!selectedSectionId && payload.sections.length > 0) {
        const defaultSec = payload.sections.find((s) => s.id === 'sec_g10_a') || payload.sections[0];
        setSelectedSectionId(defaultSec.id);
        setForm((f) => ({
          ...f,
          roomNumber: defaultSec.roomNumber,
          subjectId: payload.subjects[0]?.id || '',
          teacherId: payload.teachers[0]?.id || '',
        }));
      }
    }
  }, [apiFetch, canRead, selectedSectionId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Live pre-flight conflict check against ALL sections (teacher & room double-booking)
  const liveConflictWarning = useMemo(() => {
    if (!data || !selectedSectionId) return null;
    const teacherBusy = data.slots.find(
      (s) =>
        s.teacherId === form.teacherId &&
        s.dayOfWeek === form.dayOfWeek &&
        s.periodNumber === Number(form.periodNumber),
    );
    if (teacherBusy) {
      return `Teacher Conflict: ${teacherBusy.teacherName} is already teaching ${teacherBusy.subjectCode} (${teacherBusy.sectionLabel}) in ${form.dayOfWeek} Period ${form.periodNumber}.`;
    }
    const roomBusy = data.slots.find(
      (s) =>
        s.roomNumber.toUpperCase() === form.roomNumber.trim().toUpperCase() &&
        s.dayOfWeek === form.dayOfWeek &&
        s.periodNumber === Number(form.periodNumber),
    );
    if (roomBusy) {
      return `Room Conflict: Room ${roomBusy.roomNumber} is already booked by ${roomBusy.sectionLabel} in ${form.dayOfWeek} Period ${form.periodNumber}.`;
    }
    return null;
  }, [data, form, selectedSectionId]);

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflictError(null);
    const res = await apiFetch('/api/admin/timetable', {
      method: 'POST',
      body: JSON.stringify({
        sectionId: selectedSectionId,
        ...form,
        periodNumber: Number(form.periodNumber),
      }),
    });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      setConflictError(body.error || 'Unable to schedule slot.');
      pushToast({ tone: 'error', title: 'Scheduling Conflict Blocked', description: body.error });
      return;
    }
    pushToast({ tone: 'success', title: 'Timetable slot scheduled' });
    await loadData();
  };

  const handleDeleteSlot = async (slotId: string) => {
    const res = await apiFetch(`/api/admin/timetable/${slotId}`, { method: 'DELETE' });
    if (res.ok) {
      pushToast({ tone: 'info', title: 'Slot removed from timetable' });
      await loadData();
    }
  };

  const sectionSlots = (data?.slots || []).filter((s) => s.sectionId === selectedSectionId);

  return (
    <WorkspaceShell
      sectionTitle="Weekly Timetable & Conflict Detection"
      breadcrumb="Admin ERP / Timetable Builder"
    >
      {!canRead ? (
        <ModuleAccessDenied moduleName="Timetable Builder" />
      ) : !data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Section Switcher + Slot Builder */}
          <div className="bg-white border border-[#DCE3EC] rounded-md p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#002157]">
                  Class / Section Weekly Grid
                </h2>
                <p className="text-xs text-[#475569]">
                  Automatic conflict detection blocks teacher or room double-booking across all sections.
                </p>
              </div>
              <select
                aria-label="Select class section"
                value={selectedSectionId}
                onChange={(e) => {
                  const next = e.target.value;
                  setSelectedSectionId(next);
                  const found = data.sections.find((s) => s.id === next);
                  if (found) setForm((f) => ({ ...f, roomNumber: found.roomNumber }));
                }}
                className="px-3.5 py-2 text-xs font-semibold border border-[#002157] rounded bg-white text-[#002157]"
              >
                {data.sections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.label}
                  </option>
                ))}
              </select>
            </div>

            {canWrite && (
              <form
                onSubmit={handleAddSlot}
                className="p-4 rounded bg-[#F6F8FB] border border-[#DCE3EC] space-y-3 text-xs"
              >
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                  <select
                    value={form.dayOfWeek}
                    onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value as DayOfWeek })}
                    className="px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                  <select
                    value={form.periodNumber}
                    onChange={(e) => setForm({ ...form, periodNumber: Number(e.target.value) })}
                    className="px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                  >
                    {PERIODS.map((p) => (
                      <option key={p} value={p}>
                        Period {p} ({data.periodTimes[p]?.start})
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    value={form.subjectId}
                    onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                    className="px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                  >
                    {data.subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.code} · {sub.name}
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    value={form.teacherId}
                    onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                    className="px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                  >
                    {data.teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={form.roomNumber}
                    onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                    placeholder="Room (e.g. SCI-301)"
                    className="px-2.5 py-2 border border-[#DCE3EC] rounded font-mono bg-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-[#002157] text-white font-semibold hover:bg-[#0B2D6B] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Slot
                  </button>
                </div>

                {(liveConflictWarning || conflictError) && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 p-3 rounded bg-[#FEF2F2] border border-[#DC2626]/35 text-[#991B1B]"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{conflictError || liveConflictWarning}</span>
                  </div>
                )}
              </form>
            )}
          </div>

          {/* Weekly Timetable Matrix */}
          <div className="bg-white border border-[#DCE3EC] rounded-md p-5 overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#DCE3EC] font-mono text-[#64748B]">
                  <th className="py-2.5 pr-3 w-32">Period / Time</th>
                  {DAYS.map((d) => (
                    <th key={d} className="py-2.5 px-2.5 text-[#002157]">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7]">
                {PERIODS.map((period) => (
                  <tr key={period}>
                    <td className="py-3 pr-3 align-top font-mono">
                      <p className="font-semibold text-[#002157]">Period {period}</p>
                      <p className="text-[10px] text-[#64748B] tabular-nums">
                        {data.periodTimes[period]?.start} – {data.periodTimes[period]?.end}
                      </p>
                    </td>
                    {DAYS.map((day) => {
                      const slot = sectionSlots.find(
                        (s) => s.dayOfWeek === day && s.periodNumber === period,
                      );
                      return (
                        <td key={day} className="p-2 align-top w-1/5">
                          {slot ? (
                            <div className="p-2.5 rounded border border-[#DCE3EC] bg-[#F6F8FB] space-y-1 relative group">
                              <div className="flex items-start justify-between gap-1">
                                <span className="font-mono text-[11px] font-semibold text-[#8A6710]">
                                  {slot.subjectCode}
                                </span>
                                {canWrite && (
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteSlot(slot.id)}
                                    aria-label="Remove slot"
                                    className="text-[#991B1B] opacity-60 hover:opacity-100 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                              <p className="font-semibold text-[#002157] leading-tight">
                                {slot.subjectName}
                              </p>
                              <p className="text-[11px] text-[#475569]">{slot.teacherName}</p>
                              <p className="font-mono text-[10px] text-[#64748B]">Room {slot.roomNumber}</p>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setForm((f) => ({ ...f, dayOfWeek: day, periodNumber: period }))
                              }
                              className="w-full h-20 rounded border border-dashed border-[#DCE3EC] text-[11px] text-[#94A3B8] hover:border-[#002157] hover:text-[#002157] transition-colors cursor-pointer"
                            >
                              + Select Slot
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
