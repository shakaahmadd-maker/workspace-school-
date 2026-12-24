import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Plus,
  Search,
  Smartphone,
  XCircle,
} from 'lucide-react';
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
import { downloadFeeChallanPdf } from '../../lib/feeChallanPdf.ts';
import type {
  FeeInvoiceItem,
  FeeStructureItem,
  InvoiceStatus,
} from '../../shared/adminTypes.ts';

interface FeesPayload {
  structures: FeeStructureItem[];
  invoices: FeeInvoiceItem[];
  totals: {
    totalBilled: number;
    totalCollected: number;
    totalOutstanding: number;
    defaulterCount: number;
    pendingApprovalCount?: number;
    pendingVerificationAmount?: number;
  };
}

const METHOD_LABELS: Record<string, string> = {
  EASYPAISA: 'Easypaisa',
  JAZZCASH: 'JazzCash',
  BANK_TRANSFER: 'Bank / RAAST',
  CASH_COUNTER: 'Campus Counter',
};

export function AdminFeesPage() {
  usePageMeta('Fees, Challans & Finance | Cornerstone School ERP');
  const { user, apiFetch } = useAuth();
  const { pushToast } = useToast();

  const canRead = hasModuleAccess(user, 'FEES', 'read');
  const canWrite = hasModuleAccess(user, 'FEES', 'write');

  const [data, setData] = useState<FeesPayload | null>(null);
  const [tab, setTab] = useState<'approvals' | 'invoices' | 'structures'>('invoices');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Bulk invoice generator modal
  const [genOpen, setGenOpen] = useState(false);
  const [genForm, setGenForm] = useState({ billingMonth: '2027-01', dueDate: '2027-01-15' });

  // Payment / Waiver modal
  const [payInvoice, setPayInvoice] = useState<FeeInvoiceItem | null>(null);
  const [payForm, setPayForm] = useState({
    status: 'PAID' as InvoiceStatus,
    amountPaid: 0,
    scholarshipDiscount: 0,
    notes: '',
  });

  // Sub-Admin Payment Slip Review modal
  const [reviewInvoice, setReviewInvoice] = useState<FeeInvoiceItem | null>(null);
  const [reviewAction, setReviewAction] = useState<'APPROVE' | 'REJECT'>('APPROVE');
  const [reviewAmount, setReviewAmount] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  // Fee structure form
  const [structForm, setStructForm] = useState({
    gradeName: 'Grade 10 — O-Level',
    tuitionFee: 720,
    labFee: 110,
    sportsLibraryFee: 70,
    siblingDiscountPercent: 10,
    lateFinePerMonth: 45,
  });

  const [exporting, setExporting] = useState(false);

  const loadData = useCallback(async () => {
    if (!canRead) return;
    const res = await apiFetch('/api/admin/fees');
    if (res.ok) {
      setData((await res.json()) as FeesPayload);
    }
  }, [apiFetch, canRead]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const pendingApprovalInvoices = useMemo(() => {
    return (data?.invoices || [])
      .filter(
        (inv) =>
          inv.status === 'PENDING_VERIFICATION' ||
          inv.paymentProof?.verificationStatus === 'PENDING_APPROVAL',
      )
      .sort((a, b) =>
        (b.paymentProof?.submittedAt || b.createdAt).localeCompare(
          a.paymentProof?.submittedAt || a.createdAt,
        ),
      );
  }, [data?.invoices]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.invoices || []).filter((inv) => {
      if (statusFilter !== 'ALL' && inv.status !== statusFilter) return false;
      if (!q) return true;
      return `${inv.invoiceNo} ${inv.studentName} ${inv.rollNumber} ${inv.familyGroupId || ''} ${inv.billingMonth} ${inv.paymentProof?.transactionId || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [data?.invoices, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / pageSize));
  const pagedInvoices = filteredInvoices.slice((page - 1) * pageSize, page * pageSize);

  const openSlipReview = (inv: FeeInvoiceItem, defaultAction: 'APPROVE' | 'REJECT' = 'APPROVE') => {
    const remaining = Math.max(0, inv.netPayable - inv.amountPaid);
    setReviewInvoice(inv);
    setReviewAction(defaultAction);
    setReviewAmount(String(inv.paymentProof?.submittedAmount ?? remaining));
    setReviewNote('');
  };

  const handleSubmitSlipReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewInvoice) return;
    if (reviewAction === 'REJECT' && reviewNote.trim().length < 5) {
      pushToast({
        tone: 'error',
        title: 'Rejection reason required',
        description: 'Please enter a brief note explaining why the slip was rejected.',
      });
      return;
    }
    setReviewBusy(true);
    try {
      const res = await apiFetch(`/api/admin/fees/invoices/${reviewInvoice.id}/review-payment`, {
        method: 'POST',
        body: JSON.stringify({
          action: reviewAction,
          approvedAmount: reviewAction === 'APPROVE' ? Number(reviewAmount) : undefined,
          reviewNote: reviewNote.trim() || undefined,
        }),
      });
      const body = (await res.json()) as { invoice?: FeeInvoiceItem; error?: string };
      if (!res.ok) {
        pushToast({ tone: 'error', title: 'Verification failed', description: body.error });
        return;
      }
      pushToast({
        tone: 'success',
        title:
          reviewAction === 'APPROVE'
            ? `Payment approved for ${reviewInvoice.studentName}`
            : `Fee slip rejected for ${reviewInvoice.studentName}`,
        description:
          reviewAction === 'APPROVE' && body.invoice?.receiptNo
            ? `Official receipt ${body.invoice.receiptNo} issued and synced to student portal.`
            : 'Student has been notified to re-upload a verified payment slip.',
      });
      setReviewInvoice(null);
      await loadData();
    } finally {
      setReviewBusy(false);
    }
  };

  const handleQuickApprove = async (inv: FeeInvoiceItem) => {
    if (!inv.paymentProof) return;
    setReviewBusy(true);
    try {
      const res = await apiFetch(`/api/admin/fees/invoices/${inv.id}/review-payment`, {
        method: 'POST',
        body: JSON.stringify({
          action: 'APPROVE',
          approvedAmount: inv.paymentProof.submittedAmount,
        }),
      });
      const body = (await res.json()) as { invoice?: FeeInvoiceItem; error?: string };
      if (!res.ok) {
        pushToast({ tone: 'error', title: 'Approval failed', description: body.error });
        return;
      }
      pushToast({
        tone: 'success',
        title: `Approved ${METHOD_LABELS[inv.paymentProof.method] || inv.paymentProof.method} payment`,
        description: body.invoice?.receiptNo
          ? `Receipt ${body.invoice.receiptNo} issued for ${inv.studentName}.`
          : `Invoice ${inv.invoiceNo} updated.`,
      });
      await loadData();
    } finally {
      setReviewBusy(false);
    }
  };

  const handleGenerateInvoices = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/fees/generate', {
      method: 'POST',
      body: JSON.stringify(genForm),
    });
    const body = (await res.json()) as { generatedCount?: number; skippedCount?: number; error?: string };
    if (!res.ok) {
      pushToast({ tone: 'error', title: 'Generation failed', description: body.error });
      return;
    }
    pushToast({
      tone: 'success',
      title: `Generated ${body.generatedCount} monthly invoices`,
      description:
        body.skippedCount && body.skippedCount > 0
          ? `${body.skippedCount} already billed for ${genForm.billingMonth}.`
          : 'Sibling discounts applied automatically for linked family groups.',
    });
    setGenOpen(false);
    await loadData();
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payInvoice) return;
    const res = await apiFetch(`/api/admin/fees/invoices/${payInvoice.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: payForm.status,
        amountPaid: Number(payForm.amountPaid),
        scholarshipDiscount: Number(payForm.scholarshipDiscount),
        notes: payForm.notes,
      }),
    });
    const body = (await res.json()) as { error?: string; invoice?: FeeInvoiceItem };
    if (!res.ok) {
      pushToast({ tone: 'error', title: 'Payment update failed', description: body.error });
      return;
    }
    pushToast({
      tone: 'success',
      title: `Invoice ${payInvoice.invoiceNo} updated`,
      description: body.invoice?.receiptNo ? `Receipt ${body.invoice.receiptNo} issued.` : undefined,
    });
    setPayInvoice(null);
    await loadData();
  };

  const handleSaveStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/fees/structures', {
      method: 'POST',
      body: JSON.stringify(structForm),
    });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      pushToast({ tone: 'error', title: 'Could not save fee structure', description: body.error });
      return;
    }
    pushToast({ tone: 'success', title: `Fee structure saved for ${structForm.gradeName}` });
    await loadData();
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await apiFetch('/api/admin/fees/export-xlsx');
      if (!res.ok) {
        pushToast({ tone: 'error', title: 'Excel export failed' });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cornerstone-finance-report-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      pushToast({
        tone: 'success',
        title: 'Excel report downloaded (.xlsx)',
        description: 'Includes Fee Collection Ledger and Defaulters worksheets.',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <WorkspaceShell sectionTitle="Fee & Finance Management" breadcrumb="Admin ERP / Fees & Finance">
      {!canRead ? (
        <ModuleAccessDenied moduleName="Fees & Finance" />
      ) : !data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs font-mono text-[#64748B]">TOTAL BILLED</p>
              <p className="font-serif text-2xl font-semibold text-[#002157] tabular-nums mt-1">
                ${data.totals.totalBilled.toLocaleString()}
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs font-mono text-[#64748B]">TOTAL COLLECTED</p>
              <p className="font-serif text-2xl font-semibold text-[#15803D] tabular-nums mt-1">
                ${data.totals.totalCollected.toLocaleString()}
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs font-mono text-[#64748B]">OUTSTANDING BALANCE</p>
              <p className="font-serif text-2xl font-semibold text-[#8A6710] tabular-nums mt-1">
                ${data.totals.totalOutstanding.toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab('approvals')}
              className="text-left bg-[#EFF6FF] border border-[#2563EB]/30 hover:border-[#1D4ED8] rounded-md p-4 transition-colors cursor-pointer"
            >
              <p className="text-xs font-mono text-[#1D4ED8] flex items-center justify-between">
                <span>SLIPS TO APPROVE</span>
                <Clock className="w-3.5 h-3.5" />
              </p>
              <p className="font-serif text-2xl font-semibold text-[#1D4ED8] tabular-nums mt-1">
                {pendingApprovalInvoices.length}
              </p>
              <p className="text-[11px] text-[#1E40AF]/80 font-mono mt-0.5">
                ${(data.totals.pendingVerificationAmount || 0).toLocaleString()} submitted
              </p>
            </button>
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <p className="text-xs font-mono text-[#64748B]">OVERDUE DEFAULTERS</p>
              <p className="font-serif text-2xl font-semibold text-[#991B1B] tabular-nums mt-1">
                {data.totals.defaulterCount}
              </p>
            </div>
          </div>

          {/* Toolbar */}
          <div className="bg-white border border-[#DCE3EC] rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTab('approvals')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded cursor-pointer ${
                  tab === 'approvals'
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-[#EFF6FF] border border-[#2563EB]/30 text-[#1D4ED8] hover:bg-[#DBEAFE]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Payment Slip Approvals ({pendingApprovalInvoices.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('invoices')}
                className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer ${
                  tab === 'invoices'
                    ? 'bg-[#002157] text-white'
                    : 'bg-[#F6F8FB] border border-[#DCE3EC] text-[#002157]'
                }`}
              >
                Fee Invoices &amp; Challans ({data.invoices.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('structures')}
                className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer ${
                  tab === 'structures'
                    ? 'bg-[#002157] text-white'
                    : 'bg-[#F6F8FB] border border-[#DCE3EC] text-[#002157]'
                }`}
              >
                Grade Fee Structures ({data.structures.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleExportExcel()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded border border-[#15803D] text-[#15803D] hover:bg-[#F0FDF4] cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{exporting ? 'Exporting...' : 'Export Excel (.xlsx)'}</span>
              </button>
              {canWrite && (
                <button
                  type="button"
                  onClick={() => setGenOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Bulk Generate Monthly Invoices</span>
                </button>
              )}
            </div>
          </div>

          {tab === 'approvals' ? (
            <div className="bg-white border border-[#DCE3EC] rounded-md p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#EEF2F7]">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#002157]">
                    Student Easypaisa, JazzCash &amp; Bank Slip Verification Queue
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Review student-submitted transaction IDs and uploaded fee slips. Approving
                    automatically marks the challan paid and issues an official receipt number.
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums shrink-0">
                  {pendingApprovalInvoices.length} awaiting review
                </span>
              </div>

              {pendingApprovalInvoices.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-[#15803D] mx-auto" />
                  <p className="text-sm font-semibold text-[#002157]">
                    All submitted payment slips have been verified!
                  </p>
                  <p className="text-xs text-[#64748B]">
                    New Easypaisa, JazzCash, or Bank transfer slips submitted by students will
                    appear here immediately.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingApprovalInvoices.map((inv) => {
                    const proof = inv.paymentProof;
                    const remaining = Math.max(0, inv.netPayable - inv.amountPaid);
                    return (
                      <div
                        key={inv.id}
                        className="border border-[#DCE3EC] rounded-md p-4 bg-[#FAFCFF] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#002157]">
                              {inv.invoiceNo}
                            </span>
                            <span className="text-xs font-semibold text-[#002157]">
                              {inv.studentName}
                            </span>
                            <span className="font-mono text-xs text-[#8A6710]">
                              ({inv.rollNumber})
                            </span>
                            <span className="text-xs text-[#64748B]">
                              · {inv.gradeName} · {inv.billingMonth}
                            </span>
                          </div>

                          {proof && (
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#334155]">
                              <span>
                                Channel:{' '}
                                <strong className="text-[#002157]">
                                  {METHOD_LABELS[proof.method] || proof.method}
                                </strong>
                              </span>
                              <span>
                                TID:{' '}
                                <strong className="font-mono text-[#002157]">
                                  {proof.transactionId}
                                </strong>
                              </span>
                              <span>
                                Sender:{' '}
                                <span className="font-mono">{proof.senderAccount}</span> (
                                {proof.senderName})
                              </span>
                              <span>
                                Claimed:{' '}
                                <strong className="font-mono text-[#15803D]">
                                  ${proof.submittedAmount.toFixed(2)}
                                </strong>{' '}
                                <span className="text-[#64748B]">
                                  / Due ${remaining.toFixed(2)}
                                </span>
                              </span>
                            </div>
                          )}

                          {proof?.studentNote && (
                            <p className="text-xs text-[#475569] italic">
                              “{proof.studentNote}”
                            </p>
                          )}

                          <p className="text-[11px] text-[#64748B] font-mono">
                            Submitted{' '}
                            {proof?.submittedAt
                              ? new Date(proof.submittedAt).toLocaleString()
                              : 'Recently'}
                            {proof?.slipFileName
                              ? ` · Attachment: ${proof.slipFileName}`
                              : ' · No slip image attached (TID verification)'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openSlipReview(inv, 'APPROVE')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold border border-[#DCE3EC] bg-white text-[#002157] hover:bg-[#EEF2F7] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{proof?.slipFileId ? 'Inspect Slip' : 'Review Details'}</span>
                          </button>

                          {canWrite && (
                            <>
                              <button
                                type="button"
                                disabled={reviewBusy}
                                onClick={() => void handleQuickApprove(inv)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded text-xs font-semibold bg-[#15803D] text-white hover:bg-[#166534] disabled:opacity-50 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Approve &amp; Issue Receipt</span>
                              </button>
                              <button
                                type="button"
                                disabled={reviewBusy}
                                onClick={() => openSlipReview(inv, 'REJECT')}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold border border-[#DC2626]/35 bg-[#FEF2F2] text-[#991B1B] hover:bg-[#FEE2E2] disabled:opacity-50 cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : tab === 'invoices' ? (
            <div className="bg-white border border-[#DCE3EC] rounded-md p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 max-w-xs">
                  <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search invoice, student, roll, TID..."
                    className="w-full pl-8 pr-3 py-2 text-xs border border-[#DCE3EC] rounded"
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
                  <option value="PENDING_VERIFICATION">Pending Slip Approval</option>
                  <option value="PAID">Paid</option>
                  <option value="PARTIAL">Partial</option>
                  <option value="PENDING">Pending</option>
                  <option value="OVERDUE">Overdue</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE3EC] font-mono text-[#64748B]">
                      <th className="py-2.5 pr-3">Invoice / Receipt</th>
                      <th className="py-2.5 px-3">Scholar &amp; Family</th>
                      <th className="py-2.5 px-3">Discounts</th>
                      <th className="py-2.5 px-3 text-right">Net / Paid</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 pl-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F7]">
                    {pagedInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-3 pr-3 font-mono">
                          <p className="font-semibold text-[#002157]">{inv.invoiceNo}</p>
                          <p className="text-[10px] text-[#64748B]">
                            {inv.billingMonth} · Due {inv.dueDate}
                            {inv.receiptNo ? ` · ${inv.receiptNo}` : ''}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-[#002157]">
                            {inv.studentName}{' '}
                            <span className="font-mono font-normal text-[#8A6710]">({inv.rollNumber})</span>
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {inv.gradeName}
                            {inv.familyGroupId ? ` · ${inv.familyGroupId}` : ''}
                          </p>
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px] text-[#475569]">
                          {inv.siblingDiscount > 0 && <p>Sibling: -${inv.siblingDiscount}</p>}
                          {inv.scholarshipDiscount > 0 && <p>Merit: -${inv.scholarshipDiscount}</p>}
                          {inv.siblingDiscount === 0 && inv.scholarshipDiscount === 0 && <span>—</span>}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          <p className="font-semibold text-[#002157]">${inv.netPayable}</p>
                          <p className="text-[10px] text-[#15803D]">Paid ${inv.amountPaid}</p>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded border font-mono text-[10px] ${statusColorClass(inv.status)}`}>
                            {inv.status === 'PENDING_VERIFICATION' ? 'PENDING APPROVAL' : inv.status}
                          </span>
                          {inv.paymentProof && (
                            <p className="text-[10px] font-mono text-[#475569] mt-1">
                              {METHOD_LABELS[inv.paymentProof.method] || inv.paymentProof.method} ·{' '}
                              {inv.paymentProof.transactionId}
                            </p>
                          )}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
                            {inv.status === 'PENDING_VERIFICATION' && (
                              <button
                                type="button"
                                onClick={() => openSlipReview(inv, 'APPROVE')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#1D4ED8] text-white hover:bg-[#1E40AF] font-semibold cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Review Slip</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                downloadFeeChallanPdf(inv);
                                pushToast({
                                  tone: 'info',
                                  title: 'A4 Fee Challan PDF generated',
                                  description: `Downloaded 3-copy voucher for ${inv.studentName}.`,
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#DCE3EC] text-[#002157] hover:bg-[#EEF2F7] font-semibold cursor-pointer"
                              title="Download Print-Ready A4 Fee Challan PDF"
                            >
                              <Download className="w-3 h-3" />
                              <span>PDF Challan</span>
                            </button>
                            {canWrite && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPayInvoice(inv);
                                  setPayForm({
                                    status: inv.status === 'PAID' ? 'PAID' : 'PAID',
                                    amountPaid: inv.netPayable,
                                    scholarshipDiscount: inv.scholarshipDiscount,
                                    notes: inv.notes || '',
                                  });
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#002157] text-white hover:bg-[#0B2D6B] font-semibold cursor-pointer"
                              >
                                <FileText className="w-3 h-3" />
                                <span>Payment</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                page={page}
                totalPages={totalPages}
                totalItems={filteredInvoices.length}
                pageSize={pageSize}
                onPageChange={setPage}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#DCE3EC] rounded-md p-5">
                <h2 className="font-serif text-lg font-semibold text-[#002157] mb-4">
                  Configured Grade Fee Structures
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#DCE3EC] font-mono text-[#64748B]">
                        <th className="py-2 pr-3">Grade</th>
                        <th className="py-2 px-2 text-right">Tuition</th>
                        <th className="py-2 px-2 text-right">Lab</th>
                        <th className="py-2 px-2 text-right">Sports/Lib</th>
                        <th className="py-2 pl-2 text-right">Sibling %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F7] font-mono tabular-nums">
                      {data.structures.map((st) => (
                        <tr
                          key={st.id}
                          onClick={() =>
                            setStructForm({
                              gradeName: st.gradeName,
                              tuitionFee: st.tuitionFee,
                              labFee: st.labFee,
                              sportsLibraryFee: st.sportsLibraryFee,
                              siblingDiscountPercent: st.siblingDiscountPercent,
                              lateFinePerMonth: st.lateFinePerMonth,
                            })
                          }
                          className="hover:bg-[#F6F8FB] cursor-pointer"
                        >
                          <td className="py-2.5 pr-3 font-sans font-semibold text-[#002157]">
                            {st.gradeName}
                          </td>
                          <td className="py-2.5 px-2 text-right">${st.tuitionFee}</td>
                          <td className="py-2.5 px-2 text-right">${st.labFee}</td>
                          <td className="py-2.5 px-2 text-right">${st.sportsLibraryFee}</td>
                          <td className="py-2.5 pl-2 text-right text-[#15803D]">
                            {st.siblingDiscountPercent}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {canWrite && (
                <form
                  onSubmit={handleSaveStructure}
                  className="lg:col-span-5 bg-white border border-[#DCE3EC] rounded-md p-5 space-y-3 text-xs"
                >
                  <h3 className="font-serif text-lg font-semibold text-[#002157]">
                    Add / Update Fee Structure
                  </h3>
                  <div>
                    <label className="block font-semibold text-[#002157] mb-1">Grade Name</label>
                    <input
                      required
                      value={structForm.gradeName}
                      onChange={(e) => setStructForm({ ...structForm, gradeName: e.target.value })}
                      className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-[#002157] mb-1">Tuition ($)</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={structForm.tuitionFee}
                        onChange={(e) => setStructForm({ ...structForm, tuitionFee: Number(e.target.value) })}
                        className="w-full px-3 py-2 border border-[#DCE3EC] rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#002157] mb-1">Lab Fee ($)</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={structForm.labFee}
                        onChange={(e) => setStructForm({ ...structForm, labFee: Number(e.target.value) })}
                        className="w-full px-3 py-2 border border-[#DCE3EC] rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#002157] mb-1">Sports &amp; Lib ($)</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={structForm.sportsLibraryFee}
                        onChange={(e) =>
                          setStructForm({ ...structForm, sportsLibraryFee: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 border border-[#DCE3EC] rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#002157] mb-1">Sibling Discount %</label>
                      <input
                        type="number"
                        required
                        min={0}
                        max={50}
                        value={structForm.siblingDiscountPercent}
                        onChange={(e) =>
                          setStructForm({ ...structForm, siblingDiscountPercent: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 border border-[#DCE3EC] rounded font-mono"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded bg-[#002157] text-white font-semibold hover:bg-[#0B2D6B] cursor-pointer"
                  >
                    Save Grade Fee Structure
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {/* Bulk Generate Monthly Invoices Modal */}
      {genOpen && (
        <AdminModal
          title="Bulk Generate Monthly Fee Invoices"
          subtitle="Automatically bills all active scholars and applies sibling concessions for shared family groups."
          onClose={() => setGenOpen(false)}
        >
          <form onSubmit={handleGenerateInvoices} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-[#002157] mb-1">Billing Month (YYYY-MM)</label>
                <input
                  required
                  pattern="\d{4}-\d{2}"
                  value={genForm.billingMonth}
                  onChange={(e) => setGenForm({ ...genForm, billingMonth: e.target.value })}
                  className="w-full px-3 py-2 border border-[#DCE3EC] rounded font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#002157] mb-1">Payment Due Date</label>
                <input
                  type="date"
                  required
                  value={genForm.dueDate}
                  onChange={(e) => setGenForm({ ...genForm, dueDate: e.target.value })}
                  className="w-full px-3 py-2 border border-[#DCE3EC] rounded font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF2F7]">
              <button
                type="button"
                onClick={() => setGenOpen(false)}
                className="px-4 py-2 rounded border border-[#DCE3EC] text-[#475569] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded bg-[#002157] text-white font-semibold cursor-pointer"
              >
                Generate Invoices
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {/* Record Payment / Scholarship Waiver Modal */}
      {payInvoice && (
        <AdminModal
          title={`Invoice ${payInvoice.invoiceNo} — ${payInvoice.studentName}`}
          subtitle="Record payment, apply scholarship waiver, and issue official receipt number."
          onClose={() => setPayInvoice(null)}
        >
          <form onSubmit={handleSavePayment} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 rounded bg-[#F6F8FB] border border-[#DCE3EC] font-mono">
              <p>Gross: ${payInvoice.tuitionAmount + payInvoice.labAmount + payInvoice.sportsLibraryAmount}</p>
              <p>Sibling Disc: -${payInvoice.siblingDiscount}</p>
              <p>Current Net: ${payInvoice.netPayable}</p>
              <p>Receipt: {payInvoice.receiptNo || 'Auto-generated on payment'}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-[#002157] mb-1">Status</label>
                <select
                  value={payForm.status}
                  onChange={(e) => setPayForm({ ...payForm, status: e.target.value as InvoiceStatus })}
                  className="w-full px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                >
                  <option value="PAID">PAID</option>
                  <option value="PARTIAL">PARTIAL</option>
                  <option value="PENDING">PENDING</option>
                  <option value="OVERDUE">OVERDUE</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#002157] mb-1">Scholarship Waiver ($)</label>
                <input
                  type="number"
                  min={0}
                  value={payForm.scholarshipDiscount}
                  onChange={(e) => setPayForm({ ...payForm, scholarshipDiscount: Number(e.target.value) })}
                  className="w-full px-2.5 py-2 border border-[#DCE3EC] rounded font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#002157] mb-1">Amount Paid ($)</label>
                <input
                  type="number"
                  min={0}
                  value={payForm.amountPaid}
                  onChange={(e) => setPayForm({ ...payForm, amountPaid: Number(e.target.value) })}
                  className="w-full px-2.5 py-2 border border-[#DCE3EC] rounded font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[#002157] mb-1">Accounts Remarks</label>
              <input
                value={payForm.notes}
                onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                placeholder="Bank deposit slip / scholarship authorization reference"
                className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF2F7]">
              <button
                type="button"
                onClick={() => setPayInvoice(null)}
                className="px-4 py-2 rounded border border-[#DCE3EC] text-[#475569] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded bg-[#002157] text-white font-semibold cursor-pointer"
              >
                Save &amp; Audit Payment
              </button>
            </div>
          </form>
        </AdminModal>
      )}
      {/* Sub-Admin Payment Slip Verification & Approval Modal */}
      {reviewInvoice && reviewInvoice.paymentProof && (
        <AdminModal
          title={`Verify Fee Slip · ${reviewInvoice.invoiceNo}`}
          subtitle={`${reviewInvoice.studentName} (${reviewInvoice.rollNumber}) · ${reviewInvoice.gradeName} · Month ${reviewInvoice.billingMonth}`}
          onClose={() => setReviewInvoice(null)}
          maxWidthClass="max-w-2xl"
        >
          <form onSubmit={handleSubmitSlipReview} className="space-y-4 text-xs">
            {/* Transaction Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-md bg-[#F8FAFC] border border-[#DCE3EC]">
              <div>
                <p className="text-[11px] text-[#64748B]">Payment Method</p>
                <p className="font-semibold text-[#002157] mt-0.5">
                  {METHOD_LABELS[reviewInvoice.paymentProof.method] ||
                    reviewInvoice.paymentProof.method}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Transaction ID (TID)</p>
                <p className="font-mono font-semibold text-[#002157] mt-0.5">
                  {reviewInvoice.paymentProof.transactionId}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Claimed / Balance Due</p>
                <p className="font-mono font-semibold text-[#15803D] mt-0.5">
                  ${reviewInvoice.paymentProof.submittedAmount.toFixed(2)}{' '}
                  <span className="text-[#64748B]">
                    / ${Math.max(0, reviewInvoice.netPayable - reviewInvoice.amountPaid).toFixed(2)}
                  </span>
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Sender Mobile / Account</p>
                <p className="font-mono text-[#0F172A] mt-0.5">
                  {reviewInvoice.paymentProof.senderAccount}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Account Holder</p>
                <p className="font-medium text-[#0F172A] mt-0.5">
                  {reviewInvoice.paymentProof.senderName}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Submitted At</p>
                <p className="font-mono text-[#0F172A] mt-0.5">
                  {new Date(reviewInvoice.paymentProof.submittedAt).toLocaleString()}
                </p>
              </div>
            </div>

            {reviewInvoice.paymentProof.studentNote && (
              <div className="p-3 rounded bg-[#FEFCE8] border border-[#F4B41A]/35 text-[#0F172A]">
                <span className="font-semibold text-[#8A6710]">Student Note: </span>
                {reviewInvoice.paymentProof.studentNote}
              </div>
            )}

            {/* Uploaded Fee Slip Image / PDF Viewer */}
            <div className="border border-[#DCE3EC] rounded-md overflow-hidden bg-[#F8FAFC]">
              <div className="px-3.5 py-2 border-b border-[#DCE3EC] bg-white flex items-center justify-between">
                <span className="font-semibold text-[#002157]">Uploaded Payment Slip</span>
                {reviewInvoice.paymentProof.slipFileId && (
                  <a
                    href={`/api/files/${reviewInvoice.paymentProof.slipFileId}`}
                    download={reviewInvoice.paymentProof.slipFileName || 'fee-slip'}
                    className="inline-flex items-center gap-1 text-[#1D4ED8] font-semibold hover:underline"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Original</span>
                  </a>
                )}
              </div>
              {reviewInvoice.paymentProof.slipFileId ? (
                reviewInvoice.paymentProof.slipMimeType === 'application/pdf' ? (
                  <div className="p-6 text-center space-y-2">
                    <FileText className="w-8 h-8 text-[#002157] mx-auto" />
                    <p className="font-semibold text-[#002157]">
                      {reviewInvoice.paymentProof.slipFileName || 'Payment Slip PDF'}
                    </p>
                    <a
                      href={`/api/files/${reviewInvoice.paymentProof.slipFileId}`}
                      download={reviewInvoice.paymentProof.slipFileName || 'fee-slip.pdf'}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#002157] text-white font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF Slip</span>
                    </a>
                  </div>
                ) : (
                  <img
                    src={`/api/files/${reviewInvoice.paymentProof.slipFileId}`}
                    alt={`Uploaded fee slip for ${reviewInvoice.invoiceNo}`}
                    className="w-full max-h-[360px] object-contain bg-[#F1F5F9]"
                  />
                )
              ) : (
                <div className="p-5 text-center text-[#64748B]">
                  No slip image attached — verify directly against your{' '}
                  {METHOD_LABELS[reviewInvoice.paymentProof.method] ||
                    reviewInvoice.paymentProof.method}{' '}
                  statement using TID{' '}
                  <span className="font-mono font-semibold text-[#002157]">
                    {reviewInvoice.paymentProof.transactionId}
                  </span>
                  .
                </div>
              )}
            </div>

            {canWrite && (
              <>
                {/* Decision Toggle */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setReviewAction('APPROVE')}
                    className={`py-2.5 px-3 rounded border font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                      reviewAction === 'APPROVE'
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-white text-[#15803D] border-[#DCE3EC] hover:bg-[#F0FDF4]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve &amp; Issue Receipt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewAction('REJECT')}
                    className={`py-2.5 px-3 rounded border font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                      reviewAction === 'REJECT'
                        ? 'bg-[#991B1B] text-white border-[#991B1B]'
                        : 'bg-white text-[#991B1B] border-[#DCE3EC] hover:bg-[#FEF2F2]'
                    }`}
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Reject &amp; Request Re-Upload</span>
                  </button>
                </div>

                {reviewAction === 'APPROVE' && (
                  <div>
                    <label className="block font-semibold text-[#002157] mb-1">
                      Verified Amount to Credit ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      max={Math.max(0, reviewInvoice.netPayable - reviewInvoice.amountPaid)}
                      required
                      value={reviewAmount}
                      onChange={(e) => setReviewAmount(e.target.value)}
                      className="w-full px-3 py-2 border border-[#DCE3EC] rounded font-mono"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-[#002157] mb-1">
                    {reviewAction === 'APPROVE'
                      ? 'Accounts Verification Remarks (Optional)'
                      : 'Reason for Rejection (Shown to Student) *'}
                  </label>
                  <input
                    required={reviewAction === 'REJECT'}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder={
                      reviewAction === 'APPROVE'
                        ? 'e.g. Verified on school Easypaisa statement; receipt issued.'
                        : 'e.g. Transaction ID does not match statement — please re-upload clear screenshot.'
                    }
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF2F7]">
                  <button
                    type="button"
                    onClick={() => setReviewInvoice(null)}
                    className="px-4 py-2 rounded border border-[#DCE3EC] text-[#475569] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reviewBusy}
                    className={`px-5 py-2 rounded text-white font-semibold cursor-pointer disabled:opacity-50 ${
                      reviewAction === 'APPROVE'
                        ? 'bg-[#15803D] hover:bg-[#166534]'
                        : 'bg-[#991B1B] hover:bg-[#7F1D1D]'
                    }`}
                  >
                    {reviewBusy
                      ? 'Saving...'
                      : reviewAction === 'APPROVE'
                        ? 'Confirm Approval & Mark Paid'
                        : 'Confirm Rejection'}
                  </button>
                </div>
              </>
            )}
          </form>
        </AdminModal>
      )}
    </WorkspaceShell>
  );
}
