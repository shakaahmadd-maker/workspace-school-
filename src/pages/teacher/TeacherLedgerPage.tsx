import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Lock,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLoadingSkeleton, AdminModal } from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';
import { downloadClassResultSheetPdf } from '../../lib/phase3Pdfs.ts';
import type { GradebookLedgerItem } from '../../shared/adminTypes.ts';
import {
  computeLedgerSummaryRows,
  type LedgerColumnCategory,
  type LedgerColumnItem,
  type LedgerEntryItem,
} from '../../shared/phase3Types.ts';

interface LedgerBundle {
  ledger: GradebookLedgerItem;
  columns: LedgerColumnItem[];
  entries: LedgerEntryItem[];
  students: Array<{ id: string; fullName: string; rollNumber: string }>;
}

interface ImportPreviewRow {
  rowNumber: number;
  rollNumber: string;
  studentName: string;
  parsedScores: Record<string, number | null>;
  valid: boolean;
  issues: string[];
}

export function TeacherLedgerPage() {
  const { apiFetch } = useAuth();
  const { toast } = useToast();
  const [bundles, setBundles] = useState<LedgerBundle[]>([]);
  const [activeLedgerId, setActiveLedgerId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Add/Edit Column Modal
  const [colModalOpen, setColModalOpen] = useState(false);
  const [colTitle, setColTitle] = useState('');
  const [colCategory, setColCategory] = useState<LedgerColumnCategory>('QUIZ');
  const [colMaxMarks, setColMaxMarks] = useState(20);
  const [colWeightage, setColWeightage] = useState(15);

  // Excel / CSV Import Modal
  const [importOpen, setImportOpen] = useState(false);
  const [parsedHeaders, setParsedHeaders] = useState<string[]>([]);
  const [parsedRows, setParsedRows] = useState<Array<Record<string, string>>>([]);
  const [rollHeader, setRollHeader] = useState('');
  const [colMapping, setColMapping] = useState<Record<string, string>>({});
  const [previewResult, setPreviewResult] = useState<{
    validCount: number;
    invalidCount: number;
    previewRows: ImportPreviewRow[];
  } | null>(null);
  const [importing, setImporting] = useState(false);

  // Ref map for keyboard navigation (rowIdx-colIdx)
  const cellRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const loadLedgers = useCallback(async () => {
    try {
      const res = await apiFetch('/api/teacher/ledger');
      if (!res.ok) throw new Error('Unable to load gradebook ledgers.');
      const json = (await res.json()) as { ledgers: LedgerBundle[] };
      setBundles(json.ledgers);
      setActiveLedgerId((prev) => {
        if (prev && json.ledgers.some((l) => l.ledger.id === prev)) return prev;
        // Prefer an unlocked ledger first so teacher can immediately test inline editing
        const unlocked = json.ledgers.find((l) => !l.ledger.isLocked);
        return unlocked?.ledger.id || json.ledgers[0]?.ledger.id || '';
      });
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to load gradebook.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, toast]);

  useEffect(() => {
    loadLedgers();
  }, [loadLedgers]);

  const activeBundle = bundles.find((b) => b.ledger.id === activeLedgerId) || bundles[0];

  const computedRows = useMemo(() => {
    if (!activeBundle) return [];
    return computeLedgerSummaryRows({
      students: activeBundle.students,
      columns: activeBundle.columns,
      entries: activeBundle.entries,
    });
  }, [activeBundle]);

  const totalWeightage = useMemo(
    () => (activeBundle ? activeBundle.columns.reduce((acc, c) => acc + c.weightage, 0) : 0),
    [activeBundle],
  );

  // Optimistic cell edit + immediate server save
  const handleCellCommit = async (
    studentId: string,
    column: LedgerColumnItem,
    rawValue: string,
  ) => {
    if (!activeBundle || activeBundle.ledger.isLocked) return;
    const trimmed = rawValue.trim();
    const numericVal = trimmed === '' ? null : Number(trimmed);

    if (numericVal !== null && (Number.isNaN(numericVal) || numericVal < 0)) {
      toast('error', 'Score must be a non-negative number.');
      return;
    }
    if (numericVal !== null && numericVal > column.maxMarks) {
      toast('error', `Score cannot exceed max marks (${column.maxMarks}) for ${column.title}.`);
      return;
    }

    // Optimistically update local entries
    setBundles((prev) =>
      prev.map((b) => {
        if (b.ledger.id !== activeBundle.ledger.id) return b;
        const idx = b.entries.findIndex(
          (e) => e.studentId === studentId && e.columnId === column.id,
        );
        const updatedEntries = [...b.entries];
        if (idx >= 0) {
          updatedEntries[idx] = {
            ...updatedEntries[idx],
            score: numericVal,
            updatedAt: new Date().toISOString(),
          };
        } else {
          updatedEntries.push({
            id: `tmp_${studentId}_${column.id}`,
            ledgerId: b.ledger.id,
            columnId: column.id,
            studentId,
            score: numericVal,
            updatedAt: new Date().toISOString(),
          });
        }
        return { ...b, entries: updatedEntries };
      }),
    );

    setSaveState('saving');
    try {
      const res = await apiFetch(`/api/teacher/ledger/${activeBundle.ledger.id}/entries`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entries: [{ studentId, columnId: column.id, score: numericVal }],
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Auto-save failed.');
      setSaveState('saved');
      setTimeout(() => setSaveState('idle'), 1500);
    } catch (err) {
      setSaveState('idle');
      toast('error', err instanceof Error ? err.message : 'Failed to save cell.');
      loadLedgers();
    }
  };

  // Spreadsheet Keyboard Navigation (Enter, Tab, Arrow keys)
  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number,
    totalRows: number,
    totalCols: number,
  ) => {
    let nextRow = rowIdx;
    let nextCol = colIdx;
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      nextRow = Math.min(totalRows - 1, rowIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      nextRow = Math.max(0, rowIdx - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextCol = Math.min(totalCols - 1, colIdx + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      nextCol = Math.max(0, colIdx - 1);
    } else {
      return;
    }

    const target = cellRefs.current[`${nextRow}-${nextCol}`];
    if (target) {
      target.focus();
      target.select();
    }
  };

  const handleAddColumn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBundle) return;
    try {
      const res = await apiFetch(`/api/teacher/ledger/${activeBundle.ledger.id}/columns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: colTitle,
          category: colCategory,
          maxMarks: Number(colMaxMarks),
          weightage: Number(colWeightage),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Could not add column.');
      toast('success', `Added ledger column "${colTitle}".`);
      setColTitle('');
      setColModalOpen(false);
      await loadLedgers();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to add column.');
    }
  };

  const handleDeleteColumn = async (col: LedgerColumnItem) => {
    try {
      const res = await apiFetch(`/api/teacher/ledger/columns/${col.id}`, {
        method: 'DELETE',
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Unable to delete column.');
      toast('info', `Removed column "${col.title}".`);
      await loadLedgers();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleExportExcel = async () => {
    if (!activeBundle) return;
    try {
      const res = await apiFetch(`/api/teacher/ledger/${activeBundle.ledger.id}/export-xlsx`);
      if (!res.ok) throw new Error('Excel export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cornerstone-ledger-${activeBundle.ledger.subjectCode}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('success', 'Formatted Excel ledger (.xlsx) downloaded.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Excel export failed.');
    }
  };

  const handleExportPdf = () => {
    if (!activeBundle) return;
    downloadClassResultSheetPdf({
      ledger: activeBundle.ledger,
      columns: activeBundle.columns,
      rows: computedRows,
    });
    toast('success', 'Class Result Sheet PDF downloaded.');
  };

  const handleFileUploadForImport = async (file: File) => {
    if (!activeBundle) return;
    setImporting(true);
    setPreviewResult(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch(`/api/teacher/ledger/${activeBundle.ledger.id}/import-parse`, {
        method: 'POST',
        body: fd,
      });
      const json = (await res.json()) as {
        headers?: string[];
        rows?: Array<Record<string, string>>;
        error?: string;
      };
      if (!res.ok || !json.headers || !json.rows) {
        throw new Error(json.error || 'Unable to parse uploaded spreadsheet.');
      }
      setParsedHeaders(json.headers);
      setParsedRows(json.rows);
      // Auto-guess Roll Number header & matching columns
      const guessRoll =
        json.headers.find((h) => h.toLowerCase().includes('roll')) || json.headers[0] || '';
      setRollHeader(guessRoll);
      const initialMap: Record<string, string> = {};
      for (const col of activeBundle.columns) {
        const match = json.headers.find((h) =>
          h.toLowerCase().includes(col.title.split(':')[0].toLowerCase().trim()),
        );
        if (match) initialMap[col.id] = match;
      }
      setColMapping(initialMap);
      toast('success', `Parsed ${json.rows.length} rows from ${file.name}. Map columns and run dry-run.`);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to parse file.');
    } finally {
      setImporting(false);
    }
  };

  const handleRunImportValidation = async (commit: boolean) => {
    if (!activeBundle) return;
    setImporting(true);
    try {
      const res = await apiFetch(`/api/teacher/ledger/${activeBundle.ledger.id}/import-validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rows: parsedRows,
          rollNumberHeader: rollHeader,
          columnMapping: colMapping,
          commit,
        }),
      });
      const json = (await res.json()) as {
        validCount?: number;
        invalidCount?: number;
        previewRows?: ImportPreviewRow[];
        savedCount?: number;
        committed?: boolean;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || 'Import validation failed.');
      if (json.committed) {
        toast('success', `Imported ${json.savedCount} score cells into gradebook.`);
        setImportOpen(false);
        setParsedHeaders([]);
        setParsedRows([]);
        setPreviewResult(null);
        await loadLedgers();
      } else {
        setPreviewResult({
          validCount: json.validCount || 0,
          invalidCount: json.invalidCount || 0,
          previewRows: json.previewRows || [],
        });
      }
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Validation failed.');
    } finally {
      setImporting(false);
    }
  };

  const classAveragePct =
    computedRows.length > 0
      ? (
          computedRows.reduce((acc, r) => acc + r.weightedPercentage, 0) / computedRows.length
        ).toFixed(1)
      : '0.0';

  return (
    <WorkspaceShell
      sectionTitle="Excel-Style Gradebook Ledger"
      breadcrumb="Cornerstone School / Teacher / Gradebook Ledger"
    >
      {loading ? (
        <AdminLoadingSkeleton rows={6} />
      ) : !activeBundle ? (
        <div className="bg-white border border-[#DCE3EC] rounded-md p-8 text-center text-sm text-[#64748B]">
          No gradebook ledgers assigned yet.
        </div>
      ) : (
        <div className="space-y-5">
          {/* Ledger Selector & Action Bar */}
          <div className="bg-white border border-[#DCE3EC] rounded-md p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#64748B] mb-1">
                  Active Subject Ledger
                </label>
                <select
                  value={activeBundle.ledger.id}
                  onChange={(e) => setActiveLedgerId(e.target.value)}
                  className="px-3 py-2 text-sm font-semibold border border-[#DCE3EC] rounded bg-white text-[#002157] focus:outline-none focus:border-[#002157]"
                >
                  {bundles.map((b) => (
                    <option key={b.ledger.id} value={b.ledger.id}>
                      {b.ledger.subjectCode} · {b.ledger.gradeName} ({b.ledger.sectionName}) —{' '}
                      {b.ledger.isLocked ? 'LOCKED' : 'OPEN'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-xs px-3 py-2 rounded bg-[#F6F8FB] border border-[#DCE3EC]">
                <p className="text-[#64748B]">Total Weightage</p>
                <p
                  className={`font-mono font-semibold ${
                    totalWeightage === 100 ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {totalWeightage}% {totalWeightage === 100 ? '(Balanced)' : '(Auto-normalized)'}
                </p>
              </div>

              {saveState !== 'idle' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{saveState === 'saving' ? 'Auto-saving...' : 'Saved'}</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={activeBundle.ledger.isLocked}
                onClick={() => setColModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Column</span>
              </button>
              <button
                type="button"
                disabled={activeBundle.ledger.isLocked}
                onClick={() => {
                  setParsedHeaders([]);
                  setParsedRows([]);
                  setPreviewResult(null);
                  setImportOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold border border-[#DCE3EC] text-[#002157] hover:bg-[#F6F8FB] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import .xlsx / .csv</span>
              </button>
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold border border-[#002157] text-[#002157] hover:bg-[#EEF2F7] cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Export .xlsx</span>
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold bg-[#F4B41A] text-[#002157] hover:bg-[#e5a610] cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Result Sheet PDF</span>
              </button>
              <Link
                to="/admin/results"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold bg-[#15803D] text-white hover:bg-[#166534]"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Bulk Master PDF</span>
              </Link>
            </div>
          </div>

          {/* Admin Lock Status Banner */}
          {activeBundle.ledger.isLocked ? (
            <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-md px-4 py-3 flex items-center gap-3 text-xs">
              <Lock className="w-4 h-4 shrink-0 text-amber-700" />
              <div>
                <p className="font-semibold">
                  Read-Only Mode — Term Ledger Locked by {activeBundle.ledger.lockedBy || 'Administration'}
                </p>
                <p className="text-amber-800 mt-0.5">
                  Scores and columns are finalized. Exports remain available, or switch to an OPEN ledger (e.g., SCI-08 or ENG-10) to test inline spreadsheet editing.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-[#EEF2F7] border border-[#DCE3EC] rounded-md px-4 py-2.5 flex items-center justify-between text-xs text-[#002157]">
              <span>
                <strong>Spreadsheet Keyboard Tips:</strong> Click any score cell to edit inline. Press{' '}
                <kbd className="px-1.5 py-0.5 bg-white border border-[#CBD5E1] rounded font-mono text-[10px]">
                  Tab
                </kbd>
                ,{' '}
                <kbd className="px-1.5 py-0.5 bg-white border border-[#CBD5E1] rounded font-mono text-[10px]">
                  Enter
                </kbd>
                , or{' '}
                <kbd className="px-1.5 py-0.5 bg-white border border-[#CBD5E1] rounded font-mono text-[10px]">
                  Arrow Keys
                </kbd>{' '}
                to navigate. Changes auto-save on blur.
              </span>
              <span className="font-mono text-[#8A6710] hidden sm:inline">LIVE AUTO-CALC</span>
            </div>
          )}

          {/* Excel-Style Spreadsheet Grid */}
          <div className="bg-white border border-[#CBD5E1] rounded-md overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#002157] text-white">
                    <th className="sticky left-0 z-10 bg-[#002157] px-3 py-3 text-left border-r border-white/15 w-28">
                      Roll No
                    </th>
                    <th className="sticky left-28 z-10 bg-[#002157] px-3 py-3 text-left border-r border-white/15 min-w-[165px]">
                      Student Name
                    </th>
                    {activeBundle.columns.map((col) => (
                      <th
                        key={col.id}
                        className="px-3 py-2.5 text-left border-r border-white/15 min-w-[130px]"
                      >
                        <div className="flex items-start justify-between gap-1">
                          <div>
                            <p className="font-semibold text-white leading-tight">{col.title}</p>
                            <p className="text-[10px] font-mono text-[#F4B41A] mt-0.5">
                              {col.category} · /{col.maxMarks} · {col.weightage}%
                            </p>
                          </div>
                          {!activeBundle.ledger.isLocked && (
                            <button
                              type="button"
                              onClick={() => handleDeleteColumn(col)}
                              title="Remove column"
                              className="text-slate-300 hover:text-rose-300 p-0.5 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </th>
                    ))}
                    <th className="px-3 py-3 text-right border-r border-white/15 bg-[#0B2D6B] min-w-[82px]">
                      Raw Total
                    </th>
                    <th className="px-3 py-3 text-right border-r border-white/15 bg-[#0B2D6B] min-w-[85px]">
                      Weighted %
                    </th>
                    <th className="px-3 py-3 text-center border-r border-white/15 bg-[#0B2D6B] w-16">
                      Grade
                    </th>
                    <th className="px-3 py-3 text-right border-r border-white/15 bg-[#0B2D6B] w-16">
                      GPA
                    </th>
                    <th className="px-3 py-3 text-center bg-[#0B2D6B] w-16">Rank</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE3EC]">
                  {computedRows.map((row, rIdx) => (
                    <tr key={row.studentId} className="hover:bg-[#F8FAFC]">
                      <td className="sticky left-0 z-10 bg-white px-3 py-2 font-mono font-semibold text-[#002157] border-r border-[#DCE3EC]">
                        {row.rollNumber}
                      </td>
                      <td className="sticky left-28 z-10 bg-white px-3 py-2 font-semibold text-[#0F172A] border-r border-[#DCE3EC]">
                        {row.studentName}
                      </td>
                      {activeBundle.columns.map((col, cIdx) => {
                        const val = row.scores[col.id];
                        return (
                          <td
                            key={col.id}
                            className="p-0 border-r border-[#DCE3EC] bg-white focus-within:bg-[#FEFCE8]"
                          >
                            <LedgerScoreCell
                              inputRef={(el) => {
                                cellRefs.current[`${rIdx}-${cIdx}`] = el;
                              }}
                              value={val}
                              maxMarks={col.maxMarks}
                              disabled={activeBundle.ledger.isLocked}
                              onCommit={(raw) => handleCellCommit(row.studentId, col, raw)}
                              onKeyDown={(e) =>
                                handleCellKeyDown(
                                  e,
                                  rIdx,
                                  cIdx,
                                  computedRows.length,
                                  activeBundle.columns.length,
                                )
                              }
                            />
                          </td>
                        );
                      })}
                      <td className="px-3 py-2 text-right font-mono text-[#475569] border-r border-[#DCE3EC] bg-[#F8FAFC]">
                        {row.rawObtained}/{row.rawMax}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-[#002157] border-r border-[#DCE3EC] bg-[#F8FAFC]">
                        {row.weightedPercentage.toFixed(1)}%
                      </td>
                      <td className="px-3 py-2 text-center font-semibold text-[#002157] border-r border-[#DCE3EC] bg-[#F8FAFC]">
                        {row.letterGrade}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-[#002157] border-r border-[#DCE3EC] bg-[#F8FAFC]">
                        {row.gpa.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-center font-mono font-bold text-[#8A6710] bg-[#F8FAFC]">
                        #{row.rank}
                      </td>
                    </tr>
                  ))}
                  {/* Footer Class Average Row */}
                  <tr className="bg-[#EEF2F7] font-semibold text-[#002157] border-t-2 border-[#002157]">
                    <td className="sticky left-0 bg-[#EEF2F7] px-3 py-2.5 border-r border-[#CBD5E1]">
                      AVERAGE
                    </td>
                    <td className="sticky left-28 bg-[#EEF2F7] px-3 py-2.5 border-r border-[#CBD5E1]">
                      {computedRows.length} Scholars
                    </td>
                    {activeBundle.columns.map((col) => {
                      const vals = computedRows
                        .map((r) => r.scores[col.id])
                        .filter((v): v is number => v !== null && v !== undefined);
                      const avg =
                        vals.length > 0
                          ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)
                          : '—';
                      return (
                        <td
                          key={col.id}
                          className="px-3 py-2.5 text-right font-mono border-r border-[#CBD5E1]"
                        >
                          {avg}
                        </td>
                      );
                    })}
                    <td className="px-3 py-2.5 text-right font-mono border-r border-[#CBD5E1]">—</td>
                    <td className="px-3 py-2.5 text-right font-mono border-r border-[#CBD5E1]">
                      {classAveragePct}%
                    </td>
                    <td className="px-3 py-2.5 text-center border-r border-[#CBD5E1]">—</td>
                    <td className="px-3 py-2.5 text-right font-mono border-r border-[#CBD5E1]">
                      {computedRows.length > 0
                        ? (
                            computedRows.reduce((a, r) => a + r.gpa, 0) / computedRows.length
                          ).toFixed(2)
                        : '0.00'}
                    </td>
                    <td className="px-3 py-2.5 text-center">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Add Column Modal */}
          <AdminModal
            open={colModalOpen}
            onClose={() => setColModalOpen(false)}
            title="Add Gradebook Column"
            maxWidth="max-w-md"
          >
            <form onSubmit={handleAddColumn} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#002157] mb-1">
                  Column Title
                </label>
                <input
                  type="text"
                  required
                  value={colTitle}
                  onChange={(e) => setColTitle(e.target.value)}
                  placeholder="e.g., Quiz 2: Circuits"
                  className="w-full px-3 py-2 text-sm border border-[#DCE3EC] rounded focus:outline-none focus:border-[#002157]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#002157] mb-1">Category</label>
                <select
                  value={colCategory}
                  onChange={(e) => setColCategory(e.target.value as LedgerColumnCategory)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE3EC] rounded bg-white"
                >
                  <option value="QUIZ">Quiz</option>
                  <option value="ASSIGNMENT">Assignment</option>
                  <option value="LAB">Lab Practical</option>
                  <option value="MIDTERM">Midterm Exam</option>
                  <option value="FINAL">Final Exam</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#002157] mb-1">
                    Max Marks
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={colMaxMarks}
                    onChange={(e) => setColMaxMarks(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-[#DCE3EC] rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#002157] mb-1">
                    Weightage (%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={colWeightage}
                    onChange={(e) => setColWeightage(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-[#DCE3EC] rounded"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setColModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold border border-[#DCE3EC] rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-[#002157] text-white rounded cursor-pointer"
                >
                  Create Column
                </button>
              </div>
            </form>
          </AdminModal>

          {/* Excel / CSV Import with Dry-Run Validation Preview Modal */}
          <AdminModal
            open={importOpen}
            onClose={() => setImportOpen(false)}
            title="Import Marksheet (.xlsx or .csv)"
            maxWidth="max-w-3xl"
          >
            <div className="space-y-4">
              <div className="bg-[#F6F8FB] border border-dashed border-[#002157]/40 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#475569]">
                  <p className="font-semibold text-[#002157]">
                    Step 1: Upload Marksheet (.xlsx or .csv)
                  </p>
                  <p className="mt-0.5">
                    Include a Roll Number column plus one or more numeric score columns.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Choose File</span>
                  <input
                    type="file"
                    accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUploadForImport(f);
                    }}
                  />
                </label>
              </div>

              {parsedHeaders.length > 0 && (
                <div className="space-y-4">
                  <div className="border border-[#DCE3EC] rounded-md p-4 space-y-3">
                    <p className="text-xs font-semibold text-[#002157]">
                      Step 2: Map Spreadsheet Columns ({parsedRows.length} rows detected)
                    </p>
                    <div className="grid sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block font-semibold text-[#475569] mb-1">
                          Roll Number Column *
                        </label>
                        <select
                          value={rollHeader}
                          onChange={(e) => setRollHeader(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-[#DCE3EC] rounded bg-white"
                        >
                          {parsedHeaders.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>
                      {activeBundle.columns.map((col) => (
                        <div key={col.id}>
                          <label className="block font-semibold text-[#475569] mb-1">
                            {col.title} (Max {col.maxMarks})
                          </label>
                          <select
                            value={colMapping[col.id] || ''}
                            onChange={(e) =>
                              setColMapping((prev) => ({ ...prev, [col.id]: e.target.value }))
                            }
                            className="w-full px-2.5 py-1.5 border border-[#DCE3EC] rounded bg-white"
                          >
                            <option value="">— Skip column —</option>
                            {parsedHeaders.map((h) => (
                              <option key={h} value={h}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        disabled={importing}
                        onClick={() => handleRunImportValidation(false)}
                        className="px-4 py-2 rounded text-xs font-semibold border border-[#002157] text-[#002157] hover:bg-[#EEF2F7] cursor-pointer"
                      >
                        Run Dry-Run Validation
                      </button>
                      {previewResult && previewResult.validCount > 0 && (
                        <button
                          type="button"
                          disabled={importing}
                          onClick={() => handleRunImportValidation(true)}
                          className="px-4 py-2 rounded text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer"
                        >
                          Commit {previewResult.validCount} Valid Rows
                        </button>
                      )}
                    </div>
                  </div>

                  {previewResult && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-4 text-xs">
                        <span className="font-semibold text-emerald-700">
                          Valid Rows: {previewResult.validCount}
                        </span>
                        <span className="font-semibold text-[#991B1B]">
                          Flagged Rows: {previewResult.invalidCount}
                        </span>
                      </div>
                      <div className="max-h-56 overflow-y-auto border border-[#DCE3EC] rounded">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#F6F8FB] border-b border-[#DCE3EC]">
                            <tr>
                              <th className="px-3 py-2">Row</th>
                              <th className="px-3 py-2">Roll No</th>
                              <th className="px-3 py-2">Matched Scholar</th>
                              <th className="px-3 py-2">Validation Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EEF2F7]">
                            {previewResult.previewRows.map((pr) => (
                              <tr
                                key={pr.rowNumber}
                                className={pr.valid ? 'bg-white' : 'bg-rose-50'}
                              >
                                <td className="px-3 py-2 font-mono">#{pr.rowNumber}</td>
                                <td className="px-3 py-2 font-mono">{pr.rollNumber || '—'}</td>
                                <td className="px-3 py-2 font-semibold">{pr.studentName}</td>
                                <td className="px-3 py-2">
                                  {pr.valid ? (
                                    <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                                      <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                                    </span>
                                  ) : (
                                    <span className="text-[#991B1B] inline-flex items-center gap-1">
                                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                      <span>{pr.issues.join('; ')}</span>
                                    </span>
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

              <div className="flex justify-between items-center text-[11px] text-[#64748B] pt-1">
                <span>Tip: Export the current .xlsx ledger to get a ready-to-edit template.</span>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-1 font-semibold text-[#002157] hover:underline cursor-pointer"
                >
                  <Download className="w-3 h-3" /> Download Template
                </button>
              </div>
            </div>
          </AdminModal>
        </div>
      )}
    </WorkspaceShell>
  );
}

function LedgerScoreCell({
  value,
  maxMarks,
  disabled,
  inputRef,
  onCommit,
  onKeyDown,
}: {
  value: number | null;
  maxMarks: number;
  disabled: boolean;
  inputRef: (el: HTMLInputElement | null) => void;
  onCommit: (raw: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}) {
  const [draft, setDraft] = useState(value === null || value === undefined ? '' : String(value));

  useEffect(() => {
    setDraft(value === null || value === undefined ? '' : String(value));
  }, [value]);

  const overMax = draft !== '' && !Number.isNaN(Number(draft)) && Number(draft) > maxMarks;

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="decimal"
      disabled={disabled}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        const normalizedOrig = value === null || value === undefined ? '' : String(value);
        if (draft.trim() !== normalizedOrig) {
          onCommit(draft);
        }
      }}
      onKeyDown={onKeyDown}
      placeholder="—"
      className={`w-full px-3 py-2 text-right font-mono text-xs bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#F4B41A] disabled:text-[#64748B] disabled:cursor-not-allowed ${
        overMax ? 'text-[#991B1B] font-bold bg-rose-50' : 'text-[#0F172A]'
      }`}
    />
  );
}
