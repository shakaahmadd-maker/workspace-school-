import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Layers,
  Search,
  Send,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminLoadingSkeleton } from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth, usePageMeta } from '../../lib/auth.tsx';
import {
  downloadBulkMasterResultsPdf,
  downloadSinglePublishedResultPdf,
} from '../../lib/phase3Pdfs.ts';
import {
  percentageToGradeAndGpa,
  type PublishedResultCard,
} from '../../shared/phase3Types.ts';
import type { ClassGradeItem } from '../../shared/adminTypes.ts';
import type { AcademicSessionItem } from '../../shared/types.ts';

type ClassLevel = ClassGradeItem['level'];

interface SectionSummaryItem {
  sectionId: string;
  classGradeId: string;
  gradeName: string;
  level: ClassLevel;
  sectionName: string;
  roomNumber: string;
  capacity: number;
  studentCount: number;
  publishedCount: number;
  pointsTotal: number;
}

interface StudentDirectoryItem {
  studentId: string;
  fullName: string;
  email: string;
  rollNumber: string;
  gradeName: string;
  sectionName: string;
  attendancePct: number;
  conductPoints: number;
}

interface MasterOverviewPayload {
  activeSession: AcademicSessionItem;
  classes: ClassGradeItem[];
  sections: SectionSummaryItem[];
  students: StudentDirectoryItem[];
  publishedResultCards: PublishedResultCard[];
}

interface StagedResultRow {
  rowKey: string;
  rowNumber: number;
  valid: boolean;
  issues: string[];
  studentId: string;
  rollNumber: string;
  studentName: string;
  gradeName: string;
  sectionName: string;
  subjects: Array<{ subjectName: string; obtained: number; maxMarks: number }>;
  totalObtained: number;
  totalMax: number;
  percentage: number;
  letterGrade: string;
  gpa: number;
  attendancePct: number;
  conductPoints: number;
  remarks: string;
}

const WING_TABS: Array<{ id: 'ALL' | ClassLevel; label: string }> = [
  { id: 'ALL', label: 'All Wings' },
  { id: 'PRE_SCHOOL', label: 'Pre-School' },
  { id: 'PRIMARY', label: 'Primary' },
  { id: 'MIDDLE', label: 'Middle School' },
  { id: 'HIGH', label: 'High & A-Level' },
];

export function AdminResultsPage() {
  usePageMeta('Master Results & Bulk PDF Distribution | Cornerstone School');
  const { apiFetch } = useAuth();
  const { toast } = useToast();

  const [overview, setOverview] = useState<MasterOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);

  // Multi-class & multi-section filters
  const [wingFilter, setWingFilter] = useState<'ALL' | ClassLevel>('ALL');
  const [gradeFilter, setGradeFilter] = useState<string>('ALL');
  const [sectionFilter, setSectionFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Staging & Bulk Dispatch state
  const [termName, setTermName] = useState('Autumn Term 2026');
  const [notifyPortal, setNotifyPortal] = useState(true);
  const [stagedRows, setStagedRows] = useState<StagedResultRow[]>([]);
  const [stagedSourceLabel, setStagedSourceLabel] = useState<string>('');
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [stagedSectionTab, setStagedSectionTab] = useState<string>('ALL');
  const [uploading, setUploading] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [lastDispatchedCards, setLastDispatchedCards] = useState<PublishedResultCard[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadOverview = useCallback(async () => {
    try {
      const res = await apiFetch('/api/admin/results/overview');
      if (!res.ok) throw new Error('Unable to load master results overview.');
      const json = (await res.json()) as MasterOverviewPayload;
      setOverview(json);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to load results hub.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, toast]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  // Derived Multi-Class / Multi-Section filtering
  const filteredSections = useMemo(() => {
    if (!overview) return [];
    const q = searchQuery.trim().toLowerCase();
    return overview.sections.filter((sec) => {
      if (wingFilter !== 'ALL' && sec.level !== wingFilter) return false;
      if (gradeFilter !== 'ALL' && sec.gradeName !== gradeFilter) return false;
      if (sectionFilter !== 'ALL' && sec.sectionName !== sectionFilter) return false;
      if (
        q &&
        !sec.gradeName.toLowerCase().includes(q) &&
        !sec.sectionName.toLowerCase().includes(q) &&
        !sec.roomNumber.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [overview, wingFilter, gradeFilter, sectionFilter, searchQuery]);

  const availableGrades = useMemo(() => {
    if (!overview) return [];
    const list = overview.sections
      .filter((s) => wingFilter === 'ALL' || s.level === wingFilter)
      .map((s) => s.gradeName);
    return Array.from(new Set(list));
  }, [overview, wingFilter]);

  const availableSectionNames = useMemo(() => {
    if (!overview) return [];
    const list = overview.sections
      .filter((s) => {
        if (wingFilter !== 'ALL' && s.level !== wingFilter) return false;
        if (gradeFilter !== 'ALL' && s.gradeName !== gradeFilter) return false;
        return true;
      })
      .map((s) => s.sectionName);
    return Array.from(new Set(list));
  }, [overview, wingFilter, gradeFilter]);

  const filteredPublishedCards = useMemo(() => {
    if (!overview) return [];
    const q = searchQuery.trim().toLowerCase();
    const allowedGrades = new Set(
      overview.sections
        .filter((s) => wingFilter === 'ALL' || s.level === wingFilter)
        .map((s) => s.gradeName),
    );
    return overview.publishedResultCards.filter((card) => {
      if (wingFilter !== 'ALL' && !allowedGrades.has(card.gradeName)) return false;
      if (gradeFilter !== 'ALL' && card.gradeName !== gradeFilter) return false;
      if (sectionFilter !== 'ALL' && card.sectionName !== sectionFilter) return false;
      if (
        q &&
        !card.studentName.toLowerCase().includes(q) &&
        !card.rollNumber.toLowerCase().includes(q) &&
        !card.gradeName.toLowerCase().includes(q) &&
        !card.sectionName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [overview, wingFilter, gradeFilter, sectionFilter, searchQuery]);

  const stagedSectionGroups = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of stagedRows) {
      const label = `${r.gradeName} · ${r.sectionName}`;
      map.set(label, (map.get(label) || 0) + 1);
    }
    return Array.from(map.entries());
  }, [stagedRows]);

  const visibleStagedRows = useMemo(() => {
    if (stagedSectionTab === 'ALL') return stagedRows;
    return stagedRows.filter((r) => `${r.gradeName} · ${r.sectionName}` === stagedSectionTab);
  }, [stagedRows, stagedSectionTab]);

  // Download Master Excel Template
  const handleDownloadTemplate = async () => {
    try {
      const params = new URLSearchParams();
      if (gradeFilter !== 'ALL') params.set('gradeName', gradeFilter);
      if (sectionFilter !== 'ALL') params.set('sectionName', sectionFilter);
      const url = `/api/admin/results/template-xlsx${params.toString() ? `?${params.toString()}` : ''}`;
      const res = await apiFetch(url);
      if (!res.ok) throw new Error('Unable to download Master Excel Template.');
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download =
        gradeFilter !== 'ALL'
          ? `cornerstone-master-results-${gradeFilter.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.xlsx`
          : 'cornerstone-master-results-all-classes.xlsx';
      a.click();
      URL.revokeObjectURL(objUrl);
      toast('success', 'Master Excel Template downloaded (.xlsx). Fill scores and upload below.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Download failed.');
    }
  };

  // Upload Master Excel / CSV
  const handleUploadMasterSheet = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch('/api/admin/results/parse-master-excel', {
        method: 'POST',
        body: fd,
      });
      const json = (await res.json()) as {
        fileName?: string;
        totalRows?: number;
        validCount?: number;
        invalidCount?: number;
        rows?: Array<Omit<StagedResultRow, 'rowKey'>>;
        error?: string;
      };
      if (!res.ok || !json.rows) {
        throw new Error(json.error || 'Unable to parse Master Excel sheet.');
      }
      const mapped: StagedResultRow[] = json.rows.map((r, i) => ({
        ...r,
        rowKey: `${r.studentId || 'invalid'}_${i}`,
      }));
      setStagedRows(mapped);
      setStagedSourceLabel(`Uploaded Sheet: ${json.fileName} (${json.validCount} valid / ${json.totalRows} rows)`);
      setStagedSectionTab('ALL');
      setSelectedKeys(new Set(mapped.filter((r) => r.valid).map((r) => r.rowKey)));
      toast(
        'success',
        `Parsed ${json.totalRows} student rows (${json.validCount} valid, ${json.invalidCount} flagged).`,
      );
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Excel import failed.');
    } finally {
      setUploading(false);
    }
  };

  // Zero-Friction Load from Active Directory (for instant testing / direct term compilation)
  const handleLoadActiveStudentsIntoStaging = () => {
    if (!overview) return;
    const allowedGrades = new Set(filteredSections.map((s) => s.gradeName));
    const allowedSections = new Set(filteredSections.map((s) => `${s.gradeName}::${s.sectionName}`));

    const targetStudents = overview.students.filter((st) => {
      if (wingFilter !== 'ALL' && !allowedGrades.has(st.gradeName)) return false;
      if (gradeFilter !== 'ALL' && st.gradeName !== gradeFilter) return false;
      if (sectionFilter !== 'ALL' && st.sectionName !== sectionFilter) return false;
      return allowedSections.has(`${st.gradeName}::${st.sectionName}`);
    });

    if (targetStudents.length === 0) {
      toast('info', 'No active students enrolled in the currently selected class/section filter.');
      return;
    }

    const mapped: StagedResultRow[] = targetStudents.map((st, idx) => {
      const base = 77 + ((idx * 7) % 19);
      const subjects = [
        { subjectName: 'Mathematics', obtained: Math.min(99, base + 2), maxMarks: 100 },
        { subjectName: 'Science', obtained: Math.min(98, base + 3), maxMarks: 100 },
        { subjectName: 'English', obtained: Math.min(96, base - 1), maxMarks: 100 },
        { subjectName: 'Social Studies', obtained: Math.min(97, base + 1), maxMarks: 100 },
        { subjectName: 'Computer Science', obtained: Math.min(99, base + 4), maxMarks: 100 },
      ];
      const totalObtained = subjects.reduce((s, x) => s + x.obtained, 0);
      const totalMax = subjects.reduce((s, x) => s + x.maxMarks, 0);
      const percentage = Number(((totalObtained / totalMax) * 100).toFixed(1));
      const { letterGrade, gpa } = percentageToGradeAndGpa(percentage);
      return {
        rowKey: `${st.studentId}_${idx}`,
        rowNumber: idx + 1,
        valid: true,
        issues: [],
        studentId: st.studentId,
        rollNumber: st.rollNumber,
        studentName: st.fullName,
        gradeName: st.gradeName,
        sectionName: st.sectionName,
        subjects,
        totalObtained,
        totalMax,
        percentage,
        letterGrade,
        gpa,
        attendancePct: st.attendancePct,
        conductPoints: st.conductPoints,
        remarks:
          percentage >= 88
            ? 'Distinction performance; exemplary analytical clarity and house leadership.'
            : 'Consistent term progress with strong participation across core disciplines.',
      };
    });

    setStagedRows(mapped);
    setStagedSourceLabel(`Compiled from Active Roster (${mapped.length} scholars)`);
    setStagedSectionTab('ALL');
    setSelectedKeys(new Set(mapped.map((r) => r.rowKey)));
    toast('success', `Loaded ${mapped.length} scholars into the Bulk PDF Staging Sheet.`);
  };

  const toggleRowSelect = (rowKey: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(rowKey)) next.delete(rowKey);
      else next.add(rowKey);
      return next;
    });
  };

  const selectAllVisibleValid = () => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      for (const r of visibleStagedRows) {
        if (r.valid) next.add(r.rowKey);
      }
      return next;
    });
  };

  const clearVisibleSelection = () => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      for (const r of visibleStagedRows) next.delete(r.rowKey);
      return next;
    });
  };

  // Send PDF Results in Bulk to Students' Portals
  const handleBulkDispatch = async () => {
    const selectedRows = stagedRows.filter((r) => r.valid && selectedKeys.has(r.rowKey));
    if (selectedRows.length === 0) {
      toast('error', 'Select at least one valid student row to send results.');
      return;
    }
    setDispatching(true);
    try {
      const res = await apiFetch('/api/admin/results/bulk-dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          termName,
          notifyPortal,
          rows: selectedRows.map((r) => ({
            studentId: r.studentId,
            rollNumber: r.rollNumber,
            studentName: r.studentName,
            gradeName: r.gradeName,
            sectionName: r.sectionName,
            subjects: r.subjects,
            attendancePct: r.attendancePct,
            conductPoints: r.conductPoints,
            remarks: r.remarks,
          })),
        }),
      });
      const json = (await res.json()) as {
        batchId?: string;
        dispatchedCount?: number;
        cards?: PublishedResultCard[];
        error?: string;
      };
      if (!res.ok || !json.cards) {
        throw new Error(json.error || 'Bulk PDF dispatch failed.');
      }
      setLastDispatchedCards(json.cards);
      toast(
        'success',
        `Dispatched ${json.dispatchedCount} verified PDF Result Cards to Student Portals (Batch ${json.batchId}).`,
      );
      await loadOverview();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to send results in bulk.');
    } finally {
      setDispatching(false);
    }
  };

  const handleDownloadBulkPack = async (cards: PublishedResultCard[], label: string) => {
    if (cards.length === 0) {
      toast('info', 'No result cards available in this selection.');
      return;
    }
    setGeneratingPdf(true);
    try {
      await downloadBulkMasterResultsPdf(cards, label);
      toast('success', `Downloaded combined ${cards.length}-page Master PDF Report Card Pack.`);
    } catch {
      toast('error', 'Failed to build combined PDF pack.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const selectedValidCount = stagedRows.filter((r) => r.valid && selectedKeys.has(r.rowKey)).length;

  return (
    <WorkspaceShell
      sectionTitle="Master Results & Bulk PDF Distribution"
      breadcrumb="Cornerstone School / Examinations / Master Excel to Bulk PDF"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.csv"
        onChange={handleUploadMasterSheet}
        className="hidden"
      />

      {loading || !overview ? (
        <AdminLoadingSkeleton rows={7} />
      ) : (
        <div className="space-y-6">
          {/* Top KPI Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#DCE3EC] rounded-lg p-4">
              <p className="text-[11px] font-mono uppercase text-[#64748B]">Managed Sections</p>
              <p className="font-serif text-3xl font-semibold text-[#002157] mt-1 tabular-nums">
                {overview.sections.length}
              </p>
              <p className="text-xs text-[#475569] mt-0.5">
                Across {overview.classes.length} grades &amp; 4 wings
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-lg p-4">
              <p className="text-[11px] font-mono uppercase text-[#64748B]">Active Scholars</p>
              <p className="font-serif text-3xl font-semibold text-[#002157] mt-1 tabular-nums">
                {overview.students.length}
              </p>
              <p className="text-xs text-[#475569] mt-0.5">Matched by Roll Number</p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-lg p-4">
              <p className="text-[11px] font-mono uppercase text-[#64748B]">Dispatched PDF Cards</p>
              <p className="font-serif text-3xl font-semibold text-[#15803D] mt-1 tabular-nums">
                {overview.publishedResultCards.length}
              </p>
              <p className="text-xs text-[#475569] mt-0.5">Live inside Student Portals</p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-lg p-4">
              <p className="text-[11px] font-mono uppercase text-[#64748B]">Staged for Dispatch</p>
              <p className="font-serif text-3xl font-semibold text-[#8A6710] mt-1 tabular-nums">
                {selectedValidCount}
              </p>
              <p className="text-xs text-[#475569] mt-0.5">
                {stagedRows.length > 0 ? `${stagedRows.length} rows parsed` : 'Upload Excel or load roster'}
              </p>
            </div>
          </section>

          {/* Multi-Class & Multi-Section Explorer */}
          <section className="bg-white border border-[#DCE3EC] rounded-lg p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#002157]">
                  Multi-Class &amp; Section Navigator ({filteredSections.length} of {overview.sections.length} Sections)
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Filter by Academic Wing, Class Grade, or Section to isolate result sheets, download targeted templates, or batch-dispatch PDFs.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={gradeFilter}
                  onChange={(e) => {
                    setGradeFilter(e.target.value);
                    setSectionFilter('ALL');
                  }}
                  className="px-2.5 py-1.5 text-xs border border-[#DCE3EC] rounded bg-white text-[#002157] font-medium"
                >
                  <option value="ALL">All Grades ({availableGrades.length})</option>
                  {availableGrades.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <select
                  value={sectionFilter}
                  onChange={(e) => setSectionFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-[#DCE3EC] rounded bg-white text-[#002157] font-medium"
                >
                  <option value="ALL">All Sections ({availableSectionNames.length})</option>
                  {availableSectionNames.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search grade, section, room..."
                    className="pl-8 pr-3 py-1.5 text-xs border border-[#DCE3EC] rounded bg-white w-48"
                  />
                </div>
              </div>
            </div>

            {/* Wing Tabs */}
            <div className="flex flex-wrap gap-1.5 border-b border-[#EEF2F7] pb-2">
              {WING_TABS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    setWingFilter(w.id);
                    setGradeFilter('ALL');
                    setSectionFilter('ALL');
                  }}
                  className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                    wingFilter === w.id
                      ? 'bg-[#002157] text-white'
                      : 'bg-[#F8FAFC] text-[#475569] hover:text-[#002157] border border-[#DCE3EC]'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>

            {/* Compact Multi-Section Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 max-h-56 overflow-y-auto pr-1">
              {filteredSections.map((sec) => {
                const isActive =
                  gradeFilter === sec.gradeName && sectionFilter === sec.sectionName;
                return (
                  <button
                    key={sec.sectionId}
                    type="button"
                    onClick={() => {
                      if (isActive) {
                        setGradeFilter('ALL');
                        setSectionFilter('ALL');
                      } else {
                        setGradeFilter(sec.gradeName);
                        setSectionFilter(sec.sectionName);
                      }
                    }}
                    className={`text-left p-2.5 rounded-md border transition cursor-pointer ${
                      isActive
                        ? 'border-[#002157] bg-[#EEF2F7] ring-1 ring-[#002157]'
                        : 'border-[#DCE3EC] bg-[#F8FAFC] hover:bg-white hover:border-[#002157]'
                    }`}
                  >
                    <p className="text-[11px] font-semibold text-[#002157] truncate">
                      {sec.gradeName}
                    </p>
                    <p className="text-xs font-mono text-[#8A6710] truncate">{sec.sectionName}</p>
                    <p className="text-[11px] text-[#64748B] mt-1 tabular-nums">
                      {sec.studentCount} scholars · {sec.publishedCount} PDFs
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Master Excel -> Bulk PDF Workflow Bar */}
          <section className="bg-white border border-[#DCE3EC] rounded-lg p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#002157]">
                  Step 1–3: Master Excel Sheet → Bulk PDF Dispatch
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Download the pre-populated Master Excel template (or compile directly from the active roster), review automatic section ranks &amp; grades, and dispatch official QR-verified PDF Result Cards to every student portal in one click.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <label className="text-xs font-semibold text-[#002157]">Term:</label>
                <select
                  value={termName}
                  onChange={(e) => setTermName(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-[#DCE3EC] rounded bg-white font-medium text-[#002157]"
                >
                  <option value="Autumn Term 2026">Autumn Term 2026</option>
                  <option value="Spring Term 2027">Spring Term 2027</option>
                  <option value="Annual Final 2026–2027">Annual Final 2026–2027</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-[#DCE3EC] bg-[#F8FAFC] hover:bg-white hover:border-[#002157] text-left cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-[#002157]">
                    1. Download Master Excel (.xlsx)
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    {gradeFilter !== 'ALL'
                      ? `Filtered to ${gradeFilter}${sectionFilter !== 'ALL' ? ` · ${sectionFilter}` : ''}`
                      : `All ${overview.students.length} scholars across all classes`}
                  </p>
                </div>
                <FileSpreadsheet className="w-5 h-5 text-[#15803D] shrink-0" />
              </button>

              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-[#002157] bg-white hover:bg-[#EEF2F7] text-left cursor-pointer disabled:opacity-60"
              >
                <div>
                  <p className="text-xs font-semibold text-[#002157]">
                    2. {uploading ? 'Parsing Master Excel...' : 'Upload Master Excel / CSV'}
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    Auto-matches Roll Numbers &amp; groups sections
                  </p>
                </div>
                <Upload className="w-5 h-5 text-[#002157] shrink-0" />
              </button>

              <button
                type="button"
                onClick={handleLoadActiveStudentsIntoStaging}
                className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-[#002157] text-white hover:bg-[#0B2D6B] text-left cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-[#F4B41A]">
                    Quick-Compile Active Roster
                  </p>
                  <p className="text-[11px] text-slate-200 mt-0.5">
                    Populate staging table directly for instant PDF preview
                  </p>
                </div>
                <Sparkles className="w-5 h-5 text-[#F4B41A] shrink-0" />
              </button>
            </div>

            {/* Staged Dry-Run Table */}
            {stagedRows.length > 0 && (
              <div className="space-y-3 pt-3 border-t border-[#EEF2F7]">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#002157]">{stagedSourceLabel}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {selectedValidCount} selected for portal PDF dispatch · Section ranks are calculated automatically per class &amp; section.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#475569] mr-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifyPortal}
                        onChange={(e) => setNotifyPortal(e.target.checked)}
                        className="accent-[#002157]"
                      />
                      <span>Post student portal notice</span>
                    </label>
                    <button
                      type="button"
                      onClick={selectAllVisibleValid}
                      className="px-2.5 py-1.5 rounded text-xs font-semibold border border-[#DCE3EC] text-[#002157] hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      Select Visible
                    </button>
                    <button
                      type="button"
                      onClick={clearVisibleSelection}
                      className="px-2.5 py-1.5 rounded text-xs font-semibold border border-[#DCE3EC] text-[#64748B] hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      disabled={dispatching || selectedValidCount === 0}
                      onClick={handleBulkDispatch}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-[#15803D] text-white hover:bg-[#166534] cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {dispatching
                          ? 'Dispatching PDFs...'
                          : `Send PDF Results to ${selectedValidCount} Students`}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Section Group Tabs inside Staged Preview */}
                {stagedSectionGroups.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setStagedSectionTab('ALL')}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                        stagedSectionTab === 'ALL'
                          ? 'bg-[#002157] text-white'
                          : 'bg-[#F8FAFC] border border-[#DCE3EC] text-[#475569]'
                      }`}
                    >
                      All Sections ({stagedRows.length})
                    </button>
                    {stagedSectionGroups.map(([secLabel, cnt]) => (
                      <button
                        key={secLabel}
                        type="button"
                        onClick={() => setStagedSectionTab(secLabel)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          stagedSectionTab === secLabel
                            ? 'bg-[#002157] text-white'
                            : 'bg-[#F8FAFC] border border-[#DCE3EC] text-[#475569]'
                        }`}
                      >
                        {secLabel} ({cnt})
                      </button>
                    ))}
                  </div>
                )}

                <div className="overflow-x-auto border border-[#DCE3EC] rounded-md">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#002157] text-white">
                      <tr>
                        <th className="px-3 py-2.5 w-10">Send</th>
                        <th className="px-3 py-2.5">Roll #</th>
                        <th className="px-3 py-2.5">Student</th>
                        <th className="px-3 py-2.5">Class &amp; Section</th>
                        <th className="px-3 py-2.5">Subjects Summary</th>
                        <th className="px-3 py-2.5 text-right">Total</th>
                        <th className="px-3 py-2.5 text-right">% / Grade</th>
                        <th className="px-3 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F7] bg-white">
                      {visibleStagedRows.map((row) => (
                        <tr
                          key={row.rowKey}
                          className={row.valid ? 'hover:bg-[#F8FAFC]' : 'bg-rose-50/70'}
                        >
                          <td className="px-3 py-2.5">
                            <input
                              type="checkbox"
                              disabled={!row.valid}
                              checked={selectedKeys.has(row.rowKey)}
                              onChange={() => toggleRowSelect(row.rowKey)}
                              className="accent-[#002157]"
                            />
                          </td>
                          <td className="px-3 py-2.5 font-mono font-semibold text-[#002157]">
                            {row.rollNumber || '—'}
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-[#0F172A]">
                            {row.studentName}
                          </td>
                          <td className="px-3 py-2.5 text-[#475569]">
                            {row.gradeName} · {row.sectionName}
                          </td>
                          <td className="px-3 py-2.5 text-[11px] text-[#475569] tabular-nums">
                            {row.subjects
                              .map((s) => `${s.subjectName.slice(0, 4)} ${s.obtained}/${s.maxMarks}`)
                              .join(' · ')}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold">
                            {row.totalObtained}/{row.totalMax}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums font-bold text-[#002157]">
                            {row.percentage}% ({row.letterGrade})
                          </td>
                          <td className="px-3 py-2.5">
                            {row.valid ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[#991B1B] font-semibold">
                                <AlertTriangle className="w-3.5 h-3.5" /> {row.issues[0]}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Immediate Bulk PDF Pack Download after dispatch */}
                {lastDispatchedCards.length > 0 && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                      <div className="text-xs">
                        <p className="font-semibold text-emerald-950">
                          Batch Ready: {lastDispatchedCards.length} Verified PDF Result Cards Dispatched to Student Portals
                        </p>
                        <p className="text-emerald-800 mt-0.5">
                          Students can now download their personal PDF from Progress &amp; Report Card. Download the combined print pack below for Registrar records.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={generatingPdf}
                      onClick={() =>
                        handleDownloadBulkPack(lastDispatchedCards, `${termName} Batch`)
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-3.5 h-3.5 text-[#F4B41A]" />
                      <span>
                        {generatingPdf
                          ? 'Rendering Bulk PDF...'
                          : `Download Combined ${lastDispatchedCards.length}-Page PDF Pack`}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Dispatched PDF Result Cards Archive */}
          <section className="bg-white border border-[#DCE3EC] rounded-lg p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#002157]">
                  Dispatched Official Result Cards ({filteredPublishedCards.length})
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Every card includes a unique QR verification hash and is synchronized live with the student’s portal.
                </p>
              </div>
              <button
                type="button"
                disabled={generatingPdf || filteredPublishedCards.length === 0}
                onClick={() =>
                  handleDownloadBulkPack(
                    filteredPublishedCards,
                    gradeFilter !== 'ALL' ? `${gradeFilter} ${sectionFilter}` : 'All Filtered Classes',
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded text-xs font-semibold bg-[#F4B41A] text-[#002157] hover:bg-[#e5a610] cursor-pointer disabled:opacity-50"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>
                  {generatingPdf
                    ? 'Building Bulk PDF...'
                    : `Download Filtered Bulk PDF (${filteredPublishedCards.length})`}
                </span>
              </button>
            </div>

            {filteredPublishedCards.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#64748B] border border-dashed border-[#CBD5E1] rounded-md">
                <Users className="w-6 h-6 text-[#94A3B8] mx-auto mb-2" />
                No dispatched PDF result cards match the current class/section filter.
              </div>
            ) : (
              <div className="overflow-x-auto border border-[#DCE3EC] rounded-md">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F8FAFC] text-[#002157] border-b border-[#DCE3EC]">
                    <tr>
                      <th className="px-3 py-2.5">Roll #</th>
                      <th className="px-3 py-2.5">Scholar</th>
                      <th className="px-3 py-2.5">Class &amp; Section</th>
                      <th className="px-3 py-2.5">Term</th>
                      <th className="px-3 py-2.5 text-right">Score</th>
                      <th className="px-3 py-2.5 text-right">Grade · GPA</th>
                      <th className="px-3 py-2.5 text-right">Rank</th>
                      <th className="px-3 py-2.5">Verification Code</th>
                      <th className="px-3 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F7]">
                    {filteredPublishedCards.map((card) => (
                      <tr key={card.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-3 py-2.5 font-mono font-semibold text-[#002157]">
                          {card.rollNumber}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-[#0F172A]">
                          {card.studentName}
                        </td>
                        <td className="px-3 py-2.5 text-[#475569]">
                          {card.gradeName} · {card.sectionName}
                        </td>
                        <td className="px-3 py-2.5 text-[#475569]">{card.termName}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {card.totalObtained}/{card.totalMax} ({card.percentage}%)
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-[#002157] tabular-nums">
                          {card.letterGrade} · {card.gpa.toFixed(2)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#8A6710]">
                          #{card.sectionRank}/{card.sectionSize}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-[#64748B]">
                          {card.verificationCode}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await downloadSinglePublishedResultPdf(card);
                              toast('success', `Downloaded PDF Report Card for ${card.studentName}.`);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold border border-[#002157] text-[#002157] hover:bg-[#EEF2F7] cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>PDF</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </WorkspaceShell>
  );
}
