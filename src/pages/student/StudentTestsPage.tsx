import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Flag,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  MapPin,
  Play,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminLoadingSkeleton, AdminModal } from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';
import { QuestionVisualStage } from '../../lib/quizVisualLibrary.tsx';
import {
  percentageToGradeAndGpa,
  type ImageLabelPoint,
  type QuestionType,
  type TestFormat,
} from '../../shared/phase3Types.ts';

interface StudentQuestion {
  id: string;
  orderIndex: number;
  questionType: QuestionType;
  prompt: string;
  options: string[];
  maxMarks: number;
  imageUrl?: string;
  imageCaption?: string;
  subjectTag?: string;
  hint?: string;
  explanation?: string;
  labelPoints?: ImageLabelPoint[];
  correctAnswer?: string;
}

interface StudentTestItem {
  id: string;
  title: string;
  subjectCode: string;
  subjectName: string;
  teacherName: string;
  topic: string;
  difficulty: string;
  testFormat?: TestFormat;
  instructions: string;
  durationMinutes: number;
  totalMarks: number;
  status: string;
  resultsReleased: boolean;
  questionCount: number;
  questions: StudentQuestion[];
  submission: {
    id: string;
    status: 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED' | 'RELEASED';
    startedAt: string;
    submittedAt: string | null;
    releasedAt: string | null;
    totalScore: number | null;
    totalMarks: number;
    percentage: number | null;
    teacherComment?: string;
    answers: Array<{
      questionId: string;
      studentAnswer: string;
      teacherApprovedScore: number | null;
      teacherFeedback: string | null;
      aiFeedback: string | null;
    }>;
  } | null;
}

const QUIZ_TILE_STYLES = [
  {
    letter: 'A',
    idle: 'bg-[#F0F9FF] border-[#BAE6FD] hover:border-[#0284C7] text-[#0C4A6E]',
    selected: 'bg-[#0284C7] border-[#0284C7] text-white shadow-md',
    badgeIdle: 'bg-[#0284C7] text-white',
    badgeSelected: 'bg-white text-[#0284C7]',
  },
  {
    letter: 'B',
    idle: 'bg-[#ECFDF5] border-[#A7F3D0] hover:border-[#059669] text-[#064E3B]',
    selected: 'bg-[#059669] border-[#059669] text-white shadow-md',
    badgeIdle: 'bg-[#059669] text-white',
    badgeSelected: 'bg-white text-[#059669]',
  },
  {
    letter: 'C',
    idle: 'bg-[#FFFBEB] border-[#FDE68A] hover:border-[#D97706] text-[#78350F]',
    selected: 'bg-[#D97706] border-[#D97706] text-white shadow-md',
    badgeIdle: 'bg-[#D97706] text-white',
    badgeSelected: 'bg-white text-[#D97706]',
  },
  {
    letter: 'D',
    idle: 'bg-[#FEF2F2] border-[#FECACA] hover:border-[#C8102E] text-[#7F1D1D]',
    selected: 'bg-[#C8102E] border-[#C8102E] text-white shadow-md',
    badgeIdle: 'bg-[#C8102E] text-white',
    badgeSelected: 'bg-white text-[#C8102E]',
  },
];

const MATH_SYMBOLS = ['²', '³', '√', 'π', 'θ', 'Δ', '°', '×', '÷', '±', '≤', '≥', '≈', '→', '∑', '∞'];

function playSoftClickTone(enabled: boolean, freq = 520) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.09);
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

function parseLabelAnswerMap(raw: string): Record<string, string> {
  const map: Record<string, string> = {};
  if (!raw) return map;
  raw.split('|').forEach((part) => {
    const idx = part.indexOf(':');
    if (idx > 0) {
      map[part.slice(0, idx).trim().toUpperCase()] = part.slice(idx + 1).trim();
    }
  });
  return map;
}

function serializeLabelAnswerMap(points: ImageLabelPoint[], map: Record<string, string>): string {
  return points
    .map((pt) => `${pt.marker}: ${(map[pt.marker] || '').trim()}`)
    .filter((entry) => !entry.endsWith(':'))
    .join(' | ');
}

function getFormatMeta(test: StudentTestItem): {
  label: string;
  cta: string;
  category: 'QUIZIZZ_VISUAL' | 'IMAGE_LABELING' | 'LONG_ANALYTICAL' | 'STANDARD';
} {
  if (test.testFormat === 'QUIZIZZ_VISUAL') {
    return { label: 'Visual Quizizz', cta: 'Launch Visual Quiz', category: 'QUIZIZZ_VISUAL' };
  }
  if (test.testFormat === 'IMAGE_LABELING') {
    return { label: 'Diagram Labeling', cta: 'Start Labeling Lab', category: 'IMAGE_LABELING' };
  }
  if (test.testFormat === 'LONG_ANALYTICAL') {
    return { label: 'Long Analytical', cta: 'Begin Analytical Exam', category: 'LONG_ANALYTICAL' };
  }
  return { label: 'Standard Exam', cta: 'Start Timed Test', category: 'STANDARD' };
}

export function StudentTestsPage() {
  const { apiFetch } = useAuth();
  const { toast } = useToast();
  const [tests, setTests] = useState<StudentTestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<
    'ALL' | 'QUIZIZZ_VISUAL' | 'IMAGE_LABELING' | 'LONG_ANALYTICAL' | 'GRADED'
  >('ALL');

  // Active Quizizz / Assessment Runner state
  const [activeTestId, setActiveTestId] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});
  const [activePinMarker, setActivePinMarker] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  // Result Inspector state
  const [inspectTestId, setInspectTestId] = useState<string | null>(null);

  const answersRef = useRef<Record<string, string>>({});
  answersRef.current = answers;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const loadTests = useCallback(async () => {
    try {
      const res = await apiFetch('/api/student/tests');
      if (!res.ok) throw new Error('Unable to load online tests.');
      const json = (await res.json()) as { tests: StudentTestItem[] };
      setTests(json.tests);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to load tests.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, toast]);

  useEffect(() => {
    loadTests();
  }, [loadTests]);

  const activeTest = tests.find((t) => t.id === activeTestId) || null;
  const inspectedTest = tests.find((t) => t.id === inspectTestId) || null;
  const currentQuestion = activeTest ? activeTest.questions[currentIndex] || null : null;

  const isQuestionAnswered = useCallback(
    (q: StudentQuestion): boolean => {
      const val = (answers[q.id] || '').trim();
      if (!val) return false;
      if (q.questionType === 'IMAGE_LABEL' && q.labelPoints && q.labelPoints.length > 0) {
        const parsed = parseLabelAnswerMap(val);
        return q.labelPoints.every((pt) => Boolean((parsed[pt.marker] || '').trim()));
      }
      return true;
    },
    [answers],
  );

  const answeredCount = useMemo(() => {
    if (!activeTest) return 0;
    return activeTest.questions.filter((q) => isQuestionAnswered(q)).length;
  }, [activeTest, isQuestionAnswered]);

  const flaggedCount = useMemo(
    () => Object.values(flaggedIds).filter(Boolean).length,
    [flaggedIds],
  );

  const submitActiveTest = useCallback(
    async (testId: string, reason: 'manual' | 'timeout') => {
      setSubmitting(true);
      try {
        const payload = Object.entries(answersRef.current).map(([questionId, studentAnswer]) => ({
          questionId,
          studentAnswer,
        }));
        const res = await apiFetch(`/api/student/tests/${testId}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answers: payload }),
        });
        const json = (await res.json()) as {
          submission?: { status: string; totalScore: number; totalMarks: number; percentage: number };
          error?: string;
        };
        if (!res.ok) throw new Error(json.error || 'Submission failed.');
        playSoftClickTone(soundEnabled, 740);
        const instantReleased = json.submission?.status === 'RELEASED';
        toast(
          'success',
          reason === 'timeout'
            ? 'Time expired — your responses were automatically submitted.'
            : instantReleased
              ? `Submitted & Graded! Score: ${json.submission?.totalScore}/${json.submission?.totalMarks} (${json.submission?.percentage}%).`
              : 'Assessment submitted! Objective items were auto-graded; long answers are queued for faculty review.',
        );
        setReviewModalOpen(false);
        setActiveTestId(null);
        await loadTests();
        if (instantReleased) {
          setInspectTestId(testId);
        }
      } catch (err) {
        toast('error', err instanceof Error ? err.message : 'Submission error.');
      } finally {
        setSubmitting(false);
      }
    },
    [apiFetch, toast, loadTests, soundEnabled],
  );

  // Countdown timer
  useEffect(() => {
    if (!activeTestId) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          submitActiveTest(activeTestId, 'timeout');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [activeTestId, submitActiveTest]);

  // Auto-save every 8 seconds
  useEffect(() => {
    if (!activeTestId) return;
    const autoTimer = setInterval(async () => {
      setSavingDraft(true);
      try {
        const payload = Object.entries(answersRef.current).map(([questionId, studentAnswer]) => ({
          questionId,
          studentAnswer,
        }));
        await apiFetch(`/api/student/tests/${activeTestId}/save`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answers: payload }),
        });
      } finally {
        setSavingDraft(false);
      }
    }, 8000);
    return () => clearInterval(autoTimer);
  }, [activeTestId, apiFetch]);

  // Keyboard shortcuts for Quizizz flow (1-4 select option, Left/Right navigate)
  useEffect(() => {
    if (!activeTest || !currentQuestion || reviewModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'ArrowRight' && currentIndex < activeTest.questions.length - 1) {
        e.preventDefault();
        setCurrentIndex((i) => i + 1);
        setActivePinMarker(null);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        e.preventDefault();
        setCurrentIndex((i) => i - 1);
        setActivePinMarker(null);
      } else if (
        (currentQuestion.questionType === 'MCQ' || currentQuestion.questionType === 'TRUE_FALSE') &&
        ['1', '2', '3', '4'].includes(e.key)
      ) {
        const opts =
          currentQuestion.questionType === 'TRUE_FALSE'
            ? ['True', 'False']
            : currentQuestion.options;
        const idx = Number(e.key) - 1;
        if (opts[idx]) {
          e.preventDefault();
          playSoftClickTone(soundEnabled, 560 + idx * 45);
          setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opts[idx] }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTest, currentQuestion, currentIndex, reviewModalOpen, soundEnabled]);

  const handleStartTest = async (test: StudentTestItem) => {
    try {
      const res = await apiFetch(`/api/student/tests/${test.id}/start`, { method: 'POST' });
      const json = (await res.json()) as {
        submission?: {
          startedAt: string;
          answers: Array<{ questionId: string; studentAnswer: string }>;
        };
        error?: string;
      };
      if (!res.ok || !json.submission) {
        throw new Error(json.error || 'Could not start assessment.');
      }
      const initialMap: Record<string, string> = {};
      for (const q of test.questions) {
        const existing = json.submission.answers.find((a) => a.questionId === q.id);
        initialMap[q.id] = existing?.studentAnswer || '';
      }
      setAnswers(initialMap);
      setFlaggedIds({});
      setRevealedHints({});
      setCurrentIndex(0);
      setActivePinMarker(test.questions[0]?.labelPoints?.[0]?.marker || null);
      const elapsedSec = Math.floor(
        (Date.now() - new Date(json.submission.startedAt).getTime()) / 1000,
      );
      const remaining = Math.max(60, test.durationMinutes * 60 - Math.max(0, elapsedSec));
      setSecondsLeft(remaining);
      setActiveTestId(test.id);
      setInspectTestId(null);
      playSoftClickTone(soundEnabled, 600);
      toast('info', 'Assessment live — answers auto-save every 8 seconds.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to start test.');
    }
  };

  const insertSymbolIntoAnswer = (sym: string) => {
    if (!currentQuestion) return;
    const el = textareaRef.current;
    const prev = answers[currentQuestion.id] || '';
    if (el) {
      const start = el.selectionStart ?? prev.length;
      const end = el.selectionEnd ?? prev.length;
      const updated = `${prev.slice(0, start)}${sym}${prev.slice(end)}`;
      setAnswers((map) => ({ ...map, [currentQuestion.id]: updated }));
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + sym.length, start + sym.length);
      });
    } else {
      setAnswers((map) => ({ ...map, [currentQuestion.id]: `${prev}${sym}` }));
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const filteredTests = useMemo(() => {
    return tests.filter((t) => {
      if (filterTab === 'ALL') return true;
      if (filterTab === 'GRADED') return Boolean(t.resultsReleased && t.submission?.status === 'RELEASED');
      return t.testFormat === filterTab;
    });
  }, [tests, filterTab]);

  return (
    <WorkspaceShell
      sectionTitle="Interactive Online Testing Studio"
      breadcrumb="Cornerstone School / Student / Online Assessments"
    >
      {loading ? (
        <AdminLoadingSkeleton rows={6} />
      ) : activeTest && currentQuestion ? (
        /* ============================================================================
           REDESIGNED QUIZIZZ-STYLE INTERACTIVE ASSESSMENT STAGE
           ============================================================================ */
        <div className="space-y-5 max-w-6xl mx-auto">
          {/* Focused Sticky Header Bar */}
          <div className="sticky top-16 z-20 bg-[#002157] text-white rounded-lg p-4 border-b-4 border-[#F4B41A] shadow-lg space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-[#F4B41A] font-medium">
                  {activeTest.subjectCode} · {getFormatMeta(activeTest).label} ·{' '}
                  <span className="font-mono tabular-nums">{activeTest.totalMarks} marks</span>
                </p>
                <h2 className="font-serif text-lg font-medium truncate">{activeTest.title}</h2>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <span className="hidden sm:inline-block text-xs text-slate-300 font-mono tabular-nums">
                  {savingDraft ? 'Saving...' : `${answeredCount}/${activeTest.questions.length} answered`}
                </span>
                <button
                  type="button"
                  onClick={() => setSoundEnabled((v) => !v)}
                  title={soundEnabled ? 'Mute sound cues' : 'Enable sound cues'}
                  className="p-2 rounded bg-[#0B2D6B] text-slate-200 hover:text-white border border-white/15 cursor-pointer"
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded font-mono text-sm font-bold tabular-nums ${
                    secondsLeft < 120
                      ? 'bg-[#C8102E] text-white'
                      : 'bg-[#0B2D6B] text-[#F4B41A] border border-white/15'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span>{formatTimer(secondsLeft)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-[#F4B41A] text-[#002157] hover:bg-[#e5a610] cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Review & Submit</span>
                </button>
              </div>
            </div>

            {/* Smooth Progress Bar */}
            <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#F4B41A] transition-all duration-300"
                style={{
                  width: `${Math.round((answeredCount / Math.max(1, activeTest.questions.length)) * 100)}%`,
                }}
              />
            </div>
          </div>

          {/* Primary Interactive Question Stage */}
          <div className="bg-white border border-[#DCE3EC] rounded-lg overflow-hidden shadow-sm">
            {/* Question Header Strip */}
            <div className="px-6 py-4 bg-[#F8FAFC] border-b border-[#DCE3EC] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs text-[#475569]">
                <span className="font-mono font-bold text-sm text-[#002157] tabular-nums">
                  Question {currentIndex + 1} of {activeTest.questions.length}
                </span>
                {currentQuestion.subjectTag && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#002157]">{currentQuestion.subjectTag}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#8A6710] font-semibold">
                  {currentQuestion.maxMarks} {currentQuestion.maxMarks === 1 ? 'mark' : 'marks'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {currentQuestion.hint && (
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedHints((prev) => ({
                        ...prev,
                        [currentQuestion.id]: !prev[currentQuestion.id],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border border-[#DCE3EC] bg-white text-[#002157] hover:bg-[#FEFCE8] cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-[#D97706]" />
                    <span>{revealedHints[currentQuestion.id] ? 'Hide Hint' : 'Study Hint'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setFlaggedIds((prev) => ({
                      ...prev,
                      [currentQuestion.id]: !prev[currentQuestion.id],
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border cursor-pointer ${
                    flaggedIds[currentQuestion.id]
                      ? 'bg-[#FEFCE8] border-[#F4B41A] text-[#8A6710]'
                      : 'bg-white border-[#DCE3EC] text-[#475569] hover:text-[#002157]'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{flaggedIds[currentQuestion.id] ? 'Flagged' : 'Flag for Review'}</span>
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Optional Study Hint Banner */}
              {currentQuestion.hint && revealedHints[currentQuestion.id] && (
                <div className="bg-[#FEFCE8] border border-[#FDE68A] rounded-md px-4 py-3 text-xs text-[#78350F] flex items-start gap-2.5">
                  <Lightbulb className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Study Hint: </span>
                    {currentQuestion.hint}
                  </div>
                </div>
              )}

              {/* MODE A: IMAGE-LABELING SHORT QUESTION (2-Zone Interactive Pin Sandbox) */}
              {currentQuestion.questionType === 'IMAGE_LABEL' && currentQuestion.labelPoints ? (
                <div className="space-y-4">
                  <h3 className="font-serif text-xl font-medium text-[#002157] leading-snug">
                    {currentQuestion.prompt}
                  </h3>
                  <div className="grid lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-7">
                      {(() => {
                        const labelMap = parseLabelAnswerMap(answers[currentQuestion.id] || '');
                        const answeredMarkers: Record<string, boolean> = {};
                        currentQuestion.labelPoints!.forEach((pt) => {
                          answeredMarkers[pt.marker] = Boolean((labelMap[pt.marker] || '').trim());
                        });
                        return (
                          <QuestionVisualStage
                            imageUrl={currentQuestion.imageUrl}
                            caption={currentQuestion.imageCaption}
                            labelPoints={currentQuestion.labelPoints}
                            activeMarker={activePinMarker}
                            answeredMarkers={answeredMarkers}
                            onSelectMarker={(marker) => {
                              setActivePinMarker(marker);
                              playSoftClickTone(soundEnabled, 620);
                            }}
                          />
                        );
                      })()}
                    </div>

                    <div className="lg:col-span-5 space-y-3">
                      <p className="text-xs text-[#475569]">
                        Click a pin on the diagram or fill each numbered label below:
                      </p>
                      {currentQuestion.labelPoints.map((pt) => {
                        const labelMap = parseLabelAnswerMap(answers[currentQuestion.id] || '');
                        const val = labelMap[pt.marker] || '';
                        const isFocused = activePinMarker === pt.marker;
                        return (
                          <div
                            key={pt.id}
                            onClick={() => setActivePinMarker(pt.marker)}
                            className={`p-3.5 rounded-lg border transition-colors ${
                              isFocused
                                ? 'border-[#002157] bg-[#F0F4FA]'
                                : val.trim()
                                  ? 'border-[#15803D]/40 bg-[#F0FDF4]'
                                  : 'border-[#DCE3EC] bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <label
                                htmlFor={`pin_${currentQuestion.id}_${pt.marker}`}
                                className="flex items-center gap-2 text-xs font-semibold text-[#002157]"
                              >
                                <span className="w-6 h-6 rounded-full bg-[#002157] text-[#F4B41A] font-mono text-xs font-bold inline-flex items-center justify-center">
                                  {pt.marker}
                                </span>
                                <span>Identify Structure {pt.marker}</span>
                              </label>
                              {val.trim() && (
                                <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                              )}
                            </div>
                            <input
                              id={`pin_${currentQuestion.id}_${pt.marker}`}
                              type="text"
                              value={val}
                              onFocus={() => setActivePinMarker(pt.marker)}
                              onChange={(e) => {
                                const updatedMap = { ...labelMap, [pt.marker]: e.target.value };
                                setAnswers((prev) => ({
                                  ...prev,
                                  [currentQuestion.id]: serializeLabelAnswerMap(
                                    currentQuestion.labelPoints!,
                                    updatedMap,
                                  ),
                                }));
                              }}
                              placeholder={`Type label for Pin ${pt.marker}...`}
                              className="w-full px-3 py-2 text-sm bg-white border border-[#DCE3EC] rounded focus:outline-none focus:border-[#002157]"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : currentQuestion.questionType === 'MCQ' ||
                currentQuestion.questionType === 'TRUE_FALSE' ? (
                /* MODE B: QUIZIZZ-STYLE VISUAL MCQ STAGE */
                <div className="space-y-5">
                  <div
                    className={
                      currentQuestion.imageUrl
                        ? 'grid lg:grid-cols-12 gap-6 items-center'
                        : 'space-y-4'
                    }
                  >
                    {currentQuestion.imageUrl && (
                      <div className="lg:col-span-6">
                        <QuestionVisualStage
                          imageUrl={currentQuestion.imageUrl}
                          caption={currentQuestion.imageCaption}
                        />
                      </div>
                    )}
                    <div className={currentQuestion.imageUrl ? 'lg:col-span-6 space-y-4' : 'space-y-4'}>
                      <h3 className="font-serif text-xl lg:text-2xl font-medium text-[#002157] leading-snug">
                        {currentQuestion.prompt}
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        Select one answer below or press keys <span className="font-mono font-semibold">1–4</span> on your keyboard.
                      </p>

                      <div className="grid sm:grid-cols-2 gap-3 pt-1">
                        {(currentQuestion.questionType === 'TRUE_FALSE'
                          ? ['True', 'False']
                          : currentQuestion.options
                        ).map((opt, optIdx) => {
                          const style = QUIZ_TILE_STYLES[optIdx % QUIZ_TILE_STYLES.length];
                          const checked = answers[currentQuestion.id] === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                playSoftClickTone(soundEnabled, 520 + optIdx * 55);
                                setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }));
                              }}
                              className={`group text-left p-4 rounded-lg border-2 transition-all duration-150 flex items-center gap-3 cursor-pointer ${
                                checked ? style.selected : style.idle
                              }`}
                            >
                              <span
                                className={`w-8 h-8 rounded-md font-mono text-xs font-bold shrink-0 inline-flex items-center justify-center ${
                                  checked ? style.badgeSelected : style.badgeIdle
                                }`}
                              >
                                {checked ? <Check className="w-4 h-4" /> : style.letter}
                              </span>
                              <span className="text-sm font-semibold leading-snug flex-1">
                                {opt}
                              </span>
                              <span className="font-mono text-[11px] opacity-60 hidden sm:inline">
                                {optIdx + 1}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* MODE C: LONG ANALYTICAL & SHORT ANSWER STUDIO (Math, Science, Social Studies & Extra) */
                <div
                  className={
                    currentQuestion.imageUrl
                      ? 'grid lg:grid-cols-12 gap-6 items-start'
                      : 'space-y-4'
                  }
                >
                  {currentQuestion.imageUrl && (
                    <div className="lg:col-span-5 space-y-3">
                      <QuestionVisualStage
                        imageUrl={currentQuestion.imageUrl}
                        caption={currentQuestion.imageCaption}
                      />
                    </div>
                  )}

                  <div className={currentQuestion.imageUrl ? 'lg:col-span-7 space-y-4' : 'space-y-4'}>
                    <h3 className="font-serif text-lg lg:text-xl font-medium text-[#002157] leading-relaxed">
                      {currentQuestion.prompt}
                    </h3>

                    {currentQuestion.questionType === 'FILL_BLANK' ? (
                      <input
                        type="text"
                        value={answers[currentQuestion.id] || ''}
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
                        }
                        placeholder="Type your exact answer..."
                        className="w-full max-w-md px-3.5 py-2.5 text-sm border border-[#DCE3EC] rounded-md focus:outline-none focus:border-[#002157]"
                      />
                    ) : (
                      <div className="space-y-2.5">
                        {/* Math & Science Symbol Toolbar */}
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC] border border-[#DCE3EC] rounded-md px-3 py-2">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[11px] font-medium text-[#64748B] mr-1">
                              Symbols:
                            </span>
                            {MATH_SYMBOLS.map((sym) => (
                              <button
                                key={sym}
                                type="button"
                                onClick={() => insertSymbolIntoAnswer(sym)}
                                className="w-7 h-7 rounded bg-white border border-[#DCE3EC] hover:border-[#002157] hover:bg-[#EEF2F7] font-mono text-xs font-semibold text-[#002157] cursor-pointer"
                              >
                                {sym}
                              </button>
                            ))}
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-[#64748B]">
                            {(answers[currentQuestion.id] || '')
                              .trim()
                              .split(/\s+/)
                              .filter(Boolean).length}{' '}
                            words
                          </span>
                        </div>

                        <textarea
                          ref={textareaRef}
                          rows={currentQuestion.questionType === 'LONG_ESSAY' ? 9 : 4}
                          value={answers[currentQuestion.id] || ''}
                          onChange={(e) =>
                            setAnswers((prev) => ({
                              ...prev,
                              [currentQuestion.id]: e.target.value,
                            }))
                          }
                          placeholder="Structure your derivation or analytical response clearly (e.g., (a) ..., (b) ..., (c) ...)..."
                          className="w-full px-4 py-3 text-sm leading-relaxed border border-[#DCE3EC] rounded-md focus:outline-none focus:border-[#002157]"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Navigation & Question Map Dock */}
            <div className="px-6 py-4 bg-[#F8FAFC] border-t border-[#DCE3EC] flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => {
                  setCurrentIndex((i) => Math.max(0, i - 1));
                  setActivePinMarker(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold border border-[#DCE3EC] bg-white text-[#002157] hover:bg-[#EEF2F7] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              {/* Numbered Question Jump Strip */}
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {activeTest.questions.map((q, idx) => {
                  const answered = isQuestionAnswered(q);
                  const flagged = Boolean(flaggedIds[q.id]);
                  const isCurrent = idx === currentIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentIndex(idx);
                        setActivePinMarker(q.labelPoints?.[0]?.marker || null);
                      }}
                      title={`Question ${idx + 1}${flagged ? ' (Flagged)' : answered ? ' (Answered)' : ''}`}
                      className={`w-8 h-8 rounded font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer relative ${
                        isCurrent
                          ? 'bg-[#002157] text-[#F4B41A] ring-2 ring-[#F4B41A]'
                          : flagged
                            ? 'bg-[#FEFCE8] text-[#8A6710] border border-[#F4B41A]'
                            : answered
                              ? 'bg-[#15803D] text-white'
                              : 'bg-white text-[#475569] border border-[#DCE3EC] hover:border-[#002157]'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {currentIndex < activeTest.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setCurrentIndex((i) => Math.min(activeTest.questions.length - 1, i + 1));
                    setActivePinMarker(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer"
                >
                  <span>Next Question</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-[#F4B41A] text-[#002157] hover:bg-[#e5a610] cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Finish & Submit</span>
                </button>
              )}
            </div>
          </div>

          {/* Pre-Submit Review Summary Modal */}
          <AdminModal
            open={reviewModalOpen}
            onClose={() => setReviewModalOpen(false)}
            title="Review Assessment Before Submitting"
            subtitle={activeTest.title}
            maxWidth="max-w-lg"
          >
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-md bg-[#F0FDF4] border border-[#15803D]/25">
                  <p className="text-xs text-[#166534]">Answered</p>
                  <p className="font-mono text-2xl font-bold text-[#15803D] tabular-nums">
                    {answeredCount}
                  </p>
                </div>
                <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#DC2626]/25">
                  <p className="text-xs text-[#991B1B]">Unanswered</p>
                  <p className="font-mono text-2xl font-bold text-[#991B1B] tabular-nums">
                    {activeTest.questions.length - answeredCount}
                  </p>
                </div>
                <div className="p-3 rounded-md bg-[#FEFCE8] border border-[#F4B41A]/40">
                  <p className="text-xs text-[#8A6710]">Flagged</p>
                  <p className="font-mono text-2xl font-bold text-[#8A6710] tabular-nums">
                    {flaggedCount}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activeTest.questions.map((q, idx) => {
                  const answered = isQuestionAnswered(q);
                  const flagged = Boolean(flaggedIds[q.id]);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentIndex(idx);
                        setReviewModalOpen(false);
                      }}
                      className={`px-2.5 py-1 rounded text-xs font-mono font-semibold cursor-pointer ${
                        flagged
                          ? 'bg-[#FEFCE8] text-[#8A6710] border border-[#F4B41A]'
                          : answered
                            ? 'bg-[#15803D] text-white'
                            : 'bg-[#FEF2F2] text-[#991B1B] border border-[#DC2626]/30'
                      }`}
                    >
                      Q{idx + 1}
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-[#475569] leading-relaxed">
                Click any question number above to revisit it, or confirm final submission below.
                Visual Quizizz & Diagram Labeling items grade immediately; analytical essays go to
                your subject teacher for rubric review.
              </p>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#EEF2F7]">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="px-4 py-2 rounded text-xs font-semibold border border-[#DCE3EC] text-[#002157] cursor-pointer"
                >
                  Continue Editing
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitActiveTest(activeTest.id, 'manual')}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-[#F4B41A]" />
                  <span>{submitting ? 'Submitting...' : 'Confirm & Submit Now'}</span>
                </button>
              </div>
            </div>
          </AdminModal>
        </div>
      ) : inspectedTest ? (
        /* ============================================================================
           GRADED RESULT & VISUAL FEEDBACK INSPECTOR
           ============================================================================ */
        <div className="space-y-5 max-w-5xl mx-auto">
          <div className="bg-[#002157] text-white rounded-lg p-6 border-b-4 border-[#F4B41A] flex flex-wrap items-center justify-between gap-4">
            <div>
              <button
                type="button"
                onClick={() => setInspectTestId(null)}
                className="text-xs font-semibold text-[#F4B41A] hover:underline mb-1.5 cursor-pointer"
              >
                ← Back to Assessments Hub
              </button>
              <h2 className="font-serif text-2xl font-medium">{inspectedTest.title}</h2>
              <p className="text-xs text-slate-300 mt-1">
                {inspectedTest.subjectCode} · Graded by {inspectedTest.teacherName}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-300">Final Released Score</p>
              <p className="font-mono text-2xl font-bold text-[#F4B41A] tabular-nums">
                {inspectedTest.submission?.totalScore} / {inspectedTest.totalMarks} (
                {inspectedTest.submission?.percentage}%)
              </p>
              <p className="text-xs text-slate-200 mt-0.5">
                Grade:{' '}
                <strong>
                  {percentageToGradeAndGpa(inspectedTest.submission?.percentage ?? 0).letterGrade}
                </strong>
              </p>
            </div>
          </div>

          {inspectedTest.submission?.teacherComment && (
            <div className="bg-[#F0FDF4] border border-[#15803D]/25 rounded-md p-4 text-xs text-[#14532D]">
              <p className="font-semibold">Teacher Overall Comment</p>
              <p className="mt-1">{inspectedTest.submission.teacherComment}</p>
            </div>
          )}

          <div className="space-y-4">
            {inspectedTest.questions.map((q) => {
              const ans = inspectedTest.submission?.answers.find((a) => a.questionId === q.id);
              const earned = ans?.teacherApprovedScore ?? 0;
              const fullCredit = earned >= q.maxMarks;
              return (
                <div key={q.id} className="bg-white border border-[#DCE3EC] rounded-lg p-5 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-[11px] text-[#64748B]">
                        Question {q.orderIndex} {q.subjectTag ? `· ${q.subjectTag}` : ''}
                      </p>
                      <p className="text-sm font-semibold text-[#002157]">{q.prompt}</p>
                    </div>
                    <span
                      className={`font-mono font-bold px-2.5 py-1 rounded shrink-0 tabular-nums ${
                        fullCredit
                          ? 'bg-[#F0FDF4] text-[#15803D] border border-[#15803D]/25'
                          : 'bg-[#EEF2F7] text-[#002157]'
                      }`}
                    >
                      {earned} / {q.maxMarks}
                    </span>
                  </div>

                  {q.imageUrl && (
                    <div className="max-w-md">
                      <QuestionVisualStage
                        imageUrl={q.imageUrl}
                        caption={q.imageCaption}
                        labelPoints={q.labelPoints}
                      />
                    </div>
                  )}

                  <div className="grid md:grid-cols-2 gap-3">
                    <div className="bg-[#F8FAFC] border border-[#DCE3EC] rounded p-3">
                      <p className="font-semibold text-[#475569]">Your Response</p>
                      <p className="text-[#0F172A] mt-1 whitespace-pre-wrap">
                        {ans?.studentAnswer || '(No response submitted)'}
                      </p>
                    </div>
                    {q.correctAnswer && (
                      <div className="bg-[#F0FDF4] border border-[#15803D]/25 rounded p-3">
                        <p className="font-semibold text-[#166534]">Model Key</p>
                        <p className="text-[#14532D] mt-1 whitespace-pre-wrap">{q.correctAnswer}</p>
                      </div>
                    )}
                  </div>

                  {q.explanation && (
                    <p className="text-[#475569] leading-relaxed">
                      <strong>Explanation:</strong> {q.explanation}
                    </p>
                  )}
                  {ans?.teacherFeedback && (
                    <p className="text-[#002157] font-medium">
                      <strong>Faculty Feedback:</strong> {ans.teacherFeedback}
                    </p>
                  )}
                  {ans?.aiFeedback && (
                    <p className="text-[#8A6710] flex items-start gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        <strong>AI Rubric Notes:</strong> {ans.aiFeedback}
                      </span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* ============================================================================
           ASSESSMENTS HUB (Filterable Quizizz Visual, Labeling Lab, Long Papers)
           ============================================================================ */
        <div className="space-y-6">
          {/* Interactive Category Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE3EC] pb-4">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EEF2F7] rounded-lg">
              {[
                { id: 'ALL', label: `All Assessments (${tests.length})` },
                { id: 'QUIZIZZ_VISUAL', label: 'Visual Quizizz (10Q)' },
                { id: 'IMAGE_LABELING', label: 'Diagram Labeling (10Q)' },
                { id: 'LONG_ANALYTICAL', label: 'Long Analytical (10Q)' },
                { id: 'GRADED', label: 'Graded & Released' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterTab(t.id as typeof filterTab)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    filterTab === t.id
                      ? 'bg-[#002157] text-white shadow-sm'
                      : 'text-[#475569] hover:text-[#002157]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#64748B]">
              Includes image-based quizzes, interactive pin labeling, and structured exam papers
            </p>
          </div>

          {filteredTests.length === 0 ? (
            <div className="bg-white border border-[#DCE3EC] rounded-lg p-10 text-center text-sm text-[#64748B]">
              No assessments match this filter yet.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-5">
              {filteredTests.map((test) => {
                const sub = test.submission;
                const meta = getFormatMeta(test);
                const canTake =
                  test.status === 'PUBLISHED' && (!sub || sub.status === 'IN_PROGRESS');
                const isReleased = Boolean(test.resultsReleased && sub?.status === 'RELEASED');
                const previewImg = test.questions.find((q) => q.imageUrl)?.imageUrl;

                return (
                  <article
                    key={test.id}
                    className="bg-white border border-[#DCE3EC] rounded-lg overflow-hidden flex flex-col justify-between hover:border-[#002157]/40 transition-colors"
                  >
                    <div>
                      {previewImg && (
                        <div className="h-44 overflow-hidden bg-[#F8FAFC] border-b border-[#EEF2F7] relative">
                          <QuestionVisualStage
                            imageUrl={previewImg}
                            className="h-full [&>div]:aspect-auto [&>div]:h-44 [&>div]:rounded-none [&>div]:border-0"
                          />
                        </div>
                      )}

                      <div className="p-5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                          <span className="font-medium text-[#002157]">
                            {test.subjectCode} · {meta.label}
                          </span>
                          <span className="font-mono tabular-nums">
                            {test.questionCount} Qs · {test.durationMinutes} min · {test.totalMarks} marks
                          </span>
                        </div>

                        <h3 className="font-serif text-lg font-semibold text-[#002157] leading-snug">
                          {test.title}
                        </h3>

                        <p className="text-xs text-[#475569] leading-relaxed">{test.topic}</p>

                        <div className="flex items-center gap-3 pt-1 text-xs text-[#64748B]">
                          <span className="inline-flex items-center gap-1">
                            {test.testFormat === 'QUIZIZZ_VISUAL' ? (
                              <ImageIcon className="w-3.5 h-3.5 text-[#0284C7]" />
                            ) : test.testFormat === 'IMAGE_LABELING' ? (
                              <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
                            ) : test.testFormat === 'LONG_ANALYTICAL' ? (
                              <BookOpen className="w-3.5 h-3.5 text-[#8A6710]" />
                            ) : (
                              <Layers className="w-3.5 h-3.5 text-[#002157]" />
                            )}
                            <span>Instructor: {test.teacherName}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="px-5 py-3.5 bg-[#F8FAFC] border-t border-[#EEF2F7] flex items-center justify-between gap-3">
                      <div className="text-xs font-medium">
                        {isReleased ? (
                          <span className="text-[#15803D] font-mono font-bold tabular-nums inline-flex items-center gap-1">
                            <Award className="w-3.5 h-3.5" />
                            Score: {sub?.totalScore}/{test.totalMarks} ({sub?.percentage}%)
                          </span>
                        ) : sub?.status === 'IN_PROGRESS' ? (
                          <span className="text-[#8A6710]">Saved attempt in progress</span>
                        ) : sub ? (
                          <span className="text-[#475569]">Submitted · Pending faculty review</span>
                        ) : (
                          <span className="text-[#475569] inline-flex items-center gap-1">
                            <HelpCircle className="w-3.5 h-3.5 text-[#64748B]" />
                            Ready to begin
                          </span>
                        )}
                      </div>

                      {canTake ? (
                        <button
                          type="button"
                          onClick={() => handleStartTest(test)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer whitespace-nowrap"
                        >
                          <Play className="w-3.5 h-3.5 text-[#F4B41A]" />
                          <span>{sub?.status === 'IN_PROGRESS' ? 'Resume Test' : meta.cta}</span>
                        </button>
                      ) : isReleased ? (
                        <button
                          type="button"
                          onClick={() => setInspectTestId(test.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-[#F4B41A] text-[#002157] hover:bg-[#e5a610] cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect Feedback</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Submitted</span>
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </WorkspaceShell>
  );
}
