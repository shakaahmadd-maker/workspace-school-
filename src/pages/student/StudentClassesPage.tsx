import { BookOpen, Calendar, Download, ExternalLink, Mail } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AdminLoadingSkeleton } from '../../components/admin/AdminPrimitives.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';
import type { DayOfWeek, TimetableSlotItem } from '../../shared/adminTypes.ts';
import type { StudyResourceItem } from '../../shared/phase3Types.ts';

interface StudentClassesPayload {
  timetable: TimetableSlotItem[];
  subjects: Array<{
    subjectId: string;
    code: string;
    name: string;
    creditHours: number;
    teacherName: string;
    teacherEmail: string;
  }>;
  resources: StudyResourceItem[];
}

const DAYS: DayOfWeek[] = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'];
const PERIODS = [1, 2, 3, 4, 5, 6];

export function StudentClassesPage() {
  const { apiFetch } = useAuth();
  const [data, setData] = useState<StudentClassesPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch('/api/student/classes')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: StudentClassesPayload | null) => {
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
    <WorkspaceShell
      sectionTitle="My Classes, Timetable & Study Resources"
      breadcrumb="Cornerstone School / Student / Classes"
    >
      {loading || !data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Enrolled Subjects & Faculty */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.subjects.map((subj) => (
              <div
                key={subj.subjectId}
                className="bg-white border border-[#DCE3EC] border-t-2 border-t-[#002157] rounded-md p-4 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-semibold text-[#002157]">{subj.code}</span>
                  <span className="text-[#8A6710]">{subj.creditHours} Credits</span>
                </div>
                <h3 className="font-serif text-base font-semibold text-[#002157]">{subj.name}</h3>
                <div className="pt-2 border-t border-[#EEF2F7] text-xs text-[#475569] space-y-0.5">
                  <p className="font-semibold text-[#0F172A]">{subj.teacherName}</p>
                  {subj.teacherEmail && (
                    <p className="flex items-center gap-1 text-[11px] text-[#64748B]">
                      <Mail className="w-3 h-3" /> {subj.teacherEmail}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Weekly Timetable Grid */}
          <div className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EEF2F7] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#002157]" />
              <h3 className="font-serif text-base font-semibold text-[#002157]">
                Weekly Class Timetable
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#002157] text-white">
                    <th className="px-3 py-2.5 border-r border-white/15 w-24">Period</th>
                    {DAYS.map((d) => (
                      <th key={d} className="px-3 py-2.5 border-r border-white/15 min-w-[140px]">
                        {d}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE3EC]">
                  {PERIODS.map((p) => (
                    <tr key={p}>
                      <td className="px-3 py-3 font-mono font-semibold bg-[#F6F8FB] text-[#002157] border-r border-[#DCE3EC]">
                        Period {p}
                      </td>
                      {DAYS.map((day) => {
                        const slot = data.timetable.find(
                          (s) => s.dayOfWeek === day && s.periodNumber === p,
                        );
                        return (
                          <td
                            key={day}
                            className="px-3 py-2.5 border-r border-[#DCE3EC] align-top"
                          >
                            {slot ? (
                              <div className="space-y-0.5">
                                <p className="font-semibold text-[#002157]">{slot.subjectCode}</p>
                                <p className="text-[11px] text-[#475569] truncate">
                                  {slot.teacherName}
                                </p>
                                <p className="text-[10px] font-mono text-[#8A6710]">
                                  {slot.startTime} · Rm {slot.roomNumber}
                                </p>
                              </div>
                            ) : (
                              <span className="text-[#CBD5E1]">—</span>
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

          {/* Downloadable Study Notes & Lesson Materials */}
          <div className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EEF2F7] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#002157]" />
              <h3 className="font-serif text-base font-semibold text-[#002157]">
                Downloadable Study Notes & Worksheets ({data.resources.length})
              </h3>
            </div>
            <div className="divide-y divide-[#EEF2F7]">
              {data.resources.length === 0 ? (
                <p className="p-6 text-xs text-[#64748B] text-center">
                  No study materials uploaded for your section yet.
                </p>
              ) : (
                data.resources.map((item) => (
                  <div
                    key={item.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[#EEF2F7] text-[#002157]">
                          {item.subjectCode}
                        </span>
                        <span className="text-[11px] font-semibold text-[#8A6710]">
                          {item.resourceType.replace('_', ' ')}
                        </span>
                        <span className="text-[11px] text-[#64748B]">by {item.teacherName}</span>
                      </div>
                      <h4 className="text-sm font-semibold text-[#002157]">{item.title}</h4>
                      <p className="text-xs text-[#475569]">{item.description}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.fileAssetId && (
                        <a
                          href={`/api/files/${item.fileAssetId}`}
                          download={item.fileName}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B]"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download PDF</span>
                        </a>
                      )}
                      {item.externalUrl && (
                        <a
                          href={item.externalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold border border-[#002157] text-[#002157] hover:bg-[#EEF2F7]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open Reference</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
