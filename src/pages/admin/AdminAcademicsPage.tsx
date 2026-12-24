import { ArrowUpRight, Lock, Plus, Trash2, Unlock } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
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
  ClassGradeItem,
  GradebookLedgerItem,
  SectionItem,
  StudentEnrollmentRecord,
  SubjectItem,
  TeacherAssignmentItem,
} from '../../shared/adminTypes.ts';
import type { AcademicSessionItem, UserPublic } from '../../shared/types.ts';

interface AcademicsPayload {
  sessions: AcademicSessionItem[];
  classes: ClassGradeItem[];
  sections: SectionItem[];
  subjects: SubjectItem[];
  teacherAssignments: TeacherAssignmentItem[];
  enrollments: StudentEnrollmentRecord[];
  gradebookLedgers: GradebookLedgerItem[];
  teachers: UserPublic[];
  students: UserPublic[];
}

export function AdminAcademicsPage() {
  usePageMeta('Academics, Promotion & Gradebooks | Cornerstone School ERP');
  const { user, apiFetch } = useAuth();
  const { pushToast } = useToast();

  const canRead = hasModuleAccess(user, 'ACADEMICS', 'read');
  const canWrite = hasModuleAccess(user, 'ACADEMICS', 'write');

  const [data, setData] = useState<AcademicsPayload | null>(null);
  const [tab, setTab] = useState<'structure' | 'assignments' | 'promotion' | 'locks'>('structure');

  // Form states
  const [sessionForm, setSessionForm] = useState({ code: '', name: '', startDate: '2027-08-24', endDate: '2028-06-15' });
  const [classForm, setClassForm] = useState({ name: '', level: 'HIGH' as ClassGradeItem['level'], orderIndex: 6 });
  const [sectionForm, setSectionForm] = useState({ classGradeId: '', name: '', roomNumber: '', capacity: 25 });
  const [subjectForm, setSubjectForm] = useState({ code: '', name: '', classGradeId: '', creditHours: 4 });
  const [assignForm, setAssignForm] = useState({ teacherId: '', sectionId: '', subjectId: '' });

  // Promotion Tool state
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [promoTarget, setPromoTarget] = useState({
    targetSessionId: '',
    targetGradeName: 'Grade 10 — O-Level',
    targetSectionName: 'Cedar (A)',
  });

  const loadData = useCallback(async () => {
    if (!canRead) return;
    const res = await apiFetch('/api/admin/academics');
    if (res.ok) {
      const payload = (await res.json()) as AcademicsPayload;
      setData(payload);
      if (payload.classes[0] && !sectionForm.classGradeId) {
        setSectionForm((s) => ({ ...s, classGradeId: payload.classes[0].id }));
        setSubjectForm((s) => ({ ...s, classGradeId: payload.classes[0].id }));
      }
      if (payload.sessions[0] && !promoTarget.targetSessionId) {
        setPromoTarget((p) => ({ ...p, targetSessionId: payload.sessions[0].id }));
      }
    }
  }, [apiFetch, canRead, promoTarget.targetSessionId, sectionForm.classGradeId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const submitPost = async (url: string, body: unknown, successTitle: string, onReset?: () => void) => {
    const res = await apiFetch(url, { method: 'POST', body: JSON.stringify(body) });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      pushToast({ tone: 'error', title: 'Action failed', description: json.error });
      return;
    }
    pushToast({ tone: 'success', title: successTitle });
    onReset?.();
    await loadData();
  };

  const handleToggleLock = async (ledger: GradebookLedgerItem) => {
    const res = await apiFetch(`/api/admin/academics/ledgers/${ledger.id}/lock`, { method: 'PATCH' });
    const json = (await res.json()) as { error?: string; ledger?: GradebookLedgerItem };
    if (!res.ok) {
      pushToast({ tone: 'error', title: 'Lock update failed', description: json.error });
      return;
    }
    pushToast({
      tone: 'success',
      title: json.ledger?.isLocked ? 'Gradebook Locked' : 'Gradebook Unlocked',
      description: `${ledger.subjectCode} (${ledger.sectionName}) updated and audited.`,
    });
    await loadData();
  };

  const handleBulkPromote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStudentIds.length === 0) {
      pushToast({ tone: 'error', title: 'No students selected', description: 'Select one or more students to promote.' });
      return;
    }
    await submitPost(
      '/api/admin/academics/promote',
      {
        studentIds: selectedStudentIds,
        ...promoTarget,
      },
      `Promoted ${selectedStudentIds.length} scholar(s)`,
      () => setSelectedStudentIds([]),
    );
  };

  return (
    <WorkspaceShell
      sectionTitle="Academic Structure, Promotion & Gradebook Locks"
      breadcrumb="Admin ERP / Academics"
    >
      {!canRead ? (
        <ModuleAccessDenied moduleName="Academics & Promotion" />
      ) : !data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Sub-module Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-[#DCE3EC] pb-3">
            {[
              { id: 'structure', label: 'Sessions, Classes & Sections' },
              { id: 'assignments', label: 'Subjects & Teacher Assignments' },
              { id: 'promotion', label: 'End-of-Session Promotion Tool' },
              { id: 'locks', label: 'Gradebook Lock Controls' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-colors ${
                  tab === t.id
                    ? 'bg-[#002157] text-white'
                    : 'bg-white border border-[#DCE3EC] text-[#002157] hover:bg-[#EEF2F7]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'structure' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Academic Sessions */}
              <section className="lg:col-span-5 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-4">
                <h2 className="font-serif text-lg font-semibold text-[#002157]">Academic Sessions</h2>
                <div className="divide-y divide-[#EEF2F7] text-xs">
                  {data.sessions.map((s) => (
                    <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[#002157]">{s.name}</p>
                        <p className="font-mono text-[11px] text-[#64748B]">
                          {s.startDate} → {s.endDate}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded border font-mono text-[10px] ${statusColorClass(s.status)}`}>
                          {s.status}
                        </span>
                        {canWrite && !s.isActive && (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await apiFetch(`/api/admin/academics/sessions/${s.id}/activate`, {
                                method: 'PATCH',
                              });
                              if (res.ok) {
                                pushToast({ tone: 'success', title: `Activated ${s.code}` });
                                await loadData();
                              }
                            }}
                            className="text-[11px] font-semibold text-[#002157] hover:underline cursor-pointer"
                          >
                            Set Active
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {canWrite && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submitPost('/api/admin/academics/sessions', sessionForm, 'Academic session created', () =>
                        setSessionForm({ code: '', name: '', startDate: '2027-08-24', endDate: '2028-06-15' }),
                      );
                    }}
                    className="pt-4 border-t border-[#EEF2F7] space-y-3 text-xs"
                  >
                    <p className="font-semibold text-[#002157]">Add Session</p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        required
                        placeholder="Code (2027-2028)"
                        value={sessionForm.code}
                        onChange={(e) => setSessionForm({ ...sessionForm, code: e.target.value })}
                        className="px-2.5 py-2 border border-[#DCE3EC] rounded"
                      />
                      <input
                        required
                        placeholder="Title"
                        value={sessionForm.name}
                        onChange={(e) => setSessionForm({ ...sessionForm, name: e.target.value })}
                        className="px-2.5 py-2 border border-[#DCE3EC] rounded"
                      />
                      <input
                        type="date"
                        required
                        value={sessionForm.startDate}
                        onChange={(e) => setSessionForm({ ...sessionForm, startDate: e.target.value })}
                        className="px-2.5 py-2 border border-[#DCE3EC] rounded"
                      />
                      <input
                        type="date"
                        required
                        value={sessionForm.endDate}
                        onChange={(e) => setSessionForm({ ...sessionForm, endDate: e.target.value })}
                        className="px-2.5 py-2 border border-[#DCE3EC] rounded"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#002157] text-white font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Create Session
                    </button>
                  </form>
                )}
              </section>

              {/* Classes & Sections */}
              <section className="lg:col-span-7 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-5">
                <h2 className="font-serif text-lg font-semibold text-[#002157]">Classes &amp; Sections</h2>
                <div className="space-y-3">
                  {data.classes.map((cls) => {
                    const clsSections = data.sections.filter((s) => s.classGradeId === cls.id);
                    return (
                      <div key={cls.id} className="p-3.5 rounded border border-[#DCE3EC] bg-[#F6F8FB]">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-semibold text-[#002157]">{cls.name}</p>
                          <span className="font-mono text-[11px] text-[#8A6710]">{cls.level}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {clsSections.map((sec) => (
                            <span
                              key={sec.id}
                              className="px-2.5 py-1 rounded bg-white border border-[#DCE3EC] text-xs font-mono text-[#334155]"
                            >
                              {sec.name} · Room {sec.roomNumber} (Cap {sec.capacity})
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {canWrite && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#EEF2F7] text-xs">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void submitPost('/api/admin/academics/classes', classForm, 'Class/Grade added', () =>
                          setClassForm({ name: '', level: 'HIGH', orderIndex: data.classes.length + 1 }),
                        );
                      }}
                      className="space-y-2.5"
                    >
                      <p className="font-semibold text-[#002157]">Add Class / Grade</p>
                      <input
                        required
                        placeholder="e.g. Grade 7 — Middle School"
                        value={classForm.name}
                        onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                        className="w-full px-2.5 py-2 border border-[#DCE3EC] rounded"
                      />
                      <select
                        value={classForm.level}
                        onChange={(e) => setClassForm({ ...classForm, level: e.target.value as ClassGradeItem['level'] })}
                        className="w-full px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                      >
                        <option value="PRE_SCHOOL">Pre-School</option>
                        <option value="PRIMARY">Primary</option>
                        <option value="MIDDLE">Middle</option>
                        <option value="HIGH">High School</option>
                      </select>
                      <button type="submit" className="px-3.5 py-2 rounded bg-[#002157] text-white font-semibold cursor-pointer">
                        Add Class
                      </button>
                    </form>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void submitPost('/api/admin/academics/sections', sectionForm, 'Section added', () =>
                          setSectionForm((s) => ({ ...s, name: '', roomNumber: '' })),
                        );
                      }}
                      className="space-y-2.5"
                    >
                      <p className="font-semibold text-[#002157]">Add Section</p>
                      <select
                        value={sectionForm.classGradeId}
                        onChange={(e) => setSectionForm({ ...sectionForm, classGradeId: e.target.value })}
                        className="w-full px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                      >
                        {data.classes.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          required
                          placeholder="Section (e.g. Elm B)"
                          value={sectionForm.name}
                          onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })}
                          className="px-2.5 py-2 border border-[#DCE3EC] rounded"
                        />
                        <input
                          required
                          placeholder="Room (HS-304)"
                          value={sectionForm.roomNumber}
                          onChange={(e) => setSectionForm({ ...sectionForm, roomNumber: e.target.value })}
                          className="px-2.5 py-2 border border-[#DCE3EC] rounded"
                        />
                      </div>
                      <button type="submit" className="px-3.5 py-2 rounded bg-[#002157] text-white font-semibold cursor-pointer">
                        Add Section
                      </button>
                    </form>
                  </div>
                )}
              </section>
            </div>
          )}

          {tab === 'assignments' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <section className="lg:col-span-5 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-4">
                <h2 className="font-serif text-lg font-semibold text-[#002157]">Subjects Catalog</h2>
                <div className="divide-y divide-[#EEF2F7] text-xs">
                  {data.subjects.map((sub) => (
                    <div key={sub.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-[#002157]">{sub.name}</p>
                        <p className="font-mono text-[11px] text-[#8A6710]">{sub.code}</p>
                      </div>
                      <span className="font-mono text-[#64748B]">{sub.creditHours} hrs/wk</span>
                    </div>
                  ))}
                </div>
                {canWrite && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submitPost('/api/admin/academics/subjects', subjectForm, 'Subject added', () =>
                        setSubjectForm((s) => ({ ...s, code: '', name: '' })),
                      );
                    }}
                    className="pt-4 border-t border-[#EEF2F7] space-y-2.5 text-xs"
                  >
                    <p className="font-semibold text-[#002157]">New Subject</p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        placeholder="Code (CHM-10)"
                        value={subjectForm.code}
                        onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                        className="px-2.5 py-2 border border-[#DCE3EC] rounded font-mono"
                      />
                      <select
                        value={subjectForm.classGradeId}
                        onChange={(e) => setSubjectForm({ ...subjectForm, classGradeId: e.target.value })}
                        className="px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                      >
                        {data.classes.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <input
                      required
                      placeholder="Subject Name"
                      value={subjectForm.name}
                      onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                      className="w-full px-2.5 py-2 border border-[#DCE3EC] rounded"
                    />
                    <button type="submit" className="px-3.5 py-2 rounded bg-[#002157] text-white font-semibold cursor-pointer">
                      Add Subject
                    </button>
                  </form>
                )}
              </section>

              <section className="lg:col-span-7 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-4">
                <h2 className="font-serif text-lg font-semibold text-[#002157]">
                  Teacher-to-Subject Assignments
                </h2>

                {canWrite && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submitPost('/api/admin/academics/assignments', assignForm, 'Teacher assigned');
                    }}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 p-3.5 rounded bg-[#F6F8FB] border border-[#DCE3EC] text-xs"
                  >
                    <select
                      required
                      value={assignForm.teacherId}
                      onChange={(e) => setAssignForm({ ...assignForm, teacherId: e.target.value })}
                      className="px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                    >
                      <option value="">Select Teacher</option>
                      {data.teachers.map((t) => (
                        <option key={t.id} value={t.id}>{t.fullName}</option>
                      ))}
                    </select>
                    <select
                      required
                      value={assignForm.sectionId}
                      onChange={(e) => setAssignForm({ ...assignForm, sectionId: e.target.value })}
                      className="px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                    >
                      <option value="">Select Section</option>
                      {data.sections.map((s) => {
                        const cls = data.classes.find((c) => c.id === s.classGradeId);
                        return (
                          <option key={s.id} value={s.id}>
                            {cls?.name} · {s.name}
                          </option>
                        );
                      })}
                    </select>
                    <select
                      required
                      value={assignForm.subjectId}
                      onChange={(e) => setAssignForm({ ...assignForm, subjectId: e.target.value })}
                      className="px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                    >
                      <option value="">Select Subject</option>
                      {data.subjects.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.code} · {sub.name}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="px-3.5 py-2 rounded bg-[#002157] text-white font-semibold cursor-pointer">
                      Assign
                    </button>
                  </form>
                )}

                <div className="divide-y divide-[#EEF2F7] text-xs">
                  {data.teacherAssignments.map((a) => (
                    <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[#002157]">{a.teacherName}</p>
                        <p className="text-[#475569]">
                          {a.subjectLabel} · <span className="font-mono text-[#8A6710]">{a.sectionLabel}</span>
                        </p>
                      </div>
                      {canWrite && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await apiFetch(`/api/admin/academics/assignments/${a.id}`, { method: 'DELETE' });
                            if (res.ok) {
                              pushToast({ tone: 'info', title: 'Assignment removed' });
                              await loadData();
                            }
                          }}
                          className="p-1.5 rounded text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                          title="Remove assignment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === 'promotion' && (
            <div className="space-y-6">
              <form
                onSubmit={handleBulkPromote}
                className="bg-white border border-[#DCE3EC] rounded-md p-6 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-lg font-semibold text-[#002157]">
                      End-of-Session Bulk Student Promotion Tool
                    </h2>
                    <p className="text-xs text-[#475569] mt-0.5">
                      Promotes selected scholars to the target session &amp; grade while preserving all prior enrollment history and report cards.
                    </p>
                  </div>
                  {canWrite && (
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#002157] text-white text-xs font-semibold hover:bg-[#0B2D6B] cursor-pointer"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                      <span>Promote Selected ({selectedStudentIds.length})</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded bg-[#F6F8FB] border border-[#DCE3EC] text-xs">
                  <div>
                    <label className="block font-semibold text-[#002157] mb-1">Target Session</label>
                    <select
                      value={promoTarget.targetSessionId}
                      onChange={(e) => setPromoTarget({ ...promoTarget, targetSessionId: e.target.value })}
                      className="w-full px-3 py-2 border border-[#DCE3EC] rounded bg-white"
                    >
                      {data.sessions.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#002157] mb-1">Target Class / Grade</label>
                    <select
                      value={promoTarget.targetGradeName}
                      onChange={(e) => setPromoTarget({ ...promoTarget, targetGradeName: e.target.value })}
                      className="w-full px-3 py-2 border border-[#DCE3EC] rounded bg-white"
                    >
                      {data.classes.map((c) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#002157] mb-1">Target Section</label>
                    <input
                      required
                      value={promoTarget.targetSectionName}
                      onChange={(e) => setPromoTarget({ ...promoTarget, targetSectionName: e.target.value })}
                      className="w-full px-3 py-2 border border-[#DCE3EC] rounded bg-white"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#DCE3EC] font-mono text-[#64748B]">
                        <th className="py-2 pr-2 w-8">
                          <input
                            type="checkbox"
                            checked={selectedStudentIds.length === data.students.length && data.students.length > 0}
                            onChange={(e) =>
                              setSelectedStudentIds(e.target.checked ? data.students.map((s) => s.id) : [])
                            }
                          />
                        </th>
                        <th className="py-2 px-3">Student</th>
                        <th className="py-2 px-3">Roll No</th>
                        <th className="py-2 pl-3">Current Placement</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F7]">
                      {data.students.map((st) => (
                        <tr key={st.id}>
                          <td className="py-2.5 pr-2">
                            <input
                              type="checkbox"
                              checked={selectedStudentIds.includes(st.id)}
                              onChange={(e) =>
                                setSelectedStudentIds((prev) =>
                                  e.target.checked ? [...prev, st.id] : prev.filter((id) => id !== st.id),
                                )
                              }
                            />
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#002157]">{st.fullName}</td>
                          <td className="py-2.5 px-3 font-mono text-[#8A6710]">
                            {st.studentProfile?.rollNumber}
                          </td>
                          <td className="py-2.5 pl-3 text-[#475569]">
                            {st.studentProfile?.gradeName} · {st.studentProfile?.sectionName}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </form>

              {/* Preserved Historical Enrollment Ledger */}
              <div className="bg-white border border-[#DCE3EC] rounded-md p-6 space-y-3">
                <h3 className="font-serif text-base font-semibold text-[#002157]">
                  Session-by-Session Enrollment History ({data.enrollments.length} records)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#DCE3EC] font-mono text-[#64748B]">
                        <th className="py-2 pr-3">Session</th>
                        <th className="py-2 px-3">Student</th>
                        <th className="py-2 px-3">Roll No</th>
                        <th className="py-2 px-3">Grade &amp; Section</th>
                        <th className="py-2 pl-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F7]">
                      {data.enrollments.slice(0, 12).map((enr) => (
                        <tr key={enr.id}>
                          <td className="py-2.5 pr-3 font-mono text-[#002157]">{enr.sessionCode}</td>
                          <td className="py-2.5 px-3 font-medium text-[#002157]">{enr.studentName}</td>
                          <td className="py-2.5 px-3 font-mono text-[#64748B]">{enr.rollNumber}</td>
                          <td className="py-2.5 px-3 text-[#475569]">
                            {enr.gradeName} · {enr.sectionName}
                          </td>
                          <td className="py-2.5 pl-3">
                            <span className={`px-2 py-0.5 rounded border font-mono text-[10px] ${statusColorClass(enr.status)}`}>
                              {enr.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'locks' && (
            <div className="bg-white border border-[#DCE3EC] rounded-md p-6 space-y-4">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#002157]">
                  Term Gradebook Lock Controls
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Locking a ledger prevents silent edits to finalized exam marks. Every lock/unlock action is recorded in Audit Logs.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE3EC] font-mono text-[#64748B]">
                      <th className="py-2.5 pr-3">Subject &amp; Term</th>
                      <th className="py-2.5 px-3">Class / Section</th>
                      <th className="py-2.5 px-3">Faculty</th>
                      <th className="py-2.5 px-3">Lock State</th>
                      <th className="py-2.5 pl-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F7]">
                    {data.gradebookLedgers.map((ldg) => (
                      <tr key={ldg.id}>
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-[#002157]">
                            {ldg.subjectCode} · {ldg.subjectName}
                          </p>
                          <p className="text-[11px] text-[#64748B]">{ldg.termName}</p>
                        </td>
                        <td className="py-3 px-3 text-[#475569]">
                          {ldg.gradeName} · {ldg.sectionName}
                        </td>
                        <td className="py-3 px-3 text-[#002157]">{ldg.teacherName}</td>
                        <td className="py-3 px-3">
                          {ldg.isLocked ? (
                            <div>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FEF2F2] border border-[#DC2626]/25 text-[#991B1B] font-mono text-[10px]">
                                <Lock className="w-3 h-3" /> LOCKED
                              </span>
                              {ldg.lockedBy && (
                                <p className="text-[10px] text-[#64748B] mt-0.5">by {ldg.lockedBy}</p>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F0FDF4] border border-[#15803D]/25 text-[#15803D] font-mono text-[10px]">
                              <Unlock className="w-3 h-3" /> OPEN FOR ENTRY
                            </span>
                          )}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          {canWrite && (
                            <button
                              type="button"
                              onClick={() => void handleToggleLock(ldg)}
                              className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                                ldg.isLocked
                                  ? 'border border-[#002157] text-[#002157] hover:bg-[#EEF2F7]'
                                  : 'bg-[#002157] text-white hover:bg-[#0B2D6B]'
                              }`}
                            >
                              {ldg.isLocked ? 'Unlock Ledger' : 'Lock Final Marks'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </WorkspaceShell>
  );
}
