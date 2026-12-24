import { Eye, Mail, Phone, Search, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AdminLoadingSkeleton, AdminModal } from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';

interface RosterStudent {
  id: string;
  fullName: string;
  email: string;
  rollNumber: string;
  admissionNo: string;
  familyGroupId: string | null;
  gradeName: string;
  sectionName: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string;
  attendancePct: number;
  presentDays: number;
  totalAttendanceDays: number;
  avgPercentage: number;
  letterGrade: string;
  gpa: number;
}

interface SectionRoster {
  sectionId: string;
  sectionName: string;
  gradeName: string;
  roomNumber: string;
  capacity: number;
  subjects: Array<{ subjectId: string; subjectLabel: string; teacherName: string }>;
  students: RosterStudent[];
}

interface StudentProfileDetail {
  student: {
    id: string;
    fullName: string;
    email: string;
    rollNumber: string;
    admissionNo: string;
    gradeName: string;
    sectionName: string;
    guardianName: string;
    guardianPhone: string;
    guardianEmail: string;
  };
  attendance: {
    percentage: number;
    present: number;
    late: number;
    absent: number;
    excused: number;
    totalDays: number;
  };
  recentAttendance: Array<{ date: string; status: string; remarks?: string }>;
  subjectPerformance: Array<{
    ledgerId: string;
    subjectCode: string;
    subjectName: string;
    termName: string;
    weightedPercentage: number;
    letterGrade: string;
    gpa: number;
    rank: number;
    classSize: number;
  }>;
  recentTestSubmissions: Array<{
    id: string;
    testTitle: string;
    subjectCode: string;
    status: string;
    totalScore: number;
    totalMarks: number;
    percentage: number;
  }>;
}

export function TeacherClassesPage() {
  const { apiFetch } = useAuth();
  const { toast } = useToast();
  const [sections, setSections] = useState<SectionRoster[]>([]);
  const [activeSectionId, setActiveSectionId] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedProfile, setSelectedProfile] = useState<StudentProfileDetail | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch('/api/teacher/classes')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { sections: SectionRoster[] } | null) => {
        if (active && json) {
          setSections(json.sections);
          if (json.sections[0]) setActiveSectionId(json.sections[0].sectionId);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const activeSection = sections.find((s) => s.sectionId === activeSectionId) || sections[0];
  const filteredStudents = (activeSection?.students || []).filter((st) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      st.fullName.toLowerCase().includes(q) ||
      st.rollNumber.toLowerCase().includes(q) ||
      st.guardianName.toLowerCase().includes(q)
    );
  });

  const openProfile = async (studentId: string) => {
    setProfileLoading(true);
    try {
      const res = await apiFetch(`/api/teacher/students/${studentId}`);
      if (!res.ok) throw new Error('Unable to load student profile.');
      const json = (await res.json()) as StudentProfileDetail;
      setSelectedProfile(json);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to open profile.');
    } finally {
      setProfileLoading(false);
    }
  };

  return (
    <WorkspaceShell
      sectionTitle="Classes & Student Rosters"
      breadcrumb="Cornerstone School / Teacher / Classes"
    >
      {loading ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Section Switcher Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sections.map((sec) => {
              const isSelected = sec.sectionId === activeSection?.sectionId;
              return (
                <button
                  key={sec.sectionId}
                  type="button"
                  onClick={() => setActiveSectionId(sec.sectionId)}
                  className={`text-left p-4 rounded-md border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#002157] text-white border-[#002157]'
                      : 'bg-white text-[#0F172A] border-[#DCE3EC] hover:border-[#002157]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-mono ${isSelected ? 'text-[#F4B41A]' : 'text-[#8A6710]'}`}
                    >
                      Room {sec.roomNumber}
                    </span>
                    <span className="text-xs font-semibold">
                      {sec.students.length} / {sec.capacity} Scholars
                    </span>
                  </div>
                  <p className="font-serif text-base font-semibold mt-1">{sec.gradeName}</p>
                  <p className={`text-xs mt-0.5 ${isSelected ? 'text-slate-200' : 'text-[#64748B]'}`}>
                    Section {sec.sectionName} · {sec.subjects.map((s) => s.subjectLabel.split(' · ')[0]).join(', ')}
                  </p>
                </button>
              );
            })}
          </div>

          {activeSection && (
            <div className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden">
              <div className="px-5 py-4 border-b border-[#EEF2F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#002157]" />
                  <div>
                    <h2 className="font-serif text-base font-semibold text-[#002157]">
                      {activeSection.gradeName} · {activeSection.sectionName}
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Click any scholar to inspect their Individual Performance Profile
                    </p>
                  </div>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search student, roll no, guardian..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#DCE3EC] rounded focus:outline-none focus:border-[#002157]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F6F8FB] border-b border-[#DCE3EC] text-xs uppercase text-[#475569]">
                    <tr>
                      <th className="px-5 py-3">Roll No</th>
                      <th className="px-5 py-3">Student</th>
                      <th className="px-5 py-3">Parent / Guardian</th>
                      <th className="px-5 py-3">Attendance</th>
                      <th className="px-5 py-3">Avg / GPA</th>
                      <th className="px-5 py-3 text-right">Profile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F7]">
                    {filteredStudents.map((st) => (
                      <tr key={st.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-5 py-3 font-mono text-xs font-semibold text-[#002157]">
                          {st.rollNumber}
                        </td>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-[#002157]">{st.fullName}</p>
                          <p className="text-xs text-[#64748B]">{st.email}</p>
                        </td>
                        <td className="px-5 py-3">
                          <p className="text-xs font-semibold text-[#0F172A]">{st.guardianName}</p>
                          <p className="text-[11px] text-[#64748B]">{st.guardianPhone}</p>
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`text-xs font-semibold ${
                              st.attendancePct < 75 ? 'text-[#991B1B]' : 'text-emerald-700'
                            }`}
                          >
                            {st.attendancePct}%
                          </span>
                          <span className="text-[11px] text-[#64748B] ml-1">
                            ({st.presentDays}/{st.totalAttendanceDays})
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <span className="font-mono text-xs font-semibold text-[#002157]">
                            {st.avgPercentage}% ({st.letterGrade})
                          </span>
                          <span className="text-[11px] text-[#64748B] block">
                            GPA {st.gpa.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openProfile(st.id)}
                            disabled={profileLoading}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold border border-[#DCE3EC] text-[#002157] hover:bg-[#002157] hover:text-white transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Performance</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Individual Student Performance Profile Modal */}
          <AdminModal
            open={Boolean(selectedProfile)}
            onClose={() => setSelectedProfile(null)}
            title={
              selectedProfile
                ? `${selectedProfile.student.fullName} — Performance Profile`
                : 'Student Performance'
            }
            maxWidth="max-w-3xl"
          >
            {selectedProfile && (
              <div className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4 bg-[#F6F8FB] border border-[#DCE3EC] rounded-md p-4">
                  <div className="space-y-1 text-xs">
                    <p className="font-mono text-[#8A6710] font-semibold">
                      {selectedProfile.student.rollNumber} · {selectedProfile.student.admissionNo}
                    </p>
                    <p className="text-sm font-semibold text-[#002157]">
                      {selectedProfile.student.gradeName} · {selectedProfile.student.sectionName}
                    </p>
                    <p className="text-[#475569] flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" />
                      <span>{selectedProfile.student.email}</span>
                    </p>
                  </div>
                  <div className="space-y-1 text-xs">
                    <p className="font-semibold text-[#002157]">
                      Guardian: {selectedProfile.student.guardianName}
                    </p>
                    <p className="text-[#475569] flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{selectedProfile.student.guardianPhone}</span>
                    </p>
                    <p className="text-[#475569]">{selectedProfile.student.guardianEmail}</p>
                  </div>
                </div>

                {/* Attendance Breakdown */}
                <div className="grid grid-cols-4 gap-3 text-center">
                  <div className="p-3 rounded border border-[#DCE3EC]">
                    <p className="text-[11px] text-[#64748B]">Attendance</p>
                    <p className="font-serif text-lg font-semibold text-[#002157]">
                      {selectedProfile.attendance.percentage}%
                    </p>
                  </div>
                  <div className="p-3 rounded border border-[#DCE3EC]">
                    <p className="text-[11px] text-[#64748B]">Present</p>
                    <p className="font-serif text-lg font-semibold text-emerald-700">
                      {selectedProfile.attendance.present}
                    </p>
                  </div>
                  <div className="p-3 rounded border border-[#DCE3EC]">
                    <p className="text-[11px] text-[#64748B]">Late</p>
                    <p className="font-serif text-lg font-semibold text-amber-700">
                      {selectedProfile.attendance.late}
                    </p>
                  </div>
                  <div className="p-3 rounded border border-[#DCE3EC]">
                    <p className="text-[11px] text-[#64748B]">Absent</p>
                    <p className="font-serif text-lg font-semibold text-[#991B1B]">
                      {selectedProfile.attendance.absent}
                    </p>
                  </div>
                </div>

                {/* Subject Performance Chart */}
                {selectedProfile.subjectPerformance.length > 0 && (
                  <div className="border border-[#DCE3EC] rounded-md p-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#002157] mb-3">
                      Subject Weighted Percentage Comparison
                    </h4>
                    <div className="h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={selectedProfile.subjectPerformance}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="subjectCode" tick={{ fontSize: 11 }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="weightedPercentage" fill="#002157" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Subject Ledger Table */}
                <div className="border border-[#DCE3EC] rounded-md overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F6F8FB] border-b border-[#DCE3EC] text-[#475569]">
                      <tr>
                        <th className="px-4 py-2.5">Subject</th>
                        <th className="px-4 py-2.5">Weighted %</th>
                        <th className="px-4 py-2.5">Grade</th>
                        <th className="px-4 py-2.5">GPA</th>
                        <th className="px-4 py-2.5 text-right">Rank</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F7]">
                      {selectedProfile.subjectPerformance.map((sp) => (
                        <tr key={sp.ledgerId}>
                          <td className="px-4 py-2.5 font-semibold text-[#002157]">
                            {sp.subjectCode} — {sp.subjectName}
                          </td>
                          <td className="px-4 py-2.5 font-mono">{sp.weightedPercentage}%</td>
                          <td className="px-4 py-2.5 font-semibold">{sp.letterGrade}</td>
                          <td className="px-4 py-2.5 font-mono">{sp.gpa.toFixed(2)}</td>
                          <td className="px-4 py-2.5 text-right font-mono">
                            #{sp.rank} / {sp.classSize}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Recent Tests */}
                {selectedProfile.recentTestSubmissions.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#002157]">
                      Recent Test Submissions
                    </h4>
                    <div className="space-y-2">
                      {selectedProfile.recentTestSubmissions.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between px-3.5 py-2.5 rounded border border-[#DCE3EC] text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[#002157]">{sub.testTitle}</p>
                            <p className="text-[#64748B]">
                              {sub.subjectCode} · {sub.status}
                            </p>
                          </div>
                          <span className="font-mono font-semibold text-[#002157]">
                            {sub.totalScore} / {sub.totalMarks} ({sub.percentage}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </AdminModal>
        </div>
      )}
    </WorkspaceShell>
  );
}
