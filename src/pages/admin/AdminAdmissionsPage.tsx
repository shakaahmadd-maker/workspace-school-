import { CheckCircle2, FileText, Search, UserPlus } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AdminLoadingSkeleton,
  AdminModal,
  hasModuleAccess,
  ModuleAccessDenied,
  PaginationBar,
  statusColorClass,
} from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth, usePageMeta } from '../../lib/auth.tsx';
import type { ClassGradeItem, SectionItem } from '../../shared/adminTypes.ts';
import type { AdmissionRecord, AdmissionStatus, ContactInquiryRecord } from '../../shared/types.ts';

interface AdmissionsPayload {
  admissions: AdmissionRecord[];
  inquiries: ContactInquiryRecord[];
  classes: ClassGradeItem[];
  sections: SectionItem[];
}

interface IssuedCredentials {
  studentName: string;
  email: string;
  tempPassword: string;
  rollNumber: string;
  admissionNo: string;
  gradeName: string;
  sectionName: string;
}

export function AdminAdmissionsPage() {
  usePageMeta('Admissions & Inquiry CRM | Cornerstone School ERP');
  const { user, apiFetch } = useAuth();
  const { pushToast } = useToast();

  const canRead = hasModuleAccess(user, 'ADMISSIONS', 'read');
  const canWrite = hasModuleAccess(user, 'ADMISSIONS', 'write');

  const [data, setData] = useState<AdmissionsPayload | null>(null);
  const [tab, setTab] = useState<'admissions' | 'inquiries'>('admissions');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Review / Auto-Enroll modal
  const [activeAdm, setActiveAdm] = useState<AdmissionRecord | null>(null);
  const [reviewStatus, setReviewStatus] = useState<AdmissionStatus>('UNDER_REVIEW');
  const [reviewNote, setReviewNote] = useState('');
  const [enrollForm, setEnrollForm] = useState({
    gradeName: 'Grade 8 — Middle School',
    sectionName: 'Oak (A)',
    familyGroupId: '',
  });
  const [issuedCreds, setIssuedCreds] = useState<IssuedCredentials | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!canRead) return;
    const res = await apiFetch('/api/admin/admissions');
    if (res.ok) {
      setData((await res.json()) as AdmissionsPayload);
    }
  }, [apiFetch, canRead]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredAdmissions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.admissions || []).filter((a) => {
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (!q) return true;
      return `${a.applicantName} ${a.referenceId} ${a.guardianName} ${a.applyingForGrade}`
        .toLowerCase()
        .includes(q);
    });
  }, [data?.admissions, search, statusFilter]);

  const filteredInquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.inquiries || []).filter((i) => {
      if (statusFilter !== 'ALL' && i.status !== statusFilter) return false;
      if (!q) return true;
      return `${i.fullName} ${i.email} ${i.department} ${i.subject}`.toLowerCase().includes(q);
    });
  }, [data?.inquiries, search, statusFilter]);

  const openReview = (adm: AdmissionRecord) => {
    setActiveAdm(adm);
    setReviewStatus(adm.status);
    setReviewNote(adm.statusNote);
    setIssuedCreds(null);
    setEnrollForm({
      gradeName: data?.classes[0]?.name || 'Grade 8 — Middle School',
      sectionName: 'Oak (A)',
      familyGroupId: '',
    });
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAdm) return;
    setSubmitting(true);
    try {
      const res = await apiFetch(`/api/admin/admissions/${activeAdm.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: reviewStatus, statusNote: reviewNote }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        pushToast({ tone: 'error', title: 'Update failed', description: body.error });
        return;
      }
      pushToast({
        tone: 'success',
        title: `Application ${reviewStatus}`,
        description: `${activeAdm.applicantName} (${activeAdm.referenceId}) updated.`,
      });
      setActiveAdm(null);
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleAutoEnroll = async () => {
    if (!activeAdm) return;
    setSubmitting(true);
    try {
      const res = await apiFetch(`/api/admin/admissions/${activeAdm.id}/auto-enroll`, {
        method: 'POST',
        body: JSON.stringify(enrollForm),
      });
      const body = (await res.json()) as { error?: string; credentials?: IssuedCredentials };
      if (!res.ok || !body.credentials) {
        pushToast({ tone: 'error', title: 'Auto-enroll failed', description: body.error });
        return;
      }
      setIssuedCreds(body.credentials);
      pushToast({
        tone: 'success',
        title: 'Student Auto-Enrolled',
        description: `Created portal account and roll ${body.credentials.rollNumber}.`,
      });
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleInquiryStatus = async (id: string, status: ContactInquiryRecord['status']) => {
    const res = await apiFetch(`/api/admin/inquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      pushToast({ tone: 'success', title: `Inquiry marked ${status}` });
      await loadData();
    }
  };

  const activeList = tab === 'admissions' ? filteredAdmissions : filteredInquiries;
  const totalPages = Math.max(1, Math.ceil(activeList.length / pageSize));
  const pagedAdmissions = filteredAdmissions.slice((page - 1) * pageSize, page * pageSize);
  const pagedInquiries = filteredInquiries.slice((page - 1) * pageSize, page * pageSize);

  return (
    <WorkspaceShell sectionTitle="Admissions & Inquiry CRM" breadcrumb="Admin ERP / Admissions CRM">
      {!canRead ? (
        <ModuleAccessDenied moduleName="Admissions & CRM" />
      ) : !data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Tabs + Filters */}
          <div className="bg-white border border-[#DCE3EC] rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTab('admissions');
                  setStatusFilter('ALL');
                  setPage(1);
                }}
                className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer ${
                  tab === 'admissions'
                    ? 'bg-[#002157] text-white'
                    : 'bg-[#F6F8FB] border border-[#DCE3EC] text-[#002157]'
                }`}
              >
                Admission Applications ({data.admissions.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('inquiries');
                  setStatusFilter('ALL');
                  setPage(1);
                }}
                className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer ${
                  tab === 'inquiries'
                    ? 'bg-[#002157] text-white'
                    : 'bg-[#F6F8FB] border border-[#DCE3EC] text-[#002157]'
                }`}
              >
                Contact Inquiries ({data.inquiries.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search applicant, ref ID..."
                  className="pl-8 pr-3 py-2 text-xs border border-[#DCE3EC] rounded w-56"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 text-xs border border-[#DCE3EC] rounded bg-white"
              >
                <option value="ALL">All Statuses</option>
                {tab === 'admissions' ? (
                  <>
                    <option value="SUBMITTED">Submitted</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="TEST_SCHEDULED">Test Scheduled</option>
                    <option value="INTERVIEW_SCHEDULED">Interview Scheduled</option>
                    <option value="ACCEPTED">Accepted</option>
                    <option value="WAITLISTED">Waitlisted</option>
                    <option value="REJECTED">Rejected</option>
                  </>
                ) : (
                  <>
                    <option value="NEW">New</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                  </>
                )}
              </select>
            </div>
          </div>

          {tab === 'admissions' ? (
            <div className="bg-white border border-[#DCE3EC] rounded-md p-5">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE3EC] font-mono text-[#64748B]">
                      <th className="py-2.5 pr-3">Reference</th>
                      <th className="py-2.5 px-3">Applicant &amp; Grade</th>
                      <th className="py-2.5 px-3">Guardian Contact</th>
                      <th className="py-2.5 px-3">Document</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 pl-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F7]">
                    {pagedAdmissions.map((adm) => (
                      <tr key={adm.id}>
                        <td className="py-3 pr-3 font-mono font-semibold text-[#8A6710]">
                          {adm.referenceId}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-[#002157]">{adm.applicantName}</p>
                          <p className="text-[#475569]">{adm.applyingForGrade}</p>
                        </td>
                        <td className="py-3 px-3 text-[#475569]">
                          <p className="font-medium text-[#002157]">{adm.guardianName}</p>
                          <p className="font-mono text-[11px]">{adm.guardianPhone}</p>
                        </td>
                        <td className="py-3 px-3">
                          {adm.documentFileId ? (
                            <a
                              href={`/api/files/${adm.documentFileId}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#002157] font-semibold hover:underline"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span className="max-w-[120px] truncate">{adm.documentFileName || 'View Doc'}</span>
                            </a>
                          ) : (
                            <span className="text-[#94A3B8]">None uploaded</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded border font-mono text-[10px] ${statusColorClass(adm.status)}`}>
                            {adm.status}
                          </span>
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => openReview(adm)}
                            className="px-3 py-1.5 rounded bg-[#002157] text-white font-semibold hover:bg-[#0B2D6B] cursor-pointer"
                          >
                            Review / Enroll
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={page}
                totalPages={totalPages}
                totalItems={filteredAdmissions.length}
                pageSize={pageSize}
                onPageChange={setPage}
              />
            </div>
          ) : (
            <div className="bg-white border border-[#DCE3EC] rounded-md p-5">
              <div className="divide-y divide-[#EEF2F7] text-xs">
                {pagedInquiries.map((inq) => (
                  <div key={inq.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#002157] text-sm">{inq.subject}</span>
                        <span className="font-mono text-[11px] text-[#8A6710]">· {inq.department}</span>
                      </div>
                      <p className="text-[#475569] leading-relaxed">{inq.message}</p>
                      <p className="font-mono text-[11px] text-[#64748B]">
                        {inq.fullName} · {inq.email} {inq.phone ? `· ${inq.phone}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`px-2 py-0.5 rounded border font-mono text-[10px] ${statusColorClass(inq.status)}`}>
                        {inq.status}
                      </span>
                      {canWrite && (
                        <select
                          aria-label={`Change status for ${inq.fullName}`}
                          value={inq.status}
                          onChange={(e) =>
                            void handleInquiryStatus(inq.id, e.target.value as ContactInquiryRecord['status'])
                          }
                          className="px-2 py-1 border border-[#DCE3EC] rounded bg-white text-xs"
                        >
                          <option value="NEW">NEW</option>
                          <option value="IN_PROGRESS">IN_PROGRESS</option>
                          <option value="RESOLVED">RESOLVED</option>
                        </select>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <PaginationBar
                page={page}
                totalPages={totalPages}
                totalItems={filteredInquiries.length}
                pageSize={pageSize}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}

      {/* Review & One-Click Auto-Enroll Modal */}
      {activeAdm && (
        <AdminModal
          title={`${activeAdm.applicantName} (${activeAdm.referenceId})`}
          subtitle={`${activeAdm.applyingForGrade} · Guardian: ${activeAdm.guardianName}`}
          maxWidthClass="max-w-2xl"
          onClose={() => setActiveAdm(null)}
        >
          <div className="space-y-6 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded bg-[#F6F8FB] border border-[#DCE3EC]">
              <p><strong className="text-[#002157]">DOB / Gender:</strong> {activeAdm.dateOfBirth} · {activeAdm.gender}</p>
              <p><strong className="text-[#002157]">Previous School:</strong> {activeAdm.previousSchool || '—'}</p>
              <p><strong className="text-[#002157]">Guardian Email:</strong> {activeAdm.guardianEmail}</p>
              <p><strong className="text-[#002157]">Guardian Phone:</strong> {activeAdm.guardianPhone}</p>
              <p className="col-span-2"><strong className="text-[#002157]">Address:</strong> {activeAdm.address}</p>
              {activeAdm.statement && (
                <p className="col-span-2"><strong className="text-[#002157]">Statement:</strong> {activeAdm.statement}</p>
              )}
            </div>

            {issuedCreds ? (
              <div className="p-5 rounded-md bg-[#F0FDF4] border border-[#15803D]/35 space-y-2.5">
                <div className="flex items-center gap-2 text-[#15803D] font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Auto-Enrollment Complete — Portal Credentials Issued</span>
                </div>
                <p className="text-[#334155]">
                  Share these one-time credentials with the guardian to sign in to the Student Portal:
                </p>
                <div className="grid grid-cols-2 gap-2 font-mono text-[11px] bg-white p-3.5 rounded border border-[#15803D]/25">
                  <p>Student: <strong>{issuedCreds.studentName}</strong></p>
                  <p>Roll No: <strong>{issuedCreds.rollNumber}</strong></p>
                  <p>Placement: <strong>{issuedCreds.gradeName} · {issuedCreds.sectionName}</strong></p>
                  <p>Admission No: <strong>{issuedCreds.admissionNo}</strong></p>
                  <p className="col-span-2">Portal Email: <strong>{issuedCreds.email}</strong></p>
                  <p className="col-span-2 text-[#991B1B]">
                    Temporary Password: <strong>{issuedCreds.tempPassword}</strong>
                  </p>
                </div>
              </div>
            ) : (
              <>
                <form onSubmit={handleUpdateStatus} className="space-y-3">
                  <h4 className="font-semibold text-[#002157]">Update Application Status &amp; Remarks</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      value={reviewStatus}
                      onChange={(e) => setReviewStatus(e.target.value as AdmissionStatus)}
                      className="px-3 py-2 border border-[#DCE3EC] rounded bg-white"
                    >
                      <option value="SUBMITTED">Submitted</option>
                      <option value="UNDER_REVIEW">Under Review</option>
                      <option value="TEST_SCHEDULED">Test Scheduled</option>
                      <option value="INTERVIEW_SCHEDULED">Interview Scheduled</option>
                      <option value="WAITLISTED">Waitlisted</option>
                      <option value="ACCEPTED">Accepted</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                    <input
                      required
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      placeholder="Internal remarks / tracker status note"
                      className="sm:col-span-2 px-3 py-2 border border-[#DCE3EC] rounded"
                    />
                  </div>
                  {canWrite && (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-2 rounded border border-[#002157] text-[#002157] font-semibold hover:bg-[#EEF2F7] cursor-pointer"
                    >
                      Save Status Remark
                    </button>
                  )}
                </form>

                {canWrite && activeAdm.status !== 'ACCEPTED' && (
                  <div className="pt-5 border-t border-[#DCE3EC] space-y-3">
                    <div className="flex items-center gap-2 text-[#002157]">
                      <UserPlus className="w-4 h-4 text-[#8A6710]" />
                      <h4 className="font-semibold">One-Click Approve &amp; Auto-Enroll Student</h4>
                    </div>
                    <p className="text-[#475569]">
                      Automatically approves the application and creates the Student account, StudentProfile, active Session Enrollment, and temporary password.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        value={enrollForm.gradeName}
                        onChange={(e) => setEnrollForm({ ...enrollForm, gradeName: e.target.value })}
                        className="px-3 py-2 border border-[#DCE3EC] rounded bg-white"
                      >
                        {(data?.classes || []).map((c) => (
                          <option key={c.id} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                      <input
                        value={enrollForm.sectionName}
                        onChange={(e) => setEnrollForm({ ...enrollForm, sectionName: e.target.value })}
                        placeholder="Section (e.g. Oak A)"
                        className="px-3 py-2 border border-[#DCE3EC] rounded"
                      />
                      <input
                        value={enrollForm.familyGroupId}
                        onChange={(e) => setEnrollForm({ ...enrollForm, familyGroupId: e.target.value })}
                        placeholder="Family Group ID (optional)"
                        className="px-3 py-2 border border-[#DCE3EC] rounded font-mono"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleAutoEnroll()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-[#15803D] text-white font-semibold hover:bg-[#166534] cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>{submitting ? 'Enrolling...' : 'Approve & Auto-Enroll Scholar'}</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </AdminModal>
      )}
    </WorkspaceShell>
  );
}
