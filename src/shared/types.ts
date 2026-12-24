import { z } from 'zod';

export type Role = 'SUPER_ADMIN' | 'SUB_ADMIN' | 'TEACHER' | 'STUDENT';

export type PermissionModule =
  | 'USERS'
  | 'ACADEMICS'
  | 'ADMISSIONS'
  | 'ATTENDANCE'
  | 'FEES'
  | 'TIMETABLE'
  | 'LMS'
  | 'LEDGER'
  | 'CMS'
  | 'REPORTS'
  | 'AUDIT_LOGS';

export interface SubAdminPermissionItem {
  module: PermissionModule;
  canRead: boolean;
  canWrite: boolean;
  canDelete: boolean;
}

export interface UserPublic {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  role: Role;
  isActive: boolean;
  permissions?: SubAdminPermissionItem[];
  studentProfile?: {
    rollNumber: string;
    admissionNo: string;
    familyGroupId?: string;
    gradeName: string;
    sectionName: string;
    guardianName: string;
  };
}

export interface AcademicSessionItem {
  id: string;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  status: 'UPCOMING' | 'ACTIVE' | 'ARCHIVED';
  isActive: boolean;
}

export interface BlogPostItem {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImage: string;
  category: string;
  authorName: string;
  authorRole: string;
  readMinutes: number;
  seoTitle: string;
  seoDescription: string;
  isFeatured: boolean;
  publishedAt: string;
}

export interface GalleryPhotoItem {
  id: string;
  albumId: string;
  title: string;
  caption: string;
  imageUrl: string;
  takenAt: string;
}

export interface GalleryAlbumItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  coverImage: string;
  eventDate: string;
  items: GalleryPhotoItem[];
}

export type AchievementCategory = 'ACADEMIC' | 'OLYMPIAD' | 'SPORTS' | 'ALUMNI';

export interface AchievementItem {
  id: string;
  title: string;
  recipientName: string;
  category: AchievementCategory;
  year: number;
  awardLevel: string;
  summary: string;
  imageUrl: string;
  isHighlighted: boolean;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  category: string;
  targetRole?: Role | null;
  isPinned: boolean;
  publishedAt: string;
}

export type AdmissionStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'TEST_SCHEDULED'
  | 'INTERVIEW_SCHEDULED'
  | 'ACCEPTED'
  | 'WAITLISTED'
  | 'REJECTED';

export interface AdmissionRecord {
  id: string;
  referenceId: string;
  applicantName: string;
  dateOfBirth: string;
  gender: string;
  applyingForGrade: string;
  previousSchool?: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string;
  address: string;
  statement?: string;
  documentFileId?: string;
  documentFileName?: string;
  status: AdmissionStatus;
  statusNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactInquiryRecord {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  department: string;
  subject: string;
  message: string;
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED';
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId?: string;
  createdAt: string;
}

// ============================================================================
// ZOD VALIDATION SCHEMAS
// ============================================================================

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid school email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid school email address.'),
});

export const contactInquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Please provide your full name.').max(120),
  email: z.string().trim().email('Please provide a valid email address.').max(160),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  department: z.enum([
    'General Office',
    'Admissions Office',
    'Academics & Curriculum',
    'Finance & Scholarships',
    'Transport & Campus Safety',
  ]),
  subject: z.string().trim().min(3, 'Please provide a brief subject.').max(160),
  message: z.string().trim().min(10, 'Message must be at least 10 characters.').max(3000),
});

export const admissionApplicationSchema = z.object({
  applicantName: z.string().trim().min(2, 'Applicant full name is required.').max(120),
  dateOfBirth: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date of birth must be in YYYY-MM-DD format.'),
  gender: z.enum(['Female', 'Male', 'Prefer not to specify']),
  applyingForGrade: z.enum([
    'Pre-School (Early Years)',
    'Primary (Grades 1–5)',
    'Middle School (Grades 6–8)',
    'High School — O-Level (Grades 9–10)',
    'High School — Matric (Grades 9–10)',
  ]),
  previousSchool: z.string().trim().max(160).optional().or(z.literal('')),
  guardianName: z.string().trim().min(2, 'Parent or guardian name is required.').max(120),
  guardianPhone: z.string().trim().min(7, 'Valid contact phone is required.').max(40),
  guardianEmail: z.string().trim().email('Valid guardian email is required.').max(160),
  address: z.string().trim().min(6, 'Residential address is required.').max(300),
  statement: z.string().trim().max(2000).optional().or(z.literal('')),
});

export const trackAdmissionSchema = z.object({
  referenceId: z
    .string()
    .trim()
    .min(6, 'Enter a valid reference ID (e.g. CS-2026-8412).')
    .max(32),
});
