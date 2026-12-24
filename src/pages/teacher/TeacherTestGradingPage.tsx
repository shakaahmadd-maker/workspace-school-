import {
  ArrowLeft,
  CheckCircle2,
  FilePlus2,
  Send,
  Sparkles,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AdminLoadingSkeleton, AdminModal } from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';
import type {
  AiUsageRecord,
  FullTestItem,
  TestSubmissionItem,
} from '../../shared/phase3Types.ts';

interface GradingPayload {
  test: FullTestItem;
  sectionStudents: Array<{ id: string; fullName: string; rollNumber: string }>;
  submissions: TestSubmissionItem[];
  aiUsage: AiUsageRecord;
}

export function TeacherTestGradingPage() {
  const { id } = useParams<{ id: string }>();
  const { apiFetch } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<GradingPayload | null>(null);
  const [selectedSubId, setSelectedSubId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Editable score & feedback draft per questionId for currently selected submission
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, string>>({});
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});
  const [teacherComment, setTeacherComment] = useState('');
  const [aiGradingQId, setAiGradingQId] = useState<string | null>(null);
  const [savingApproval, setSavingApproval] = useState(false);
  const [releasing, setReleasing] = useState(false);

  // Offline paper score modal
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [offlineStudentId, setOfflineStudentId] = useState('');
  const [offlineScores, setOfflineScores] = useState<Record<string, string>>({});
  const [offlineComment, setOfflineComment] = useState('');

  const loadDetail = useCallback(async () => {
    if (!id) return;
    try {
      const res = await apiFetch(`/api/teacher/tests/${id}/grading`);
      if (!res.ok) throw new Error('Unable to load grading desk.');
      const json = (await res.json()) as GradingPayload;
      setData(json);
      setSelectedSubId((prev) => {
        if (prev && json.submissions.some((s) => s.id === prev)) return prev;
        return json.submissions[0]?.id || '';
      });
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to load test submissions.');
    } finally {
      setLoading(false);
    }
  }, [id, apiFetch, toast]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const activeSub = data?.submissions.find((s) => s.id === selectedSubId) || data?.submissions[0];

  useEffect(() => {
    if (!activeSub || !data) return;
    const nextScores: Record<string, string> = {};
    const nextFeedback: Record<string, string> = {};
    for (const q of data.test.questions) {
      const ans = activeSub.answers.find((a) => a.questionId === q.id);
      if (ans?.teacherApprovedScore !== null && ans?.teacherApprovedScore !== undefined) {
        nextScores[q.id] = String(ans.teacherApprovedScore);
      } else if (ans?.aiSuggestedScore !== null && ans?.aiSuggestedScore !== undefined) {
        nextScores[q.id] = String(ans.aiSuggestedScore);
      } else {
        nextScores[q.id] = '';
      }
      nextFeedback[q.id] = ans?.teacherFeedback || ans?.aiFeedback || '';
    }
    setScoreDrafts(nextScores);
    setFeedbackDrafts(nextFeedback);
    setTeacherComment(activeSub.teacherComment || '');
  }, [activeSub?.id, data]);

  const handleAiGradeQuestion = async (questionId: string) => {
    if (!data || !activeSub) return;
    setAiGradingQId(questionId);
    try {
      const res = await apiFetch('/api/ai/grade-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testId: data.test.id,
          submissionId: activeSub.id,
          questionId,
        }),
      });
      const json = (await res.json()) as {
        evaluation?: { suggestedScore: number; feedback: string; improvementTip?: string };
        error?: string;
      };
      if (!res.ok || !json.evaluation) {
        throw new Error(json.error || 'Gemini AI grading failed.');
      }
      setScoreDrafts((prev) => ({ ...prev, [questionId]: String(json.evaluation!.suggestedScore) }));
      setFeedbackDrafts((prev) => ({
        ...prev,
        [questionId]: [
          json.evaluation!.feedback,
          json.evaluation!.improvementTip ? `Next step: ${json.evaluation!.improvementTip}` : '',
        ]
          .filter(Boolean)
          .join(' '),
      }));
      toast(
        'success',
        `Gemini suggested ${json.evaluation.suggestedScore} marks. Review and click Approve Grades to confirm.`,
      );
      await loadDetail();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'AI grading failed.');
    } finally {
      setAiGradingQId(null);
    }
  };

  const handleApproveSubmission = async () => {
    if (!data || !activeSub) return;
    const answersPayload = [];
    for (const q of data.test.questions) {
      const raw = scoreDrafts[q.id];
      if (raw === '' || raw === undefined) {
        toast('error', `Enter or approve a score for Q${q.orderIndex} before saving.`);
        return;
      }
      const num = Number(raw);
      if (Number.isNaN(num) || num < 0 || num > q.maxMarks) {
        toast('error', `Q${q.orderIndex} score must be between 0 and ${q.maxMarks}.`);
        return;
      }
      answersPayload.push({
        questionId: q.id,
        teacherApprovedScore: num,
        teacherFeedback: feedbackDrafts[q.id] || '',
      });
    }

    setSavingApproval(true);
    try {
      const res = await apiFetch(
        `/api/teacher/tests/${data.test.id}/submissions/${activeSub.id}/approve`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            answers: answersPayload,
            teacherComment,
            markGraded: true,
          }),
        },
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Could not approve scores.');
      toast('success', `Approved and saved grades for ${activeSub.studentName}.`);
      await loadDetail();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setSavingApproval(false);
    }
  };

  const handleReleaseResults = async () => {
    if (!data) return;
    setReleasing(true);
    try {
      const res = await apiFetch(`/api/teacher/tests/${data.test.id}/release`, {
        method: 'POST',
      });
      const json = (await res.json()) as { releasedCount?: number; error?: string };
      if (!res.ok) throw new Error(json.error || 'Cannot release results yet.');
      toast(
        'success',
        `Released graded results to ${json.releasedCount} scholars. Test is now locked.`,
      );
      await loadDetail();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Release failed.');
    } finally {
      setReleasing(false);
    }
  };

  const handleSaveOfflineMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !offlineStudentId) return;
    try {
      const scores = data.test.questions.map((q) => ({
        questionId: q.id,
        score: Number(offlineScores[q.id] || 0),
      }));
      const res = await apiFetch(`/api/teacher/tests/${data.test.id}/offline-score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: offlineStudentId,
          teacherComment: offlineComment,
          scores,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Failed to record offline marks.');
      toast('success', 'Offline paper marks saved.');
      setOfflineOpen(false);
      await loadDetail();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to save offline marks.');
    }
  };

  return (
    <WorkspaceShell
      sectionTitle="Test Checking & Gemini AI Grading Assistant"
      breadcrumb="Cornerstone School / Teacher / Tests / Grading"
    >
      {loading || !data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Header Bar */}
          <div className="bg-white border border-[#DCE3EC] rounded-md p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <Link
                to="/teacher/tests"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#002157] hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Tests
              </Link>
              <h2 className="font-serif text-lg font-semibold text-[#002157]">
                {data.test.title}
              </h2>
              <p className="text-xs text-[#64748B]">
                {data.test.subjectCode} · {data.test.sectionLabel} · Max {data.test.totalMarks}{' '}
                Marks · {data.submissions.length} Submissions
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setOfflineStudentId(data.sectionStudents[0]?.id || '');
                  setOfflineScores({});
                  setOfflineComment('');
                  setOfflineOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold border border-[#DCE3EC] text-[#002157] hover:bg-[#F6F8FB] cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Enter Offline Paper Marks</span>
              </button>
              <button
                type="button"
                disabled={releasing || data.test.resultsReleased || data.submissions.length === 0}
                onClick={handleReleaseResults}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {data.test.resultsReleased
                    ? 'Results Released'
                    : releasing
                      ? 'Releasing...'
                      : 'Release Grades to Students'}
                </span>
              </button>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Left Sidebar: Submissions Queue */}
            <div className="lg:col-span-4 bg-white border border-[#DCE3EC] rounded-md overflow-hidden h-fit">
              <div className="px-4 py-3 border-b border-[#EEF2F7] bg-[#F6F8FB]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#002157]">
                  Student Submissions ({data.submissions.length})
                </p>
              </div>
              {data.submissions.length === 0 ? (
                <p className="p-6 text-xs text-[#64748B] text-center">
                  No submissions yet. Students can take this test online once published, or enter offline paper marks above.
                </p>
              ) : (
                <div className="divide-y divide-[#EEF2F7]">
                  {data.submissions.map((sub) => {
                    const selected = sub.id === activeSub?.id;
                    const pendingCount = sub.answers.filter(
                      (a) =>
                        a.teacherApprovedScore === null || a.teacherApprovedScore === undefined,
                    ).length;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setSelectedSubId(sub.id)}
                        className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                          selected ? 'bg-[#EEF2F7] border-l-4 border-l-[#002157]' : 'hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#002157]">{sub.studentName}</p>
                          <span className="font-mono text-xs font-semibold text-[#002157]">
                            {sub.totalScore}/{sub.totalMarks}
                          </span>
                        </div>
                        <div className="flex items-center justify-between mt-1 text-[11px]">
                          <span className="font-mono text-[#64748B]">
                            {sub.rollNumber} · {sub.mode}
                          </span>
                          {pendingCount > 0 ? (
                            <span className="text-[#B45309] font-semibold">
                              {pendingCount} unapproved
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-semibold">{sub.status}</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Pane: Answer-by-Answer Grading + AI Assist */}
            <div className="lg:col-span-8 space-y-4">
              {!activeSub ? (
                <div className="bg-white border border-[#DCE3EC] rounded-md p-10 text-center text-sm text-[#64748B]">
                  Select a student submission on the left to review answers and approve grades.
                </div>
              ) : (
                <>
                  <div className="bg-[#002157] text-white rounded-md px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono text-[#F4B41A]">
                        {activeSub.rollNumber} · {activeSub.mode} SUBMISSION
                      </p>
                      <h3 className="font-serif text-lg font-medium">{activeSub.studentName}</h3>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-300">Approved Score</p>
                      <p className="font-mono text-xl font-bold text-[#F4B41A]">
                        {activeSub.totalScore} / {activeSub.totalMarks} ({activeSub.percentage}%)
                      </p>
                    </div>
                  </div>

                  {data.test.questions.map((q) => {
                    const ans = activeSub.answers.find((a) => a.questionId === q.id);
                    const isObjective = q.questionType === 'MCQ' || q.questionType === 'TRUE_FALSE';
                    const isAiRunning = aiGradingQId === q.id;
                    return (
                      <div
                        key={q.id}
                        className="bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#002157]">
                                Q{q.orderIndex}
                              </span>
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#EEF2F7] text-[#002157]">
                                {q.questionType.replace('_', ' ')}
                              </span>
                              {ans?.isAutoGraded && (
                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Auto-Graded
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-semibold text-[#0F172A] mt-1.5">
                              {q.prompt}
                            </p>
                          </div>
                          <span className="font-mono text-xs font-semibold text-[#8A6710] shrink-0">
                            Max {q.maxMarks} marks
                          </span>
                        </div>

                        <div className="bg-[#F6F8FB] border border-[#DCE3EC] rounded p-3 text-xs">
                          <p className="font-semibold text-[#475569] mb-1">Student’s Answer:</p>
                          <p className="text-[#0F172A] whitespace-pre-wrap">
                            {ans?.studentAnswer || '(No answer submitted)'}
                          </p>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-3 text-xs">
                          <div className="bg-emerald-50/60 border border-emerald-200 rounded p-2.5">
                            <p className="font-semibold text-emerald-900">Model Answer:</p>
                            <p className="text-emerald-950 mt-0.5">{q.correctAnswer}</p>
                          </div>
                          <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                            <p className="font-semibold text-[#002157]">Grading Rubric:</p>
                            <p className="text-[#475569] mt-0.5">{q.gradingRubric}</p>
                          </div>
                        </div>

                        {/* AI Grading Assist Box for subjective questions */}
                        {!isObjective && (
                          <div className="bg-[#FEFCE8] border border-[#FDE68A] rounded p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <div className="space-y-0.5">
                              <p className="font-semibold text-[#8A6710] flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Gemini AI Grading Assistant</span>
                              </p>
                              {ans?.aiSuggestedScore !== null &&
                              ans?.aiSuggestedScore !== undefined ? (
                                <p className="text-[#713F12]">
                                  Suggested: <strong>{ans.aiSuggestedScore}/{q.maxMarks}</strong> —{' '}
                                  {ans.aiFeedback}
                                </p>
                              ) : (
                                <p className="text-[#713F12]">
                                  Compare student’s answer against your rubric for a suggested score & feedback.
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={isAiRunning}
                              onClick={() => handleAiGradeQuestion(q.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] shrink-0 cursor-pointer disabled:opacity-60"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-[#F4B41A]" />
                              <span>{isAiRunning ? 'Evaluating...' : 'AI Grade Assist'}</span>
                            </button>
                          </div>
                        )}

                        {/* Mandatory Teacher Approval / Override Row */}
                        <div className="grid sm:grid-cols-12 gap-3 pt-1 text-xs items-end">
                          <div className="sm:col-span-3">
                            <label className="block font-semibold text-[#002157] mb-1">
                              Teacher Approved Score *
                            </label>
                            <input
                              type="number"
                              step="0.5"
                              min={0}
                              max={q.maxMarks}
                              value={scoreDrafts[q.id] ?? ''}
                              onChange={(e) =>
                                setScoreDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                              }
                              className="w-full px-3 py-2 border border-[#002157]/40 rounded font-mono font-semibold text-[#002157]"
                            />
                          </div>
                          <div className="sm:col-span-9">
                            <label className="block font-semibold text-[#475569] mb-1">
                              Feedback Shown to Student Upon Release
                            </label>
                            <input
                              type="text"
                              value={feedbackDrafts[q.id] ?? ''}
                              onChange={(e) =>
                                setFeedbackDrafts((prev) => ({
                                  ...prev,
                                  [q.id]: e.target.value,
                                }))
                              }
                              placeholder="Optional constructive comment..."
                              className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Final Approval Bar */}
                  <div className="bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3">
                    <div className="text-xs">
                      <label className="block font-semibold text-[#002157] mb-1">
                        Overall Teacher Summary Comment
                      </label>
                      <textarea
                        rows={2}
                        value={teacherComment}
                        onChange={(e) => setTeacherComment(e.target.value)}
                        placeholder="Summarize strengths and next steps for this scholar..."
                        className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={savingApproval}
                        onClick={handleApproveSubmission}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#F4B41A]" />
                        <span>
                          {savingApproval ? 'Saving...' : 'Approve & Save Teacher Grades'}
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Offline Paper Marks Modal */}
          <AdminModal
            open={offlineOpen}
            onClose={() => setOfflineOpen(false)}
            title="Enter Offline Paper Marks"
            maxWidth="max-w-lg"
          >
            <form onSubmit={handleSaveOfflineMarks} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#002157] mb-1">Select Scholar</label>
                <select
                  value={offlineStudentId}
                  onChange={(e) => setOfflineStudentId(e.target.value)}
                  className="w-full px-3 py-2 border border-[#DCE3EC] rounded bg-white"
                >
                  {data.sectionStudents.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.rollNumber} — {st.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {data.test.questions.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded border border-[#DCE3EC]"
                  >
                    <span className="truncate flex-1 font-medium text-[#0F172A]">
                      Q{q.orderIndex}. {q.prompt}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={q.maxMarks}
                        required
                        value={offlineScores[q.id] ?? ''}
                        onChange={(e) =>
                          setOfflineScores((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        className="w-16 px-2 py-1 border border-[#DCE3EC] rounded font-mono text-right"
                      />
                      <span className="font-mono text-[#64748B]">/ {q.maxMarks}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div>
                <label className="block font-semibold text-[#002157] mb-1">Teacher Remark</label>
                <input
                  type="text"
                  value={offlineComment}
                  onChange={(e) => setOfflineComment(e.target.value)}
                  placeholder="Optional paper grading note"
                  className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOfflineOpen(false)}
                  className="px-4 py-2 rounded border border-[#DCE3EC] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-[#002157] text-white font-semibold cursor-pointer"
                >
                  Save Offline Marks
                </button>
              </div>
            </form>
          </AdminModal>
        </div>
      )}
    </WorkspaceShell>
  );
}
