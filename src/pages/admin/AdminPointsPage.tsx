import {
  Award,
  Building2,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Trophy,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLoadingSkeleton, AdminModal } from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth, usePageMeta } from '../../lib/auth.tsx';
import type {
  MeritCategory,
  MeritPointRecord,
  SchoolHouseName,
} from '../../shared/phase3Types.ts';
import type { ClassGradeItem } from '../../shared/adminTypes.ts';

type ClassLevel = ClassGradeItem['level'];

interface HouseStanding {
  houseName: SchoolHouseName;
  totalPoints: number;
  awardsCount: number;
}

interface SectionOverviewRow {
  sectionId: string;
  classGradeId: string;
  gradeName: string;
  level: ClassLevel;
  sectionName: string;
  roomNumber: string;
  capacity: number;
  enrolledCount: number;
  pointsTotal: number;
}

interface PointsOverviewPayload {
  points: MeritPointRecord[];
  houseLeaderboard: HouseStanding[];
  sectionOverview: SectionOverviewRow[];
  totalPointsAwarded: number;
}

const HOUSE_COLORS: Record<SchoolHouseName, { bar: string; text: string; bg: string }> = {
  'Sovereign Blue': { bar: 'bg-[#002157]', text: 'text-[#002157]', bg: 'bg-[#EEF2F7]' },
  'Heritage Gold': { bar: 'bg-[#D97706]', text: 'text-[#92400E]', bg: 'bg-[#FEFCE8]' },
  'Laurel Green': { bar: 'bg-[#15803D]', text: 'text-[#166534]', bg: 'bg-[#F0FDF4]' },
  'Crimson Oak': { bar: 'bg-[#B91C1C]', text: 'text-[#991B1B]', bg: 'bg-[#FEF2F2]' },
};

const CATEGORIES: Array<{ value: MeritCategory; label: string }> = [
  { value: 'ACADEMICS', label: 'Academics' },
  { value: 'QUIZ_CHALLENGE', label: 'Quiz Challenge' },
  { value: 'ROBOTICS_STEM', label: 'Robotics & STEM' },
  { value: 'SPORTS', label: 'Sports & Athletics' },
  { value: 'DEBATE_ARTS', label: 'Debate & Arts' },
  { value: 'LEADERSHIP', label: 'Leadership' },
  { value: 'DISCIPLINE', label: 'Conduct & Discipline' },
];

export function AdminPointsPage() {
  usePageMeta('Sections & House Merit Points | Cornerstone School ERP');
  const { apiFetch } = useAuth();
  const { toast } = useToast();

  const [data, setData] = useState<PointsOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'SECTIONS' | 'POINTS'>('SECTIONS');

  // Section filters
  const [wingFilter, setWingFilter] = useState<'ALL' | ClassLevel>('ALL');
  const [sectionSearch, setSectionSearch] = useState('');

  // Points filters
  const [houseFilter, setHouseFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [pointsSearch, setPointsSearch] = useState('');

  // Award Points Modal
  const [awardOpen, setAwardOpen] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [houseName, setHouseName] = useState<SchoolHouseName>('Sovereign Blue');
  const [category, setCategory] = useState<MeritCategory>('ACADEMICS');
  const [points, setPoints] = useState(25);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await apiFetch('/api/admin/points');
      if (!res.ok) throw new Error('Failed to load sections & house points.');
      const json = (await res.json()) as PointsOverviewPayload;
      setData(json);
      if (json.sectionOverview[0] && !sectionId) {
        setSectionId(json.sectionOverview[0].sectionId);
      }
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to load overview.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, toast, sectionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredSections = useMemo(() => {
    if (!data) return [];
    const q = sectionSearch.trim().toLowerCase();
    return data.sectionOverview.filter((sec) => {
      if (wingFilter !== 'ALL' && sec.level !== wingFilter) return false;
      if (
        q &&
        !sec.gradeName.toLowerCase().includes(q) &&
        !sec.sectionName.toLowerCase().includes(q) &&
        !sec.roomNumber.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data, wingFilter, sectionSearch]);

  const filteredPoints = useMemo(() => {
    if (!data) return [];
    const q = pointsSearch.trim().toLowerCase();
    return data.points.filter((p) => {
      if (houseFilter !== 'ALL' && p.houseName !== houseFilter) return false;
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (
        q &&
        !p.studentName.toLowerCase().includes(q) &&
        !p.gradeName.toLowerCase().includes(q) &&
        !p.sectionName.toLowerCase().includes(q) &&
        !p.reason.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data, houseFilter, categoryFilter, pointsSearch]);

  const handleAwardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/admin/points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName,
          rollNumber: rollNumber.trim() || undefined,
          sectionId,
          houseName,
          category,
          points: Number(points),
          reason,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Could not record merit points.');
      toast('success', `Awarded ${points} pts to ${studentName} (${houseName}).`);
      setAwardOpen(false);
      setStudentName('');
      setRollNumber('');
      setReason('');
      await loadData();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to award points.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePoint = async (rec: MeritPointRecord) => {
    try {
      const res = await apiFetch(`/api/admin/points/${rec.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Unable to remove merit entry.');
      toast('info', `Removed ${rec.points} pts record for ${rec.studentName}.`);
      await loadData();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const maxHousePoints = useMemo(() => {
    if (!data || data.houseLeaderboard.length === 0) return 100;
    return Math.max(100, ...data.houseLeaderboard.map((h) => h.totalPoints));
  }, [data]);

  const totalCapacity = useMemo(
    () => (data ? data.sectionOverview.reduce((s, x) => s + x.capacity, 0) : 0),
    [data],
  );
  const totalEnrolled = useMemo(
    () => (data ? data.sectionOverview.reduce((s, x) => s + x.enrolledCount, 0) : 0),
    [data],
  );

  return (
    <WorkspaceShell
      sectionTitle="Campus Sections & House Merit Points"
      breadcrumb="Cornerstone School / Administration / Sections & Points"
    >
      {loading || !data ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Executive KPI Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#DCE3EC] rounded-lg p-4">
              <p className="text-[11px] font-mono uppercase text-[#64748B]">Active Sections</p>
              <p className="font-serif text-3xl font-semibold text-[#002157] mt-1 tabular-nums">
                {data.sectionOverview.length}
              </p>
              <p className="text-xs text-[#475569] mt-0.5">Pre-School through A-Level</p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-lg p-4">
              <p className="text-[11px] font-mono uppercase text-[#64748B]">Seat Capacity</p>
              <p className="font-serif text-3xl font-semibold text-[#002157] mt-1 tabular-nums">
                {totalEnrolled} / {totalCapacity}
              </p>
              <p className="text-xs text-[#475569] mt-0.5">Active scholars across rooms</p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-lg p-4">
              <p className="text-[11px] font-mono uppercase text-[#64748B]">Merit Log Entries</p>
              <p className="font-serif text-3xl font-semibold text-[#8A6710] mt-1 tabular-nums">
                {data.points.length}
              </p>
              <p className="text-xs text-[#475569] mt-0.5">Verified academic &amp; co-curricular</p>
            </div>
            <div className="bg-white border border-[#DCE3EC] rounded-lg p-4">
              <p className="text-[11px] font-mono uppercase text-[#64748B]">Total House Points</p>
              <p className="font-serif text-3xl font-semibold text-[#15803D] mt-1 tabular-nums">
                {data.totalPointsAwarded.toLocaleString()}
              </p>
              <p className="text-xs text-[#475569] mt-0.5">Session 2026–2027 Standings</p>
            </div>
          </section>

          {/* 4-House Championship Standings */}
          <section className="bg-white border border-[#DCE3EC] rounded-lg p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#F4B41A]" />
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#002157]">
                    Inter-House Championship Standings
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Live house totals aggregated from quiz challenges, robotics, athletics, debate, and academics.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to="/admin/results"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold border border-[#DCE3EC] text-[#002157] hover:bg-[#F8FAFC]"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Master Bulk PDF Results</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setAwardOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#F4B41A]" />
                  <span>Award Merit Points</span>
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {data.houseLeaderboard.map((house, rank) => {
                const style = HOUSE_COLORS[house.houseName];
                const pct = Math.min(100, Math.round((house.totalPoints / maxHousePoints) * 100));
                return (
                  <div
                    key={house.houseName}
                    className={`rounded-lg border border-[#DCE3EC] p-4 space-y-2.5 ${style.bg}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold text-[#64748B]">
                        RANK #{rank + 1}
                      </span>
                      <span className="text-[11px] font-mono text-[#475569] tabular-nums">
                        {house.awardsCount} awards
                      </span>
                    </div>
                    <p className={`font-serif text-base font-semibold ${style.text}`}>
                      {house.houseName}
                    </p>
                    <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                      {house.totalPoints} <span className="text-xs font-normal text-[#64748B]">pts</span>
                    </p>
                    <div className="h-2 w-full rounded-full bg-white/90 overflow-hidden">
                      <div className={`h-full rounded-full ${style.bar}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Dual Tab Switcher: 20 Sections vs 20+ Merit Points */}
          <div className="bg-white border border-[#DCE3EC] rounded-lg overflow-hidden">
            <div className="px-5 pt-4 border-b border-[#DCE3EC] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('SECTIONS')}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold border-b-2 cursor-pointer ${
                    activeTab === 'SECTIONS'
                      ? 'border-[#002157] text-[#002157]'
                      : 'border-transparent text-[#64748B] hover:text-[#002157]'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>All Campus Sections ({data.sectionOverview.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('POINTS')}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold border-b-2 cursor-pointer ${
                    activeTab === 'POINTS'
                      ? 'border-[#002157] text-[#002157]'
                      : 'border-transparent text-[#64748B] hover:text-[#002157]'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Merit &amp; House Points Ledger ({data.points.length})</span>
                </button>
              </div>
            </div>

            {activeTab === 'SECTIONS' ? (
              <div className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'ALL', label: `All Wings (${data.sectionOverview.length})` },
                        { id: 'PRE_SCHOOL', label: 'Pre-School' },
                        { id: 'PRIMARY', label: 'Primary' },
                        { id: 'MIDDLE', label: 'Middle' },
                        { id: 'HIGH', label: 'High & A-Level' },
                      ] as const
                    ).map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setWingFilter(w.id)}
                        className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                          wingFilter === w.id
                            ? 'bg-[#002157] text-white'
                            : 'bg-[#F8FAFC] border border-[#DCE3EC] text-[#475569] hover:text-[#002157]'
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={sectionSearch}
                      onChange={(e) => setSectionSearch(e.target.value)}
                      placeholder="Filter grade, section, room..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#DCE3EC] rounded"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto border border-[#DCE3EC] rounded-md">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#002157] text-white">
                      <tr>
                        <th className="px-3 py-2.5">#</th>
                        <th className="px-3 py-2.5">Class / Grade</th>
                        <th className="px-3 py-2.5">Section</th>
                        <th className="px-3 py-2.5">Academic Wing</th>
                        <th className="px-3 py-2.5">Room / Hall</th>
                        <th className="px-3 py-2.5">Enrollment / Capacity</th>
                        <th className="px-3 py-2.5 text-right">Section Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F7] bg-white">
                      {filteredSections.map((sec, idx) => {
                        const util = sec.capacity > 0 ? Math.min(100, Math.round((sec.enrolledCount / sec.capacity) * 100)) : 0;
                        return (
                          <tr key={sec.sectionId} className="hover:bg-[#F8FAFC]">
                            <td className="px-3 py-2.5 font-mono text-[#64748B] tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </td>
                            <td className="px-3 py-2.5 font-semibold text-[#002157]">
                              {sec.gradeName}
                            </td>
                            <td className="px-3 py-2.5 font-medium text-[#0F172A]">
                              {sec.sectionName}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-[#475569]">
                              {sec.level.replace('_', ' ')}
                            </td>
                            <td className="px-3 py-2.5 text-[#475569]">{sec.roomNumber}</td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2">
                                <span className="font-mono tabular-nums text-[#002157] w-14">
                                  {sec.enrolledCount}/{sec.capacity}
                                </span>
                                <div className="w-24 h-1.5 rounded-full bg-[#EEF2F7] overflow-hidden">
                                  <div
                                    className="h-full bg-[#002157]"
                                    style={{ width: `${Math.max(8, util)}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-bold text-[#15803D] tabular-nums">
                              +{sec.pointsTotal} pts
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={houseFilter}
                      onChange={(e) => setHouseFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-[#DCE3EC] rounded bg-white text-[#002157] font-medium"
                    >
                      <option value="ALL">All Houses</option>
                      <option value="Sovereign Blue">Sovereign Blue</option>
                      <option value="Heritage Gold">Heritage Gold</option>
                      <option value="Laurel Green">Laurel Green</option>
                      <option value="Crimson Oak">Crimson Oak</option>
                    </select>
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-[#DCE3EC] rounded bg-white text-[#002157] font-medium"
                    >
                      <option value="ALL">All Categories</option>
                      {CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={pointsSearch}
                      onChange={(e) => setPointsSearch(e.target.value)}
                      placeholder="Search scholar, section, reason..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#DCE3EC] rounded"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto border border-[#DCE3EC] rounded-md">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#002157] text-white">
                      <tr>
                        <th className="px-3 py-2.5">Recipient / Scholar</th>
                        <th className="px-3 py-2.5">Class &amp; Section</th>
                        <th className="px-3 py-2.5">House</th>
                        <th className="px-3 py-2.5">Category</th>
                        <th className="px-3 py-2.5">Citation / Reason</th>
                        <th className="px-3 py-2.5 text-right">Points</th>
                        <th className="px-3 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F7] bg-white">
                      {filteredPoints.map((rec) => {
                        const hc = HOUSE_COLORS[rec.houseName];
                        return (
                          <tr key={rec.id} className="hover:bg-[#F8FAFC]">
                            <td className="px-3 py-2.5">
                              <p className="font-semibold text-[#002157]">{rec.studentName}</p>
                              {rec.rollNumber && (
                                <p className="font-mono text-[11px] text-[#64748B]">
                                  {rec.rollNumber}
                                </p>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-[#475569]">
                              {rec.gradeName} · {rec.sectionName}
                            </td>
                            <td className={`px-3 py-2.5 font-semibold ${hc.text}`}>
                              {rec.houseName}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-[#475569]">
                              {rec.category.replace('_', ' ')}
                            </td>
                            <td className="px-3 py-2.5 text-[#334155] max-w-xs">
                              <p>{rec.reason}</p>
                              <p className="text-[10px] text-[#64748B] mt-0.5">
                                By {rec.awardedBy} · {new Date(rec.awardedAt).toLocaleDateString()}
                              </p>
                            </td>
                            <td
                              className={`px-3 py-2.5 text-right font-mono font-bold tabular-nums ${
                                rec.points >= 0 ? 'text-[#15803D]' : 'text-[#991B1B]'
                              }`}
                            >
                              {rec.points >= 0 ? `+${rec.points}` : rec.points}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeletePoint(rec)}
                                title="Remove point entry"
                                className="p-1.5 rounded text-[#991B1B] hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Award Merit Points Modal */}
          <AdminModal
            open={awardOpen}
            onClose={() => setAwardOpen(false)}
            title="Award House & Merit Points"
            maxWidth="max-w-lg"
          >
            <form onSubmit={handleAwardSubmit} className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">
                    Student or Team Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Amina Yusuf"
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">
                    Roll Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="e.g. CS-26-1001"
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#002157] mb-1">
                  Class &amp; Section *
                </label>
                <select
                  required
                  value={sectionId}
                  onChange={(e) => setSectionId(e.target.value)}
                  className="w-full px-3 py-2 border border-[#DCE3EC] rounded bg-white"
                >
                  {data.sectionOverview.map((sec) => (
                    <option key={sec.sectionId} value={sec.sectionId}>
                      {sec.gradeName} · {sec.sectionName} ({sec.roomNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">House *</label>
                  <select
                    value={houseName}
                    onChange={(e) => setHouseName(e.target.value as SchoolHouseName)}
                    className="w-full px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                  >
                    <option value="Sovereign Blue">Sovereign Blue</option>
                    <option value="Heritage Gold">Heritage Gold</option>
                    <option value="Laurel Green">Laurel Green</option>
                    <option value="Crimson Oak">Crimson Oak</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MeritCategory)}
                    className="w-full px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#002157] mb-1">Points *</label>
                  <input
                    type="number"
                    min={-50}
                    max={200}
                    required
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-[#DCE3EC] rounded font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#002157] mb-1">
                  Citation / Reason *
                </label>
                <textarea
                  rows={2}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Top scorer in Visual Science Quizizz Challenge (20/20)"
                  className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF2F7]">
                <button
                  type="button"
                  onClick={() => setAwardOpen(false)}
                  className="px-4 py-2 rounded border border-[#DCE3EC] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded bg-[#002157] text-white font-semibold hover:bg-[#0B2D6B] cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Award Points'}
                </button>
              </div>
            </form>
          </AdminModal>
        </div>
      )}
    </WorkspaceShell>
  );
}
