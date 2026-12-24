import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Crosshair,
  Edit3,
  Eye,
  FileKey2,
  FileText,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLoadingSkeleton, AdminModal } from '../../components/admin/AdminPrimitives.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';
import { downloadTestAnswerKeyPdf, downloadTestQuestionPaperPdf } from '../../lib/phase3Pdfs.ts';
import {
  QUIZ_VISUAL_LIBRARY,
  QuestionVisualStage,
  type VisualLibraryItem,
} from '../../lib/quizVisualLibrary.tsx';
import type { TeacherAssignmentItem } from '../../shared/adminTypes.ts';
import type {
  AiUsageRecord,
  FullTestItem,
  ImageLabelPoint,
  QuestionType,
  TestDifficulty,
  TestFormat,
  TestQuestionItem,
  TestStatus,
} from '../../shared/phase3Types.ts';

interface TestListItem extends FullTestItem {
  submissionCount: number;
  pendingReviews: number;
}

const QUESTION_TYPES: Array<{ value: QuestionType; label: string }> = [
  { value: 'MCQ', label: 'Visual / Quizizz MCQ' },
  { value: 'IMAGE_LABEL', label: 'Image Labeling (Pins)' },
  { value: 'TRUE_FALSE', label: 'True / False' },
  { value: 'FILL_BLANK', label: 'Fill in the Blank' },
  { value: 'SHORT_ANSWER', label: 'Short Answer' },
  { value: 'LONG_ESSAY', label: 'Long Analytical / Essay' },
];

const FORMAT_OPTIONS: Array<{ value: TestFormat; label: string; desc: string }> = [
  {
    value: 'QUIZIZZ_VISUAL',
    label: 'Quizizz Visual',
    desc: 'Image-backed MCQs with color-coded answer tiles & study hints',
  },
  {
    value: 'IMAGE_LABELING',
    label: 'Diagram Labeling',
    desc: 'Interactive pin-drop diagrams (A, B, C) with auto-grading',
  },
  {
    value: 'LONG_ANALYTICAL',
    label: 'Long Analytical',
    desc: 'Multi-subject essays with math/science symbols & reference plates',
  },
  {
    value: 'STANDARD',
    label: 'Mixed Standard',
    desc: 'Combine objective, diagram, short, and long questions freely',
  },
];

const QUIZIZZ_TILE_STYLES = [
  { letter: 'A', bg: 'bg-[#1D4ED8] text-white border-[#1E40AF]' },
  { letter: 'B', bg: 'bg-[#0F766E] text-white border-[#115E59]' },
  { letter: 'C', bg: 'bg-[#B45309] text-white border-[#92400E]' },
  { letter: 'D', bg: 'bg-[#9F1239] text-white border-[#881337]' },
];

const SUBJECT_TAGS = [
  'Mathematics',
  'Science',
  'Physics',
  'Biology',
  'Chemistry',
  'Social Studies',
  'Geography',
  'Computer Science',
  'English',
];

function formatLabelSummary(points: ImageLabelPoint[] | undefined): string {
  if (!points || points.length === 0) return '';
  return points.map((p) => `${p.marker}: ${p.expectedLabel || '?'}`).join(' | ');
}

function getFormatName(fmt?: TestFormat): string {
  switch (fmt) {
    case 'QUIZIZZ_VISUAL':
      return 'Quizizz Visual';
    case 'IMAGE_LABELING':
      return 'Diagram Labeling';
    case 'LONG_ANALYTICAL':
      return 'Long Analytical';
    default:
      return 'Mixed Standard';
  }
}

export function TeacherTestsPage() {
  const { apiFetch } = useAuth();
  const { toast } = useToast();
  const [tests, setTests] = useState<TestListItem[]>([]);
  const [assignments, setAssignments] = useState<TeacherAssignmentItem[]>([]);
  const [aiUsage, setAiUsage] = useState<AiUsageRecord | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [formatFilter, setFormatFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Composer Modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerMode, setComposerMode] = useState<'EDIT' | 'PREVIEW'>('EDIT');
  const [previewIdx, setPreviewIdx] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [assignmentId, setAssignmentId] = useState('');
  const [termName, setTermName] = useState('Autumn Term 2026');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<TestDifficulty>('MEDIUM');
  const [testFormat, setTestFormat] = useState<TestFormat>('QUIZIZZ_VISUAL');
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [instructions, setInstructions] = useState(
    'Study each visual diagram carefully before answering. Show clear working and units where applicable.',
  );
  const [isAiAssisted, setIsAiAssisted] = useState(false);
  const [questions, setQuestions] = useState<TestQuestionItem[]>([]);
  const [saving, setSaving] = useState(false);

  // Visual Library Picker modal state
  const [pickerTargetIdx, setPickerTargetIdx] = useState<number | null>(null);
  const [pickerCategory, setPickerCategory] = useState<string>('ALL');
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const imageUploadRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<number | null>(null);

  // Quick Standalone Preview modal for saved tests
  const [inspectTest, setInspectTest] = useState<TestListItem | null>(null);
  const [inspectIdx, setInspectIdx] = useState(0);

  // AI Generation Panel inside Composer
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiCount, setAiCount] = useState(5);
  const [aiSelectedTypes, setAiSelectedTypes] = useState<QuestionType[]>([
    'MCQ',
    'SHORT_ANSWER',
    'LONG_ESSAY',
  ]);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [regenIdx, setRegenIdx] = useState<number | null>(null);

  const loadTests = useCallback(async () => {
    try {
      const res = await apiFetch('/api/teacher/tests');
      if (!res.ok) throw new Error('Failed to load tests.');
      const json = (await res.json()) as {
        tests: TestListItem[];
        assignments: TeacherAssignmentItem[];
        aiUsage: AiUsageRecord;
      };
      setTests(json.tests);
      setAssignments(json.assignments);
      setAiUsage(json.aiUsage);
      if (json.assignments[0] && !assignmentId) {
        setAssignmentId(json.assignments[0].id);
      }
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to fetch tests.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, toast, assignmentId]);

  useEffect(() => {
    loadTests();
  }, [loadTests]);

  const filteredTests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tests.filter((t) => {
      if (formatFilter !== 'ALL' && (t.testFormat || 'STANDARD') !== formatFilter) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.subjectName.toLowerCase().includes(q) &&
        !t.sectionLabel.toLowerCase().includes(q) &&
        !t.topic.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tests, formatFilter, searchQuery]);

  const makeTemplateQuestion = (kind: 'QUIZIZZ' | 'LABELING' | 'LONG', idx: number): TestQuestionItem => {
    const id = `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (kind === 'QUIZIZZ') {
      return {
        id,
        orderIndex: idx + 1,
        questionType: 'MCQ',
        subjectTag: 'Science',
        imageUrl: 'visual://plant_cell',
        imageCaption: 'Figure: Plant Cell Cross-Section',
        prompt: 'Inspect the highlighted organelle in the plant cell diagram. Which structure carries out photosynthesis?',
        options: ['Chloroplast', 'Mitochondrion', 'Central Vacuole', 'Cell Wall'],
        correctAnswer: 'Chloroplast',
        hint: 'Look for the green disc-shaped structures containing chlorophyll.',
        explanation: 'Chloroplasts contain chlorophyll pigments that absorb light energy to synthesize glucose.',
        gradingRubric: 'Exact MCQ match (2 marks).',
        maxMarks: 2,
      };
    }
    if (kind === 'LABELING') {
      const pts: ImageLabelPoint[] = [
        { id: `${id}_a`, marker: 'A', x: 50, y: 26, expectedLabel: 'Nucleus' },
        { id: `${id}_b`, marker: 'B', x: 30, y: 58, expectedLabel: 'Chloroplast' },
        { id: `${id}_c`, marker: 'C', x: 70, y: 55, expectedLabel: 'Vacuole' },
      ];
      return {
        id,
        orderIndex: idx + 1,
        questionType: 'IMAGE_LABEL',
        subjectTag: 'Biology',
        imageUrl: 'visual://plant_cell',
        imageCaption: 'Click each marker pin (A, B, C) and type the biological structure name.',
        prompt: 'Identify the three labeled structures marked A, B, and C on the plant cell plate.',
        labelPoints: pts,
        correctAnswer: formatLabelSummary(pts),
        hint: 'Focus on the control center, green energy producers, and large fluid sac.',
        explanation: 'A is the Nucleus, B is a Chloroplast, and C is the Central Vacuole.',
        gradingRubric: '1 mark per accurately labeled pin (3 marks total).',
        maxMarks: 3,
      };
    }
    return {
      id,
      orderIndex: idx + 1,
      questionType: 'LONG_ESSAY',
      subjectTag: 'Mathematics',
      imageUrl: 'svg://quadratic_graph',
      imageCaption: 'Reference Exhibit: Parabola y = x² − 4x + 3',
      prompt:
        'Using the quadratic curve shown above, determine the vertex by completing the square, verify both x-intercepts algebraically, and explain what the discriminant reveals about the roots.',
      options: [],
      correctAnswer:
        'Completing the square gives y = (x - 2)² - 1, so the vertex is (2, -1). Factoring (x - 1)(x - 3) = 0 yields roots x = 1 and x = 3. The discriminant Δ = (-4)² - 4(1)(3) = 4 > 0 confirms two distinct real roots.',
      hint: 'Start by factoring or applying x = -b / 2a to locate the axis of symmetry.',
      gradingRubric:
        '2 marks for vertex derivation, 2 marks for root verification, 2 marks for discriminant interpretation.',
      maxMarks: 6,
    };
  };

  const openNewComposer = (preset: 'QUIZIZZ_VISUAL' | 'IMAGE_LABELING' | 'LONG_ANALYTICAL' | 'AI') => {
    setEditingId(null);
    setComposerMode('EDIT');
    setPreviewIdx(0);
    setTitle('');
    setTopic('');
    setDifficulty('MEDIUM');
    if (preset === 'AI') {
      setTestFormat('STANDARD');
      setDurationMinutes(30);
      setIsAiAssisted(true);
      setAiPanelOpen(true);
      setQuestions([]);
    } else {
      setTestFormat(preset);
      setIsAiAssisted(false);
      setAiPanelOpen(false);
      if (preset === 'QUIZIZZ_VISUAL') {
        setDurationMinutes(20);
        setInstructions('Study each visual plate carefully and select the best option (A–D). Keyboard keys 1–4 supported.');
        setQuestions([makeTemplateQuestion('QUIZIZZ', 0)]);
      } else if (preset === 'IMAGE_LABELING') {
        setDurationMinutes(20);
        setInstructions('Click pins A, B, and C on each diagram and type the exact scientific or technical label.');
        setQuestions([makeTemplateQuestion('LABELING', 0)]);
      } else {
        setDurationMinutes(45);
        setInstructions('Use the reference exhibit and Math/Science symbol palette to construct complete step-by-step responses.');
        setQuestions([makeTemplateQuestion('LONG', 0)]);
      }
    }
    if (assignments[0]) setAssignmentId(assignments[0].id);
    setComposerOpen(true);
  };

  const openEditComposer = (test: TestListItem) => {
    setEditingId(test.id);
    setComposerMode('EDIT');
    setPreviewIdx(0);
    setTitle(test.title);
    const match = assignments.find(
      (a) => a.subjectId === test.subjectId && a.sectionId === test.sectionId,
    );
    setAssignmentId(match?.id || assignments[0]?.id || '');
    setTermName(test.termName);
    setTopic(test.topic);
    setDifficulty(test.difficulty);
    setTestFormat(test.testFormat || 'STANDARD');
    setDurationMinutes(test.durationMinutes);
    setInstructions(test.instructions);
    setIsAiAssisted(test.isAiAssisted);
    setAiPanelOpen(false);
    setQuestions(
      test.questions.map((q) => ({
        ...q,
        options: q.options ? [...q.options] : [],
        labelPoints: q.labelPoints ? q.labelPoints.map((pt) => ({ ...pt })) : undefined,
      })),
    );
    setComposerOpen(true);
  };

  const selectedAssignment =
    assignments.find((a) => a.id === assignmentId) || assignments[0];

  const handleAiGenerate = async () => {
    if (!selectedAssignment) {
      toast('error', 'Select an assigned class & subject first.');
      return;
    }
    if (!topic.trim()) {
      toast('error', 'Enter a topic or syllabus chapter for Gemini AI.');
      return;
    }
    if (aiSelectedTypes.length === 0) {
      toast('error', 'Select at least one question type.');
      return;
    }
    setAiGenerating(true);
    try {
      const res = await apiFetch('/api/ai/generate-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectName: selectedAssignment.subjectLabel,
          gradeName: selectedAssignment.sectionLabel,
          topic: topic.trim(),
          difficulty,
          questionCount: aiCount,
          questionTypes: aiSelectedTypes,
        }),
      });
      const json = (await res.json()) as {
        generated?: {
          title: string;
          instructions: string;
          suggestedDurationMinutes: number;
          questions: Array<Omit<TestQuestionItem, 'id' | 'orderIndex'>>;
        };
        usage?: AiUsageRecord;
        error?: string;
      };
      if (!res.ok || !json.generated) {
        throw new Error(json.error || 'Gemini test generation failed.');
      }
      setTitle(json.generated.title);
      setInstructions(json.generated.instructions);
      setDurationMinutes(json.generated.suggestedDurationMinutes);
      setIsAiAssisted(true);
      setQuestions(
        json.generated.questions.map((q, idx) => ({
          ...q,
          id: `ai_${Date.now()}_${idx}`,
          orderIndex: idx + 1,
        })),
      );
      if (json.usage) setAiUsage(json.usage);
      toast(
        'success',
        `Generated ${json.generated.questions.length} questions with Answer Keys & Rubrics. Attach diagrams or edit freely.`,
      );
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'AI generation error.');
    } finally {
      setAiGenerating(false);
    }
  };

  const handleRegenerateQuestion = async (idx: number) => {
    if (!selectedAssignment) return;
    const target = questions[idx];
    if (!target) return;
    setRegenIdx(idx);
    try {
      const res = await apiFetch('/api/ai/regenerate-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectName: selectedAssignment.subjectLabel,
          gradeName: selectedAssignment.sectionLabel,
          topic: topic.trim() || title || 'Course Syllabus',
          difficulty,
          questionType: target.questionType === 'IMAGE_LABEL' ? 'SHORT_ANSWER' : target.questionType,
          maxMarks: target.maxMarks,
          previousPrompt: target.prompt,
        }),
      });
      const json = (await res.json()) as {
        question?: Omit<TestQuestionItem, 'id' | 'orderIndex'>;
        usage?: AiUsageRecord;
        error?: string;
      };
      if (!res.ok || !json.question) throw new Error(json.error || 'Regeneration failed.');
      setQuestions((prev) =>
        prev.map((q, i) =>
          i === idx
            ? {
                ...json.question!,
                id: q.id,
                orderIndex: idx + 1,
                imageUrl: q.imageUrl,
                imageCaption: q.imageCaption,
                subjectTag: q.subjectTag,
              }
            : q,
        ),
      );
      if (json.usage) setAiUsage(json.usage);
      toast('success', `Replaced Q${idx + 1} with a fresh Gemini question.`);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to regenerate question.');
    } finally {
      setRegenIdx(null);
    }
  };

  const updateQuestion = (idx: number, patch: Partial<TestQuestionItem>) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== idx) return q;
        const next = { ...q, ...patch };
        if (patch.questionType === 'TRUE_FALSE') {
          next.options = ['True', 'False'];
          next.labelPoints = undefined;
          if (next.correctAnswer !== 'True' && next.correctAnswer !== 'False') {
            next.correctAnswer = 'True';
          }
        } else if (patch.questionType === 'MCQ') {
          next.labelPoints = undefined;
          if (!next.options || next.options.length < 2) {
            next.options = ['Option A', 'Option B', 'Option C', 'Option D'];
          }
        } else if (patch.questionType === 'IMAGE_LABEL') {
          next.options = [];
          if (!next.imageUrl) {
            next.imageUrl = 'visual://plant_cell';
            next.imageCaption = 'Click on the diagram to place labeling pins A, B, C.';
          }
          if (!next.labelPoints || next.labelPoints.length === 0) {
            next.labelPoints = [
              { id: `${q.id}_p1`, marker: 'A', x: 35, y: 40, expectedLabel: 'Part A' },
              { id: `${q.id}_p2`, marker: 'B', x: 65, y: 55, expectedLabel: 'Part B' },
            ];
          }
          next.correctAnswer = formatLabelSummary(next.labelPoints);
        } else if (patch.questionType) {
          next.options = [];
          next.labelPoints = undefined;
        }
        return next;
      }),
    );
  };

  const handlePlacePin = (qIdx: number, xPercent: number, yPercent: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const existing = q.labelPoints || [];
        if (existing.length >= 8) {
          toast('info', 'Maximum 8 pins per diagram.');
          return q;
        }
        const usedLetters = new Set(existing.map((p) => p.marker));
        let nextLetter = String.fromCharCode(65 + existing.length);
        for (let c = 65; c <= 74; c++) {
          const ch = String.fromCharCode(c);
          if (!usedLetters.has(ch)) {
            nextLetter = ch;
            break;
          }
        }
        const nextPoints: ImageLabelPoint[] = [
          ...existing,
          {
            id: `${q.id}_pin_${Date.now()}`,
            marker: nextLetter,
            x: xPercent,
            y: yPercent,
            expectedLabel: `Structure ${nextLetter}`,
          },
        ];
        return {
          ...q,
          labelPoints: nextPoints,
          correctAnswer: formatLabelSummary(nextPoints),
          maxMarks: Math.max(q.maxMarks, nextPoints.length),
        };
      }),
    );
  };

  const updatePinLabel = (qIdx: number, pinId: string, expectedLabel: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextPoints = (q.labelPoints || []).map((pt) =>
          pt.id === pinId ? { ...pt, expectedLabel } : pt,
        );
        return {
          ...q,
          labelPoints: nextPoints,
          correctAnswer: formatLabelSummary(nextPoints),
        };
      }),
    );
  };

  const removePin = (qIdx: number, pinId: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextPoints = (q.labelPoints || [])
          .filter((pt) => pt.id !== pinId)
          .map((pt, idx) => ({ ...pt, marker: String.fromCharCode(65 + idx) }));
        return {
          ...q,
          labelPoints: nextPoints,
          correctAnswer: formatLabelSummary(nextPoints) || q.correctAnswer,
        };
      }),
    );
  };

  const triggerCustomImageUpload = (qIdx: number) => {
    uploadTargetRef.current = qIdx;
    imageUploadRef.current?.click();
  };

  const handleImageFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetIdx = uploadTargetRef.current;
    e.target.value = '';
    if (!file || targetIdx === null) return;
    setUploadingIdx(targetIdx);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiFetch('/api/teacher/tests/upload-image', {
        method: 'POST',
        body: fd,
      });
      const json = (await res.json()) as { imageUrl?: string; fileName?: string; error?: string };
      if (!res.ok || !json.imageUrl) throw new Error(json.error || 'Image upload failed.');
      updateQuestion(targetIdx, {
        imageUrl: json.imageUrl,
        imageCaption: file.name.replace(/\.[^.]+$/, ''),
      });
      toast('success', `Uploaded "${file.name}" to Q${targetIdx + 1}.`);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploadingIdx(null);
      uploadTargetRef.current = null;
    }
  };

  const moveQuestion = (idx: number, dir: -1 | 1) => {
    setQuestions((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy.map((q, i) => ({ ...q, orderIndex: i + 1 }));
    });
  };

  const duplicateQuestion = (idx: number) => {
    setQuestions((prev) => {
      const src = prev[idx];
      if (!src) return prev;
      const clone: TestQuestionItem = {
        ...src,
        id: `q_copy_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        options: src.options ? [...src.options] : [],
        labelPoints: src.labelPoints
          ? src.labelPoints.map((pt, pIdx) => ({ ...pt, id: `pin_c_${Date.now()}_${pIdx}` }))
          : undefined,
      };
      const copy = [...prev];
      copy.splice(idx + 1, 0, clone);
      return copy.map((q, i) => ({ ...q, orderIndex: i + 1 }));
    });
    toast('info', `Duplicated Q${idx + 1}.`);
  };

  const handleSaveTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment) return;
    if (questions.length === 0) {
      toast('error', 'Add at least one question or generate a draft with Gemini AI.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title,
        subjectId: selectedAssignment.subjectId,
        sectionId: selectedAssignment.sectionId,
        termName,
        topic: topic || title,
        difficulty,
        testFormat,
        instructions,
        durationMinutes: Number(durationMinutes),
        isAiAssisted,
        questions: questions.map((q, idx) => ({
          ...q,
          orderIndex: idx + 1,
          maxMarks: Number(q.maxMarks),
          options: q.questionType === 'MCQ' || q.questionType === 'TRUE_FALSE' ? q.options : undefined,
          labelPoints: q.questionType === 'IMAGE_LABEL' ? q.labelPoints : undefined,
          correctAnswer:
            q.questionType === 'IMAGE_LABEL' && q.labelPoints?.length
              ? formatLabelSummary(q.labelPoints)
              : q.correctAnswer,
        })),
      };
      const url = editingId ? `/api/teacher/tests/${editingId}` : '/api/teacher/tests';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Could not save test.');
      toast('success', editingId ? 'Assessment updated.' : 'Assessment saved as Draft.');
      setComposerOpen(false);
      await loadTests();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (testId: string, status: TestStatus) => {
    try {
      const res = await apiFetch(`/api/teacher/tests/${testId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Failed to update status.');
      toast('success', `Assessment status changed to ${status}.`);
      await loadTests();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleDeleteTest = async (test: TestListItem) => {
    try {
      const res = await apiFetch(`/api/teacher/tests/${test.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      toast('info', `Deleted "${test.title}".`);
      await loadTests();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const toggleAiType = (type: QuestionType) => {
    setAiSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type],
    );
  };

  const usedCount = aiUsage ? aiUsage.generateCount + aiUsage.gradeCount : 0;
  const totalComposedMarks = questions.reduce((s, q) => s + Number(q.maxMarks || 0), 0);

  const filteredLibrary: VisualLibraryItem[] = useMemo(() => {
    if (pickerCategory === 'ALL') return QUIZ_VISUAL_LIBRARY;
    return QUIZ_VISUAL_LIBRARY.filter((item) => item.category === pickerCategory);
  }, [pickerCategory]);

  const renderStudentPreviewCard = (q: TestQuestionItem | undefined, index: number, total: number) => {
    if (!q) {
      return (
        <div className="p-8 text-center text-sm text-[#64748B] border border-dashed border-[#CBD5E1] rounded-lg">
          No questions in this assessment yet.
        </div>
      );
    }
    return (
      <div className="bg-white border border-[#DCE3EC] rounded-lg overflow-hidden">
        <div className="bg-[#002157] text-white px-5 py-3 flex items-center justify-between text-xs">
          <span className="font-mono font-semibold tabular-nums">
            Student View · Question {index + 1} of {total}
          </span>
          <span className="text-[#F4B41A] font-semibold tabular-nums">
            {q.subjectTag ? `${q.subjectTag} · ` : ''}
            {q.questionType.replace('_', ' ')} · {q.maxMarks} Marks
          </span>
        </div>
        <div className="p-5 space-y-4">
          <p className="font-serif text-lg font-semibold text-[#002157] leading-snug">
            {q.prompt || '(Question prompt will appear here)'}
          </p>

          {q.imageUrl && (
            <div className="max-w-2xl mx-auto">
              <QuestionVisualStage
                imageUrl={q.imageUrl}
                caption={q.imageCaption}
                labelPoints={q.questionType === 'IMAGE_LABEL' ? q.labelPoints : undefined}
              />
            </div>
          )}

          {q.questionType === 'MCQ' && (
            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              {(q.options || []).map((opt, idx) => {
                const tile = QUIZIZZ_TILE_STYLES[idx % QUIZIZZ_TILE_STYLES.length];
                const isKey = opt === q.correctAnswer && opt.trim() !== '';
                return (
                  <div
                    key={idx}
                    className={`rounded-lg border-2 p-3.5 flex items-center justify-between gap-3 ${tile.bg}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded bg-white/20 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                        {tile.letter}
                      </span>
                      <span className="text-sm font-semibold truncate">{opt || `Option ${tile.letter}`}</span>
                    </div>
                    {isKey && (
                      <span className="text-[11px] font-mono bg-white/25 px-2 py-0.5 rounded shrink-0">
                        Key
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {q.questionType === 'IMAGE_LABEL' && (
            <div className="grid sm:grid-cols-3 gap-3">
              {(q.labelPoints || []).map((pt) => (
                <div key={pt.id} className="border border-[#DCE3EC] rounded-md p-3 bg-[#F8FAFC]">
                  <p className="text-xs font-mono font-bold text-[#002157] mb-1">Pin {pt.marker}</p>
                  <input
                    type="text"
                    readOnly
                    value=""
                    placeholder={`Expected: ${pt.expectedLabel}`}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DCE3EC] rounded text-[#475569]"
                  />
                </div>
              ))}
            </div>
          )}

          {(q.questionType === 'SHORT_ANSWER' || q.questionType === 'LONG_ESSAY' || q.questionType === 'FILL_BLANK') && (
            <div className="border border-[#DCE3EC] rounded-md p-3.5 bg-[#F8FAFC] text-xs text-[#475569]">
              <p className="font-semibold text-[#002157] mb-1">Student Response Area</p>
              <p>
                {q.questionType === 'LONG_ESSAY'
                  ? 'Includes 16-symbol Math & Science toolbar (π, √, ², Δ, →, °C) and live word counter.'
                  : 'Structured text entry box with automatic draft save.'}
              </p>
            </div>
          )}

          {q.hint && (
            <p className="text-xs text-[#64748B] bg-[#FEFCE8] border border-[#FDE68A] rounded px-3 py-2">
              <strong className="text-[#8A6710]">Study Hint:</strong> {q.hint}
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <WorkspaceShell
      sectionTitle="Visual & AI Assessment Studio"
      breadcrumb="Cornerstone School / Teacher / Assessments"
    >
      {/* Hidden Custom Image Input */}
      <input
        ref={imageUploadRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleImageFileSelected}
        className="hidden"
      />

      {loading ? (
        <AdminLoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Action Studio Header */}
          <div className="bg-white border border-[#DCE3EC] rounded-lg p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#002157]">
                  Interactive Assessment Composer
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Build Quizizz-style visual quizzes, clickable diagram-labeling exams, or multi-subject long analytical papers with built-in AI assistance.
                </p>
              </div>
              {aiUsage && (
                <div className="text-xs font-mono text-[#002157] bg-[#F8FAFC] border border-[#DCE3EC] px-3 py-1.5 rounded tabular-nums shrink-0">
                  Gemini Quota: <strong>{usedCount}</strong>/{aiUsage.dailyLimit} today
                </div>
              )}
            </div>

            {/* Quick-Launch Format Buttons */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <button
                type="button"
                onClick={() => openNewComposer('QUIZIZZ_VISUAL')}
                className="text-left p-3.5 rounded-lg border border-[#DCE3EC] hover:border-[#002157] hover:bg-[#F8FAFC] transition cursor-pointer"
              >
                <div className="flex items-center justify-between text-[#002157] mb-1">
                  <span className="text-xs font-semibold">Quizizz Visual Quiz</span>
                  <ImageIcon className="w-4 h-4 text-[#1D4ED8]" />
                </div>
                <p className="text-[11px] text-[#64748B]">
                  Image-based A/B/C/D tile quiz with instant auto-grading & hints.
                </p>
              </button>

              <button
                type="button"
                onClick={() => openNewComposer('IMAGE_LABELING')}
                className="text-left p-3.5 rounded-lg border border-[#DCE3EC] hover:border-[#002157] hover:bg-[#F8FAFC] transition cursor-pointer"
              >
                <div className="flex items-center justify-between text-[#002157] mb-1">
                  <span className="text-xs font-semibold">Diagram Pin Labeling</span>
                  <Crosshair className="w-4 h-4 text-[#0F766E]" />
                </div>
                <p className="text-[11px] text-[#64748B]">
                  Drop A/B/C pins directly on diagrams for interactive labeling.
                </p>
              </button>

              <button
                type="button"
                onClick={() => openNewComposer('LONG_ANALYTICAL')}
                className="text-left p-3.5 rounded-lg border border-[#DCE3EC] hover:border-[#002157] hover:bg-[#F8FAFC] transition cursor-pointer"
              >
                <div className="flex items-center justify-between text-[#002157] mb-1">
                  <span className="text-xs font-semibold">Long Analytical Exam</span>
                  <Layers className="w-4 h-4 text-[#B45309]" />
                </div>
                <p className="text-[11px] text-[#64748B]">
                  Math, Science, Social Studies & CS essays with reference exhibits.
                </p>
              </button>

              <button
                type="button"
                onClick={() => openNewComposer('AI')}
                className="text-left p-3.5 rounded-lg bg-[#002157] text-white hover:bg-[#0B2D6B] transition cursor-pointer"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-[#F4B41A]">Generate with Gemini AI</span>
                  <Sparkles className="w-4 h-4 text-[#F4B41A]" />
                </div>
                <p className="text-[11px] text-slate-200">
                  Draft full question papers, model answers & grading rubrics instantly.
                </p>
              </button>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[#DCE3EC] pb-1">
              {[
                { id: 'ALL', label: `All Assessments (${tests.length})` },
                { id: 'QUIZIZZ_VISUAL', label: 'Quizizz Visual' },
                { id: 'IMAGE_LABELING', label: 'Diagram Labeling' },
                { id: 'LONG_ANALYTICAL', label: 'Long Analytical' },
                { id: 'STANDARD', label: 'Standard' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFormatFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-t transition cursor-pointer ${
                    formatFilter === tab.id
                      ? 'text-[#002157] border-b-2 border-[#002157] bg-white'
                      : 'text-[#64748B] hover:text-[#002157]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, class, topic..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#DCE3EC] rounded-md"
              />
            </div>
          </div>

          {/* Tests List */}
          <div className="space-y-3">
            {filteredTests.length === 0 ? (
              <div className="bg-white border border-[#DCE3EC] rounded-lg p-8 text-center text-sm text-[#64748B]">
                No assessments match this filter. Launch any format above to create one.
              </div>
            ) : (
              filteredTests.map((test) => {
                const visualCount = test.questions.filter((q) => Boolean(q.imageUrl)).length;
                const pinCount = test.questions.filter((q) => q.questionType === 'IMAGE_LABEL').length;
                return (
                  <div
                    key={test.id}
                    className="bg-white border border-[#DCE3EC] rounded-lg p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-[11px] font-mono uppercase tracking-wider text-[#475569] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-bold text-[#002157]">{test.subjectCode}</span>
                        <span>·</span>
                        <span>{getFormatName(test.testFormat)}</span>
                        <span>·</span>
                        <span
                          className={
                            test.status === 'PUBLISHED'
                              ? 'text-emerald-700 font-semibold'
                              : test.status === 'LOCKED'
                                ? 'text-slate-600 font-semibold'
                                : 'text-amber-700 font-semibold'
                          }
                        >
                          {test.status}
                        </span>
                        {test.isAiAssisted && (
                          <>
                            <span>·</span>
                            <span className="text-[#8A6710]">Gemini Assisted</span>
                          </>
                        )}
                        {test.resultsReleased && (
                          <>
                            <span>·</span>
                            <span className="text-emerald-700 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Results Released
                            </span>
                          </>
                        )}
                      </p>

                      <h3 className="font-serif text-base font-semibold text-[#002157]">
                        {test.title}
                      </h3>

                      <p className="text-xs text-[#64748B] tabular-nums">
                        {test.sectionLabel} · {test.questions.length} Questions · {test.totalMarks} Marks ·{' '}
                        {test.durationMinutes} min
                        {visualCount > 0 ? ` · ${visualCount} Visual Plates` : ''}
                        {pinCount > 0 ? ` · ${pinCount} Pin-Label Plates` : ''} ·{' '}
                        {test.submissionCount} Submissions
                        {test.pendingReviews > 0 && (
                          <span className="text-[#B45309] font-semibold">
                            {' '}
                            ({test.pendingReviews} awaiting grading)
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setInspectTest(test);
                          setInspectIdx(0);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold border border-[#DCE3EC] text-[#002157] hover:bg-[#F8FAFC] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          downloadTestQuestionPaperPdf(test);
                          toast('success', 'Question Paper PDF downloaded.');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold border border-[#DCE3EC] text-[#002157] hover:bg-[#F8FAFC] cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Paper PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          downloadTestAnswerKeyPdf(test);
                          toast('success', 'Answer Key & Rubric PDF downloaded.');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold border border-[#DCE3EC] text-[#002157] hover:bg-[#F8FAFC] cursor-pointer"
                      >
                        <FileKey2 className="w-3.5 h-3.5" />
                        <span>Key PDF</span>
                      </button>

                      {test.status !== 'LOCKED' && (
                        <button
                          type="button"
                          onClick={() => openEditComposer(test)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold border border-[#DCE3EC] text-[#002157] hover:bg-[#F8FAFC] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      )}

                      {test.status === 'DRAFT' && (
                        <button
                          type="button"
                          onClick={() => changeStatus(test.id, 'PUBLISHED')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Publish</span>
                        </button>
                      )}

                      {test.status === 'PUBLISHED' && (
                        <button
                          type="button"
                          onClick={() => changeStatus(test.id, 'LOCKED')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Lock</span>
                        </button>
                      )}

                      <Link
                        to={`/teacher/tests/${test.id}/grading`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B]"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>Grade ({test.submissionCount})</span>
                      </Link>

                      {test.status === 'DRAFT' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTest(test)}
                          title="Delete draft"
                          className="p-1.5 rounded border border-rose-200 text-[#991B1B] hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Standalone Student Preview Modal */}
          <AdminModal
            open={Boolean(inspectTest)}
            onClose={() => setInspectTest(null)}
            title={inspectTest ? `Student Preview: ${inspectTest.title}` : 'Preview'}
            maxWidth="max-w-4xl"
          >
            {inspectTest && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                  <span>
                    {inspectTest.sectionLabel} · {getFormatName(inspectTest.testFormat)} ·{' '}
                    {inspectTest.durationMinutes} min · {inspectTest.totalMarks} Marks
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={inspectIdx === 0}
                      onClick={() => setInspectIdx((i) => Math.max(0, i - 1))}
                      className="px-2.5 py-1 rounded border border-[#DCE3EC] font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Previous
                    </button>
                    <span className="font-mono tabular-nums px-1">
                      {inspectIdx + 1}/{inspectTest.questions.length}
                    </span>
                    <button
                      type="button"
                      disabled={inspectIdx >= inspectTest.questions.length - 1}
                      onClick={() =>
                        setInspectIdx((i) => Math.min(inspectTest.questions.length - 1, i + 1))
                      }
                      className="px-2.5 py-1 rounded border border-[#DCE3EC] font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                </div>
                {renderStudentPreviewCard(
                  inspectTest.questions[inspectIdx],
                  inspectIdx,
                  inspectTest.questions.length,
                )}
              </div>
            )}
          </AdminModal>

          {/* Visual Diagram Library Picker Modal */}
          <AdminModal
            open={pickerTargetIdx !== null}
            onClose={() => setPickerTargetIdx(null)}
            title="Select Visual Diagram or Illustration Plate"
            maxWidth="max-w-4xl"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {['ALL', 'Science', 'Mathematics', 'Social Studies', 'Technology'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPickerCategory(cat)}
                      className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                        pickerCategory === cat
                          ? 'bg-[#002157] text-white'
                          : 'bg-[#F8FAFC] border border-[#DCE3EC] text-[#002157] hover:bg-[#EEF2F7]'
                      }`}
                    >
                      {cat === 'ALL' ? `All Diagrams (${QUIZ_VISUAL_LIBRARY.length})` : cat}
                    </button>
                  ))}
                </div>
                {pickerTargetIdx !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      const idx = pickerTargetIdx;
                      setPickerTargetIdx(null);
                      triggerCustomImageUpload(idx);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold border border-[#002157] text-[#002157] hover:bg-[#EEF2F7] cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" /> Upload Your Own Image
                  </button>
                )}
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[60vh] overflow-y-auto pr-1">
                {filteredLibrary.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      if (pickerTargetIdx !== null) {
                        updateQuestion(pickerTargetIdx, {
                          imageUrl: item.key,
                          imageCaption: item.title,
                        });
                        toast('success', `Attached "${item.title}" to Q${pickerTargetIdx + 1}.`);
                      }
                      setPickerTargetIdx(null);
                    }}
                    className="text-left border border-[#DCE3EC] rounded-lg overflow-hidden hover:border-[#002157] hover:shadow-sm transition bg-white cursor-pointer flex flex-col"
                  >
                    <div className="pointer-events-none">
                      <QuestionVisualStage imageUrl={item.key} />
                    </div>
                    <div className="p-2.5 space-y-0.5">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
                        {item.category} · {item.kind === 'photo' ? 'HD Plate' : 'Vector Diagram'}
                      </p>
                      <p className="text-xs font-semibold text-[#002157]">{item.title}</p>
                      <p className="text-[11px] text-[#64748B] line-clamp-2">{item.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </AdminModal>

          {/* Full Assessment Composer Modal */}
          <AdminModal
            open={composerOpen}
            onClose={() => setComposerOpen(false)}
            title={editingId ? 'Edit Assessment' : 'Visual & AI Assessment Composer'}
            maxWidth="max-w-5xl"
          >
            <form onSubmit={handleSaveTest} className="space-y-5">
              {/* Top Mode Switcher: Editor vs Live Student Preview + AI Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EEF2F7]">
                <div className="inline-flex rounded-md border border-[#DCE3EC] p-0.5 bg-[#F8FAFC]">
                  <button
                    type="button"
                    onClick={() => setComposerMode('EDIT')}
                    className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                      composerMode === 'EDIT'
                        ? 'bg-[#002157] text-white'
                        : 'text-[#475569] hover:text-[#002157]'
                    }`}
                  >
                    Question Composer ({questions.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewIdx(0);
                      setComposerMode('PREVIEW');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                      composerMode === 'PREVIEW'
                        ? 'bg-[#002157] text-white'
                        : 'text-[#475569] hover:text-[#002157]'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Live Student Preview</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-[#475569] tabular-nums">
                    Total: <strong className="text-[#002157]">{totalComposedMarks}</strong> Marks
                  </span>
                  <button
                    type="button"
                    onClick={() => setAiPanelOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#F4B41A]" />
                    <span>{aiPanelOpen ? 'Hide AI Generator' : 'Gemini AI Draft'}</span>
                  </button>
                </div>
              </div>

              {composerMode === 'PREVIEW' ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#475569]">
                      Previewing <strong>{title || 'Untitled Assessment'}</strong> ({getFormatName(testFormat)})
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={previewIdx === 0}
                        onClick={() => setPreviewIdx((i) => Math.max(0, i - 1))}
                        className="px-2.5 py-1 rounded border border-[#DCE3EC] font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        Prev
                      </button>
                      <span className="font-mono tabular-nums">
                        {questions.length > 0 ? previewIdx + 1 : 0}/{questions.length}
                      </span>
                      <button
                        type="button"
                        disabled={previewIdx >= questions.length - 1}
                        onClick={() =>
                          setPreviewIdx((i) => Math.min(questions.length - 1, i + 1))
                        }
                        className="px-2.5 py-1 rounded border border-[#DCE3EC] font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                  {renderStudentPreviewCard(questions[previewIdx], previewIdx, questions.length)}
                </div>
              ) : (
                <>
                  {/* Collapsible Gemini AI Generator Card */}
                  {aiPanelOpen && (
                    <div className="bg-[#002157] text-white rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-[#F4B41A]" />
                          <span className="text-xs font-semibold uppercase tracking-wider text-[#F4B41A]">
                            Gemini AI Question Paper & Rubric Generator
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-300">
                          Auto-generates Answer Key & Rubrics
                        </span>
                      </div>

                      <div className="grid sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="block text-slate-200 mb-1">Topic / Syllabus Chapter *</label>
                          <input
                            type="text"
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            placeholder="e.g. Human Circulatory System or Quadratic Graphs"
                            className="w-full px-2.5 py-2 rounded bg-white text-[#0F172A]"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-200 mb-1">Difficulty</label>
                          <select
                            value={difficulty}
                            onChange={(e) => setDifficulty(e.target.value as TestDifficulty)}
                            className="w-full px-2.5 py-2 rounded bg-white text-[#0F172A]"
                          >
                            <option value="EASY">Easy</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="HARD">Hard</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-slate-200 mb-1">Question Count</label>
                          <input
                            type="number"
                            min={2}
                            max={15}
                            value={aiCount}
                            onChange={(e) => setAiCount(Number(e.target.value))}
                            className="w-full px-2.5 py-2 rounded bg-white text-[#0F172A]"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex flex-wrap gap-1.5">
                          {QUESTION_TYPES.filter((qt) => qt.value !== 'IMAGE_LABEL').map((qt) => {
                            const active = aiSelectedTypes.includes(qt.value);
                            return (
                              <button
                                key={qt.value}
                                type="button"
                                onClick={() => toggleAiType(qt.value)}
                                className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                                  active
                                    ? 'bg-[#F4B41A] text-[#002157] border-[#F4B41A]'
                                    : 'bg-transparent text-slate-200 border-white/25 hover:border-white'
                                }`}
                              >
                                {qt.label}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          disabled={aiGenerating}
                          onClick={handleAiGenerate}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-[#F4B41A] text-[#002157] hover:bg-[#e5a610] cursor-pointer disabled:opacity-60"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{aiGenerating ? 'Generating...' : 'Generate Draft Paper'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Assessment Configuration */}
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-[#002157] mb-1">
                        Assessment Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Visual Science Challenge: Cells, Circuits & Space"
                        className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#002157] mb-1">
                        Class & Subject *
                      </label>
                      <select
                        value={assignmentId}
                        onChange={(e) => setAssignmentId(e.target.value)}
                        className="w-full px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                      >
                        {assignments.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.subjectLabel} — {a.sectionLabel}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-[#002157] mb-1">
                        Assessment Format
                      </label>
                      <select
                        value={testFormat}
                        onChange={(e) => setTestFormat(e.target.value as TestFormat)}
                        className="w-full px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                      >
                        {FORMAT_OPTIONS.map((f) => (
                          <option key={f.value} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-[#002157] mb-1">Topic / Unit</label>
                      <input
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="e.g. Anatomy, Optics & Algebra"
                        className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#002157] mb-1">
                        Duration (min) *
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={240}
                        required
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-[#DCE3EC] rounded tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#002157] mb-1">Difficulty</label>
                      <select
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value as TestDifficulty)}
                        className="w-full px-2.5 py-2 border border-[#DCE3EC] rounded bg-white"
                      >
                        <option value="EASY">Easy</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HARD">Hard</option>
                      </select>
                    </div>
                  </div>

                  <div className="text-xs">
                    <label className="block font-semibold text-[#002157] mb-1">
                      Student Instructions *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      className="w-full px-3 py-2 border border-[#DCE3EC] rounded"
                    />
                  </div>

                  {/* Quick-Add Question Bank Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EEF2F7]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#002157]">
                      Questions ({questions.length} items · {totalComposedMarks} Marks)
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setQuestions((prev) => [...prev, makeTemplateQuestion('QUIZIZZ', prev.length)])
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold border border-[#1D4ED8] text-[#1D4ED8] hover:bg-blue-50 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Visual MCQ
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setQuestions((prev) => [...prev, makeTemplateQuestion('LABELING', prev.length)])
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold border border-[#0F766E] text-[#0F766E] hover:bg-teal-50 cursor-pointer"
                      >
                        <Crosshair className="w-3.5 h-3.5" /> Diagram Labeling
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setQuestions((prev) => [...prev, makeTemplateQuestion('LONG', prev.length)])
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold border border-[#002157] text-[#002157] hover:bg-[#EEF2F7] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Long Analytical
                      </button>
                    </div>
                  </div>

                  {/* Question Cards */}
                  {questions.length === 0 ? (
                    <p className="p-8 text-center text-xs text-[#64748B] border border-dashed border-[#CBD5E1] rounded-lg">
                      Use the buttons above to insert a Visual MCQ, Diagram Labeling plate, or Long Analytical question—or open the Gemini AI Draft panel.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {questions.map((q, idx) => (
                        <div
                          key={q.id}
                          className="border border-[#DCE3EC] rounded-lg p-4 bg-[#F8FAFC] space-y-3 text-xs"
                        >
                          {/* Question Card Header */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-bold text-sm text-[#002157] tabular-nums">
                                Q{idx + 1}
                              </span>
                              <select
                                value={q.questionType}
                                onChange={(e) =>
                                  updateQuestion(idx, {
                                    questionType: e.target.value as QuestionType,
                                  })
                                }
                                className="px-2 py-1 border border-[#DCE3EC] rounded bg-white font-semibold text-[#002157]"
                              >
                                {QUESTION_TYPES.map((qt) => (
                                  <option key={qt.value} value={qt.value}>
                                    {qt.label}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={q.subjectTag || ''}
                                onChange={(e) =>
                                  updateQuestion(idx, { subjectTag: e.target.value || undefined })
                                }
                                className="px-2 py-1 border border-[#DCE3EC] rounded bg-white text-[#475569]"
                              >
                                <option value="">Subject Tag (Optional)</option>
                                {SUBJECT_TAGS.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                              <label className="inline-flex items-center gap-1 text-[#475569]">
                                <span>Marks:</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={50}
                                  value={q.maxMarks}
                                  onChange={(e) =>
                                    updateQuestion(idx, { maxMarks: Number(e.target.value) })
                                  }
                                  className="w-14 px-2 py-1 border border-[#DCE3EC] rounded bg-white font-mono tabular-nums"
                                />
                              </label>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveQuestion(idx, -1)}
                                title="Move up"
                                className="p-1.5 rounded border border-[#DCE3EC] bg-white text-[#475569] hover:text-[#002157] disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === questions.length - 1}
                                onClick={() => moveQuestion(idx, 1)}
                                title="Move down"
                                className="p-1.5 rounded border border-[#DCE3EC] bg-white text-[#475569] hover:text-[#002157] disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => duplicateQuestion(idx)}
                                title="Duplicate question"
                                className="p-1.5 rounded border border-[#DCE3EC] bg-white text-[#475569] hover:text-[#002157] cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={regenIdx === idx}
                                onClick={() => handleRegenerateQuestion(idx)}
                                className="inline-flex items-center gap-1 px-2 py-1.5 rounded border border-[#DCE3EC] bg-white text-[#002157] hover:bg-[#EEF2F7] cursor-pointer"
                              >
                                <RefreshCw
                                  className={`w-3 h-3 ${regenIdx === idx ? 'animate-spin' : ''}`}
                                />
                                <span>AI Replace</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setQuestions((prev) => prev.filter((_, i) => i !== idx))
                                }
                                title="Remove question"
                                className="p-1.5 text-[#991B1B] hover:bg-rose-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Visual Attachment & Interactive Pin-Drop Stage */}
                          <div className="bg-white border border-[#DCE3EC] rounded-md p-3 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-[#002157] inline-flex items-center gap-1.5">
                                <ImageIcon className="w-3.5 h-3.5" />
                                Visual Plate / Diagram
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setPickerTargetIdx(idx)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#002157] text-[#002157] font-semibold hover:bg-[#EEF2F7] cursor-pointer"
                                >
                                  <ImagePlus className="w-3.5 h-3.5" />
                                  <span>{q.imageUrl ? 'Change Diagram' : 'Diagram Library'}</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={uploadingIdx === idx}
                                  onClick={() => triggerCustomImageUpload(idx)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#DCE3EC] text-[#002157] font-semibold hover:bg-[#F8FAFC] cursor-pointer"
                                >
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>{uploadingIdx === idx ? 'Uploading...' : 'Upload Image'}</span>
                                </button>
                                {q.imageUrl && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateQuestion(idx, {
                                        imageUrl: undefined,
                                        imageCaption: undefined,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[#991B1B] hover:bg-rose-50 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" /> Remove
                                  </button>
                                )}
                              </div>
                            </div>

                            {q.imageUrl && (
                              <div className="grid lg:grid-cols-12 gap-3 items-start">
                                <div className="lg:col-span-7">
                                  <QuestionVisualStage
                                    imageUrl={q.imageUrl}
                                    labelPoints={q.questionType === 'IMAGE_LABEL' ? q.labelPoints : undefined}
                                    interactivePinPlacement={q.questionType === 'IMAGE_LABEL'}
                                    onPlacePin={
                                      q.questionType === 'IMAGE_LABEL'
                                        ? (x, y) => handlePlacePin(idx, x, y)
                                        : undefined
                                    }
                                  />
                                </div>
                                <div className="lg:col-span-5 space-y-2.5">
                                  <div>
                                    <label className="block font-semibold text-[#475569] mb-1">
                                      Figure Caption
                                    </label>
                                    <input
                                      type="text"
                                      value={q.imageCaption || ''}
                                      onChange={(e) =>
                                        updateQuestion(idx, { imageCaption: e.target.value })
                                      }
                                      placeholder="e.g. Cross-section of a dicot leaf"
                                      className="w-full px-2.5 py-1.5 border border-[#DCE3EC] rounded bg-white"
                                    />
                                  </div>

                                  {q.questionType === 'IMAGE_LABEL' && (
                                    <div className="space-y-2">
                                      <p className="font-semibold text-[#002157]">
                                        Interactive Pin Answer Key ({(q.labelPoints || []).length} pins)
                                      </p>
                                      <p className="text-[11px] text-[#64748B]">
                                        Click anywhere on the diagram to drop a new pin (A–H).
                                      </p>
                                      <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                                        {(q.labelPoints || []).map((pt) => (
                                          <div
                                            key={pt.id}
                                            className="flex items-center gap-1.5 bg-[#F8FAFC] border border-[#DCE3EC] rounded px-2 py-1"
                                          >
                                            <span className="w-6 h-6 rounded-full bg-[#002157] text-[#F4B41A] font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                                              {pt.marker}
                                            </span>
                                            <input
                                              type="text"
                                              required
                                              value={pt.expectedLabel}
                                              onChange={(e) =>
                                                updatePinLabel(idx, pt.id, e.target.value)
                                              }
                                              placeholder={`Expected label for ${pt.marker}`}
                                              className="flex-1 min-w-0 px-2 py-1 border border-[#DCE3EC] rounded bg-white"
                                            />
                                            <span className="text-[10px] font-mono text-[#64748B] tabular-nums shrink-0">
                                              {pt.x}%,{pt.y}%
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => removePin(idx, pt.id)}
                                              className="p-1 text-[#991B1B] hover:bg-rose-50 rounded cursor-pointer"
                                              title="Delete pin"
                                            >
                                              <X className="w-3 h-3" />
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Prompt */}
                          <div>
                            <label className="block font-semibold text-[#475569] mb-1">
                              Question Prompt *
                            </label>
                            <textarea
                              rows={2}
                              required
                              value={q.prompt}
                              onChange={(e) => updateQuestion(idx, { prompt: e.target.value })}
                              className="w-full px-2.5 py-1.5 border border-[#DCE3EC] rounded bg-white"
                            />
                          </div>

                          {/* MCQ Options with One-Click Correct Key Selection */}
                          {q.questionType === 'MCQ' && (
                            <div className="space-y-1.5">
                              <p className="font-semibold text-[#475569]">
                                Quizizz Answer Options (click the circle to mark the correct key)
                              </p>
                              <div className="grid sm:grid-cols-2 gap-2">
                                {(q.options || ['', '', '', '']).map((opt, oIdx) => {
                                  const isSelectedKey = opt !== '' && q.correctAnswer === opt;
                                  return (
                                    <div
                                      key={oIdx}
                                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded border bg-white ${
                                        isSelectedKey ? 'border-emerald-600 ring-1 ring-emerald-200' : 'border-[#DCE3EC]'
                                      }`}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (opt.trim()) updateQuestion(idx, { correctAnswer: opt });
                                        }}
                                        title="Mark as correct answer"
                                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 cursor-pointer ${
                                          isSelectedKey
                                            ? 'bg-emerald-600 border-emerald-600 text-white'
                                            : 'border-[#94A3B8]'
                                        }`}
                                      >
                                        <span className="text-[10px] font-mono font-bold">
                                          {String.fromCharCode(65 + oIdx)}
                                        </span>
                                      </button>
                                      <input
                                        type="text"
                                        value={opt}
                                        onChange={(e) => {
                                          const nextOpts = [...(q.options || [])];
                                          const wasKey = q.correctAnswer === nextOpts[oIdx];
                                          nextOpts[oIdx] = e.target.value;
                                          updateQuestion(idx, {
                                            options: nextOpts,
                                            ...(wasKey ? { correctAnswer: e.target.value } : {}),
                                          });
                                        }}
                                        placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                                        className="flex-1 min-w-0 outline-none bg-transparent"
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Answer Key + Rubric */}
                          <div className="grid sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block font-semibold text-emerald-800 mb-1">
                                Correct Answer / Model Key *
                              </label>
                              <textarea
                                rows={2}
                                required
                                readOnly={q.questionType === 'IMAGE_LABEL'}
                                value={q.correctAnswer}
                                onChange={(e) =>
                                  updateQuestion(idx, { correctAnswer: e.target.value })
                                }
                                className={`w-full px-2.5 py-1.5 border border-emerald-200 rounded ${
                                  q.questionType === 'IMAGE_LABEL' ? 'bg-emerald-50/50 text-[#0F172A]' : 'bg-white'
                                }`}
                              />
                            </div>
                            <div>
                              <label className="block font-semibold text-[#002157] mb-1">
                                Grading Rubric *
                              </label>
                              <textarea
                                rows={2}
                                required
                                value={q.gradingRubric}
                                onChange={(e) =>
                                  updateQuestion(idx, { gradingRubric: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 border border-[#DCE3EC] rounded bg-white"
                              />
                            </div>
                          </div>

                          {/* Study Hint & Explanation */}
                          <div className="grid sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block font-semibold text-[#64748B] mb-1">
                                Optional Study Hint (Shown on student request)
                              </label>
                              <input
                                type="text"
                                value={q.hint || ''}
                                onChange={(e) => updateQuestion(idx, { hint: e.target.value })}
                                placeholder="e.g. Recall Ohm's Law V = IR"
                                className="w-full px-2.5 py-1.5 border border-[#DCE3EC] rounded bg-white"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold text-[#64748B] mb-1">
                                Post-Release Explanation
                              </label>
                              <input
                                type="text"
                                value={q.explanation || ''}
                                onChange={(e) =>
                                  updateQuestion(idx, { explanation: e.target.value })
                                }
                                placeholder="Shown to students after grading is released"
                                className="w-full px-2.5 py-1.5 border border-[#DCE3EC] rounded bg-white"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF2F7]">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="px-4 py-2 rounded text-xs font-semibold border border-[#DCE3EC] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Draft Assessment'}
                </button>
              </div>
            </form>
          </AdminModal>
        </div>
      )}
    </WorkspaceShell>
  );
}
