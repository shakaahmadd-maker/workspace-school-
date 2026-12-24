import { Award, Download, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AdminLoadingSkeleton } from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';
import { downloadOfficialReportCardPdf, downloadSinglePublishedResultPdf } from '../../lib/phase3Pdfs.ts';
import type { PublishedResultCard } from '../../shared/phase3Types.ts';

interface StudentLedgerPayload {
  student: {
    id: string;
    fullName: string;
    email: string;
    rollNumber?: string;
    admissionNo?: string;
    gradeName?: string;
    sectionName?: string;
    guardianName?: string;
  };
  activeSession: { name: string };
  attendance: {
    percentage: number;
    present: number;
    late: number;
    absent: number;
    excused: number;
    totalDays: number;
  };
  subjects: Array<{
    ledgerId: string;
    termName: string;
    sessionCode: string;
    subjectCode: string;
    subjectName: string;
    teacherName: string;
    isLocked: boolean;
    rawObtained: number;
    rawMax: number;
    weightedPercentage: number;
    classAverage: number;
    letterGrade: string;
    gpa: number;
    rank: number;
    assessments: Array<{
      title: string;
      category: string;
      score: number | null;
      maxMarks: number;
      weightage: number;
    }>;
  }>;
  publishedResultCards?: PublishedResultCard[];
  summary: {
    overallPercentage: number;
    overallGrade: string;
    overallGpa: number;
    overallRank: number;
    classSize: number;
    verificationCode: string;
  };
}

export function StudentLedgerPage() {
  const { apiFetch } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<StudentLedgerPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch('/api/student/ledger')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: StudentLedgerPayload | null) => {
        if (active && json) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const handleDownloadReportCard = async () => {
    if (!data) return;
    setDownloading(true);
    try {
      await downloadOfficialReportCardPdf({
        student: data.student,
        sessionName: data.activeSession.name,
        attendance: data.attendance,
        subjects: data.subjects,
        summary: data.summary,
      });
      toast('success', 'Official Report Card PDF with verification QR downloaded.');
    } catch {
      toast('error', 'Failed to generate Report Card PDF.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <WorkspaceShell
      sectionTitle="Academic Progress & Official Report Card"
      breadcrumb="Cornerstone School / Student / Progress & Report Card"
    >
      {loading || !data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Header & Download CTA */}
          <div className="bg-[#002157] text-white rounded-md p-6 border-b-4 border-[#F4B41A] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#F4B41A]">
                {data.activeSession.name} · VERIFICATION CODE: {data.summary.verificationCode}
              </p>
              <h2 className="font-serif text-2xl font-medium mt-1">
                {data.student.fullName} — Academic Standing
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                {data.student.gradeName} · {data.student.sectionName} · Roll{' '}
                {data.student.rollNumber}
              </p>
            </div>
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadReportCard}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded text-xs font-semibold bg-[#F4B41A] text-[#002157] hover:bg-[#e5a610] cursor-pointer shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>
                {downloading ? 'Generating PDF...' : 'Download Live Ledger Report Card (PDF)'}
              </span>
            </button>
          </div>

          {/* Official Dispatched Result Cards Inbox (from Admin / Master Excel Bulk PDF Dispatch) */}
          {data.publishedResultCards && data.publishedResultCards.length > 0 && (
            <section className="bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#002157]">
                    Official Dispatched Term Result Cards (PDF)
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Published directly from the Master Examination Register with QR verification
                  </p>
                </div>
              </div>
              <div className="divide-y divide-[#EEF2F7]">
                {data.publishedResultCards.map((card) => (
                  <div
                    key={card.id}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-[#002157]">
                        {card.termName} — {card.gradeName} ({card.sectionName})
                      </p>
                      <p className="text-xs text-[#475569] font-mono tabular-nums">
                        Total: {card.totalObtained}/{card.totalMax} ({card.percentage}%) · Grade{' '}
                        {card.letterGrade} · Rank #{card.sectionRank}/{card.sectionSize} · Sent{' '}
                        {new Date(card.sentAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await downloadSinglePublishedResultPdf(card);
                        toast('success', `Downloaded Official PDF for ${card.termName}.`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#F4B41A]" />
                      <span>Download Official Result PDF</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs text-[#64748B]">Overall Average</p>
              <p className="font-serif text-2xl font-semibold text-[#002157] mt-1">
                {data.summary.overallPercentage.toFixed(1)}%
              </p>
              <p className="text-xs text-[#8A6710] font-semibold mt-0.5">
                Grade {data.summary.overallGrade}
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs text-[#64748B]">Cumulative GPA</p>
              <p className="font-serif text-2xl font-semibold text-[#002157] mt-1">
                {data.summary.overallGpa.toFixed(2)}
              </p>
              <p className="text-xs text-[#64748B] mt-0.5">4.00 Collegiate Scale</p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs text-[#64748B]">Class Standing</p>
              <p className="font-serif text-2xl font-semibold text-[#002157] mt-1">
                Rank #{data.summary.overallRank}
              </p>
              <p className="text-xs text-[#64748B] mt-0.5">
                Out of {data.summary.classSize} section scholars
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs text-[#64748B]">Attendance Standing</p>
              <p className="font-serif text-2xl font-semibold text-emerald-700 mt-1">
                {data.attendance.percentage}%
              </p>
              <p className="text-xs text-[#64748B] mt-0.5">
                {data.attendance.present + data.attendance.late}/{data.attendance.totalDays} days
              </p>
            </div>
          </div>

          {/* Recharts Subject Performance vs Class Average */}
          {data.subjects.length > 0 && (
            <div className="bg-white border border-[#DCE3EC] rounded-md p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#002157]" />
                  <h3 className="font-serif text-base font-semibold text-[#002157]">
                    Subject Performance vs. Class Average
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-700">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified Transcript Data
                </span>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.subjects}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="subjectCode" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar
                      dataKey="weightedPercentage"
                      name="My Weighted %"
                      fill="#002157"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="classAverage"
                      name="Class Average %"
                      fill="#F4B41A"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Term-by-Term Marks Breakdown */}
          <div className="space-y-4">
            {data.subjects.map((subj) => (
              <div
                key={subj.ledgerId}
                className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden"
              >
                <div className="px-5 py-4 bg-[#F6F8FB] border-b border-[#DCE3EC] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#8A6710]">
                      {subj.subjectCode} · {subj.termName}
                    </p>
                    <h4 className="font-serif text-base font-semibold text-[#002157]">
                      {subj.subjectName}
                    </h4>
                    <p className="text-xs text-[#64748B]">Instructor: {subj.teacherName}</p>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <div className="text-right">
                      <p className="text-[#64748B]">Weighted %</p>
                      <p className="font-mono text-base font-bold text-[#002157]">
                        {subj.weightedPercentage.toFixed(1)}%
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[#64748B]">Grade / GPA</p>
                      <p className="font-mono text-base font-bold text-[#002157]">
                        {subj.letterGrade} ({subj.gpa.toFixed(2)})
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[#64748B]">Subject Rank</p>
                      <p className="font-mono text-base font-bold text-[#8A6710]">#{subj.rank}</p>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#EEF2F7] text-[#64748B] uppercase">
                      <tr>
                        <th className="px-5 py-2.5">Assessment Component</th>
                        <th className="px-5 py-2.5">Category</th>
                        <th className="px-5 py-2.5 text-right">Weight</th>
                        <th className="px-5 py-2.5 text-right">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F7]">
                      {subj.assessments.map((a, idx) => (
                        <tr key={idx}>
                          <td className="px-5 py-2.5 font-semibold text-[#0F172A]">{a.title}</td>
                          <td className="px-5 py-2.5 font-mono text-[#64748B]">{a.category}</td>
                          <td className="px-5 py-2.5 text-right font-mono">{a.weightage}%</td>
                          <td className="px-5 py-2.5 text-right font-mono font-semibold text-[#002157]">
                            {a.score !== null ? `${a.score} / ${a.maxMarks}` : 'Pending'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
