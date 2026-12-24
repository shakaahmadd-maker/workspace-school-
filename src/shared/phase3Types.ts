import { z } from 'zod';

// ============================================================================
// PHASE 3: LEDGER SPREADSHEET ENGINE TYPES
// ============================================================================

export type LedgerColumnCategory = 'QUIZ' | 'ASSIGNMENT' | 'MIDTERM' | 'FINAL' | 'LAB';

export interface LedgerColumnItem {
  id: string;
  ledgerId: string;
  title: string;
  category: LedgerColumnCategory;
  maxMarks: number;
  weightage: number; // percentage weight (e.g. 15, 20, 30, 35)
  orderIndex: number;
}

export interface LedgerEntryItem {
  id: string;
  ledgerId: string;
  columnId: string;
  studentId: string;
  score: number | null;
  remarks?: string;
  updatedAt: string;
}

export interface ComputedStudentLedgerRow {
  studentId: string;
  studentName: string;
  rollNumber: string;
  scores: Record<string, number | null>;
  rawObtained: number;
  rawMax: number;
  weightedPercentage: number;
  letterGrade: string;
  gpa: number;
  rank: number;
}

export function percentageToGradeAndGpa(pct: number): { letterGrade: string; gpa: number } {
  if (pct >= 90) return { letterGrade: 'A+', gpa: 4.0 };
  if (pct >= 85) return { letterGrade: 'A', gpa: 3.8 };
  if (pct >= 80) return { letterGrade: 'A-', gpa: 3.6 };
  if (pct >= 75) return { letterGrade: 'B+', gpa: 3.3 };
  if (pct >= 70) return { letterGrade: 'B', gpa: 3.0 };
  if (pct >= 65) return { letterGrade: 'C+', gpa: 2.6 };
  if (pct >= 60) return { letterGrade: 'C', gpa: 2.2 };
  if (pct >= 50) return { letterGrade: 'D', gpa: 1.5 };
  return { letterGrade: 'F', gpa: 0.0 };
}

export function computeLedgerSummaryRows(params: {
  students: Array<{ id: string; fullName: string; rollNumber: string }>;
  columns: LedgerColumnItem[];
  entries: LedgerEntryItem[];
}): ComputedStudentLedgerRow[] {
  const { students, columns, entries } = params;
  const sortedCols = [...columns].sort((a, b) => a.orderIndex - b.orderIndex);
  const entryMap = new Map<string, number | null>();
  for (const e of entries) {
    entryMap.set(`${e.studentId}::${e.columnId}`, e.score);
  }

  const totalDefinedWeight = sortedCols.reduce((sum, c) => sum + (c.weightage || 0), 0);

  const preliminary = students.map((student) => {
    const scores: Record<string, number | null> = {};
    let rawObtained = 0;
    let rawMax = 0;
    let weightedAcc = 0;
    let appliedWeight = 0;

    for (const col of sortedCols) {
      const val = entryMap.get(`${student.id}::${col.id}`) ?? null;
      scores[col.id] = val;
      if (val !== null && col.maxMarks > 0) {
        rawObtained += val;
        rawMax += col.maxMarks;
        const ratio = Math.min(1, Math.max(0, val / col.maxMarks));
        const weight = totalDefinedWeight > 0 ? col.weightage : 1;
        weightedAcc += ratio * weight;
        appliedWeight += weight;
      }
    }

    const weightedPercentage =
      appliedWeight > 0 ? Number(((weightedAcc / appliedWeight) * 100).toFixed(1)) : 0;
    const { letterGrade, gpa } = percentageToGradeAndGpa(weightedPercentage);

    return {
      studentId: student.id,
      studentName: student.fullName,
      rollNumber: student.rollNumber,
      scores,
      rawObtained: Number(rawObtained.toFixed(1)),
      rawMax: Number(rawMax.toFixed(1)),
      weightedPercentage,
      letterGrade,
      gpa,
      rank: 1,
    };
  });

  // Assign dense competition ranks (1, 2, 2, 4) based on weightedPercentage descending
  const sortedByPct = [...preliminary].sort((a, b) => b.weightedPercentage - a.weightedPercentage);
  const rankById = new Map<string, number>();
  sortedByPct.forEach((row, idx) => {
    if (idx === 0) {
      rankById.set(row.studentId, 1);
    } else {
      const prev = sortedByPct[idx - 1];
      const prevRank = rankById.get(prev.studentId) || 1;
      rankById.set(
        row.studentId,
        row.weightedPercentage === prev.weightedPercentage ? prevRank : idx + 1,
      );
    }
  });

  return preliminary.map((row) => ({
    ...row,
    rank: rankById.get(row.studentId) || 1,
  }));
}

// ============================================================================
// PHASE 3: TESTS, AI COMPOSER & GRADING TYPES
// ============================================================================

export type QuestionType =
  | 'MCQ'
  | 'TRUE_FALSE'
  | 'FILL_BLANK'
  | 'IMAGE_LABEL'
  | 'SHORT_ANSWER'
  | 'LONG_ESSAY';
export type TestDifficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type TestStatus = 'DRAFT' | 'PUBLISHED' | 'LOCKED';
export type TestFormat = 'QUIZIZZ_VISUAL' | 'IMAGE_LABELING' | 'LONG_ANALYTICAL' | 'STANDARD';

export interface ImageLabelPoint {
  id: string;
  marker: string; // e.g. 'A', 'B', 'C'
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  expectedLabel: string;
}

export interface TestQuestionItem {
  id: string;
  orderIndex: number;
  questionType: QuestionType;
  prompt: string;
  options?: string[];
  correctAnswer: string;
  gradingRubric: string;
  maxMarks: number;
  imageUrl?: string;
  imageCaption?: string;
  subjectTag?: string;
  hint?: string;
  explanation?: string;
  labelPoints?: ImageLabelPoint[];
}

export interface FullTestItem {
  id: string;
  title: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  sectionId: string;
  sectionLabel: string;
  gradeName: string;
  teacherId: string;
  teacherName: string;
  termName: string;
  topic: string;
  difficulty: TestDifficulty;
  testFormat?: TestFormat;
  instructions: string;
  durationMinutes: number;
  totalMarks: number;
  status: TestStatus;
  isAiAssisted: boolean;
  resultsReleased: boolean;
  questions: TestQuestionItem[];
  createdAt: string;
  updatedAt: string;
}

export interface PublishedResultSubject {
  subjectName: string;
  obtained: number;
  maxMarks: number;
  percentage: number;
  grade: string;
}

export interface PublishedResultCard {
  id: string;
  batchId: string;
  termName: string;
  sessionCode: string;
  studentId: string;
  rollNumber: string;
  studentName: string;
  gradeName: string;
  sectionName: string;
  subjects: PublishedResultSubject[];
  totalObtained: number;
  totalMax: number;
  percentage: number;
  letterGrade: string;
  gpa: number;
  sectionRank: number;
  sectionSize: number;
  attendancePct: number;
  conductPoints: number;
  remarks: string;
  verificationCode: string;
  sentBy: string;
  sentAt: string;
  deliveryStatus: 'SENT_TO_PORTAL_AND_EMAIL';
}

export type SchoolHouseName = 'Sovereign Blue' | 'Heritage Gold' | 'Laurel Green' | 'Crimson Oak';
export type MeritCategory =
  | 'ACADEMICS'
  | 'QUIZ_CHALLENGE'
  | 'ROBOTICS_STEM'
  | 'SPORTS'
  | 'DEBATE_ARTS'
  | 'LEADERSHIP'
  | 'DISCIPLINE';

export interface MeritPointRecord {
  id: string;
  studentId?: string;
  studentName: string;
  rollNumber?: string;
  gradeName: string;
  sectionId: string;
  sectionName: string;
  houseName: SchoolHouseName;
  category: MeritCategory;
  points: number;
  reason: string;
  awardedBy: string;
  awardedAt: string;
}

export interface SubmissionAnswerItem {
  questionId: string;
  studentAnswer: string;
  isAutoGraded: boolean;
  aiSuggestedScore?: number | null;
  aiFeedback?: string | null;
  teacherApprovedScore?: number | null;
  teacherFeedback?: string | null;
  approvedAt?: string | null;
}

export interface TestSubmissionItem {
  id: string;
  testId: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  mode: 'ONLINE' | 'OFFLINE';
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED' | 'RELEASED';
  startedAt: string;
  submittedAt?: string | null;
  releasedAt?: string | null;
  totalScore: number;
  totalMarks: number;
  percentage: number;
  teacherComment?: string;
  answers: SubmissionAnswerItem[];
}

export interface AiUsageRecord {
  teacherId: string;
  dateKey: string; // YYYY-MM-DD
  generateCount: number;
  gradeCount: number;
  dailyLimit: number;
}

// ============================================================================
// PHASE 3: STUDY RESOURCES & HOMEWORK TYPES
// ============================================================================

export type ResourceType = 'LESSON_PLAN' | 'STUDY_NOTES' | 'WORKSHEET' | 'SLIDES';

export interface StudyResourceItem {
  id: string;
  title: string;
  description: string;
  subjectCode: string;
  subjectName: string;
  sectionId: string;
  sectionLabel: string;
  teacherId: string;
  teacherName: string;
  resourceType: ResourceType;
  fileAssetId?: string;
  fileName?: string;
  externalUrl?: string;
  publishedAt: string;
}

export interface HomeworkAssignmentItem {
  id: string;
  title: string;
  description: string;
  subjectCode: string;
  subjectName: string;
  sectionId: string;
  sectionLabel: string;
  teacherId: string;
  teacherName: string;
  dueDate: string;
  maxMarks: number;
  attachmentFileId?: string;
  attachmentFileName?: string;
  createdAt: string;
}

export interface HomeworkSubmissionItem {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  notes: string;
  fileAssetId?: string;
  fileName?: string;
  status: 'SUBMITTED' | 'REVIEWED';
  score?: number | null;
  teacherRemarks?: string;
  submittedAt: string;
  reviewedAt?: string | null;
}

// ============================================================================
// ZOD VALIDATION SCHEMAS
// ============================================================================

export const createLedgerColumnSchema = z.object({
  title: z.string().trim().min(2, 'Column title is required.').max(80),
  category: z.enum(['QUIZ', 'ASSIGNMENT', 'MIDTERM', 'FINAL', 'LAB']),
  maxMarks: z.coerce.number().min(1).max(500),
  weightage: z.coerce.number().min(1).max(100),
});

export const updateLedgerColumnSchema = z.object({
  title: z.string().trim().min(2).max(80).optional(),
  category: z.enum(['QUIZ', 'ASSIGNMENT', 'MIDTERM', 'FINAL', 'LAB']).optional(),
  maxMarks: z.coerce.number().min(1).max(500).optional(),
  weightage: z.coerce.number().min(1).max(100).optional(),
});

export const upsertLedgerEntriesSchema = z.object({
  entries: z
    .array(
      z.object({
        studentId: z.string().min(1),
        columnId: z.string().min(1),
        score: z.number().min(0).max(500).nullable(),
        remarks: z.string().max(240).optional(),
      }),
    )
    .min(1)
    .max(500),
});

export const imageLabelPointSchema = z.object({
  id: z.string().min(1),
  marker: z.string().trim().min(1).max(6),
  x: z.coerce.number().min(0).max(100),
  y: z.coerce.number().min(0).max(100),
  expectedLabel: z.string().trim().min(1, 'Expected label is required.').max(120),
});

export const testQuestionSchema = z.object({
  id: z.string().optional(),
  orderIndex: z.coerce.number().int().min(1).optional(),
  questionType: z.enum(['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'IMAGE_LABEL', 'SHORT_ANSWER', 'LONG_ESSAY']),
  prompt: z.string().trim().min(4, 'Question prompt is required.').max(2500),
  options: z.array(z.string().trim().min(1).max(300)).max(6).optional(),
  correctAnswer: z.string().trim().min(1, 'Correct answer / model key is required.').max(2500),
  gradingRubric: z.string().trim().min(2, 'Grading rubric is required.').max(2000),
  maxMarks: z.coerce.number().min(1).max(100),
  imageUrl: z.string().trim().max(600).optional(),
  imageCaption: z.string().trim().max(300).optional(),
  subjectTag: z.string().trim().max(80).optional(),
  hint: z.string().trim().max(400).optional(),
  explanation: z.string().trim().max(1000).optional(),
  labelPoints: z.array(imageLabelPointSchema).max(10).optional(),
});

export const createOrUpdateTestSchema = z.object({
  title: z.string().trim().min(3, 'Test title is required.').max(180),
  subjectId: z.string().min(1),
  sectionId: z.string().min(1),
  termName: z.string().trim().min(2).max(80).default('Autumn Term 2026'),
  topic: z.string().trim().min(2).max(180),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).default('MEDIUM'),
  testFormat: z
    .enum(['QUIZIZZ_VISUAL', 'IMAGE_LABELING', 'LONG_ANALYTICAL', 'STANDARD'])
    .default('STANDARD'),
  instructions: z.string().trim().min(5).max(1200),
  durationMinutes: z.coerce.number().int().min(5).max(240),
  isAiAssisted: z.boolean().default(false),
  questions: z.array(testQuestionSchema).min(1, 'Add at least one question.').max(50),
});

export const updateTestStatusSchema = z.object({
  status: z.enum(['DRAFT', 'PUBLISHED', 'LOCKED']),
});

export const aiGenerateTestSchema = z.object({
  subjectName: z.string().trim().min(2).max(120),
  gradeName: z.string().trim().min(2).max(120),
  topic: z.string().trim().min(2, 'Please enter a topic or syllabus chapter.').max(200),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
  questionCount: z.coerce.number().int().min(2).max(15),
  questionTypes: z
    .array(z.enum(['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'IMAGE_LABEL', 'SHORT_ANSWER', 'LONG_ESSAY']))
    .min(1, 'Select at least one question type.'),
});

export const aiRegenerateQuestionSchema = z.object({
  subjectName: z.string().trim().min(2).max(120),
  gradeName: z.string().trim().min(2).max(120),
  topic: z.string().trim().min(2).max(200),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
  questionType: z.enum(['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'IMAGE_LABEL', 'SHORT_ANSWER', 'LONG_ESSAY']),
  maxMarks: z.coerce.number().min(1).max(50),
  previousPrompt: z.string().max(1000).optional(),
});

export const createMeritPointSchema = z.object({
  studentId: z.string().optional(),
  studentName: z.string().trim().min(2, 'Student or section recipient name required.').max(120),
  rollNumber: z.string().trim().max(40).optional(),
  sectionId: z.string().min(1, 'Section is required.'),
  houseName: z.enum(['Sovereign Blue', 'Heritage Gold', 'Laurel Green', 'Crimson Oak']),
  category: z.enum([
    'ACADEMICS',
    'QUIZ_CHALLENGE',
    'ROBOTICS_STEM',
    'SPORTS',
    'DEBATE_ARTS',
    'LEADERSHIP',
    'DISCIPLINE',
  ]),
  points: z.coerce.number().int().min(-50).max(200),
  reason: z.string().trim().min(4, 'Provide a brief reason for the point award.').max(300),
});

export const bulkDispatchResultsSchema = z.object({
  termName: z.string().trim().min(2).max(80).default('Autumn Term 2026'),
  notifyPortal: z.boolean().default(true),
  rows: z
    .array(
      z.object({
        studentId: z.string().min(1),
        rollNumber: z.string().min(1),
        studentName: z.string().min(1),
        gradeName: z.string().min(1),
        sectionName: z.string().min(1),
        subjects: z
          .array(
            z.object({
              subjectName: z.string().min(1),
              obtained: z.coerce.number().min(0).max(200),
              maxMarks: z.coerce.number().min(1).max(200),
            }),
          )
          .min(1),
        attendancePct: z.coerce.number().min(0).max(100).default(94),
        conductPoints: z.coerce.number().min(0).max(500).default(40),
        remarks: z.string().max(400).default('Commendable academic commitment.'),
      }),
    )
    .min(1, 'Select at least one student result to dispatch.')
    .max(500),
});

export const aiGradeAnswerSchema = z.object({
  testId: z.string().min(1),
  submissionId: z.string().min(1),
  questionId: z.string().min(1),
});

export const approveSubmissionScoresSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        teacherApprovedScore: z.coerce.number().min(0).max(100),
        teacherFeedback: z.string().max(1000).optional(),
      }),
    )
    .min(1),
  teacherComment: z.string().max(1000).optional(),
  markGraded: z.boolean().default(true),
});

export const offlineScoreEntrySchema = z.object({
  studentId: z.string().min(1),
  teacherComment: z.string().max(600).optional(),
  scores: z
    .array(
      z.object({
        questionId: z.string().min(1),
        score: z.coerce.number().min(0).max(100),
        feedback: z.string().max(400).optional(),
      }),
    )
    .min(1),
});

export const studentSaveAnswersSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string().min(1),
      studentAnswer: z.string().max(5000),
    }),
  ),
});

export const createStudyResourceSchema = z.object({
  title: z.string().trim().min(3, 'Resource title is required.').max(160),
  description: z.string().trim().min(5).max(800),
  subjectCode: z.string().trim().min(2).max(30),
  sectionId: z.string().min(1),
  resourceType: z.enum(['LESSON_PLAN', 'STUDY_NOTES', 'WORKSHEET', 'SLIDES']),
  externalUrl: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || v.startsWith('https://') || v.startsWith('http://'),
      'External link must start with https:// or http://',
    )
    .optional()
    .or(z.literal('')),
});

export const createHomeworkSchema = z.object({
  title: z.string().trim().min(3, 'Homework title is required.').max(160),
  description: z.string().trim().min(5).max(1500),
  subjectCode: z.string().trim().min(2).max(30),
  sectionId: z.string().min(1),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be YYYY-MM-DD.'),
  maxMarks: z.coerce.number().min(1).max(100),
});

export const reviewHomeworkSubmissionSchema = z.object({
  score: z.coerce.number().min(0).max(100),
  teacherRemarks: z.string().trim().min(2).max(1000),
});

export const teacherAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(8).max(2000),
  sectionLabel: z.string().trim().min(2).max(120),
});
