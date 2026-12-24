import { Check, CheckCircle2, Copy, FileText, Search, Upload } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageBanner } from '../../components/PageBanner.tsx';
import { PublicLayout } from '../../components/PublicLayout.tsx';
import { useAuth, usePageMeta } from '../../lib/auth.tsx';
import { CAMPUS_MEDIA } from '../../lib/media.ts';
import { admissionApplicationSchema, type AdmissionStatus } from '../../shared/types.ts';

const GRADE_OPTIONS = [
  'Pre-School (Early Years)',
  'Primary (Grades 1–5)',
  'Middle School (Grades 6–8)',
  'High School — O-Level (Grades 9–10)',
  'High School — Matric (Grades 9–10)',
] as const;

const GENDER_OPTIONS = ['Female', 'Male', 'Prefer not to specify'] as const;

interface TrackedApplication {
  referenceId: string;
  applicantName: string;
  applyingForGrade: string;
  status: AdmissionStatus;
  statusNote: string;
  documentFileName: string | null;
  submittedAt: string;
  updatedAt: string;
}

const STATUS_STEPS: Array<{ key: AdmissionStatus; label: string }> = [
  { key: 'SUBMITTED', label: 'Application Submitted' },
  { key: 'UNDER_REVIEW', label: 'Document Review' },
  { key: 'TEST_SCHEDULED', label: 'Assessment & Tour' },
  { key: 'ACCEPTED', label: 'Admission Decision' },
];

function statusRank(status: AdmissionStatus): number {
  switch (status) {
    case 'SUBMITTED':
      return 0;
    case 'UNDER_REVIEW':
      return 1;
    case 'TEST_SCHEDULED':
    case 'INTERVIEW_SCHEDULED':
      return 2;
    case 'ACCEPTED':
    case 'WAITLISTED':
    case 'REJECTED':
      return 3;
  }
}

export function AdmissionsPage() {
  usePageMeta(
    'Online Admissions Portal | Cornerstone School',
    'Submit an online admission application for Cornerstone School with document upload and track your application status live by reference ID.',
  );

  const { apiFetch } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'track' ? 'track' : 'apply';
  const [tab, setTab] = useState<'apply' | 'track'>(initialTab);

  useEffect(() => {
    if (searchParams.get('tab') === 'track') {
      setTab('track');
    }
  }, [searchParams]);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState({
    applicantName: '',
    dateOfBirth: '',
    gender: 'Female' as (typeof GENDER_OPTIONS)[number],
    applyingForGrade: 'Middle School (Grades 6–8)' as (typeof GRADE_OPTIONS)[number],
    previousSchool: '',
    guardianName: '',
    guardianPhone: '',
    guardianEmail: '',
    address: '',
    statement: '',
  });
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [trackCode, setTrackCode] = useState('');
  const [tracking, setTracking] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [tracked, setTracked] = useState<TrackedApplication | null>(null);

  const switchTab = (next: 'apply' | 'track') => {
    setTab(next);
    setSearchParams(next === 'track' ? { tab: 'track' } : {});
  };

  const validateStepAndContinue = () => {
    setFormError(null);
    if (step === 1) {
      if (form.applicantName.trim().length < 2) {
        setFormError('Please enter the student applicant’s full name.');
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.dateOfBirth)) {
        setFormError('Please select a valid date of birth.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (form.guardianName.trim().length < 2) {
        setFormError('Please enter the parent or guardian full name.');
        return;
      }
      if (form.guardianPhone.trim().length < 7) {
        setFormError('Please enter a valid parent contact phone number.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.guardianEmail.trim())) {
        setFormError('Please enter a valid guardian email address.');
        return;
      }
      if (form.address.trim().length < 6) {
        setFormError('Please enter the residential address.');
        return;
      }
      setStep(3);
    }
  };

  const handleApplicationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsed = admissionApplicationSchema.safeParse(form);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Please complete all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (file) {
        fd.append('document', file);
      }

      const res = await apiFetch('/api/admissions', {
        method: 'POST',
        body: fd,
      });
      const data = (await res.json()) as {
        application?: { referenceId: string };
        error?: string;
      };
      if (!res.ok || !data.application) {
        throw new Error(data.error || 'Could not submit application.');
      }

      setSubmittedRef(data.application.referenceId);
      setTrackCode(data.application.referenceId);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const lookupApplication = async (codeToLookup: string) => {
    const trimmed = codeToLookup.trim();
    if (!trimmed) {
      setTrackError('Please enter your admission reference ID.');
      return;
    }
    setTracking(true);
    setTrackError(null);
    setTracked(null);
    try {
      const res = await fetch(`/api/admissions/track/${encodeURIComponent(trimmed)}`);
      const data = (await res.json()) as {
        application?: TrackedApplication;
        error?: string;
      };
      if (!res.ok || !data.application) {
        throw new Error(data.error || 'Application not found.');
      }
      setTracked(data.application);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Unable to fetch status.');
    } finally {
      setTracking(false);
    }
  };

  const handleCopyRef = async () => {
    if (!submittedRef) return;
    try {
      await navigator.clipboard.writeText(submittedRef);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="Admissions Portal · Session 2027–2028"
        title="Apply online or follow your admission application in real time."
        description="Complete the three-step digital dossier with optional report card or birth certificate upload. Receive an instant reference code for live status tracking."
        backgroundImage={CAMPUS_MEDIA.heroCourtyard}
      >
        <div className="flex items-center gap-1.5 p-1 bg-[#132E54] border border-white/15 rounded-md w-fit">
          <button
            type="button"
            onClick={() => switchTab('apply')}
            className={`px-4 py-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'apply'
                ? 'bg-[#C59B27] text-[#0B1F3A] font-semibold'
                : 'text-slate-200 hover:text-white'
            }`}
          >
            Online Application Form
          </button>
          <button
            type="button"
            onClick={() => switchTab('track')}
            className={`px-4 py-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'track'
                ? 'bg-[#C59B27] text-[#0B1F3A] font-semibold'
                : 'text-slate-200 hover:text-white'
            }`}
          >
            Application Status Tracker
          </button>
        </div>
      </PageBanner>

      <section className="max-w-4xl mx-auto px-6 py-14">
        {tab === 'apply' ? (
          submittedRef ? (
            <div className="bg-white border border-[#DCE3EC] border-t-4 border-t-[#C59B27] rounded-md p-8 sm:p-12 text-center space-y-6">
              <div className="w-12 h-12 rounded-full bg-[#EEF6F2] text-[#14532D] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-2">
                <p className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">
                  Application Logged
                </p>
                <h2 className="font-serif text-3xl font-medium text-[#0B1F3A]">
                  Thank you — your dossier is with the Registrar.
                </h2>
                <p className="text-sm text-[#475569] max-w-md mx-auto">
                  Keep your unique reference code below to check document review and assessment
                  scheduling at any time.
                </p>
              </div>

              <div className="inline-flex items-center gap-3 px-6 py-3.5 rounded bg-[#F6F8FB] border border-[#CBD5E1]">
                <span className="font-mono text-xl font-semibold text-[#0B1F3A] tracking-wider">
                  {submittedRef}
                </span>
                <button
                  type="button"
                  onClick={handleCopyRef}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0B1F3A] cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-[#14532D]" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    switchTab('track');
                    void lookupApplication(submittedRef);
                  }}
                  className="px-5 py-2.5 text-sm font-semibold rounded bg-[#0B1F3A] text-white hover:bg-[#132E54] cursor-pointer"
                >
                  Track This Application Now
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedRef(null);
                    setStep(1);
                    setFile(null);
                    setForm({
                      applicantName: '',
                      dateOfBirth: '',
                      gender: 'Female',
                      applyingForGrade: 'Middle School (Grades 6–8)',
                      previousSchool: '',
                      guardianName: '',
                      guardianPhone: '',
                      guardianEmail: '',
                      address: '',
                      statement: '',
                    });
                  }}
                  className="px-5 py-2.5 text-sm font-semibold rounded border border-[#CBD5E1] text-[#0B1F3A] hover:bg-[#F6F8FB] cursor-pointer"
                >
                  Submit Another Sibling
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#DCE3EC] border-t-4 border-t-[#0B1F3A] rounded-md p-7 sm:p-10">
              {/* Step Indicator */}
              <div className="grid grid-cols-3 gap-4 pb-8 mb-8 border-b border-[#EEF2F7]">
                {[
                  { num: 1 as const, label: '01. Student Profile' },
                  { num: 2 as const, label: '02. Guardian & Home' },
                  { num: 3 as const, label: '03. Documents & Submit' },
                ].map((s) => (
                  <div
                    key={s.num}
                    className={`pb-3 border-b-2 text-xs font-semibold transition-colors ${
                      step === s.num
                        ? 'border-[#C59B27] text-[#0B1F3A]'
                        : step > s.num
                          ? 'border-[#0B1F3A] text-[#0B1F3A]'
                          : 'border-[#EEF2F7] text-[#94A3B8]'
                    }`}
                  >
                    {s.label}
                  </div>
                ))}
              </div>

              {formError && (
                <div
                  role="alert"
                  className="mb-6 p-4 rounded bg-[#FEF2F2] border border-[#DC2626]/30 text-sm text-[#991B1B]"
                >
                  {formError}
                </div>
              )}

              <form onSubmit={handleApplicationSubmit} className="space-y-6" noValidate>
                {step === 1 && (
                  <div className="space-y-5">
                    <div className="space-y-1.5">
                      <label htmlFor="adm-name" className="block text-xs font-medium text-[#0B1F3A]">
                        Student Full Name *
                      </label>
                      <input
                        id="adm-name"
                        type="text"
                        required
                        value={form.applicantName}
                        onChange={(e) => setForm({ ...form, applicantName: e.target.value })}
                        placeholder="Full legal name of applicant"
                        className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label htmlFor="adm-dob" className="block text-xs font-medium text-[#0B1F3A]">
                          Date of Birth *
                        </label>
                        <input
                          id="adm-dob"
                          type="date"
                          required
                          value={form.dateOfBirth}
                          onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC] font-mono"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="adm-gender" className="block text-xs font-medium text-[#0B1F3A]">
                          Gender *
                        </label>
                        <select
                          id="adm-gender"
                          value={form.gender}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              gender: e.target.value as (typeof GENDER_OPTIONS)[number],
                            })
                          }
                          className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC]"
                        >
                          {GENDER_OPTIONS.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="adm-grade" className="block text-xs font-medium text-[#0B1F3A]">
                        Applying For Division / Grade *
                      </label>
                      <select
                        id="adm-grade"
                        value={form.applyingForGrade}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            applyingForGrade: e.target.value as (typeof GRADE_OPTIONS)[number],
                          })
                        }
                        className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC]"
                      >
                        {GRADE_OPTIONS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="adm-prev" className="block text-xs font-medium text-[#0B1F3A]">
                        Previous School (If applicable)
                      </label>
                      <input
                        id="adm-prev"
                        type="text"
                        value={form.previousSchool}
                        onChange={(e) => setForm({ ...form, previousSchool: e.target.value })}
                        placeholder="Current or most recent academy"
                        className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC]"
                      />
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-5">
                    <div className="space-y-1.5">
                      <label htmlFor="adm-gname" className="block text-xs font-medium text-[#0B1F3A]">
                        Parent / Guardian Full Name *
                      </label>
                      <input
                        id="adm-gname"
                        type="text"
                        required
                        value={form.guardianName}
                        onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                        placeholder="Primary family contact"
                        className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label htmlFor="adm-gphone" className="block text-xs font-medium text-[#0B1F3A]">
                          Contact Phone / WhatsApp *
                        </label>
                        <input
                          id="adm-gphone"
                          type="tel"
                          required
                          value={form.guardianPhone}
                          onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
                          placeholder="+1 (555) 390-1122"
                          className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="adm-gemail" className="block text-xs font-medium text-[#0B1F3A]">
                          Guardian Email *
                        </label>
                        <input
                          id="adm-gemail"
                          type="email"
                          required
                          value={form.guardianEmail}
                          onChange={(e) => setForm({ ...form, guardianEmail: e.target.value })}
                          placeholder="parent@example.com"
                          className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="adm-addr" className="block text-xs font-medium text-[#0B1F3A]">
                        Residential Address *
                      </label>
                      <textarea
                        id="adm-addr"
                        required
                        rows={3}
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                        placeholder="Street address, neighborhood, postal code"
                        className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC]"
                      />
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-6">
                    <div className="space-y-1.5">
                      <label htmlFor="adm-stmt" className="block text-xs font-medium text-[#0B1F3A]">
                        Student Interests &amp; Family Note (Optional)
                      </label>
                      <textarea
                        id="adm-stmt"
                        rows={4}
                        value={form.statement}
                        onChange={(e) => setForm({ ...form, statement: e.target.value })}
                        placeholder="Share academic interests, extracurricular strengths, or sibling enrollment notes..."
                        className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC]"
                      />
                    </div>

                    <div className="space-y-2">
                      <span className="block text-xs font-medium text-[#0B1F3A]">
                        Supporting Document (Transcript, Report Card, or Birth Record — PDF/JPG/PNG, max 5 MB)
                      </span>
                      <label
                        htmlFor="adm-file"
                        className="flex flex-col items-center justify-center gap-2 p-6 border border-dashed border-[#94A3B8] rounded bg-[#F8FAFC] hover:border-[#0B1F3A] transition-colors cursor-pointer"
                      >
                        {file ? (
                          <div className="flex items-center gap-2 text-sm text-[#0B1F3A] font-semibold">
                            <FileText className="w-4 h-4 text-[#8A6710]" aria-hidden="true" />
                            <span>
                              {file.name} ({Math.round(file.size / 1024)} KB)
                            </span>
                          </div>
                        ) : (
                          <>
                            <Upload className="w-5 h-5 text-[#475569]" aria-hidden="true" />
                            <span className="text-xs text-[#475569]">
                              Click to attach a PDF or image scan (optional)
                            </span>
                          </>
                        )}
                        <input
                          id="adm-file"
                          type="file"
                          accept=".pdf,image/jpeg,image/png,image/webp"
                          onChange={(e) => setFile(e.target.files?.[0] || null)}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    <div className="p-4 rounded bg-[#F6F8FB] border border-[#DCE3EC] text-xs text-[#475569] space-y-1">
                      <p className="font-semibold text-[#0B1F3A]">Application Summary</p>
                      <p>
                        {form.applicantName} · {form.applyingForGrade} · DOB {form.dateOfBirth}
                      </p>
                      <p>
                        Guardian: {form.guardianName} ({form.guardianEmail})
                      </p>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-[#EEF2F7] flex items-center justify-between gap-4">
                  {step > 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null);
                        setStep((s) => (s === 3 ? 2 : 1));
                      }}
                      className="px-4 py-2.5 text-sm font-medium rounded border border-[#CBD5E1] text-[#0B1F3A] hover:bg-[#F6F8FB] cursor-pointer"
                    >
                      Previous Step
                    </button>
                  ) : (
                    <span className="text-xs text-[#64748B]">Step {step} of 3</span>
                  )}

                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={validateStepAndContinue}
                      className="px-6 py-2.5 text-sm font-semibold rounded bg-[#0B1F3A] text-white hover:bg-[#132E54] cursor-pointer"
                    >
                      Continue
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-6 py-2.5 text-sm font-semibold rounded bg-[#0B1F3A] text-white hover:bg-[#132E54] disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? 'Submitting Application...' : 'Submit Application'}
                    </button>
                  )}
                </div>
              </form>
            </div>
          )
        ) : (
          /* Live Application Status Tracker Tab */
          <div className="bg-white border border-[#DCE3EC] border-t-4 border-t-[#0B1F3A] rounded-md p-7 sm:p-10 space-y-8">
            <div className="space-y-2">
              <p className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">
                Live Registrar Lookup
              </p>
              <h2 className="font-serif text-3xl font-medium text-[#0B1F3A]">
                Track Your Application Status
              </h2>
              <p className="text-sm text-[#475569]">
                Enter the reference ID issued upon submission. Sample demo IDs:{' '}
                <button
                  type="button"
                  onClick={() => {
                    setTrackCode('CS-2026-8412');
                    void lookupApplication('CS-2026-8412');
                  }}
                  className="font-mono text-[#0B1F3A] font-semibold underline cursor-pointer"
                >
                  CS-2026-8412
                </button>{' '}
                or{' '}
                <button
                  type="button"
                  onClick={() => {
                    setTrackCode('CS-2026-8429');
                    void lookupApplication('CS-2026-8429');
                  }}
                  className="font-mono text-[#0B1F3A] font-semibold underline cursor-pointer"
                >
                  CS-2026-8429
                </button>
                .
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void lookupApplication(trackCode);
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder="Enter Reference ID (e.g. CS-2026-8412)"
                  aria-label="Admission Reference ID"
                  className="w-full pl-10 pr-4 py-2.5 text-sm font-mono rounded border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]"
                />
              </div>
              <button
                type="submit"
                disabled={tracking}
                className="px-6 py-2.5 text-sm font-semibold rounded bg-[#0B1F3A] text-white hover:bg-[#132E54] disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {tracking ? 'Checking...' : 'Check Status'}
              </button>
            </form>

            {trackError && (
              <div
                role="alert"
                className="p-4 rounded bg-[#FEF2F2] border border-[#DC2626]/30 text-sm text-[#991B1B]"
              >
                {trackError}
              </div>
            )}

            {tracked && (
              <div className="pt-6 border-t border-[#EEF2F7] space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs text-[#8A6710] font-semibold">
                      {tracked.referenceId}
                    </p>
                    <h3 className="font-serif text-2xl font-medium text-[#0B1F3A] mt-1">
                      {tracked.applicantName}
                    </h3>
                    <p className="text-sm text-[#475569]">{tracked.applyingForGrade}</p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-[#475569]">Current Stage</p>
                    <p className="text-sm font-semibold text-[#0B1F3A] mt-0.5">
                      {tracked.status.replace(/_/g, ' ')}
                    </p>
                  </div>
                </div>

                {/* Progress Milestones */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {STATUS_STEPS.map((milestone, idx) => {
                    const reached = statusRank(tracked.status) >= idx;
                    return (
                      <div
                        key={milestone.key}
                        className={`pt-3 border-t-2 text-xs ${
                          reached
                            ? 'border-[#C59B27] text-[#0B1F3A] font-semibold'
                            : 'border-[#DCE3EC] text-[#94A3B8]'
                        }`}
                      >
                        <span className="font-mono block mb-1">0{idx + 1}</span>
                        <span>{milestone.label}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="p-5 rounded bg-[#F6F8FB] border border-[#DCE3EC] space-y-2 text-sm">
                  <p className="font-semibold text-[#0B1F3A]">Registrar Note</p>
                  <p className="text-[#475569] leading-relaxed">{tracked.statusNote}</p>
                  <div className="pt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs font-mono text-[#64748B] tabular-nums">
                    <span>Submitted: {tracked.submittedAt.slice(0, 10)}</span>
                    <span>Updated: {tracked.updatedAt.slice(0, 10)}</span>
                    {tracked.documentFileName && <span>Attached: {tracked.documentFileName}</span>}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
