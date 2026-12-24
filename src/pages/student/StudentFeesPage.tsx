import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  CreditCard,
  Download,
  Eye,
  FileText,
  Landmark,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdminLoadingSkeleton,
  AdminModal,
  statusColorClass,
} from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';
import { downloadFeeChallanPdf } from '../../lib/feeChallanPdf.ts';
import type {
  FeeInvoiceItem,
  PaymentChannelInfo,
  PaymentMethod,
} from '../../shared/adminTypes.ts';

interface StudentFeesPayload {
  student: {
    fullName: string;
    studentProfile?: {
      rollNumber: string;
      gradeName: string;
      sectionName: string;
      guardianName?: string;
      guardianPhone?: string;
    };
  };
  invoices: FeeInvoiceItem[];
  paymentChannels: PaymentChannelInfo[];
  summary: {
    totalPaid: number;
    totalBalance: number;
    pendingVerificationAmount: number;
    pendingVerificationCount: number;
    unpaidCount: number;
    overdueCount: number;
    totalInvoices: number;
  };
}

type FeeTabFilter = 'ALL' | 'DUE' | 'PENDING_APPROVAL' | 'PAID';

const METHOD_META: Record<
  PaymentMethod,
  {
    shortLabel: string;
    accentBg: string;
    accentText: string;
    accentBorder: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  EASYPAISA: {
    shortLabel: 'Easypaisa',
    accentBg: 'bg-[#ECFDF5]',
    accentText: 'text-[#047857]',
    accentBorder: 'border-[#059669]/35',
    icon: Smartphone,
  },
  JAZZCASH: {
    shortLabel: 'JazzCash',
    accentBg: 'bg-[#FEF2F2]',
    accentText: 'text-[#B91C1C]',
    accentBorder: 'border-[#DC2626]/35',
    icon: Smartphone,
  },
  BANK_TRANSFER: {
    shortLabel: 'Bank / RAAST',
    accentBg: 'bg-[#EFF6FF]',
    accentText: 'text-[#1D4ED8]',
    accentBorder: 'border-[#2563EB]/30',
    icon: Landmark,
  },
  CASH_COUNTER: {
    shortLabel: 'Campus Counter',
    accentBg: 'bg-[#FEFCE8]',
    accentText: 'text-[#8A6710]',
    accentBorder: 'border-[#F4B41A]/50',
    icon: Building2,
  },
};

function formatStatusLabel(status: string): string {
  if (status === 'PENDING_VERIFICATION') return 'Pending Approval';
  if (status === 'PARTIAL') return 'Partial Paid';
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export function StudentFeesPage() {
  const { apiFetch } = useAuth();
  const { pushToast } = useToast();
  const toast = (title: string, tone: 'success' | 'error' | 'info' = 'info') =>
    pushToast({ tone, title });

  const [data, setData] = useState<StudentFeesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<FeeTabFilter>('ALL');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Payment submission modal state
  const [payingInvoice, setPayingInvoice] = useState<FeeInvoiceItem | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('EASYPAISA');
  const [submittedAmount, setSubmittedAmount] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [senderAccount, setSenderAccount] = useState('');
  const [senderName, setSenderName] = useState('');
  const [studentNote, setStudentNote] = useState('');
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [slipPreviewUrl, setSlipPreviewUrl] = useState<string | null>(null);
  const [confirmPaidChecked, setConfirmPaidChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Uploaded slip viewer modal
  const [previewSlipInvoice, setPreviewSlipInvoice] = useState<FeeInvoiceItem | null>(null);

  const loadFees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/student/fees');
      if (res.ok) {
        const json = (await res.json()) as StudentFeesPayload;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadFees();
  }, [loadFees]);

  useEffect(() => {
    return () => {
      if (slipPreviewUrl) URL.revokeObjectURL(slipPreviewUrl);
    };
  }, [slipPreviewUrl]);

  const copyText = async (key: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast(`${label} copied: ${value}`, 'success');
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      toast(`Copy ${label}: ${value}`, 'info');
    }
  };

  const openPaymentModal = (inv: FeeInvoiceItem, preferredMethod: PaymentMethod = 'EASYPAISA') => {
    const remaining = Math.max(0, inv.netPayable - inv.amountPaid);
    setPayingInvoice(inv);
    setSelectedMethod(inv.paymentProof?.method || preferredMethod);
    setSubmittedAmount(remaining.toFixed(2));
    setTransactionId('');
    setSenderAccount(data?.student.studentProfile?.guardianPhone || '');
    setSenderName(inv.guardianName || data?.student.fullName || '');
    setStudentNote('');
    setSlipFile(null);
    if (slipPreviewUrl) {
      URL.revokeObjectURL(slipPreviewUrl);
      setSlipPreviewUrl(null);
    }
    setConfirmPaidChecked(false);
  };

  const closePaymentModal = () => {
    setPayingInvoice(null);
    setSlipFile(null);
    if (slipPreviewUrl) {
      URL.revokeObjectURL(slipPreviewUrl);
      setSlipPreviewUrl(null);
    }
  };

  const handleSelectSlipFile = (file: File | null) => {
    if (slipPreviewUrl) {
      URL.revokeObjectURL(slipPreviewUrl);
      setSlipPreviewUrl(null);
    }
    if (!file) {
      setSlipFile(null);
      return;
    }
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      toast('Please upload a PNG, JPG, WEBP screenshot or PDF receipt.', 'error');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      toast('Fee slip must be 6 MB or smaller.', 'error');
      return;
    }
    setSlipFile(file);
    if (file.type.startsWith('image/')) {
      setSlipPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice) return;
    if (!confirmPaidChecked) {
      toast('Please confirm the transfer checkbox before marking as paid.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('method', selectedMethod);
      formData.append('transactionId', transactionId.trim());
      formData.append('senderAccount', senderAccount.trim());
      formData.append('senderName', senderName.trim());
      formData.append('submittedAmount', submittedAmount);
      if (studentNote.trim()) {
        formData.append('studentNote', studentNote.trim());
      }
      if (slipFile) {
        formData.append('slip', slipFile);
      }

      const res = await apiFetch(`/api/student/fees/${payingInvoice.id}/submit-payment`, {
        method: 'POST',
        body: formData,
      });
      const json = (await res.json()) as { invoice?: FeeInvoiceItem; error?: string };
      if (!res.ok) {
        toast(json.error || 'Could not submit payment slip.', 'error');
        return;
      }
      toast(
        `Challan ${payingInvoice.invoiceNo} marked paid & submitted for Sub-Admin verification.`,
        'success',
      );
      closePaymentModal();
      await loadFees();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPdf = (inv: FeeInvoiceItem) => {
    downloadFeeChallanPdf(inv);
    toast(
      `Downloaded ${inv.status === 'PAID' ? 'Official Receipt' : 'Fee Challan'} (${inv.invoiceNo}).`,
      'success',
    );
  };

  const toggleBreakdown = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const grouped = useMemo(() => {
    const invoices = data?.invoices || [];
    const due = invoices.filter(
      (i) => i.status === 'PENDING' || i.status === 'PARTIAL' || i.status === 'OVERDUE',
    );
    const pendingApproval = invoices.filter((i) => i.status === 'PENDING_VERIFICATION');
    const paid = invoices.filter((i) => i.status === 'PAID');
    return { due, pendingApproval, paid };
  }, [data]);

  const activeChannel = useMemo(() => {
    return (
      data?.paymentChannels.find((c) => c.method === selectedMethod) ||
      data?.paymentChannels[0] ||
      null
    );
  }, [data, selectedMethod]);

  const firstPayableInvoice = grouped.due[0] || null;

  const renderInvoiceCard = (inv: FeeInvoiceItem) => {
    const balance = Math.max(0, inv.netPayable - inv.amountPaid);
    const isExpanded = Boolean(expandedIds[inv.id]);
    const isPayable =
      inv.status === 'PENDING' || inv.status === 'PARTIAL' || inv.status === 'OVERDUE';
    const isUnderReview = inv.status === 'PENDING_VERIFICATION';
    const isPaid = inv.status === 'PAID';
    const proof = inv.paymentProof;
    const wasRejected = proof?.verificationStatus === 'REJECTED' && isPayable;

    return (
      <div
        key={inv.id}
        className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden transition-colors hover:border-[#002157]/35"
      >
        <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="font-mono text-sm font-semibold text-[#002157]">
                {inv.invoiceNo}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 text-[11px] font-mono font-semibold rounded border ${statusColorClass(
                  inv.status,
                )}`}
              >
                {formatStatusLabel(inv.status)}
              </span>
              {inv.receiptNo && (
                <span className="font-mono text-xs text-[#15803D]">
                  Receipt {inv.receiptNo}
                </span>
              )}
            </div>

            <p className="text-xs text-[#475569]">
              Billing Month <strong className="text-[#0F172A]">{inv.billingMonth}</strong> · Due{' '}
              <span className="font-mono text-[#0F172A]">{inv.dueDate}</span> · {inv.gradeName} (
              {inv.sectionName})
            </p>

            {inv.notes && (
              <p className="text-xs text-[#64748B] truncate max-w-2xl">{inv.notes}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-5">
            <div className="flex items-center gap-5 text-right font-mono tabular-nums">
              <div>
                <p className="text-[11px] text-[#64748B] font-sans">Net Payable</p>
                <p className="text-sm font-semibold text-[#002157]">${inv.netPayable.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B] font-sans">Paid</p>
                <p className="text-sm font-semibold text-[#15803D]">${inv.amountPaid.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B] font-sans">Remaining</p>
                <p
                  className={`text-sm font-semibold ${
                    balance > 0 ? 'text-[#991B1B]' : 'text-[#15803D]'
                  }`}
                >
                  ${balance.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isPayable && (
                <button
                  type="button"
                  onClick={() => openPaymentModal(inv, 'EASYPAISA')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[#F4B41A]" />
                  <span>{wasRejected ? 'Resubmit Slip' : 'Pay & Upload Slip'}</span>
                </button>
              )}

              {isUnderReview && proof?.slipFileId && (
                <button
                  type="button"
                  onClick={() => setPreviewSlipInvoice(inv)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold bg-[#EFF6FF] text-[#1D4ED8] border border-[#2563EB]/25 hover:bg-[#DBEAFE] cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View Slip</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleDownloadPdf(inv)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold border border-[#DCE3EC] bg-white text-[#002157] hover:bg-[#F6F8FB] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isPaid ? 'Receipt PDF' : 'Challan PDF'}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleBreakdown(inv.id)}
                aria-expanded={isExpanded}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded text-xs font-medium text-[#475569] hover:text-[#002157] hover:bg-[#F6F8FB] cursor-pointer"
              >
                <span>Details</span>
                {isExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Status Callout: Under Sub-Admin Review */}
        {isUnderReview && proof && (
          <div className="px-5 py-3 bg-[#EFF6FF] border-t border-[#2563EB]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-start gap-2.5 text-[#1E3A8A]">
              <Clock className="w-4 h-4 shrink-0 mt-0.5 text-[#1D4ED8]" />
              <div>
                <p className="font-semibold">
                  Marked Paid via {METHOD_META[proof.method]?.shortLabel || proof.method} — Awaiting
                  Sub-Admin Verification
                </p>
                <p className="text-[#1E40AF]/85 mt-0.5">
                  TID <span className="font-mono font-semibold">{proof.transactionId}</span> ·
                  Amount{' '}
                  <span className="font-mono font-semibold">
                    ${proof.submittedAmount.toFixed(2)}
                  </span>{' '}
                  · Sender <span className="font-mono">{proof.senderAccount}</span> ({proof.senderName})
                  {proof.slipFileName ? ` · Slip: ${proof.slipFileName}` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openPaymentModal(inv, proof.method)}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline shrink-0 cursor-pointer self-start sm:self-center"
            >
              Update Slip
            </button>
          </div>
        )}

        {/* Status Callout: Rejected by Sub-Admin */}
        {wasRejected && proof && (
          <div className="px-5 py-3 bg-[#FEF2F2] border-t border-[#DC2626]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-start gap-2.5 text-[#991B1B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Previous {METHOD_META[proof.method]?.shortLabel} Slip Returned by Accounts
                  {proof.reviewedBy ? ` (${proof.reviewedBy})` : ''}
                </p>
                <p className="mt-0.5 text-[#7F1D1D]">
                  Reason: {proof.reviewNote || 'Could not verify transaction details. Please re-upload.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openPaymentModal(inv, proof.method)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#991B1B] text-white font-semibold hover:bg-[#7F1D1D] shrink-0 cursor-pointer self-start sm:self-center"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Resubmit Proof</span>
            </button>
          </div>
        )}

        {/* Approved Digital Payment Record */}
        {isPaid && proof?.verificationStatus === 'APPROVED' && (
          <div className="px-5 py-2.5 bg-[#F0FDF4] border-t border-[#15803D]/20 flex flex-wrap items-center justify-between gap-2 text-xs text-[#166534]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
              Verified {METHOD_META[proof.method]?.shortLabel} payment (TID {proof.transactionId}) ·
              Approved by {proof.reviewedBy || 'Accounts Office'}
            </span>
            {proof.slipFileId && (
              <button
                type="button"
                onClick={() => setPreviewSlipInvoice(inv)}
                className="font-semibold text-[#15803D] hover:underline cursor-pointer"
              >
                View Submitted Slip
              </button>
            )}
          </div>
        )}

        {/* Expandable Fee Breakdown */}
        {isExpanded && (
          <div className="px-5 py-4 bg-[#F8FAFC] border-t border-[#EEF2F7] grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <div className="bg-white border border-[#DCE3EC] rounded p-3">
              <p className="text-[#64748B]">Tuition Fee</p>
              <p className="font-mono font-semibold text-[#002157] mt-1">
                ${inv.tuitionAmount.toFixed(2)}
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded p-3">
              <p className="text-[#64748B]">Science &amp; Tech Lab</p>
              <p className="font-mono font-semibold text-[#002157] mt-1">
                ${inv.labAmount.toFixed(2)}
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded p-3">
              <p className="text-[#64748B]">Sports &amp; Library</p>
              <p className="font-mono font-semibold text-[#002157] mt-1">
                ${inv.sportsLibraryAmount.toFixed(2)}
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded p-3">
              <p className="text-[#64748B]">Sibling Discount</p>
              <p className="font-mono font-semibold text-[#15803D] mt-1">
                -${inv.siblingDiscount.toFixed(2)}
              </p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded p-3">
              <p className="text-[#64748B]">Merit Scholarship</p>
              <p className="font-mono font-semibold text-[#15803D] mt-1">
                -${inv.scholarshipDiscount.toFixed(2)}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <WorkspaceShell
      sectionTitle="Fees & Online Payments"
      breadcrumb="Cornerstone School / Student / Fees"
    >
      {loading || !data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Balance Due</span>
                <CreditCard className="w-4 h-4 text-[#991B1B]" />
              </div>
              <p
                className={`font-serif text-2xl font-semibold mt-1.5 font-mono tabular-nums ${
                  data.summary.totalBalance > 0 ? 'text-[#991B1B]' : 'text-[#15803D]'
                }`}
              >
                ${data.summary.totalBalance.toFixed(2)}
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                {data.summary.unpaidCount} payable challan{data.summary.unpaidCount === 1 ? '' : 's'}
                {data.summary.overdueCount > 0 ? ` · ${data.summary.overdueCount} overdue` : ''}
              </p>
            </div>

            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Pending Approval</span>
                <Clock className="w-4 h-4 text-[#1D4ED8]" />
              </div>
              <p className="font-serif text-2xl font-semibold text-[#1D4ED8] mt-1.5 font-mono tabular-nums">
                ${data.summary.pendingVerificationAmount.toFixed(2)}
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                {data.summary.pendingVerificationCount} slip
                {data.summary.pendingVerificationCount === 1 ? '' : 's'} awaiting Sub-Admin
              </p>
            </div>

            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Total Paid</span>
                <ShieldCheck className="w-4 h-4 text-[#15803D]" />
              </div>
              <p className="font-serif text-2xl font-semibold text-[#15803D] mt-1.5 font-mono tabular-nums">
                ${data.summary.totalPaid.toFixed(2)}
              </p>
              <p className="text-xs text-[#64748B] mt-1">Verified &amp; receipted fees</p>
            </div>

            <div className="bg-white border border-[#DCE3EC] rounded-md p-4">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Issued Challans</span>
                <Receipt className="w-4 h-4 text-[#002157]" />
              </div>
              <p className="font-serif text-2xl font-semibold text-[#002157] mt-1.5 font-mono tabular-nums">
                {data.summary.totalInvoices}
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                Roll {data.student.studentProfile?.rollNumber || 'Scholar'}
              </p>
            </div>
          </div>

          {/* Official Easypaisa, JazzCash & Bank Payment Accounts */}
          <section className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EEF2F7] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-base font-semibold text-[#002157]">
                  Quick Digital Payment Channels (Easypaisa · JazzCash · Bank / RAAST)
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Transfer your challan amount to any official account below, then upload your
                  payment slip to mark paid for Sub-Admin approval.
                </p>
              </div>
              {firstPayableInvoice && (
                <button
                  type="button"
                  onClick={() => openPaymentModal(firstPayableInvoice, 'EASYPAISA')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded text-xs font-semibold bg-[#F4B41A] text-[#002157] hover:bg-[#e5a610] shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Pay {firstPayableInvoice.invoiceNo}</span>
                </button>
              )}
            </div>

            <div className="p-5 grid md:grid-cols-3 gap-4">
              {data.paymentChannels
                .filter((ch) => ch.method !== 'CASH_COUNTER')
                .map((channel) => {
                  const meta = METHOD_META[channel.method];
                  const Icon = meta.icon;
                  const copyId = `channel_${channel.method}`;
                  return (
                    <div
                      key={channel.method}
                      className="border border-[#DCE3EC] rounded-md p-4 flex flex-col justify-between gap-3 bg-[#FAFCFF]"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-8 h-8 rounded flex items-center justify-center border ${meta.accentBg} ${meta.accentText} ${meta.accentBorder}`}
                            >
                              <Icon className="w-4 h-4" />
                            </span>
                            <div>
                              <h3 className="text-sm font-semibold text-[#002157]">
                                {channel.label}
                              </h3>
                              <p className="text-[11px] text-[#64748B]">{channel.accountTitle}</p>
                            </div>
                          </div>
                        </div>

                        <div className="bg-white border border-[#DCE3EC] rounded px-3 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] uppercase tracking-wider text-[#64748B]">
                              Account / IBAN
                            </p>
                            <p className="font-mono text-xs font-semibold text-[#002157] truncate">
                              {channel.accountNumber}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(copyId, channel.accountNumber, `${channel.label} number`)
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border border-[#DCE3EC] text-[#002157] hover:bg-[#F6F8FB] shrink-0 cursor-pointer"
                          >
                            {copiedKey === copyId ? (
                              <>
                                <Check className="w-3 h-3 text-[#15803D]" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>

                        {channel.secondaryValue && (
                          <div className="flex items-center justify-between text-[11px] text-[#475569] px-1">
                            <span>{channel.secondaryLabel}:</span>
                            <span className="font-mono font-semibold text-[#002157]">
                              {channel.secondaryValue}
                            </span>
                          </div>
                        )}
                      </div>

                      {firstPayableInvoice ? (
                        <button
                          type="button"
                          onClick={() => openPaymentModal(firstPayableInvoice, channel.method)}
                          className="w-full py-2 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer"
                        >
                          Pay via {channel.label} &amp; Upload Slip
                        </button>
                      ) : (
                        <p className="text-[11px] text-[#15803D] font-medium text-center py-1">
                          All issued challans are paid or submitted.
                        </p>
                      )}
                    </div>
                  );
                })}
            </div>
          </section>

          {/* Filter Tabs for Fee Sections */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE3EC] pb-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'ALL', label: 'All Fee Sections', count: data.invoices.length },
                  { id: 'DUE', label: 'Due / Pay Now', count: grouped.due.length },
                  {
                    id: 'PENDING_APPROVAL',
                    label: 'Pending Sub-Admin Approval',
                    count: grouped.pendingApproval.length,
                  },
                  { id: 'PAID', label: 'Paid & Receipts', count: grouped.paid.length },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#002157] text-white'
                      : 'bg-white border border-[#DCE3EC] text-[#475569] hover:text-[#002157]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`ml-1.5 font-mono tabular-nums ${
                      activeTab === tab.id ? 'text-[#F4B41A]' : 'text-[#64748B]'
                    }`}
                  >
                    ({tab.count})
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Grouped Fee Sections */}
          {data.invoices.length === 0 ? (
            <div className="bg-white border border-[#DCE3EC] rounded-md p-10 text-center text-sm text-[#64748B]">
              No fee challans have been issued yet for your account.
            </div>
          ) : (
            <div className="space-y-7">
              {/* Section 1: Due & Payable Challans */}
              {(activeTab === 'ALL' || activeTab === 'DUE') && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-base font-semibold text-[#002157]">
                      Due &amp; Payable Challans ({grouped.due.length})
                    </h3>
                    <span className="text-xs text-[#64748B]">
                      Pay via Easypaisa, JazzCash, or Bank &amp; upload slip
                    </span>
                  </div>
                  {grouped.due.length === 0 ? (
                    <div className="bg-white border border-[#DCE3EC] rounded-md p-5 text-xs text-[#15803D] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>You have no outstanding unpaid fee challans right now.</span>
                    </div>
                  ) : (
                    <div className="space-y-3">{grouped.due.map(renderInvoiceCard)}</div>
                  )}
                </section>
              )}

              {/* Section 2: Pending Sub-Admin Verification */}
              {(activeTab === 'ALL' || activeTab === 'PENDING_APPROVAL') && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-base font-semibold text-[#002157]">
                      Pending Sub-Admin Verification ({grouped.pendingApproval.length})
                    </h3>
                    <span className="text-xs text-[#64748B]">
                      Submitted slips awaiting Accounts Office confirmation
                    </span>
                  </div>
                  {grouped.pendingApproval.length === 0 ? (
                    <div className="bg-white border border-[#DCE3EC] rounded-md p-5 text-xs text-[#64748B]">
                      No payment slips currently awaiting Sub-Admin review.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {grouped.pendingApproval.map(renderInvoiceCard)}
                    </div>
                  )}
                </section>
              )}

              {/* Section 3: Paid & Official Receipts */}
              {(activeTab === 'ALL' || activeTab === 'PAID') && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-base font-semibold text-[#002157]">
                      Paid Challans &amp; Official Receipts ({grouped.paid.length})
                    </h3>
                    <span className="text-xs text-[#64748B]">
                      Download stamped PDF receipts anytime
                    </span>
                  </div>
                  {grouped.paid.length === 0 ? (
                    <div className="bg-white border border-[#DCE3EC] rounded-md p-5 text-xs text-[#64748B]">
                      No paid receipts issued yet.
                    </div>
                  ) : (
                    <div className="space-y-3">{grouped.paid.map(renderInvoiceCard)}</div>
                  )}
                </section>
              )}
            </div>
          )}
        </div>
      )}

      {/* Pay via Easypaisa / JazzCash & Upload Fee Slip Modal */}
      {payingInvoice && (
        <AdminModal
          title={`Pay Fee Challan · ${payingInvoice.invoiceNo}`}
          subtitle={`Month ${payingInvoice.billingMonth} · Remaining Balance $${Math.max(
            0,
            payingInvoice.netPayable - payingInvoice.amountPaid,
          ).toFixed(2)} · Verified by Sub-Admin`}
          onClose={closePaymentModal}
          maxWidthClass="max-w-2xl"
        >
          <form onSubmit={handleSubmitPayment} className="space-y-5">
            {/* Step 1: Select Payment Method */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#002157]">
                1. Choose Payment Method
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(['EASYPAISA', 'JAZZCASH', 'BANK_TRANSFER', 'CASH_COUNTER'] as PaymentMethod[]).map(
                  (method) => {
                    const meta = METHOD_META[method];
                    const Icon = meta.icon;
                    const active = selectedMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setSelectedMethod(method)}
                        className={`p-3 rounded-md border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#002157] bg-[#002157] text-white'
                            : 'border-[#DCE3EC] bg-white text-[#002157] hover:bg-[#F6F8FB]'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mb-1.5 ${
                            active ? 'text-[#F4B41A]' : meta.accentText
                          }`}
                        />
                        <p className="text-xs font-semibold leading-tight">{meta.shortLabel}</p>
                      </button>
                    );
                  },
                )}
              </div>
            </div>

            {/* Active Channel Account Details + 1-Click Copy */}
            {activeChannel && (
              <div className="bg-[#F8FAFC] border border-[#DCE3EC] rounded-md p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#002157]">
                      Send to {activeChannel.label} — {activeChannel.accountTitle}
                    </p>
                    <p className="font-mono text-sm font-bold text-[#002157] mt-0.5">
                      {activeChannel.accountNumber}
                    </p>
                    {activeChannel.secondaryValue && (
                      <p className="text-[11px] text-[#475569] mt-0.5">
                        {activeChannel.secondaryLabel}:{' '}
                        <span className="font-mono font-semibold text-[#002157]">
                          {activeChannel.secondaryValue}
                        </span>
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        copyText('modal_acct', activeChannel.accountNumber, 'Account Number')
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold bg-white border border-[#DCE3EC] text-[#002157] hover:bg-[#EEF2F7] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Account</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          'modal_amt',
                          Math.max(0, payingInvoice.netPayable - payingInvoice.amountPaid).toFixed(
                            2,
                          ),
                          'Payable Amount',
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold bg-white border border-[#DCE3EC] text-[#002157] hover:bg-[#EEF2F7] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Amount</span>
                    </button>
                  </div>
                </div>

                <ol className="list-decimal list-inside space-y-1 text-[11px] text-[#475569] border-t border-[#E2E8F0] pt-2.5">
                  {activeChannel.instructions.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>
            )}

            {/* Step 2: Transaction Details */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[#002157]">
                  2. Payment &amp; Transaction Details
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSubmittedAmount(
                        Math.max(0, payingInvoice.netPayable - payingInvoice.amountPaid).toFixed(2),
                      )
                    }
                    className="px-2 py-1 rounded text-[11px] font-semibold bg-[#EEF2F7] text-[#002157] hover:bg-[#DCE3EC] cursor-pointer"
                  >
                    Full Balance ($
                    {Math.max(0, payingInvoice.netPayable - payingInvoice.amountPaid).toFixed(2)})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSubmittedAmount(
                        (
                          Math.max(0, payingInvoice.netPayable - payingInvoice.amountPaid) / 2
                        ).toFixed(2),
                      )
                    }
                    className="px-2 py-1 rounded text-[11px] font-semibold bg-[#EEF2F7] text-[#002157] hover:bg-[#DCE3EC] cursor-pointer"
                  >
                    50% Installment
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Amount Transferred ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    max={Math.max(0, payingInvoice.netPayable - payingInvoice.amountPaid)}
                    required
                    value={submittedAmount}
                    onChange={(e) => setSubmittedAmount(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#DCE3EC] rounded focus:outline-none focus:border-[#002157]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Transaction ID (TID) / Slip Reference *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    maxLength={64}
                    placeholder={
                      selectedMethod === 'EASYPAISA'
                        ? 'e.g. EP-9842105574'
                        : selectedMethod === 'JAZZCASH'
                          ? 'e.g. JC-7741902831'
                          : 'e.g. RAAST-202701-889'
                    }
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#DCE3EC] rounded focus:outline-none focus:border-[#002157]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Sender Mobile Wallet / Account # *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    maxLength={40}
                    placeholder="e.g. 0345-1234567"
                    value={senderAccount}
                    onChange={(e) => setSenderAccount(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#DCE3EC] rounded focus:outline-none focus:border-[#002157]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Account Holder / Depositor Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    placeholder="Parent or student account title"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#DCE3EC] rounded focus:outline-none focus:border-[#002157]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Note for Accounts / Sub-Admin (Optional)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  placeholder="e.g. Paid via father's Easypaisa account, screenshot attached"
                  value={studentNote}
                  onChange={(e) => setStudentNote(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE3EC] rounded focus:outline-none focus:border-[#002157]"
                />
              </div>
            </div>

            {/* Step 3: Upload Fee Slip / Screenshot */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#002157]">
                3. Upload Fee Slip / Payment Screenshot (PNG, JPG, WEBP, or PDF — max 6 MB)
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                className="hidden"
                onChange={(e) => handleSelectSlipFile(e.target.files?.[0] || null)}
              />

              {!slipFile ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-[#CBD5E1] hover:border-[#002157] rounded-md p-5 text-center bg-[#F8FAFC] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
                >
                  <Upload className="w-6 h-6 text-[#002157] mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-[#002157]">
                    Click to upload Easypaisa / JazzCash screenshot or bank deposit slip
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    Makes Sub-Admin verification instant · PNG, JPG, WEBP, or PDF up to 6 MB
                  </p>
                </button>
              ) : (
                <div className="border border-[#DCE3EC] rounded-md p-3 bg-[#F8FAFC] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {slipPreviewUrl ? (
                      <img
                        src={slipPreviewUrl}
                        alt="Uploaded fee slip preview"
                        className="w-14 h-14 object-cover rounded border border-[#DCE3EC] shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded border border-[#DCE3EC] bg-white flex items-center justify-center shrink-0">
                        <FileText className="w-6 h-6 text-[#002157]" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#002157] truncate">
                        {slipFile.name}
                      </p>
                      <p className="text-[11px] text-[#64748B] font-mono">
                        {(slipFile.size / 1024).toFixed(1)} KB · Ready to upload
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectSlipFile(null)}
                    aria-label="Remove uploaded slip"
                    className="p-1.5 rounded text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Confirmation Checkbox */}
            <label className="flex items-start gap-2.5 p-3 rounded bg-[#FEFCE8] border border-[#F4B41A]/40 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmPaidChecked}
                onChange={(e) => setConfirmPaidChecked(e.target.checked)}
                className="mt-0.5 rounded border-[#002157]"
              />
              <span className="text-xs text-[#0F172A] leading-relaxed">
                <strong>Mark as Paid (Pending Approval):</strong> I confirm I have transferred{' '}
                <span className="font-mono font-semibold">${submittedAmount || '0.00'}</span> via{' '}
                <strong>{METHOD_META[selectedMethod].shortLabel}</strong>. The Sub-Admin / Accounts
                Office will verify this slip and issue my official receipt.
              </span>
            </label>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EEF2F7]">
              <button
                type="button"
                onClick={closePaymentModal}
                className="px-4 py-2 rounded text-xs font-semibold border border-[#DCE3EC] text-[#475569] hover:bg-[#F6F8FB] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !confirmPaidChecked}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#F4B41A]" />
                <span>
                  {submitting ? 'Submitting Slip...' : 'Mark Paid & Submit for Sub-Admin Approval'}
                </span>
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {/* Uploaded Slip Preview Lightbox */}
      {previewSlipInvoice && previewSlipInvoice.paymentProof?.slipFileId && (
        <AdminModal
          title={`Submitted Fee Slip · ${previewSlipInvoice.invoiceNo}`}
          subtitle={`${METHOD_META[previewSlipInvoice.paymentProof.method]?.shortLabel} · TID ${
            previewSlipInvoice.paymentProof.transactionId
          } · $${previewSlipInvoice.paymentProof.submittedAmount.toFixed(2)}`}
          onClose={() => setPreviewSlipInvoice(null)}
          maxWidthClass="max-w-xl"
        >
          <div className="space-y-4">
            {previewSlipInvoice.paymentProof.slipMimeType === 'application/pdf' ? (
              <div className="p-6 border border-[#DCE3EC] rounded-md text-center bg-[#F8FAFC] space-y-3">
                <FileText className="w-10 h-10 text-[#002157] mx-auto" />
                <p className="text-sm font-semibold text-[#002157]">
                  {previewSlipInvoice.paymentProof.slipFileName || 'Payment Receipt PDF'}
                </p>
                <a
                  href={`/api/files/${previewSlipInvoice.paymentProof.slipFileId}`}
                  download={previewSlipInvoice.paymentProof.slipFileName || 'fee-slip.pdf'}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-[#002157] text-white"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Uploaded PDF</span>
                </a>
              </div>
            ) : (
              <div className="border border-[#DCE3EC] rounded-md overflow-hidden bg-[#F8FAFC]">
                <img
                  src={`/api/files/${previewSlipInvoice.paymentProof.slipFileId}`}
                  alt={`Fee slip for ${previewSlipInvoice.invoiceNo}`}
                  className="w-full max-h-[60vh] object-contain"
                />
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-[#475569]">
              <span>
                Uploaded {new Date(previewSlipInvoice.paymentProof.submittedAt).toLocaleString()}
              </span>
              <a
                href={`/api/files/${previewSlipInvoice.paymentProof.slipFileId}`}
                download={previewSlipInvoice.paymentProof.slipFileName || 'fee-slip'}
                className="font-semibold text-[#002157] hover:underline inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download File</span>
              </a>
            </div>
          </div>
        </AdminModal>
      )}
    </WorkspaceShell>
  );
}
