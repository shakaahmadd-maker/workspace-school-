import {
  Archive,
  CheckCircle2,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Upload,
  Users,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AdminLoadingSkeleton,
  AdminModal,
  hasModuleAccess,
  ModuleAccessDenied,
  PaginationBar,
} from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth, usePageMeta } from '../../lib/auth.tsx';
import type { PermissionModule, Role, SubAdminPermissionItem, UserPublic } from '../../shared/types.ts';

interface ExtendedUser extends UserPublic {
  deletedAt?: string | null;
  lastLoginAt?: string | null;
  guardianPhone?: string;
}

const ASSIGNABLE_MODULES: Array<{ key: PermissionModule; label: string }> = [
  { key: 'USERS', label: 'Users, Roles & Siblings' },
  { key: 'ACADEMICS', label: 'Academics, Promotion & Gradebooks' },
  { key: 'ADMISSIONS', label: 'Admissions & Inquiry CRM' },
  { key: 'TIMETABLE', label: 'Timetable Builder' },
  { key: 'ATTENDANCE', label: 'Attendance & Leaves' },
  { key: 'FEES', label: 'Fees & Finance' },
  { key: 'CMS', label: 'Public Website CMS' },
];

const SAMPLE_CSV = `fullName,email,rollNumber,gradeName,sectionName,guardianName,guardianPhone,familyGroupId
Bilal Ahmed,bilal.ahmed@student.cornerstoneschool.edu,CS-26-0811,Grade 8 — Middle School,Oak (A),Imran Ahmed,+1 (555) 440-1201,FAM-AHMED-2026
Hira Ahmed,hira.ahmed@student.cornerstoneschool.edu,CS-26-0512,Grade 5 — Primary,Maple (A),Imran Ahmed,+1 (555) 440-1201,FAM-AHMED-2026
Invalid Row,not-an-email,X,Grade 8 — Middle School,,G,12,`;

function parseCsvText(text: string): Array<Record<string, string>> {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const vals = line.split(',').map((v) => v.trim());
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = vals[i] ?? '';
    });
    return obj;
  });
}

export function AdminUsersPage() {
  usePageMeta('Users, Roles & Siblings | Cornerstone School ERP');
  const { user: currentUser, apiFetch } = useAuth();
  const { pushToast } = useToast();

  const canRead = hasModuleAccess(currentUser, 'USERS', 'read');
  const canWrite = hasModuleAccess(currentUser, 'USERS', 'write');
  const canDelete = hasModuleAccess(currentUser, 'USERS', 'delete');
  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';

  const [users, setUsers] = useState<ExtendedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Create / Edit User modal state
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ExtendedUser | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: 'STUDENT' as Role,
    password: '',
    rollNumber: '',
    admissionNo: '',
    familyGroupId: '',
    gradeName: 'Grade 10 — O-Level',
    sectionName: 'Cedar (A)',
    guardianName: '',
    guardianPhone: '',
  });

  // Sub-Admin Permissions modal state
  const [permTarget, setPermTarget] = useState<ExtendedUser | null>(null);
  const [permMatrix, setPermMatrix] = useState<SubAdminPermissionItem[]>([]);

  // Bulk CSV Import modal state
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [previewData, setPreviewData] = useState<{
    totalRows: number;
    validCount: number;
    invalidCount: number;
    preview: Array<{ rowNumber: number; valid: boolean; errors: string[]; data: Record<string, string> }>;
  } | null>(null);
  const [importResult, setImportResult] = useState<{
    created: Array<{ fullName: string; email: string; rollNumber: string; tempPassword: string }>;
    skipped: Array<{ email: string; reason: string }>;
  } | null>(null);

  const loadUsers = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    try {
      const res = await apiFetch(`/api/admin/users?includeArchived=${showArchived}`);
      if (res.ok) {
        const payload = (await res.json()) as { users: ExtendedUser[] };
        setUsers(payload.users);
      }
    } finally {
      setLoading(false);
    }
  }, [apiFetch, canRead, showArchived]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      const hay = `${u.fullName} ${u.email} ${u.studentProfile?.rollNumber || ''} ${u.studentProfile?.familyGroupId || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [users, search, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const pagedUsers = filteredUsers.slice((page - 1) * pageSize, page * pageSize);

  const openCreateModal = () => {
    setEditingUser(null);
    setFormError(null);
    setForm({
      fullName: '',
      email: '',
      phone: '',
      role: 'STUDENT',
      password: '',
      rollNumber: `CS-26-${Math.floor(1000 + Math.random() * 8999)}`,
      admissionNo: `ADM-2026-${Math.floor(300 + Math.random() * 699)}`,
      familyGroupId: '',
      gradeName: 'Grade 10 — O-Level',
      sectionName: 'Cedar (A)',
      guardianName: '',
      guardianPhone: '',
    });
    setUserModalOpen(true);
  };

  const openEditModal = (u: ExtendedUser) => {
    setEditingUser(u);
    setFormError(null);
    setForm({
      fullName: u.fullName,
      email: u.email,
      phone: u.phone || '',
      role: u.role,
      password: '',
      rollNumber: u.studentProfile?.rollNumber || '',
      admissionNo: u.studentProfile?.admissionNo || '',
      familyGroupId: u.studentProfile?.familyGroupId || '',
      gradeName: u.studentProfile?.gradeName || 'Grade 10 — O-Level',
      sectionName: u.studentProfile?.sectionName || 'Cedar (A)',
      guardianName: u.studentProfile?.guardianName || '',
      guardianPhone: u.guardianPhone || '',
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = editingUser
        ? {
            fullName: form.fullName,
            phone: form.phone,
            role: form.role,
            studentProfile:
              form.role === 'STUDENT'
                ? {
                    rollNumber: form.rollNumber,
                    familyGroupId: form.familyGroupId,
                    gradeName: form.gradeName,
                    sectionName: form.sectionName,
                    guardianName: form.guardianName,
                    guardianPhone: form.guardianPhone,
                  }
                : undefined,
          }
        : {
            fullName: form.fullName,
            email: form.email,
            phone: form.phone,
            role: form.role,
            password: form.password,
            studentProfile:
              form.role === 'STUDENT'
                ? {
                    rollNumber: form.rollNumber,
                    admissionNo: form.admissionNo,
                    familyGroupId: form.familyGroupId,
                    gradeName: form.gradeName,
                    sectionName: form.sectionName,
                    guardianName: form.guardianName,
                    guardianPhone: form.guardianPhone,
                  }
                : undefined,
          };

      const res = await apiFetch(
        editingUser ? `/api/admin/users/${editingUser.id}` : '/api/admin/users',
        {
          method: editingUser ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(body.error || 'Could not save user record.');
        return;
      }
      pushToast({
        tone: 'success',
        title: editingUser ? 'User updated' : 'User created',
        description: `${form.fullName} saved and logged to audit trail.`,
      });
      setUserModalOpen(false);
      await loadUsers();
    } finally {
      setSaving(false);
    }
  };

  const handleSoftDelete = async (u: ExtendedUser) => {
    const res = await apiFetch(`/api/admin/users/${u.id}`, { method: 'DELETE' });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      pushToast({ tone: 'error', title: 'Archive failed', description: body.error });
      return;
    }
    pushToast({ tone: 'info', title: 'User archived', description: `${u.fullName} was soft-deleted.` });
    await loadUsers();
  };

  const handleRestore = async (u: ExtendedUser) => {
    const res = await apiFetch(`/api/admin/users/${u.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: true }),
    });
    if (res.ok) {
      pushToast({ tone: 'success', title: 'User restored', description: `${u.fullName} is active again.` });
      await loadUsers();
    }
  };

  const openPermMatrix = (u: ExtendedUser) => {
    setPermTarget(u);
    const existing = u.permissions || [];
    setPermMatrix(
      ASSIGNABLE_MODULES.map((m) => {
        const found = existing.find((p) => p.module === m.key);
        return (
          found || {
            module: m.key,
            canRead: false,
            canWrite: false,
            canDelete: false,
          }
        );
      }),
    );
  };

  const handleSavePermissions = async () => {
    if (!permTarget) return;
    setSaving(true);
    try {
      const res = await apiFetch(`/api/admin/users/${permTarget.id}/permissions`, {
        method: 'PATCH',
        body: JSON.stringify({ permissions: permMatrix }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        pushToast({ tone: 'error', title: 'Update failed', description: body.error });
        return;
      }
      pushToast({
        tone: 'success',
        title: 'Permissions updated',
        description: `RBAC matrix saved for ${permTarget.fullName}.`,
      });
      setPermTarget(null);
      await loadUsers();
    } finally {
      setSaving(false);
    }
  };

  const handleDryRunImport = async () => {
    const rows = parseCsvText(csvText);
    if (rows.length === 0) {
      pushToast({ tone: 'error', title: 'Invalid CSV', description: 'Provide a header row plus at least one student row.' });
      return;
    }
    const res = await apiFetch('/api/admin/users/import-preview', {
      method: 'POST',
      body: JSON.stringify({ rows }),
    });
    const body = await res.json();
    if (!res.ok) {
      pushToast({ tone: 'error', title: 'Dry-run failed', description: body.error });
      return;
    }
    setPreviewData(body);
    setImportResult(null);
  };

  const handleCommitImport = async () => {
    if (!previewData) return;
    const validRows = previewData.preview.filter((r) => r.valid).map((r) => r.data);
    if (validRows.length === 0) return;
    setSaving(true);
    try {
      const res = await apiFetch('/api/admin/users/import-commit', {
        method: 'POST',
        body: JSON.stringify({ rows: validRows }),
      });
      const body = await res.json();
      if (!res.ok) {
        pushToast({ tone: 'error', title: 'Import failed', description: body.error });
        return;
      }
      setImportResult(body);
      pushToast({
        tone: 'success',
        title: 'Bulk import complete',
        description: `${body.created.length} student accounts created.`,
      });
      await loadUsers();
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkspaceShell sectionTitle="User, Role & Sibling Management" breadcrumb="Admin ERP / Users & RBAC">
      {!canRead ? (
        <ModuleAccessDenied moduleName="Users & RBAC" />
      ) : loading ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Toolbar */}
          <div className="bg-white border border-[#DCE3EC] rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search name, email, roll, family ID..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-[#DCE3EC] rounded focus:outline-none focus:border-[#002157]"
                />
              </div>

              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by role"
                className="px-3 py-2 text-xs border border-[#DCE3EC] rounded bg-white text-[#002157]"
              >
                <option value="ALL">All Roles</option>
                <option value="STUDENT">Students</option>
                <option value="TEACHER">Teachers</option>
                <option value="SUB_ADMIN">Sub-Admins</option>
                <option value="SUPER_ADMIN">Super Admins</option>
              </select>

              <label className="inline-flex items-center gap-2 text-xs text-[#475569] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showArchived}
                  onChange={(e) => setShowArchived(e.target.checked)}
                />
                <span>Include archived</span>
              </label>
            </div>

            {canWrite && (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setImportOpen(true);
                    setPreviewData(null);
                    setImportResult(null);
                  }}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded border border-[#002157] text-[#002157] hover:bg-[#EEF2F7] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Bulk CSV Import</span>
                </button>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add User</span>
                </button>
              </div>
            )}
          </div>

          {/* Directory Table */}
          <div className="bg-white border border-[#DCE3EC] rounded-md p-5">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE3EC] font-mono text-[#64748B]">
                    <th className="py-2.5 pr-3">Name &amp; Email</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Class / Roll No</th>
                    <th className="py-2.5 px-3">Sibling Family Group</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F7]">
                  {pagedUsers.map((u) => (
                    <tr key={u.id} className={u.deletedAt ? 'opacity-60 bg-[#F8FAFC]' : ''}>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-[#002157]">{u.fullName}</p>
                        <p className="font-mono text-[11px] text-[#64748B]">{u.email}</p>
                      </td>
                      <td className="py-3 px-3 font-mono text-[#8A6710]">{u.role}</td>
                      <td className="py-3 px-3 text-[#334155]">
                        {u.studentProfile ? (
                          <div>
                            <p className="font-medium text-[#002157]">{u.studentProfile.gradeName}</p>
                            <p className="font-mono text-[11px] text-[#64748B]">
                              {u.studentProfile.rollNumber} · {u.studentProfile.sectionName}
                            </p>
                          </div>
                        ) : (
                          <span className="text-[#64748B]">{u.phone || 'Staff Account'}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px]">
                        {u.studentProfile?.familyGroupId ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EEF2F7] text-[#002157]">
                            <Users className="w-3 h-3 text-[#8A6710]" />
                            {u.studentProfile.familyGroupId}
                          </span>
                        ) : (
                          <span className="text-[#94A3B8]">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px]">
                        {u.deletedAt ? (
                          <span className="text-[#991B1B]">ARCHIVED</span>
                        ) : (
                          <span className="text-[#15803D]">ACTIVE</span>
                        )}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {isSuperAdmin && u.role === 'SUB_ADMIN' && !u.deletedAt && (
                            <button
                              type="button"
                              onClick={() => openPermMatrix(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#F4B41A] bg-[#FEFCE8] text-[#8A6710] font-semibold hover:bg-[#FEF08A] cursor-pointer"
                            >
                              <Shield className="w-3 h-3" />
                              <span>Permissions</span>
                            </button>
                          )}
                          {canWrite && !u.deletedAt && (
                            <button
                              type="button"
                              onClick={() => openEditModal(u)}
                              className="p-1.5 rounded border border-[#DCE3EC] text-[#002157] hover:bg-[#EEF2F7] cursor-pointer"
                              title="Edit user"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && !u.deletedAt && u.id !== currentUser?.id && (
                            <button
                              type="button"
                              onClick={() => void handleSoftDelete(u)}
                              className="p-1.5 rounded border border-[#DCE3EC] text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                              title="Soft-delete / archive"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canWrite && u.deletedAt && (
                            <button
                              type="button"
                              onClick={() => void handleRestore(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#15803D]/40 text-[#15803D] hover:bg-[#F0FDF4] cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Restore</span>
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
              totalItems={filteredUsers.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      {/* Create / Edit User Modal */}
      {userModalOpen && (
        <AdminModal
          title={editingUser ? `Edit ${editingUser.fullName}` : 'Add School User Account'}
          subtitle="Assign role, class section, and family group ID for sibling discounts."
          onClose={() => setUserModalOpen(false)}
        >
          <form onSubmit={handleSaveUser} className="space-y-4 text-xs">
            {formError && (
              <div role="alert" className="p-3 rounded bg-[#FEF2F2] border border-[#DC2626]/30 text-[#991B1B]">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-[#002157] mb-1">Full Name *</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#002157] mb-1">Email *</label>
                <input
                  required
                  type="email"
                  disabled={Boolean(editingUser)}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 border border-[#DCE3EC] rounded disabled:bg-[#F1F5F9]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#002157] mb-1">Role *</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                  className="w-full px-3 py-2 border border-[#DCE3EC] rounded bg-white"
                >
                  <option value="STUDENT">Student</option>
                  <option value="TEACHER">Teacher</option>
                  <option value="SUB_ADMIN">Sub-Admin</option>
                  {isSuperAdmin && <option value="SUPER_ADMIN">Super Admin</option>}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#002157] mb-1">Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                />
              </div>
              {!editingUser && (
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#002157] mb-1">Initial Password *</label>
                  <input
                    required
                    type="password"
                    minLength={8}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Minimum 8 characters"
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                </div>
              )}
            </div>

            {form.role === 'STUDENT' && (
              <div className="pt-4 border-t border-[#EEF2F7] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">Roll Number *</label>
                  <input
                    required
                    value={form.rollNumber}
                    onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">
                    Family Group ID (Sibling Linking)
                  </label>
                  <input
                    value={form.familyGroupId}
                    onChange={(e) => setForm({ ...form, familyGroupId: e.target.value })}
                    placeholder="e.g. FAM-FAROOQ-2026"
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">Class / Grade *</label>
                  <input
                    required
                    value={form.gradeName}
                    onChange={(e) => setForm({ ...form, gradeName: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">Section *</label>
                  <input
                    required
                    value={form.sectionName}
                    onChange={(e) => setForm({ ...form, sectionName: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">Guardian Name *</label>
                  <input
                    required
                    value={form.guardianName}
                    onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">Guardian Phone</label>
                  <input
                    value={form.guardianPhone}
                    onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                </div>
              </div>
            )}

            <div className="pt-4 flex justify-end gap-2.5 border-t border-[#EEF2F7]">
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="px-4 py-2 rounded border border-[#DCE3EC] text-[#475569] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded bg-[#002157] text-white font-semibold hover:bg-[#0B2D6B] disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving...' : editingUser ? 'Save Changes' : 'Create Account'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {/* Granular Sub-Admin Permission Matrix Modal */}
      {permTarget && (
        <AdminModal
          title={`RBAC Permission Matrix — ${permTarget.fullName}`}
          subtitle="Toggle module-level Read, Write, and Delete permissions enforced on every server API."
          onClose={() => setPermTarget(null)}
        >
          <div className="space-y-4">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#DCE3EC] font-mono text-[#64748B]">
                  <th className="py-2 pr-3">Module</th>
                  <th className="py-2 px-3 text-center">Read</th>
                  <th className="py-2 px-3 text-center">Write</th>
                  <th className="py-2 pl-3 text-center">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7]">
                {ASSIGNABLE_MODULES.map((m) => {
                  const row = permMatrix.find((p) => p.module === m.key)!;
                  const toggle = (field: 'canRead' | 'canWrite' | 'canDelete') => {
                    setPermMatrix((prev) =>
                      prev.map((p) => {
                        if (p.module !== m.key) return p;
                        const nextVal = !p[field];
                        return {
                          ...p,
                          [field]: nextVal,
                          canRead: field !== 'canRead' && nextVal ? true : field === 'canRead' ? nextVal : p.canRead,
                        };
                      }),
                    );
                  };
                  return (
                    <tr key={m.key}>
                      <td className="py-2.5 pr-3 font-medium text-[#002157]">{m.label}</td>
                      <td className="py-2.5 px-3 text-center">
                        <input type="checkbox" checked={row.canRead} onChange={() => toggle('canRead')} />
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <input type="checkbox" checked={row.canWrite} onChange={() => toggle('canWrite')} />
                      </td>
                      <td className="py-2.5 pl-3 text-center">
                        <input type="checkbox" checked={row.canDelete} onChange={() => toggle('canDelete')} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <p className="text-[11px] text-[#64748B]">
              Note: Audit Logs and Super Admin account management remain strictly reserved for Super Admin.
            </p>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[#EEF2F7]">
              <button
                type="button"
                onClick={() => setPermTarget(null)}
                className="px-4 py-2 text-xs rounded border border-[#DCE3EC] text-[#475569] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSavePermissions()}
                className="px-5 py-2 text-xs rounded bg-[#002157] text-white font-semibold hover:bg-[#0B2D6B] cursor-pointer"
              >
                {saving ? 'Updating...' : 'Save Permission Matrix'}
              </button>
            </div>
          </div>
        </AdminModal>
      )}

      {/* Bulk CSV Student Import Modal with Zod Dry-Run Preview */}
      {importOpen && (
        <AdminModal
          title="Bulk CSV Student Import (Zod Dry-Run Preview)"
          subtitle="Upload or paste CSV rows, preview Zod validation results, then commit valid students."
          maxWidthClass="max-w-3xl"
          onClose={() => setImportOpen(false)}
        >
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-[#DCE3EC] bg-[#F6F8FB] cursor-pointer hover:border-[#002157]">
                <Upload className="w-3.5 h-3.5 text-[#002157]" />
                <span>Choose .csv file</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    file.text().then((txt) => {
                      setCsvText(txt);
                      setPreviewData(null);
                    });
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  setCsvText(SAMPLE_CSV);
                  setPreviewData(null);
                  setImportResult(null);
                }}
                className="text-[#002157] font-semibold hover:underline cursor-pointer"
              >
                Load Sample CSV (2 Valid + 1 Invalid Row)
              </button>
            </div>

            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="fullName,email,rollNumber,gradeName,sectionName,guardianName,guardianPhone,familyGroupId"
              className="w-full p-3 font-mono text-[11px] border border-[#DCE3EC] rounded focus:outline-none focus:border-[#002157]"
            />

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void handleDryRunImport()}
                className="px-4 py-2 rounded bg-[#002157] text-white font-semibold hover:bg-[#0B2D6B] cursor-pointer"
              >
                Run Zod Dry-Run Validation
              </button>
              {previewData && previewData.validCount > 0 && !importResult && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleCommitImport()}
                  className="px-4 py-2 rounded bg-[#15803D] text-white font-semibold hover:bg-[#166534] cursor-pointer"
                >
                  {saving ? 'Importing...' : `Commit ${previewData.validCount} Valid Students`}
                </button>
              )}
            </div>

            {previewData && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-4 font-mono">
                  <span className="text-[#002157]">Total: {previewData.totalRows}</span>
                  <span className="text-[#15803D]">Valid: {previewData.validCount}</span>
                  <span className="text-[#991B1B]">Invalid: {previewData.invalidCount}</span>
                </div>
                <div className="border border-[#DCE3EC] rounded overflow-hidden">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-[#F6F8FB] border-b border-[#DCE3EC] font-mono">
                      <tr>
                        <th className="p-2">Row</th>
                        <th className="p-2">Student</th>
                        <th className="p-2">Roll / Family</th>
                        <th className="p-2">Validation Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F7]">
                      {previewData.preview.map((row) => (
                        <tr
                          key={row.rowNumber}
                          className={row.valid ? 'bg-white' : 'bg-[#FEF2F2] text-[#991B1B]'}
                        >
                          <td className="p-2 font-mono">#{row.rowNumber}</td>
                          <td className="p-2">
                            <p className="font-semibold">{row.data.fullName || '—'}</p>
                            <p className="font-mono text-[10px]">{row.data.email || '—'}</p>
                          </td>
                          <td className="p-2 font-mono">
                            {row.data.rollNumber || '—'} {row.data.familyGroupId ? `· ${row.data.familyGroupId}` : ''}
                          </td>
                          <td className="p-2">
                            {row.valid ? (
                              <span className="inline-flex items-center gap-1 text-[#15803D] font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                              </span>
                            ) : (
                              <span>{row.errors.join('; ')}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {importResult && (
              <div className="p-4 rounded bg-[#F0FDF4] border border-[#15803D]/30 space-y-2">
                <p className="font-semibold text-[#15803D]">
                  Imported {importResult.created.length} students — copy temporary portal credentials below:
                </p>
                {importResult.created.map((c) => (
                  <p key={c.email} className="font-mono text-[11px] text-[#002157]">
                    {c.fullName} ({c.rollNumber}) · {c.email} · Temp Password: <strong>{c.tempPassword}</strong>
                  </p>
                ))}
              </div>
            )}
          </div>
        </AdminModal>
      )}
    </WorkspaceShell>
  );
}
