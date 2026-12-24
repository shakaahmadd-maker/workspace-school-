import { Search, Shield } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  AdminLoadingSkeleton,
  ModuleAccessDenied,
  PaginationBar,
} from '../../components/admin/AdminPrimitives.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth, usePageMeta } from '../../lib/auth.tsx';
import type { AuditLogRecord } from '../../shared/types.ts';

export function AdminAuditLogsPage() {
  usePageMeta('Security Audit Logs | Cornerstone School ERP');
  const { user, apiFetch } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [entityTypes, setEntityTypes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [entityType, setEntityType] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const loadLogs = useCallback(async () => {
    if (!isSuperAdmin) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (entityType !== 'ALL') params.set('entityType', entityType);
      const res = await apiFetch(`/api/admin/audit-logs?${params.toString()}`);
      if (res.ok) {
        const body = (await res.json()) as { logs: AuditLogRecord[]; entityTypes: string[] };
        setLogs(body.logs);
        setEntityTypes(body.entityTypes);
      }
    } finally {
      setLoading(false);
    }
  }, [apiFetch, entityType, isSuperAdmin, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLogs();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadLogs]);

  const totalPages = Math.max(1, Math.ceil(logs.length / pageSize));
  const pagedLogs = logs.slice((page - 1) * pageSize, page * pageSize);

  return (
    <WorkspaceShell sectionTitle="Security & Mutation Audit Trail" breadcrumb="Admin ERP / Audit Logs">
      {!isSuperAdmin ? (
        <ModuleAccessDenied moduleName="Audit Logs (Super Admin Only)" />
      ) : (
        <div className="space-y-6">
          <div className="bg-white border border-[#DCE3EC] rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-[#002157]">
              <Shield className="w-4 h-4 text-[#8A6710]" />
              <span className="font-semibold">
                Immutable chronological log of critical account, financial, academic, and CMS mutations.
              </span>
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
                  placeholder="Search actor, action, ID..."
                  className="pl-8 pr-3 py-2 text-xs border border-[#DCE3EC] rounded w-56"
                />
              </div>
              <select
                value={entityType}
                onChange={(e) => {
                  setEntityType(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 text-xs border border-[#DCE3EC] rounded bg-white"
              >
                <option value="ALL">All Entities</option>
                {entityTypes.map((et) => (
                  <option key={et} value={et}>{et}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <AdminLoadingSkeleton rows={8} />
          ) : (
            <div className="bg-white border border-[#DCE3EC] rounded-md p-5">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE3EC] font-mono text-[#64748B]">
                      <th className="py-2.5 pr-3">Timestamp</th>
                      <th className="py-2.5 px-3">Actor</th>
                      <th className="py-2.5 px-3">Action</th>
                      <th className="py-2.5 px-3">Entity</th>
                      <th className="py-2.5 pl-3">Reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F7]">
                    {pagedLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2.5 pr-3 font-mono text-[11px] text-[#64748B] tabular-nums whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-[#002157]">{log.actorName}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-[#8A6710]">
                          {log.action}
                        </td>
                        <td className="py-2.5 px-3 text-[#475569]">{log.entityType}</td>
                        <td className="py-2.5 pl-3 font-mono text-[11px] text-[#334155]">
                          {log.entityId || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                page={page}
                totalPages={totalPages}
                totalItems={logs.length}
                pageSize={pageSize}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}
    </WorkspaceShell>
  );
}
