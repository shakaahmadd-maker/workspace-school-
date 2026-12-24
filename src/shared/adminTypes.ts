import { z } from 'zod';
import type { PermissionModule, Role } from './types.ts';

// ============================================================================
// PHASE 2 ADMIN DOMAIN INTERFACES
// ============================================================================

export const ADMIN_PERMISSION_MODULES: PermissionModule[] = [
  'USERS',
  'ACADEMICS',
  'ADMISSIONS',
  'TIMETABLE',
  'ATTENDANCE',
  'FEES',
  'CMS',
  'AUDIT_LOGS',
];

export interface ClassGradeItem {
  id: string;
  name: string;
  level: 'PRE_SCHOOL' | 'PRIMARY' | 'MIDDLE' | 'HIGH';
  orderIndex: number;
  sessionId: string;
}

export interface SectionItem {
  id: string;
  classGradeId: string;
  name: string;
  roomNumber: string;
  capacity: number;
}

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  classGradeId: string;
  creditHours: number;
}

export interface TeacherAssignmentItem {
  id: string;
  teacherId: string;
  teacherName: string;
  sectionId: string;
  sectionLabel: string;
  subjectId: string;
  subjectLabel: string;
  sessionId: string;
}

export interface StudentEnrollmentRecord {
  id: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  sessionId: string;
  sessionCode: string;
  gradeName: string;
  sectionName: string;
  status: 'ACTIVE' | 'PROMOTED' | 'GRADUATED';
  promotedAt?: string;
}

export interface GradebookLedgerItem {
  id: string;
  sessionId: string;
  sessionCode: string;
  gradeName: string;
  sectionName: string;
  subjectCode: string;
  subjectName: string;
  termName: string;
  teacherName: string;
  isLocked: boolean;
  lockedBy?: string;
  lockedAt?: string;
}

export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY';

export interface TimetableSlotItem {
  id: string;
  sessionId: string;
  sectionId: string;
  sectionLabel: string;
  dayOfWeek: DayOfWeek;
  periodNumber: number; // 1..6
  startTime: string;
  endTime: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
  roomNumber: string;
}

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

export interface AttendanceRecordItem {
  id: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  gradeName: string;
  sectionName: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  remarks?: string;
}

export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface LeaveRequestItem {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterRole: Role;
  gradeOrDept: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  reviewedBy?: string;
  reviewNote?: string;
  createdAt: string;
}

export interface FeeStructureItem {
  id: string;
  gradeName: string;
  tuitionFee: number;
  labFee: number;
  sportsLibraryFee: number;
  siblingDiscountPercent: number;
  lateFinePerMonth: number;
  updatedAt: string;
}

export type InvoiceStatus =
  | 'PENDING'
  | 'PARTIAL'
  | 'PENDING_VERIFICATION'
  | 'PAID'
  | 'OVERDUE';

export type PaymentMethod = 'EASYPAISA' | 'JAZZCASH' | 'BANK_TRANSFER' | 'CASH_COUNTER';

export type PaymentVerificationStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';

export interface PaymentChannelInfo {
  method: PaymentMethod;
  label: string;
  accountTitle: string;
  accountNumber: string;
  secondaryLabel?: string;
  secondaryValue?: string;
  instructions: string[];
}

export interface PaymentSubmissionProof {
  id: string;
  method: PaymentMethod;
  transactionId: string;
  senderAccount: string;
  senderName: string;
  submittedAmount: number;
  slipFileId?: string;
  slipFileName?: string;
  slipMimeType?: string;
  studentNote?: string;
  submittedAt: string;
  verificationStatus: PaymentVerificationStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface FeeInvoiceItem {
  id: string;
  invoiceNo: string;
  receiptNo?: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  gradeName: string;
  sectionName: string;
  guardianName: string;
  familyGroupId?: string;
  billingMonth: string; // e.g. "2026-12"
  dueDate: string;
  tuitionAmount: number;
  labAmount: number;
  sportsLibraryAmount: number;
  siblingDiscount: number;
  scholarshipDiscount: number;
  netPayable: number;
  amountPaid: number;
  status: InvoiceStatus;
  paidAt?: string;
  notes?: string;
  paymentProof?: PaymentSubmissionProof;
  paymentHistory?: PaymentSubmissionProof[];
  createdAt: string;
}

// ============================================================================
// SAFE URL VALIDATOR (Blocks javascript: and data: URI schemes)
// ============================================================================

export const safeImageUrlSchema = z
  .string()
  .trim()
  .min(1, 'Image URL is required.')
  .refine(
    (val) => val.startsWith('/') || val.startsWith('https://') || val.startsWith('http://'),
    'Image URL must start with /, https://, or http://.',
  );

// ============================================================================
// PHASE 2 ZOD VALIDATION SCHEMAS
// ============================================================================

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.').max(120),
  email: z.string().trim().email('Valid email address is required.').max(160),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  role: z.enum(['SUPER_ADMIN', 'SUB_ADMIN', 'TEACHER', 'STUDENT']),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(100),
  studentProfile: z
    .object({
      rollNumber: z.string().trim().min(2, 'Roll number is required.').max(40),
      admissionNo: z.string().trim().min(2, 'Admission number is required.').max(40),
      familyGroupId: z.string().trim().max(60).optional().or(z.literal('')),
      gradeName: z.string().trim().min(2, 'Class/Grade is required.').max(80),
      sectionName: z.string().trim().min(1, 'Section is required.').max(60),
      guardianName: z.string().trim().min(2, 'Guardian name is required.').max(120),
      guardianPhone: z.string().trim().max(40).optional().or(z.literal('')),
      guardianEmail: z.string().trim().email('Valid guardian email required.').optional().or(z.literal('')),
    })
    .optional(),
});

export const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  role: z.enum(['SUPER_ADMIN', 'SUB_ADMIN', 'TEACHER', 'STUDENT']).optional(),
  isActive: z.boolean().optional(),
  studentProfile: z
    .object({
      rollNumber: z.string().trim().min(2).max(40).optional(),
      familyGroupId: z.string().trim().max(60).optional().or(z.literal('')),
      gradeName: z.string().trim().min(2).max(80).optional(),
      sectionName: z.string().trim().min(1).max(60).optional(),
      guardianName: z.string().trim().min(2).max(120).optional(),
      guardianPhone: z.string().trim().max(40).optional().or(z.literal('')),
    })
    .optional(),
});

export const updatePermissionsSchema = z.object({
  permissions: z.array(
    z.object({
      module: z.enum([
        'USERS',
        'ACADEMICS',
        'ADMISSIONS',
        'ATTENDANCE',
        'FEES',
        'TIMETABLE',
        'LMS',
        'LEDGER',
        'CMS',
        'REPORTS',
        'AUDIT_LOGS',
      ]),
      canRead: z.boolean(),
      canWrite: z.boolean(),
      canDelete: z.boolean(),
    }),
  ),
});

export const csvStudentRowSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name required'),
  email: z.string().trim().email('Invalid email'),
  rollNumber: z.string().trim().min(2, 'Roll number required'),
  gradeName: z.string().trim().min(2, 'Grade required'),
  sectionName: z.string().trim().min(1, 'Section required'),
  guardianName: z.string().trim().min(2, 'Guardian name required'),
  guardianPhone: z.string().trim().min(6, 'Guardian phone required'),
  familyGroupId: z.string().trim().optional().or(z.literal('')),
});

export const createSessionSchema = z.object({
  code: z.string().trim().min(4, 'Session code e.g. 2027-2028 is required.').max(24),
  name: z.string().trim().min(4, 'Session title is required.').max(80),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format.'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format.'),
  setActive: z.boolean().optional(),
});

export const createClassSchema = z.object({
  name: z.string().trim().min(2, 'Class name is required.').max(80),
  level: z.enum(['PRE_SCHOOL', 'PRIMARY', 'MIDDLE', 'HIGH']),
  orderIndex: z.coerce.number().int().min(1).max(20),
});

export const createSectionSchema = z.object({
  classGradeId: z.string().trim().min(2, 'Select a class/grade.'),
  name: z.string().trim().min(1, 'Section name is required.').max(40),
  roomNumber: z.string().trim().min(1, 'Room number is required.').max(30),
  capacity: z.coerce.number().int().min(5).max(80),
});

export const createSubjectSchema = z.object({
  code: z.string().trim().min(2, 'Subject code is required.').max(20),
  name: z.string().trim().min(2, 'Subject name is required.').max(100),
  classGradeId: z.string().trim().min(2, 'Select a class/grade.'),
  creditHours: z.coerce.number().int().min(1).max(12),
});

export const createAssignmentSchema = z.object({
  teacherId: z.string().trim().min(2, 'Select a teacher.'),
  sectionId: z.string().trim().min(2, 'Select a section.'),
  subjectId: z.string().trim().min(2, 'Select a subject.'),
});

export const promoteStudentsSchema = z.object({
  studentIds: z.array(z.string().min(2)).min(1, 'Select at least one student to promote.'),
  targetSessionId: z.string().trim().min(2, 'Target session is required.'),
  targetGradeName: z.string().trim().min(2, 'Target grade is required.'),
  targetSectionName: z.string().trim().min(1, 'Target section is required.'),
});

export const updateAdmissionSchema = z.object({
  status: z.enum([
    'SUBMITTED',
    'UNDER_REVIEW',
    'TEST_SCHEDULED',
    'INTERVIEW_SCHEDULED',
    'ACCEPTED',
    'WAITLISTED',
    'REJECTED',
  ]),
  statusNote: z.string().trim().min(3, 'Provide an internal remark or status note.').max(1000),
});

export const autoEnrollSchema = z.object({
  gradeName: z.string().trim().min(2, 'Assign class/grade.'),
  sectionName: z.string().trim().min(1, 'Assign section.'),
  familyGroupId: z.string().trim().max(60).optional().or(z.literal('')),
});

export const updateInquirySchema = z.object({
  status: z.enum(['NEW', 'IN_PROGRESS', 'RESOLVED']),
});

export const createTimetableSlotSchema = z.object({
  sectionId: z.string().trim().min(2, 'Select a section.'),
  dayOfWeek: z.enum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY']),
  periodNumber: z.coerce.number().int().min(1).max(6),
  subjectId: z.string().trim().min(2, 'Select a subject.'),
  teacherId: z.string().trim().min(2, 'Select a teacher.'),
  roomNumber: z.string().trim().min(2, 'Enter a room number.').max(30),
});

export const markAttendanceSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format.'),
  entries: z
    .array(
      z.object({
        studentId: z.string().min(2),
        status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
        remarks: z.string().max(200).optional(),
      }),
    )
    .min(1),
});

export const updateLeaveSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  reviewNote: z.string().trim().max(300).optional().or(z.literal('')),
});

export const upsertFeeStructureSchema = z.object({
  gradeName: z.string().trim().min(2, 'Grade name is required.').max(80),
  tuitionFee: z.coerce.number().min(0).max(50000),
  labFee: z.coerce.number().min(0).max(10000),
  sportsLibraryFee: z.coerce.number().min(0).max(10000),
  siblingDiscountPercent: z.coerce.number().min(0).max(50),
  lateFinePerMonth: z.coerce.number().min(0).max(5000),
});

export const generateInvoicesSchema = z.object({
  billingMonth: z.string().regex(/^\d{4}-\d{2}$/, 'Use YYYY-MM format.'),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format.'),
  scholarshipOverrides: z.record(z.string(), z.coerce.number().min(0)).optional(),
});

export const updateInvoiceSchema = z.object({
  status: z.enum(['PENDING', 'PARTIAL', 'PENDING_VERIFICATION', 'PAID', 'OVERDUE']),
  amountPaid: z.coerce.number().min(0),
  scholarshipDiscount: z.coerce.number().min(0).optional(),
  notes: z.string().trim().max(300).optional().or(z.literal('')),
});

export const studentSubmitFeePaymentSchema = z.object({
  method: z.enum(['EASYPAISA', 'JAZZCASH', 'BANK_TRANSFER', 'CASH_COUNTER']),
  transactionId: z
    .string()
    .trim()
    .min(4, 'Enter a valid Transaction ID / Reference (at least 4 characters).')
    .max(64),
  senderAccount: z
    .string()
    .trim()
    .min(4, 'Enter the sender mobile wallet or bank account number.')
    .max(40),
  senderName: z
    .string()
    .trim()
    .min(2, 'Enter the account holder or depositor name.')
    .max(120),
  submittedAmount: z.coerce
    .number()
    .positive('Payment amount must be greater than zero.')
    .max(1000000),
  studentNote: z.string().trim().max(300).optional().or(z.literal('')),
});

export const reviewFeePaymentSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  approvedAmount: z.coerce.number().positive().max(1000000).optional(),
  reviewNote: z.string().trim().max(400).optional().or(z.literal('')),
});

export const cmsBlogSchema = z.object({
  title: z.string().trim().min(5, 'Article title must be at least 5 characters.').max(180),
  excerpt: z.string().trim().min(10, 'Excerpt is required.').max(400),
  content: z.string().trim().min(30, 'Article content must be at least 30 characters.').max(15000),
  category: z.string().trim().min(2).max(60),
  authorName: z.string().trim().min(2).max(100),
  authorRole: z.string().trim().min(2).max(100),
  coverImage: safeImageUrlSchema,
  isFeatured: z.boolean().optional(),
});

export const cmsGalleryItemSchema = z.object({
  albumId: z.string().trim().min(2, 'Select an album.'),
  title: z.string().trim().min(2, 'Photo title is required.').max(140),
  caption: z.string().trim().min(4, 'Caption is required.').max(300),
  imageUrl: safeImageUrlSchema,
});

export const cmsAchievementSchema = z.object({
  title: z.string().trim().min(4, 'Achievement title is required.').max(180),
  recipientName: z.string().trim().min(2, 'Recipient name is required.').max(140),
  category: z.enum(['ACADEMIC', 'OLYMPIAD', 'SPORTS', 'ALUMNI']),
  year: z.coerce.number().int().min(1988).max(2035),
  awardLevel: z.string().trim().min(2, 'Award level is required.').max(80),
  summary: z.string().trim().min(10, 'Summary is required.').max(500),
  imageUrl: safeImageUrlSchema,
  isHighlighted: z.boolean().optional(),
});

export const cmsAnnouncementSchema = z.object({
  title: z.string().trim().min(4, 'Announcement title is required.').max(160),
  body: z.string().trim().min(10, 'Announcement body is required.').max(1000),
  category: z.string().trim().min(2).max(50),
  targetRole: z.enum(['ALL', 'SUPER_ADMIN', 'SUB_ADMIN', 'TEACHER', 'STUDENT']).optional(),
  isPinned: z.boolean().optional(),
});
