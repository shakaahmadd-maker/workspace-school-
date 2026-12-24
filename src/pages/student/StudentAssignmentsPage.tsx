import { CheckCircle2, Clock, Download, Upload } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { AdminLoadingSkeleton, AdminModal } from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';
import type {
  HomeworkAssignmentItem,
  HomeworkSubmissionItem,
} from '../../shared/phase3Types.ts';

interface StudentHomeworkItem extends HomeworkAssignmentItem {
  submission: HomeworkSubmissionItem | null;
}

export function StudentAssignmentsPage() {
  const { apiFetch } = useAuth();
  const { toast } = useToast();
  const [assignments, setAssignments] = useState<StudentHomeworkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedHw, setSelectedHw] = useState<StudentHomeworkItem | null>(null);
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadAssignments = useCallback(async () => {
    try {
      const res = await apiFetch('/api/student/assignments');
      if (!res.ok) throw new Error('Unable to load assignments.');
      const json = (await res.json()) as { assignments: StudentHomeworkItem[] };
      setAssignments(json.assignments);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to load homework.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, toast]);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  const handleSubmitHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHw) return;
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('notes', notes);
      if (file) fd.append('file', file);
      const res = await apiFetch(`/api/student/assignments/${selectedHw.id}/submit`, {
        method: 'POST',
        body: fd,
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Submission failed.');
      toast('success', `Submitted "${selectedHw.title}".`);
      setSelectedHw(null);
      setNotes('');
      setFile(null);
      await loadAssignments();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WorkspaceShell
      sectionTitle="Homework & Submissions"
      breadcrumb="Cornerstone School / Student / Assignments"
    >
      {loading ? (
        <AdminLoadingSkeleton rows={5} />
      ) : (
        <div className="space-y-4">
          {assignments.map((hw) => (
            <div
              key={hw.id}
              className="bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold px-2 py-0.5 rounded bg-[#EEF2F7] text-[#002157]">
                      {hw.subjectCode}
                    </span>
                    <span className="font-mono text-[#8A6710] font-semibold">
                      Due {hw.dueDate}
                    </span>
                    <span className="text-[#64748B]">
                      {hw.maxMarks} Marks · {hw.teacherName}
                    </span>
                  </div>
                  <h3 className="font-serif text-base font-semibold text-[#002157]">{hw.title}</h3>
                  <p className="text-xs text-[#475569]">{hw.description}</p>
                  {hw.attachmentFileId && (
                    <a
                      href={`/api/files/${hw.attachmentFileId}`}
                      download={hw.attachmentFileName}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#002157] hover:underline pt-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Worksheet: {hw.attachmentFileName}</span>
                    </a>
                  )}
                </div>

                <div className="shrink-0">
                  {hw.submission?.status === 'REVIEWED' ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        Reviewed: {hw.submission.score}/{hw.maxMarks}
                      </span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedHw(hw);
                        setNotes(hw.submission?.notes || '');
                        setFile(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{hw.submission ? 'Update Submission' : 'Submit Homework'}</span>
                    </button>
                  )}
                </div>
              </div>

              {hw.submission && (
                <div className="bg-[#F6F8FB] border border-[#DCE3EC] rounded p-3.5 text-xs space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#002157]">
                      <Clock className="w-3 h-3" /> Submitted{' '}
                      {new Date(hw.submission.submittedAt).toLocaleString()}
                    </span>
                    {hw.submission.fileAssetId && (
                      <a
                        href={`/api/files/${hw.submission.fileAssetId}`}
                        download={hw.submission.fileName}
                        className="inline-flex items-center gap-1 font-semibold text-[#002157] hover:underline"
                      >
                        <Download className="w-3 h-3" /> {hw.submission.fileName}
                      </a>
                    )}
                  </div>
                  <p className="text-[#0F172A]">{hw.submission.notes}</p>
                  {hw.submission.teacherRemarks && (
                    <div className="pt-2 border-t border-[#DCE3EC] text-emerald-900">
                      <strong>Teacher Remarks:</strong> {hw.submission.teacherRemarks}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          <AdminModal
            open={Boolean(selectedHw)}
            onClose={() => setSelectedHw(null)}
            title={selectedHw ? `Submit Homework — ${selectedHw.title}` : 'Submit Homework'}
            maxWidth="max-w-lg"
          >
            <form onSubmit={handleSubmitHomework} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#002157] mb-1">
                  Submission Summary / Written Response *
                </label>
                <textarea
                  rows={4}
                  required
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Summarize your solution or paste your written response..."
                  className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#002157] mb-1">
                  Attach File (PDF, PNG, JPG, WEBP — max 5 MB)
                </label>
                <input
                  type="file"
                  accept=".pdf,image/png,image/jpeg,image/webp"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-[#EEF2F7] file:text-[#002157] file:font-semibold"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedHw(null)}
                  className="px-4 py-2 rounded border border-[#DCE3EC] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded bg-[#002157] text-white font-semibold hover:bg-[#0B2D6B] cursor-pointer"
                >
                  {submitting ? 'Uploading...' : 'Submit Assignment'}
                </button>
              </div>
            </form>
          </AdminModal>
        </div>
      )}
    </WorkspaceShell>
  );
}
