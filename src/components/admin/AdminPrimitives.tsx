import { ChevronLeft, ChevronRight, Lock, X } from 'lucide-react';
import React from 'react';
import type { PermissionModule, UserPublic } from '../../shared/types.ts';

export function hasModuleAccess(
  user: UserPublic | null,
  module: PermissionModule,
  level: 'read' | 'write' | 'delete' = 'read',
): boolean {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN') return true;
  if (user.role !== 'SUB_ADMIN') return false;
  if (module === 'AUDIT_LOGS') return false;
  const perm = (user.permissions || []).find((p) => p.module === module);
  if (!perm) return false;
  if (level === 'read') return perm.canRead;
  if (level === 'write') return perm.canWrite;
  return perm.canDelete;
}

export function AdminLoadingSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading module data">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 rounded-md bg-[#E7EDF5]" />
        ))}
      </div>
      <div className="bg-white border border-[#DCE3EC] rounded-md p-6 space-y-3">
        <div className="h-5 w-48 rounded bg-[#E7EDF5]" />
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="h-10 rounded bg-[#F1F5F9]" />
        ))}
      </div>
    </div>
  );
}

export function ModuleAccessDenied({ moduleName }: { moduleName: string }) {
  return (
    <div className="bg-white border border-[#DCE3EC] rounded-md p-10 text-center max-w-lg mx-auto my-12 space-y-3">
      <div className="w-11 h-11 rounded-full bg-[#FEF2F2] text-[#991B1B] mx-auto flex items-center justify-center">
        <Lock className="w-5 h-5" aria-hidden="true" />
      </div>
      <h2 className="font-serif text-xl font-semibold text-[#002157]">
        Restricted Module: {moduleName}
      </h2>
      <p className="text-sm text-[#475569] leading-relaxed">
        Your Sub-Admin account does not currently hold read access to {moduleName}. Contact the
        Super Administrator to update your module permission matrix.
      </p>
    </div>
  );
}

export function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalItems === 0) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EEF2F7] text-xs text-[#475569]">
      <p className="font-mono tabular-nums">
        Showing {start}–{end} of {totalItems} records
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#DCE3EC] bg-white text-[#002157] disabled:opacity-40 hover:bg-[#F6F8FB] cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Prev</span>
        </button>
        <span className="px-2.5 font-mono tabular-nums text-[#002157]">
          {page} / {Math.max(1, totalPages)}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#DCE3EC] bg-white text-[#002157] disabled:opacity-40 hover:bg-[#F6F8FB] cursor-pointer disabled:cursor-not-allowed"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function AdminModal({
  open = true,
  title,
  subtitle,
  onClose,
  children,
  maxWidthClass = 'max-w-xl',
  maxWidth,
}: {
  open?: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  maxWidth?: string;
}) {
  if (!open) return null;
  const resolvedWidth = maxWidth || maxWidthClass;
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#002157]/60 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`${resolvedWidth} w-full bg-white border border-[#DCE3EC] border-t-4 border-t-[#F4B41A] rounded-md shadow-2xl overflow-hidden my-8`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#DCE3EC] flex items-start justify-between gap-4">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#002157]">{title}</h3>
            {subtitle && <p className="text-xs text-[#475569] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded text-[#64748B] hover:text-[#002157] hover:bg-[#F6F8FB] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 max-h-[78vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function statusColorClass(status: string): string {
  switch (status) {
    case 'PAID':
    case 'ACCEPTED':
    case 'APPROVED':
    case 'PRESENT':
    case 'ACTIVE':
    case 'RESOLVED':
      return 'text-[#15803D] bg-[#F0FDF4] border-[#15803D]/25';
    case 'OVERDUE':
    case 'REJECTED':
    case 'ABSENT':
      return 'text-[#991B1B] bg-[#FEF2F2] border-[#DC2626]/25';
    case 'PENDING_VERIFICATION':
    case 'PENDING_APPROVAL':
      return 'text-[#1D4ED8] bg-[#EFF6FF] border-[#2563EB]/25';
    case 'PARTIAL':
    case 'WAITLISTED':
    case 'TEST_SCHEDULED':
    case 'INTERVIEW_SCHEDULED':
    case 'LATE':
    case 'IN_PROGRESS':
      return 'text-[#8A6710] bg-[#FEFCE8] border-[#F4B41A]/40';
    default:
      return 'text-[#002157] bg-[#EEF2F7] border-[#DCE3EC]';
  }
}
