import {
  Bell,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  FolderOpen,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { AdminLoadingSkeleton, AdminModal } from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';
import type { TeacherAssignmentItem } from '../../shared/adminTypes.ts';
import type {
  HomeworkAssignmentItem,
  HomeworkSubmissionItem,
  ResourceType,
  StudyResourceItem,
} from '../../shared/phase3Types.ts';
import type { AnnouncementItem } from '../../shared/types.ts';

interface HomeworkWithSubs extends HomeworkAssignmentItem {
  submissions: HomeworkSubmissionItem[];
}

export function TeacherResourcesPage() {
  const { apiFetch } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<'materials' | 'homework' | 'notices'>('materials');
  const [assignments, setAssignments] = useState<TeacherAssignmentItem[]>([]);
  const [resources, setResources] = useState<StudyResourceItem[]>([]);
  const [homeworks, setHomeworks] = useState<HomeworkWithSubs[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Upload Resource form
  const [resTitle, setResTitle] = useState('');
  const [resDesc, setResDesc] = useState('');
  const [resType, setResType] = useState<ResourceType>('STUDY_NOTES');
  const [resAssignId, setResAssignId] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resFile, setResFile] = useState<File | null>(null);
  const [submittingRes, setSubmittingRes] = useState(false);

  // Create Homework form
  const [hwTitle, setHwTitle] = useState('');
  const [hwDesc, setHwDesc] = useState('');
  const [hwAssignId, setHwAssignId] = useState('');
  const [hwDueDate, setHwDueDate] = useState('2026-12-31');
  const [hwMaxMarks, setHwMaxMarks] = useState(20);
  const [hwFile, setHwFile] = useState<File | null>(null);
  const [submittingHw, setSubmittingHw] = useState(false);

  // Review Homework Submission modal
  const [reviewSub, setReviewSub] = useState<{
    sub: HomeworkSubmissionItem;
    maxMarks: number;
  } | null>(null);
  const [reviewScore, setReviewScore] = useState('');
  const [reviewRemarks, setReviewRemarks] = useState('');

  // Post Class Notice form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeSection, setNoticeSection] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const res = await apiFetch('/api/teacher/resources');
      if (!res.ok) throw new Error('Unable to load resources.');
      const json = (await res.json()) as {
        assignments: TeacherAssignmentItem[];
        resources: StudyResourceItem[];
        homeworks: HomeworkWithSubs[];
        announcements: AnnouncementItem[];
      };
      setAssignments(json.assignments);
      setResources(json.resources);
      setHomeworks(json.homeworks);
      setAnnouncements(json.announcements);
      if (json.assignments[0]) {
        setResAssignId((p) => p || json.assignments[0].id);
        setHwAssignId((p) => p || json.assignments[0].id);
        setNoticeSection((p) => p || json.assignments[0].sectionLabel);
      }
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to load class resources.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUploadResource = async (e: React.FormEvent) => {
    e.preventDefault();
    const assign = assignments.find((a) => a.id === resAssignId) || assignments[0];
    if (!assign) return;
    setSubmittingRes(true);
    try {
      const fd = new FormData();
      fd.append('title', resTitle);
      fd.append('description', resDesc);
      fd.append('subjectCode', assign.subjectLabel.split(' · ')[0]);
      fd.append('sectionId', assign.sectionId);
      fd.append('resourceType', resType);
      if (resUrl.trim()) fd.append('externalUrl', resUrl.trim());
      if (resFile) fd.append('file', resFile);

      const res = await apiFetch('/api/teacher/resources', { method: 'POST', body: fd });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Upload failed.');
      toast('success', `Published study material "${resTitle}".`);
      setResTitle('');
      setResDesc('');
      setResUrl('');
      setResFile(null);
      await loadAll();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to publish material.');
    } finally {
      setSubmittingRes(false);
    }
  };

  const handleDeleteResource = async (id: string) => {
    try {
      const res = await apiFetch(`/api/teacher/resources/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      toast('info', 'Removed study material.');
      await loadAll();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleCreateHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    const assign = assignments.find((a) => a.id === hwAssignId) || assignments[0];
    if (!assign) return;
    setSubmittingHw(true);
    try {
      const fd = new FormData();
      fd.append('title', hwTitle);
      fd.append('description', hwDesc);
      fd.append('subjectCode', assign.subjectLabel.split(' · ')[0]);
      fd.append('sectionId', assign.sectionId);
      fd.append('dueDate', hwDueDate);
      fd.append('maxMarks', String(hwMaxMarks));
      if (hwFile) fd.append('file', hwFile);

      const res = await apiFetch('/api/teacher/homework', { method: 'POST', body: fd });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Failed to assign homework.');
      toast('success', `Homework "${hwTitle}" assigned.`);
      setHwTitle('');
      setHwDesc('');
      setHwFile(null);
      await loadAll();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to create homework.');
    } finally {
      setSubmittingHw(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewSub) return;
    try {
      const res = await apiFetch(`/api/teacher/homework/submissions/${reviewSub.sub.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          score: Number(reviewScore),
          teacherRemarks: reviewRemarks,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Review failed.');
      toast('success', `Reviewed homework submission for ${reviewSub.sub.studentName}.`);
      setReviewSub(null);
      await loadAll();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to save review.');
    }
  };

  const handlePostNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/teacher/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: noticeTitle,
          body: noticeBody,
          sectionLabel: noticeSection || 'Assigned Class',
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Could not post notice.');
      toast('success', 'Class notice published to student dashboards.');
      setNoticeTitle('');
      setNoticeBody('');
      await loadAll();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Notice publish failed.');
    }
  };

  return (
    <WorkspaceShell
      sectionTitle="Lesson Plans, Homework & Class Notices"
      breadcrumb="Cornerstone School / Teacher / Resources"
    >
      {loading ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-[#DCE3EC] pb-3">
            {[
              { id: 'materials', label: `Study Materials (${resources.length})`, icon: FolderOpen },
              { id: 'homework', label: `Homework & Submissions (${homeworks.length})`, icon: ClipboardList },
              { id: 'notices', label: `Class Notices (${announcements.length})`, icon: Bell },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as typeof tab)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded text-xs font-semibold cursor-pointer ${
                    active
                      ? 'bg-[#002157] text-white'
                      : 'bg-white border border-[#DCE3EC] text-[#475569] hover:border-[#002157]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {tab === 'materials' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleUploadResource}
                className="lg:col-span-5 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3 text-xs h-fit"
              >
                <h3 className="font-serif text-base font-semibold text-[#002157]">
                  Upload Study Material or Lesson Plan
                </h3>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">Class & Subject</label>
                  <select
                    value={resAssignId}
                    onChange={(e) => setResAssignId(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded bg-white"
                  >
                    {assignments.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.subjectLabel} — {a.sectionLabel}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-[#002157] mb-1">Title *</label>
                    <input
                      type="text"
                      required
                      value={resTitle}
                      onChange={(e) => setResTitle(e.target.value)}
                      placeholder="Chapter 4 Revision Notes"
                      className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#002157] mb-1">Type</label>
                    <select
                      value={resType}
                      onChange={(e) => setResType(e.target.value as ResourceType)}
                      className="w-full px-3 py-2 border border-[#DCE3EC] rounded bg-white"
                    >
                      <option value="STUDY_NOTES">Study Notes</option>
                      <option value="LESSON_PLAN">Lesson Plan</option>
                      <option value="WORKSHEET">Worksheet</option>
                      <option value="SLIDES">Lecture Slides</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">Description *</label>
                  <textarea
                    rows={3}
                    required
                    value={resDesc}
                    onChange={(e) => setResDesc(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">
                    Attach PDF / Image (Stored in UPLOAD_DIR)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,image/png,image/jpeg,image/webp"
                    onChange={(e) => setResFile(e.target.files?.[0] || null)}
                    className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-[#EEF2F7] file:text-[#002157] file:font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">
                    Or External Reference URL
                  </label>
                  <input
                    type="url"
                    value={resUrl}
                    onChange={(e) => setResUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingRes}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-[#002157] text-white font-semibold hover:bg-[#0B2D6B] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{submittingRes ? 'Publishing...' : 'Publish Study Material'}</span>
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                {resources.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white border border-[#DCE3EC] rounded-md p-4 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[#EEF2F7] text-[#002157]">
                          {item.subjectCode}
                        </span>
                        <span className="text-[11px] font-semibold text-[#8A6710]">
                          {item.resourceType.replace('_', ' ')}
                        </span>
                        <span className="text-[11px] text-[#64748B]">{item.sectionLabel}</span>
                      </div>
                      <h4 className="font-semibold text-sm text-[#002157]">{item.title}</h4>
                      <p className="text-xs text-[#475569]">{item.description}</p>
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {item.fileAssetId && (
                          <a
                            href={`/api/files/${item.fileAssetId}`}
                            download={item.fileName}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#002157] hover:underline"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{item.fileName || 'Download Attachment'}</span>
                          </a>
                        )}
                        {item.externalUrl && (
                          <a
                            href={item.externalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#002157] hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>External Reading Link</span>
                          </a>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteResource(item.id)}
                      className="p-1.5 text-[#991B1B] hover:bg-rose-50 rounded cursor-pointer"
                      title="Delete material"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'homework' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleCreateHomework}
                className="lg:col-span-5 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3 text-xs h-fit"
              >
                <h3 className="font-serif text-base font-semibold text-[#002157]">
                  Assign New Homework
                </h3>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">Class & Subject</label>
                  <select
                    value={hwAssignId}
                    onChange={(e) => setHwAssignId(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded bg-white"
                  >
                    {assignments.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.subjectLabel} — {a.sectionLabel}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">Title *</label>
                  <input
                    type="text"
                    required
                    value={hwTitle}
                    onChange={(e) => setHwTitle(e.target.value)}
                    placeholder="Weekly Mechanics Worksheet"
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-[#002157] mb-1">Due Date *</label>
                    <input
                      type="date"
                      required
                      value={hwDueDate}
                      onChange={(e) => setHwDueDate(e.target.value)}
                      className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#002157] mb-1">Max Marks *</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      required
                      value={hwMaxMarks}
                      onChange={(e) => setHwMaxMarks(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">
                    Instructions *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={hwDesc}
                    onChange={(e) => setHwDesc(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">
                    Optional Worksheet PDF
                  </label>
                  <input
                    type="file"
                    accept=".pdf,image/png,image/jpeg,image/webp"
                    onChange={(e) => setHwFile(e.target.files?.[0] || null)}
                    className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-[#EEF2F7] file:text-[#002157] file:font-semibold"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingHw}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-[#002157] text-white font-semibold hover:bg-[#0B2D6B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{submittingHw ? 'Assigning...' : 'Publish Homework'}</span>
                </button>
              </form>

              <div className="lg:col-span-7 space-y-4">
                {homeworks.map((hw) => (
                  <div
                    key={hw.id}
                    className="bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[11px] text-[#8A6710] font-semibold">
                          {hw.subjectCode} · {hw.sectionLabel} · Due {hw.dueDate}
                        </p>
                        <h4 className="font-serif text-base font-semibold text-[#002157]">
                          {hw.title}
                        </h4>
                        <p className="text-xs text-[#475569] mt-1">{hw.description}</p>
                      </div>
                      <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded bg-[#EEF2F7] text-[#002157]">
                        {hw.maxMarks} Marks
                      </span>
                    </div>

                    <div className="border-t border-[#EEF2F7] pt-3 space-y-2">
                      <p className="text-xs font-semibold text-[#002157]">
                        Student Submissions ({hw.submissions.length})
                      </p>
                      {hw.submissions.length === 0 ? (
                        <p className="text-xs text-[#64748B]">No submissions received yet.</p>
                      ) : (
                        hw.submissions.map((sub) => (
                          <div
                            key={sub.id}
                            className="p-3 rounded bg-[#F6F8FB] border border-[#DCE3EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                          >
                            <div className="space-y-1">
                              <p className="font-semibold text-[#002157]">
                                {sub.studentName}{' '}
                                <span className="font-mono text-[#64748B]">({sub.rollNumber})</span>
                              </p>
                              <p className="text-[#475569]">{sub.notes}</p>
                              {sub.fileAssetId && (
                                <a
                                  href={`/api/files/${sub.fileAssetId}`}
                                  download={sub.fileName}
                                  className="inline-flex items-center gap-1 text-[#002157] font-semibold hover:underline"
                                >
                                  <Download className="w-3 h-3" /> {sub.fileName}
                                </a>
                              )}
                              {sub.teacherRemarks && (
                                <p className="text-emerald-800 font-medium">
                                  Remark: {sub.teacherRemarks}
                                </p>
                              )}
                            </div>
                            <div className="shrink-0 flex items-center gap-2">
                              {sub.status === 'REVIEWED' && (
                                <span className="font-mono font-semibold text-emerald-700 inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> {sub.score}/{hw.maxMarks}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewSub({ sub, maxMarks: hw.maxMarks });
                                  setReviewScore(
                                    sub.score !== null && sub.score !== undefined
                                      ? String(sub.score)
                                      : '',
                                  );
                                  setReviewRemarks(sub.teacherRemarks || '');
                                }}
                                className="px-3 py-1.5 rounded bg-[#002157] text-white font-semibold hover:bg-[#0B2D6B] cursor-pointer"
                              >
                                {sub.status === 'REVIEWED' ? 'Update Grade' : 'Review & Grade'}
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'notices' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form
                onSubmit={handlePostNotice}
                className="lg:col-span-5 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3 text-xs h-fit"
              >
                <h3 className="font-serif text-base font-semibold text-[#002157]">
                  Post Class Announcement
                </h3>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">Target Section</label>
                  <select
                    value={noticeSection}
                    onChange={(e) => setNoticeSection(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded bg-white"
                  >
                    {Array.from(new Set(assignments.map((a) => a.sectionLabel))).map((lbl) => (
                      <option key={lbl} value={lbl}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">Notice Title *</label>
                  <input
                    type="text"
                    required
                    value={noticeTitle}
                    onChange={(e) => setNoticeTitle(e.target.value)}
                    placeholder="Bring Lab Coats for Wednesday Optics Practical"
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">Message *</label>
                  <textarea
                    rows={4}
                    required
                    value={noticeBody}
                    onChange={(e) => setNoticeBody(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full px-4 py-2.5 rounded bg-[#002157] text-white font-semibold hover:bg-[#0B2D6B] cursor-pointer"
                >
                  Publish Notice to Class
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                {announcements.map((ann) => (
                  <div key={ann.id} className="bg-white border border-[#DCE3EC] rounded-md p-4">
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#8A6710]">
                      <span>{ann.category}</span>
                      <span>{new Date(ann.publishedAt).toLocaleDateString()}</span>
                    </div>
                    <h4 className="font-semibold text-sm text-[#002157] mt-1">{ann.title}</h4>
                    <p className="text-xs text-[#475569] mt-1">{ann.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Review Homework Submission Modal */}
          <AdminModal
            open={Boolean(reviewSub)}
            onClose={() => setReviewSub(null)}
            title={reviewSub ? `Grade Homework — ${reviewSub.sub.studentName}` : 'Grade Homework'}
            maxWidth="max-w-md"
          >
            {reviewSub && (
              <form onSubmit={handleReviewSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">
                    Score (out of {reviewSub.maxMarks}) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={reviewSub.maxMarks}
                    required
                    value={reviewScore}
                    onChange={(e) => setReviewScore(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">
                    Teacher Remarks *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={reviewRemarks}
                    onChange={(e) => setReviewRemarks(e.target.value)}
                    placeholder="Great experimental methodology..."
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewSub(null)}
                    className="px-4 py-2 rounded border border-[#DCE3EC] font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded bg-[#002157] text-white font-semibold cursor-pointer"
                  >
                    Save Grade & Remark
                  </button>
                </div>
              </form>
            )}
          </AdminModal>
        </div>
      )}
    </WorkspaceShell>
  );
}
