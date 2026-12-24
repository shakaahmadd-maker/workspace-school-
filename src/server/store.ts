import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AcademicSessionItem,
  AchievementItem,
  AdmissionRecord,
  AdmissionStatus,
  AnnouncementItem,
  AuditLogRecord,
  BlogPostItem,
  ContactInquiryRecord,
  GalleryAlbumItem,
  GalleryPhotoItem,
  PermissionModule,
  Role,
  SubAdminPermissionItem,
  UserPublic,
} from '../shared/types.ts';
import type {
  AttendanceRecordItem,
  AttendanceStatus,
  ClassGradeItem,
  DayOfWeek,
  FeeInvoiceItem,
  FeeStructureItem,
  GradebookLedgerItem,
  InvoiceStatus,
  LeaveRequestItem,
  LeaveStatus,
  PaymentChannelInfo,
  PaymentMethod,
  PaymentSubmissionProof,
  SectionItem,
  StudentEnrollmentRecord,
  SubjectItem,
  TeacherAssignmentItem,
  TimetableSlotItem,
} from '../shared/adminTypes.ts';

export const SCHOOL_PAYMENT_CHANNELS: PaymentChannelInfo[] = [
  {
    method: 'EASYPAISA',
    label: 'Easypaisa',
    accountTitle: 'Cornerstone School Accounts',
    accountNumber: '0345-8824100',
    secondaryLabel: 'Merchant Till ID',
    secondaryValue: '98241005',
    instructions: [
      'Open the Easypaisa App and tap Send Money → Easypaisa Transfer (or Scan/Enter Till ID).',
      'Transfer the exact challan amount and enter the Student Roll Number in the reference field.',
      'Save the payment confirmation screenshot with the 10-digit Transaction ID (TID) and upload it here.',
    ],
  },
  {
    method: 'JAZZCASH',
    label: 'JazzCash',
    accountTitle: 'Cornerstone School Accounts',
    accountNumber: '0300-8824100',
    secondaryLabel: 'Merchant Till ID',
    secondaryValue: '77412908',
    instructions: [
      'Open the JazzCash App (or dial *786#) and choose Money Transfer → JazzCash Wallet.',
      'Send the exact payable balance to 0300-8824100 (Cornerstone School Accounts).',
      'Note the JazzCash TID from your SMS/receipt, upload the screenshot below, and mark as paid.',
    ],
  },
  {
    method: 'BANK_TRANSFER',
    label: 'Bank / RAAST Transfer',
    accountTitle: 'Cornerstone Education Trust',
    accountNumber: 'PK48 MEZN 0002 1401 0458 9120',
    secondaryLabel: 'Bank & Branch',
    secondaryValue: 'Meezan Bank · Heritage Campus Branch (0214)',
    instructions: [
      'Use any banking app (RAAST / IBFT) to transfer to the official IBAN above.',
      'Add the Invoice Number (e.g. INV-202701-1001) in payment comments.',
      'Upload the digital transfer receipt (PNG, JPG, or PDF) for Sub-Admin verification.',
    ],
  },
  {
    method: 'CASH_COUNTER',
    label: 'Campus Accounts Desk',
    accountTitle: 'Bursar Office — Main Quadrangle',
    accountNumber: 'Window #2 · Mon–Fri, 08:00–14:30',
    secondaryLabel: 'Receipt Requirement',
    secondaryValue: 'Stamped Bank/Counter Deposit Slip',
    instructions: [
      'Download & print your Fee Challan PDF and deposit cash at the Campus Accounts Counter.',
      'Upload a clear photo of the stamped counter slip to sync your portal status immediately.',
    ],
  },
];
import { buildPhase2Seed, PERIOD_TIMES } from './adminStoreSeed.ts';
import { buildEventGalleryAlbums } from './eventGallerySeed.ts';
import type {
  AiUsageRecord,
  FullTestItem,
  HomeworkAssignmentItem,
  HomeworkSubmissionItem,
  LedgerColumnItem,
  LedgerEntryItem,
  MeritPointRecord,
  PublishedResultCard,
  StudyResourceItem,
  TestSubmissionItem,
} from '../shared/phase3Types.ts';
import {
  build20MeritPointSeed,
  buildExtraClassesAndSections,
  buildExtraDemoStudents,
  buildSeedPublishedResultCards,
} from './clientDemoSeed.ts';
import { buildPhase3Seed } from './phase3StoreSeed.ts';
import { buildRich30QuestionAssessments } from './richAssessmentSeed.ts';

export interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone?: string;
  role: Role;
  isActive: boolean;
  deletedAt: string | null;
  lastLoginAt: string | null;
  permissions?: SubAdminPermissionItem[];
  studentProfile?: {
    rollNumber: string;
    admissionNo: string;
    familyGroupId?: string;
    gradeName: string;
    sectionName: string;
    guardianName: string;
    guardianPhone: string;
    guardianEmail: string;
  };
}

export interface StoredFileAsset {
  id: string;
  originalName: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  category: string;
  isPublic: boolean;
  uploadedById: string | null;
  createdAt: string;
}

export interface SampleTestItem {
  id: string;
  title: string;
  subjectCode: string;
  subjectName: string;
  sectionName: string;
  isAiAssisted: boolean;
  durationMinutes: number;
  totalMarks: number;
  status: 'DRAFT' | 'PUBLISHED' | 'LOCKED';
  questionCount: number;
  teacherName: string;
}

interface CornerstoneDatabase {
  users: StoredUser[];
  sessions: AcademicSessionItem[];
  blogPosts: BlogPostItem[];
  galleryAlbums: GalleryAlbumItem[];
  achievements: AchievementItem[];
  announcements: AnnouncementItem[];
  admissions: AdmissionRecord[];
  inquiries: ContactInquiryRecord[];
  files: StoredFileAsset[];
  auditLogs: AuditLogRecord[];
  sampleTests: SampleTestItem[];
  // Phase 2 ERP collections
  classes: ClassGradeItem[];
  sections: SectionItem[];
  subjects: SubjectItem[];
  teacherAssignments: TeacherAssignmentItem[];
  enrollments: StudentEnrollmentRecord[];
  gradebookLedgers: GradebookLedgerItem[];
  timetableSlots: TimetableSlotItem[];
  attendanceRecords: AttendanceRecordItem[];
  leaveRequests: LeaveRequestItem[];
  feeStructures: FeeStructureItem[];
  feeInvoices: FeeInvoiceItem[];
  // Phase 3 Teacher/Student LMS & Ledger collections
  ledgerColumns: LedgerColumnItem[];
  ledgerEntries: LedgerEntryItem[];
  tests: FullTestItem[];
  testSubmissions: TestSubmissionItem[];
  studyResources: StudyResourceItem[];
  homeworkAssignments: HomeworkAssignmentItem[];
  homeworkSubmissions: HomeworkSubmissionItem[];
  aiUsage: AiUsageRecord[];
  publishedResultCards: PublishedResultCard[];
  meritPoints: MeritPointRecord[];
}

export type CornerstoneDatabaseSnapshot = CornerstoneDatabase;

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'cornerstone-db.json');

function buildInitialSeed(): CornerstoneDatabase {
  const hashSync = (pw: string) => bcrypt.hashSync(pw, 10);
  const studentHash = hashSync('Student@2026');
  const teacherHash = hashSync('Teacher@2026');

  const users: StoredUser[] = [
    {
      id: 'usr_super_admin',
      email: 'admin@cornerstoneschool.edu',
      passwordHash: hashSync('Admin@Cornerstone2026'),
      fullName: 'Dr. Eleanor Vance',
      phone: '+1 (555) 210-4001',
      role: 'SUPER_ADMIN',
      isActive: true,
      deletedAt: null,
      lastLoginAt: null,
    },
    {
      id: 'usr_sub_admin',
      email: 'registrar@cornerstoneschool.edu',
      passwordHash: hashSync('Registrar@2026'),
      fullName: 'Marcus Holloway',
      phone: '+1 (555) 210-4002',
      role: 'SUB_ADMIN',
      isActive: true,
      deletedAt: null,
      lastLoginAt: null,
      permissions: [
        { module: 'ADMISSIONS', canRead: true, canWrite: true, canDelete: false },
        { module: 'ACADEMICS', canRead: true, canWrite: true, canDelete: false },
        { module: 'ATTENDANCE', canRead: true, canWrite: true, canDelete: false },
        { module: 'FEES', canRead: true, canWrite: true, canDelete: false },
        { module: 'CMS', canRead: true, canWrite: true, canDelete: true },
      ],
    },
    {
      id: 'usr_teacher_1',
      email: 'dr.hannah.brooks@cornerstoneschool.edu',
      passwordHash: teacherHash,
      fullName: 'Dr. Hannah Brooks',
      phone: '+1 (555) 210-4110',
      role: 'TEACHER',
      isActive: true,
      deletedAt: null,
      lastLoginAt: null,
    },
    {
      id: 'usr_teacher_2',
      email: 'mr.tariq.mahmood@cornerstoneschool.edu',
      passwordHash: teacherHash,
      fullName: 'Tariq Mahmood',
      phone: '+1 (555) 210-4111',
      role: 'TEACHER',
      isActive: true,
      deletedAt: null,
      lastLoginAt: null,
    },
    {
      id: 'usr_student_1',
      email: 'amina.farooq@student.cornerstoneschool.edu',
      passwordHash: studentHash,
      fullName: 'Amina Farooq',
      role: 'STUDENT',
      isActive: true,
      deletedAt: null,
      lastLoginAt: null,
      studentProfile: {
        rollNumber: 'CS-26-1001',
        admissionNo: 'ADM-2023-104',
        familyGroupId: 'FAM-FAROOQ-2026',
        gradeName: 'Grade 10 — O-Level',
        sectionName: 'Cedar (A)',
        guardianName: 'Salman Farooq',
        guardianPhone: '+1 (555) 390-1122',
        guardianEmail: 'salman.farooq@example.com',
      },
    },
    {
      id: 'usr_student_2',
      email: 'zain.farooq@student.cornerstoneschool.edu',
      passwordHash: studentHash,
      fullName: 'Zain Farooq',
      role: 'STUDENT',
      isActive: true,
      deletedAt: null,
      lastLoginAt: null,
      studentProfile: {
        rollNumber: 'CS-26-0802',
        admissionNo: 'ADM-2024-219',
        familyGroupId: 'FAM-FAROOQ-2026',
        gradeName: 'Grade 8 — Middle School',
        sectionName: 'Oak (A)',
        guardianName: 'Salman Farooq',
        guardianPhone: '+1 (555) 390-1122',
        guardianEmail: 'salman.farooq@example.com',
      },
    },
    {
      id: 'usr_student_3',
      email: 'clara.bennett@student.cornerstoneschool.edu',
      passwordHash: studentHash,
      fullName: 'Clara Bennett',
      role: 'STUDENT',
      isActive: true,
      deletedAt: null,
      lastLoginAt: null,
      studentProfile: {
        rollNumber: 'CS-26-1003',
        admissionNo: 'ADM-2022-087',
        familyGroupId: 'FAM-BENNETT-2026',
        gradeName: 'Grade 10 — O-Level',
        sectionName: 'Cedar (A)',
        guardianName: 'Rachel Bennett',
        guardianPhone: '+1 (555) 390-2244',
        guardianEmail: 'rachel.bennett@example.com',
      },
    },
    {
      id: 'usr_student_4',
      email: 'omar.siddiqui@student.cornerstoneschool.edu',
      passwordHash: studentHash,
      fullName: 'Omar Siddiqui',
      role: 'STUDENT',
      isActive: true,
      deletedAt: null,
      lastLoginAt: null,
      studentProfile: {
        rollNumber: 'CS-26-1004',
        admissionNo: 'ADM-2023-141',
        familyGroupId: 'FAM-SIDDIQUI-2026',
        gradeName: 'Grade 10 — O-Level',
        sectionName: 'Cedar (A)',
        guardianName: 'Kamran Siddiqui',
        guardianPhone: '+1 (555) 390-3355',
        guardianEmail: 'kamran.siddiqui@example.com',
      },
    },
    {
      id: 'usr_student_5',
      email: 'maya.lin@student.cornerstoneschool.edu',
      passwordHash: studentHash,
      fullName: 'Maya Lin',
      role: 'STUDENT',
      isActive: true,
      deletedAt: null,
      lastLoginAt: null,
      studentProfile: {
        rollNumber: 'CS-26-0805',
        admissionNo: 'ADM-2024-262',
        familyGroupId: 'FAM-LIN-2026',
        gradeName: 'Grade 8 — Middle School',
        sectionName: 'Oak (A)',
        guardianName: 'David Lin',
        guardianPhone: '+1 (555) 390-4466',
        guardianEmail: 'david.lin@example.com',
      },
    },
  ];

  const sessions: AcademicSessionItem[] = [
    {
      id: 'sess_2026_2027',
      code: '2026-2027',
      name: 'Academic Year 2026–2027',
      startDate: '2026-08-24',
      endDate: '2027-06-15',
      status: 'ACTIVE',
      isActive: true,
    },
    {
      id: 'sess_2025_2026',
      code: '2025-2026',
      name: 'Academic Year 2025–2026',
      startDate: '2025-08-25',
      endDate: '2026-06-12',
      status: 'ARCHIVED',
      isActive: false,
    },
  ];

  const blogPosts: BlogPostItem[] = [
    {
      id: 'post_1',
      slug: 'inquiry-led-science-new-west-wing-laboratories',
      title: 'Inquiry-Led Science: Inside Our Renovated West Wing Laboratories',
      excerpt:
        'How dedicated optics, robotics, and wet-chemistry studios are transforming practical O-Level and Middle School scientific inquiry.',
      content: `This autumn, Cornerstone School formally opened the West Wing Science & Fabrication Studios—four sunlit oak-and-glass laboratories designed around collaborative experimental inquiry rather than passive lecture rows.

Every student from Grade 6 upward spends at least four weekly hours designing hypotheses, calibrating precision optical sensors, and defending hand-written lab notebooks in small faculty seminars. Instead of treating practical experiments as isolated exam rehearsals, our curriculum embeds experimental design into every unit.

The robotics bay connects directly to the physics workbench, allowing Grade 9 and Grade 10 O-Level cohorts to pair theoretical mechanics with embedded microcontrollers and structural load testing.

Early findings from our autumn diagnostic cycle already show a 28% rise in independent lab design scores and record student participation in the Regional Physics & Robotics Olympiad.`,
      coverImage: '/src/assets/images/science_innovation_lab_1798102096442.jpg',
      category: 'Academics',
      authorName: 'Dr. Hannah Brooks',
      authorRole: 'Chair of Physical Sciences',
      readMinutes: 5,
      seoTitle: 'Inquiry-Led Science: Inside Our West Wing Laboratories | Cornerstone School',
      seoDescription:
        'Discover how Cornerstone School’s new West Wing laboratories integrate physics, robotics, and collaborative experimental inquiry.',
      isFeatured: true,
      publishedAt: '2026-11-12',
    },
    {
      id: 'post_2',
      slug: 'cultivating-deep-reading-in-an-age-of-speed',
      title: 'Cultivating Deep Reading in an Age of Constant Notifications',
      excerpt:
        'Why our Upper Library preserves 45 minutes of daily unhurried reading and primary-text seminar discussion across every grade.',
      content: `Walk through the Cornerstone Reading Hall at ten o’clock on a Tuesday morning and you will hear only turning pages, quiet fountain-pen notes, and the soft cadence of seminar dialogue in the side alcove.

Our faculty believes sustained attention is an ethical and intellectual habit that must be practiced deliberately. Rather than rejecting modern research tools, we separate structured digital inquiry periods from device-free primary-text reading.

Across Primary, Middle, and High School, students maintain a Commonplace Journal—recording passages, counterarguments, and historical annotations that anchor their written essays and oral defenses.

Parents frequently remark that these calm, unhurried studio routines carry naturally into independent evening study at home.`,
      coverImage: '/src/assets/images/library_reading_hall_1798102097597.jpg',
      category: 'Editorial',
      authorName: 'Dr. Eleanor Vance',
      authorRole: 'Principal & Head of School',
      readMinutes: 6,
      seoTitle: 'Cultivating Deep Reading | Cornerstone School Journal',
      seoDescription:
        'Principal Dr. Eleanor Vance reflects on daily quiet reading seminars and building sustained intellectual focus.',
      isFeatured: false,
      publishedAt: '2026-10-28',
    },
    {
      id: 'post_3',
      slug: 'cornerstone-scholars-national-olympiad-honors',
      title: 'Cornerstone Scholars Earn Four Gold Distinctions at National Olympiads',
      excerpt:
        'Senior and Middle School delegates bring home top national awards in Mathematics, Experimental Physics, and Parliamentary Debate.',
      content: `Competing against 140 schools nationwide, Cornerstone School’s academic delegation earned four Gold Distinctions alongside the Overall Collegiality Citation.

Grade 10 scholar Amina Farooq placed first nationally in Experimental Physics after completing a three-hour optical interference practical, while our Middle School Robotics quartet won Best Engineering Documentation.

In Parliamentary Debate, Cornerstone speakers advanced undefeated through five preliminary rounds on climate policy and public infrastructure ethics.

Weekly mentoring circles led by returning alumni and department chairs will resume next month as preparations begin for the Spring Invitational.`,
      coverImage: '/src/assets/images/campus_hero_architecture_1798102095148.jpg',
      category: 'Achievements',
      authorName: 'Marcus Holloway',
      authorRole: 'Office of Academic Affairs',
      readMinutes: 4,
      seoTitle: 'National Olympiad Gold Distinctions | Cornerstone School',
      seoDescription:
        'Cornerstone School students capture four Gold Distinctions at the National Science, Mathematics, and Debate Olympiads.',
      isFeatured: false,
      publishedAt: '2026-10-14',
    },
    {
      id: 'post_4',
      slug: 'autumn-studio-exhibition-ceramics-and-plein-air',
      title: 'Autumn Studio Exhibition: Ceramics, Architecture & Plein Air Studies',
      excerpt:
        'Over ninety student works went on view in the North Atelier, celebrating craftsmanship, patient observation, and visual storytelling.',
      content: `The annual Autumn Studio Exhibition welcomed families, alumni, and visiting sculptors to celebrate original student work from Pre-School through Grade 10.

Highlights included wheel-thrown stoneware vessels fired in our campus kiln, botanical ink studies drawn beneath the courtyard oaks, and timber bridge scale models built in partnership with the Mathematics faculty.

Visual arts at Cornerstone are never treated as an afterthought—they train precision of sight, material empathy, and patience that enrich every scientific and literary discipline.`,
      coverImage: '/src/assets/images/arts_auditorium_studio_1798102099691.jpg',
      category: 'Campus Life',
      authorName: 'Tariq Mahmood',
      authorRole: 'Director of Humanities & Arts',
      readMinutes: 4,
      seoTitle: 'Autumn Studio Exhibition | Cornerstone School Journal',
      seoDescription:
        'Explore ninety student ceramics, drawings, and architectural models showcased in the North Fine Arts Atelier.',
      isFeatured: false,
      publishedAt: '2026-09-30',
    },
  ];

  const galleryAlbums: GalleryAlbumItem[] = buildEventGalleryAlbums();

  const achievements: AchievementItem[] = [
    {
      id: 'ach_1',
      title: 'Cambridge Outstanding Learner — Top in Region (Physics)',
      recipientName: 'Amina Farooq · Grade 10',
      category: 'ACADEMIC',
      year: 2026,
      awardLevel: 'Regional Distinction',
      summary:
        'Achieved 98.4% overall distinction across Physics, Additional Mathematics, and Chemistry in the regional examination board.',
      imageUrl: '/src/assets/images/science_innovation_lab_1798102096442.jpg',
      isHighlighted: true,
    },
    {
      id: 'ach_2',
      title: 'National Mathematics & Robotics Olympiad Gold Medalist',
      recipientName: 'Omar Siddiqui & West Wing Robotics Quartet',
      category: 'OLYMPIAD',
      year: 2026,
      awardLevel: 'National 1st Place',
      summary:
        'Built and programmed an autonomous soil-moisture telemetry rover that outperformed 140 national school entries.',
      imageUrl: '/src/assets/images/science_innovation_lab_1798102096442.jpg',
      isHighlighted: true,
    },
    {
      id: 'ach_3',
      title: 'Inter-School Track & Field Championship Shield',
      recipientName: 'Cornerstone Varsity Athletics Squad',
      category: 'SPORTS',
      year: 2026,
      awardLevel: 'Regional Champions',
      summary:
        'Secured 11 podium finishes across 4x400m relay, 1500m middle-distance, and high jump at the Autumn Invitational.',
      imageUrl: '/src/assets/images/sports_athletics_complex_1798102098255.jpg',
      isHighlighted: true,
    },
    {
      id: 'ach_4',
      title: 'Matric Board Merit Scholarship — 1st Position Overall',
      recipientName: 'Clara Bennett · Class of 2026',
      category: 'ACADEMIC',
      year: 2026,
      awardLevel: 'Board Topper',
      summary:
        'Awarded the Governor’s Academic Medal with 1,078 / 1,100 aggregate marks and full university tuition waiver.',
      imageUrl: '/src/assets/images/library_reading_hall_1798102097597.jpg',
      isHighlighted: true,
    },
    {
      id: 'ach_5',
      title: 'International Youth Debate & Model UN Best Delegation',
      recipientName: 'Middle & Senior Rhetoric Society',
      category: 'OLYMPIAD',
      year: 2025,
      awardLevel: 'Best Delegation',
      summary:
        'Won Best Position Paper and Best Speaker citations across Environmental Policy and Human Rights committees.',
      imageUrl: '/src/assets/images/campus_hero_architecture_1798102095148.jpg',
      isHighlighted: false,
    },
    {
      id: 'ach_6',
      title: 'Global Clean-Water Engineering Fellow',
      recipientName: 'Dr. Nadia Qureshi · Alumna, Class of 2018',
      category: 'ALUMNI',
      year: 2025,
      awardLevel: 'Alumni Spotlight',
      summary:
        'Following First-Class Honors in Civil Engineering, Nadia leads community solar-desalination installations across arid regions.',
      imageUrl: '/src/assets/images/arts_auditorium_studio_1798102099691.jpg',
      isHighlighted: true,
    },
  ];

  const announcements: AnnouncementItem[] = [
    {
      id: 'ann_1',
      title: 'Admissions Open for Academic Session 2027–2028',
      body: 'Online applications for Pre-School through Grade 10 (O-Level & Matric) are now open. Early-decision entrance assessments take place February 14.',
      category: 'Admissions',
      targetRole: null,
      isPinned: true,
      publishedAt: '2026-12-18',
    },
    {
      id: 'ann_2',
      title: 'Winter Parent–Faculty Academic Review Week',
      body: 'Individual 20-minute student progress reviews run January 18–22. Families may confirm preferred morning or afternoon slots via the Registrar Office.',
      category: 'Academic Calendar',
      targetRole: null,
      isPinned: false,
      publishedAt: '2026-12-14',
    },
    {
      id: 'ann_3',
      title: 'Campus Open House & Science Lab Showcase',
      body: 'Prospective parents and students are invited to tour the West Wing Science Studios and Reading Hall on Saturday, January 10 at 10:00 AM.',
      category: 'Event',
      targetRole: null,
      isPinned: false,
      publishedAt: '2026-12-10',
    },
    {
      id: 'ann_4',
      title: 'Mid-Term Physics Diagnostic Published in LMS',
      body: 'Grade 10 Cedar (A) scholars can review the syllabus blueprint and sample rubric ahead of next Tuesday’s 45-minute assessment.',
      category: 'Academics',
      targetRole: 'STUDENT',
      isPinned: false,
      publishedAt: '2026-12-20',
    },
  ];

  const admissions: AdmissionRecord[] = [
    {
      id: 'adm_seed_1',
      referenceId: 'CS-2026-8412',
      applicantName: 'Layla Mansoor',
      dateOfBirth: '2014-05-19',
      gender: 'Female',
      applyingForGrade: 'Middle School (Grades 6–8)',
      previousSchool: 'Greenwood Preparatory Academy',
      guardianName: 'Tariq Mansoor',
      guardianPhone: '+1 (555) 480-9120',
      guardianEmail: 'tariq.mansoor@example.com',
      address: '418 Sycamore Terrace, Oakridge',
      statement: 'Layla enjoys mathematics puzzles, choral music, and outdoor botany.',
      status: 'TEST_SCHEDULED',
      statusNote:
        'Entrance assessment & family campus tour confirmed for Saturday, January 17 at 09:30 AM in the West Wing.',
      createdAt: '2026-12-12T10:15:00.000Z',
      updatedAt: '2026-12-19T14:30:00.000Z',
    },
    {
      id: 'adm_seed_2',
      referenceId: 'CS-2026-8429',
      applicantName: 'Ethan Mercer',
      dateOfBirth: '2011-09-04',
      gender: 'Male',
      applyingForGrade: 'High School — O-Level (Grades 9–10)',
      previousSchool: 'St. Jude Grammar School',
      guardianName: 'Claire Mercer',
      guardianPhone: '+1 (555) 480-3318',
      guardianEmail: 'claire.mercer@example.com',
      address: '72 Elmwood Avenue, Brookside',
      statement: 'Applying for the O-Level Sciences & Robotics pathway.',
      status: 'UNDER_REVIEW',
      statusNote: 'Academic transcripts verified. Application is with the High School Admissions Committee.',
      createdAt: '2026-12-18T09:05:00.000Z',
      updatedAt: '2026-12-21T11:20:00.000Z',
    },
  ];

  const inquiries: ContactInquiryRecord[] = [
    {
      id: 'inq_seed_1',
      fullName: 'Farah Al-Mansoor',
      email: 'farah.almansoor@example.com',
      phone: '+1 (555) 602-7741',
      department: 'Admissions Office',
      subject: 'Campus tour availability for Grade 6 transfer',
      message: 'We are relocating in February and would love to schedule a morning campus visit for our daughter.',
      status: 'IN_PROGRESS',
      createdAt: '2026-12-20T13:10:00.000Z',
    },
  ];

  const sampleTests: SampleTestItem[] = [
    {
      id: 'tst_physics_01',
      title: 'Mid-Term Physics & Kinematics Diagnostic',
      subjectCode: 'PHY-10',
      subjectName: 'Physics & Experimental Mechanics',
      sectionName: 'Grade 10 · Cedar (A)',
      isAiAssisted: true,
      durationMinutes: 45,
      totalMarks: 30,
      status: 'PUBLISHED',
      questionCount: 3,
      teacherName: 'Dr. Hannah Brooks',
    },
  ];

  const auditLogs: AuditLogRecord[] = [
    {
      id: 'aud_1',
      actorName: 'Dr. Eleanor Vance',
      action: 'SESSION_ACTIVATED',
      entityType: 'AcademicSession',
      entityId: '2026-2027',
      createdAt: '2026-12-15T08:00:00.000Z',
    },
    {
      id: 'aud_2',
      actorName: 'Marcus Holloway',
      action: 'ADMISSION_STATUS_UPDATED',
      entityType: 'AdmissionApplication',
      entityId: 'CS-2026-8412',
      createdAt: '2026-12-19T14:30:00.000Z',
    },
  ];

  const phase2 = buildPhase2Seed();
  const { extraClasses, extraSections } = buildExtraClassesAndSections();
  const { extraStudents, extraEnrollments } = buildExtraDemoStudents(studentHash);

  return {
    users: [...users, ...extraStudents],
    sessions,
    blogPosts,
    galleryAlbums,
    achievements,
    announcements,
    admissions,
    inquiries,
    files: [],
    auditLogs,
    sampleTests,
    ...phase2,
    classes: [...phase2.classes, ...extraClasses].sort((a, b) => a.orderIndex - b.orderIndex),
    sections: [...phase2.sections, ...extraSections],
    enrollments: [...phase2.enrollments, ...extraEnrollments],
    ...buildPhase3Seed(),
  };
}

class SchoolStore {
  private db: CornerstoneDatabase;

  constructor() {
    this.db = this.load();
  }

  getDb(): CornerstoneDatabase {
    return this.db;
  }

  persistDb(): void {
    this.persist(this.db);
  }

  private load(): CornerstoneDatabase {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<CornerstoneDatabase>;
        if (parsed && Array.isArray(parsed.users) && parsed.users.length > 0) {
          // Seamlessly hydrate Phase 2, Phase 3 & Client-Overview 20-section/30-question collections
          const phase2 = buildPhase2Seed();
          const phase3 = buildPhase3Seed();
          let upgraded = false;
          const hydrated = { ...parsed } as CornerstoneDatabase;
          const p2Keys = Object.keys(phase2) as Array<keyof typeof phase2>;
          for (const key of p2Keys) {
            if (!Array.isArray(hydrated[key])) {
              // @ts-expect-error dynamic hydration of typed seed collection
              hydrated[key] = phase2[key];
              upgraded = true;
            }
          }
          const p3Keys = Object.keys(phase3) as Array<keyof typeof phase3>;
          for (const key of p3Keys) {
            if (!Array.isArray(hydrated[key])) {
              // @ts-expect-error dynamic hydration of typed seed collection
              hydrated[key] = phase3[key];
              upgraded = true;
            }
          }

          // Ensure 20 sections + extra classes exist
          const { extraClasses, extraSections } = buildExtraClassesAndSections();
          for (const cls of extraClasses) {
            if (!hydrated.classes.some((c) => c.id === cls.id)) {
              hydrated.classes.push(cls);
              upgraded = true;
            }
          }
          for (const sec of extraSections) {
            if (!hydrated.sections.some((s) => s.id === sec.id)) {
              hydrated.sections.push(sec);
              upgraded = true;
            }
          }

          // Ensure 20 demo students + enrollments exist
          const existingStudentHash =
            hydrated.users.find((u) => u.id === 'usr_student_1')?.passwordHash ||
            bcrypt.hashSync('Student@2026', 10);
          const { extraStudents, extraEnrollments } = buildExtraDemoStudents(existingStudentHash);
          for (const st of extraStudents) {
            if (!hydrated.users.some((u) => u.id === st.id || u.email === st.email)) {
              hydrated.users.push(st);
              upgraded = true;
            }
          }
          for (const enr of extraEnrollments) {
            if (!hydrated.enrollments.some((e) => e.id === enr.id)) {
              hydrated.enrollments.push(enr);
              upgraded = true;
            }
          }

          // Ensure 30 rich visual Quizizz / Labeling / Long assessments exist
          const richTests = buildRich30QuestionAssessments();
          for (const rt of [...richTests].reverse()) {
            if (!hydrated.tests.some((t) => t.id === rt.id)) {
              hydrated.tests.unshift(rt);
              upgraded = true;
            }
          }

          // Ensure 20 merit points & seed published results exist
          if (!Array.isArray(hydrated.meritPoints) || hydrated.meritPoints.length < 20) {
            const seedPts = build20MeritPointSeed();
            hydrated.meritPoints = Array.isArray(hydrated.meritPoints) ? hydrated.meritPoints : [];
            for (const pt of seedPts) {
              if (!hydrated.meritPoints.some((m) => m.id === pt.id)) {
                hydrated.meritPoints.push(pt);
                upgraded = true;
              }
            }
          }
          if (!Array.isArray(hydrated.publishedResultCards) || hydrated.publishedResultCards.length === 0) {
            hydrated.publishedResultCards = buildSeedPublishedResultCards();
            upgraded = true;
          }

          // Upgrade event gallery to the 6 Event Sections with all 30 user-uploaded photos while preserving custom admin uploads
          const hasCuratedUserGallery =
            Array.isArray(hydrated.galleryAlbums) &&
            hydrated.galleryAlbums.some((a) => a.id === 'alb_mountain_expeditions');
          if (!hasCuratedUserGallery) {
            const eventSeed = buildEventGalleryAlbums();
            const customUploaded = (hydrated.galleryAlbums || []).flatMap((a) =>
              a.items.filter((i) => i.imageUrl.startsWith('/api/files/')),
            );
            if (customUploaded.length > 0 && eventSeed[0]) {
              for (const cu of customUploaded) {
                eventSeed[0].items.unshift({ ...cu, albumId: eventSeed[0].id });
              }
            }
            hydrated.galleryAlbums = eventSeed;
            upgraded = true;
          }

          // Ensure Registrar Sub-Admin has TIMETABLE & FEES read/write in upgraded stores too
          const subAdmin = hydrated.users.find((u) => u.id === 'usr_sub_admin');
          if (subAdmin && Array.isArray(subAdmin.permissions)) {
            if (!subAdmin.permissions.some((p) => p.module === 'TIMETABLE')) {
              subAdmin.permissions.push({ module: 'TIMETABLE', canRead: true, canWrite: true, canDelete: false });
              upgraded = true;
            }
            const feesPerm = subAdmin.permissions.find((p) => p.module === 'FEES');
            if (!feesPerm) {
              subAdmin.permissions.push({ module: 'FEES', canRead: true, canWrite: true, canDelete: false });
              upgraded = true;
            } else if (!feesPerm.canRead || !feesPerm.canWrite) {
              feesPerm.canRead = true;
              feesPerm.canWrite = true;
              upgraded = true;
            }
          }

          // Hydrate January 2027 payable challan for Amina Farooq & sample Easypaisa/JazzCash pending slips
          if (Array.isArray(hydrated.feeInvoices)) {
            const freshPhase2 = buildPhase2Seed();
            for (const seedInv of freshPhase2.feeInvoices) {
              if (
                (seedInv.id === 'inv_6' || seedInv.id === 'inv_7') &&
                !hydrated.feeInvoices.some((inv) => inv.id === seedInv.id)
              ) {
                hydrated.feeInvoices.unshift(seedInv);
                upgraded = true;
              }
            }
            const existingInv5 = hydrated.feeInvoices.find((inv) => inv.id === 'inv_5');
            if (existingInv5 && existingInv5.status === 'PENDING' && !existingInv5.paymentProof) {
              const seedInv5 = freshPhase2.feeInvoices.find((inv) => inv.id === 'inv_5');
              if (seedInv5?.paymentProof) {
                existingInv5.status = 'PENDING_VERIFICATION';
                existingInv5.paymentProof = seedInv5.paymentProof;
                upgraded = true;
              }
            }
          }

          if (upgraded) {
            this.persist(hydrated);
          }
          return hydrated;
        }
      }
    } catch (err) {
      console.error('Could not read local store; re-seeding initial data:', err);
    }
    const seeded = buildInitialSeed();
    this.persist(seeded);
    return seeded;
  }

  private persist(data: CornerstoneDatabase): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to persist store:', err);
    }
  }

  toPublicUser(u: StoredUser): UserPublic {
    return {
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      phone: u.phone,
      role: u.role,
      isActive: u.isActive,
      permissions: u.permissions,
      studentProfile: u.studentProfile
        ? {
            rollNumber: u.studentProfile.rollNumber,
            admissionNo: u.studentProfile.admissionNo,
            familyGroupId: u.studentProfile.familyGroupId,
            gradeName: u.studentProfile.gradeName,
            sectionName: u.studentProfile.sectionName,
            guardianName: u.studentProfile.guardianName,
          }
        : undefined,
    };
  }

  findUserByEmail(email: string): StoredUser | undefined {
    const normalized = email.trim().toLowerCase();
    return this.db.users.find(
      (u) => u.email.toLowerCase() === normalized && u.isActive && !u.deletedAt,
    );
  }

  findUserById(id: string): StoredUser | undefined {
    return this.db.users.find((u) => u.id === id && u.isActive && !u.deletedAt);
  }

  recordLogin(userId: string): void {
    const user = this.db.users.find((u) => u.id === userId);
    if (user) {
      user.lastLoginAt = new Date().toISOString();
      this.appendAuditLog(user.fullName, 'USER_SIGN_IN', 'User', user.id);
      this.persist(this.db);
    }
  }

  appendAuditLog(actorName: string, action: string, entityType: string, entityId?: string): void {
    this.db.auditLogs.unshift({
      id: `aud_${crypto.randomBytes(6).toString('hex')}`,
      actorName,
      action,
      entityType,
      entityId,
      createdAt: new Date().toISOString(),
    });
    if (this.db.auditLogs.length > 300) {
      this.db.auditLogs.length = 300;
    }
  }

  // ============================================================================
  // PHASE 2 RBAC HELPER
  // ============================================================================
  hasModulePermission(
    userId: string,
    module: PermissionModule,
    level: 'read' | 'write' | 'delete',
  ): boolean {
    const user = this.findUserById(userId);
    if (!user) return false;
    if (user.role === 'SUPER_ADMIN') return true;
    if (user.role !== 'SUB_ADMIN') return false;
    if (module === 'AUDIT_LOGS') return false; // Audit logs strictly Super Admin
    const perm = (user.permissions || []).find((p) => p.module === module);
    if (!perm) return false;
    if (level === 'read') return perm.canRead;
    if (level === 'write') return perm.canWrite;
    return perm.canDelete;
  }

  // ============================================================================
  // PHASE 2 DASHBOARD OVERVIEW
  // ============================================================================
  getAdminDashboardOverview() {
    const activeUsers = this.db.users.filter((u) => !u.deletedAt && u.isActive);
    const students = activeUsers.filter((u) => u.role === 'STUDENT');
    const teachers = activeUsers.filter((u) => u.role === 'TEACHER');
    const pendingAdmissions = this.db.admissions.filter(
      (a) => !['ACCEPTED', 'REJECTED'].includes(a.status),
    ).length;

    const latestDate =
      this.db.attendanceRecords
        .map((r) => r.date)
        .sort()
        .at(-1) || new Date().toISOString().slice(0, 10);
    const latestDayRecords = this.db.attendanceRecords.filter((r) => r.date === latestDate);
    const presentToday = latestDayRecords.filter(
      (r) => r.status === 'PRESENT' || r.status === 'LATE',
    ).length;
    const todayAttendancePct =
      latestDayRecords.length > 0
        ? Math.round((presentToday / latestDayRecords.length) * 100)
        : 100;

    const totalCollected = this.db.feeInvoices.reduce((acc, inv) => acc + inv.amountPaid, 0);
    const totalOverdue = this.db.feeInvoices
      .filter((inv) => inv.status === 'OVERDUE' || inv.status === 'PENDING' || inv.status === 'PARTIAL')
      .reduce((acc, inv) => acc + Math.max(0, inv.netPayable - inv.amountPaid), 0);

    // Attendance trend by date (last 7 recorded dates)
    const uniqueDates = Array.from(new Set(this.db.attendanceRecords.map((r) => r.date)))
      .sort()
      .slice(-7);
    const attendanceSeries = uniqueDates.map((d) => {
      const dayRecs = this.db.attendanceRecords.filter((r) => r.date === d);
      const present = dayRecs.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
      const pct = dayRecs.length > 0 ? Math.round((present / dayRecs.length) * 100) : 0;
      return { date: d.slice(5), attendancePct: pct, present, total: dayRecs.length };
    });

    // Monthly fee chart (seeded trend + current live billing month totals)
    const feeSeries = [
      { month: 'Sep', collected: 3180, overdue: 240 },
      { month: 'Oct', collected: 3420, overdue: 190 },
      { month: 'Nov', collected: 3310, overdue: 310 },
      { month: 'Dec', collected: totalCollected, overdue: totalOverdue },
    ];

    const pendingLeaves = this.db.leaveRequests.filter((l) => l.status === 'PENDING').length;

    return {
      activeSession: this.db.sessions.find((s) => s.isActive) || this.db.sessions[0],
      kpis: {
        totalStudents: students.length,
        activeTeachers: teachers.length,
        todayAttendancePct,
        latestAttendanceDate: latestDate,
        pendingAdmissions,
        pendingLeaves,
        monthlyCollected: totalCollected,
        monthlyOverdue: totalOverdue,
      },
      attendanceSeries,
      feeSeries,
      recentAdmissions: this.db.admissions.slice(0, 5),
      recentAuditLogs: this.db.auditLogs.slice(0, 8),
    };
  }

  // ============================================================================
  // PHASE 2 MODULE 2: USERS, ROLES, PERMISSIONS & SIBLING GROUPS
  // ============================================================================
  listUsers(includeArchived = false) {
    return this.db.users
      .filter((u) => (includeArchived ? true : !u.deletedAt))
      .map((u) => ({
        ...this.toPublicUser(u),
        deletedAt: u.deletedAt,
        lastLoginAt: u.lastLoginAt,
        guardianPhone: u.studentProfile?.guardianPhone,
        guardianEmail: u.studentProfile?.guardianEmail,
      }));
  }

  createUser(
    actorName: string,
    input: {
      fullName: string;
      email: string;
      phone?: string;
      role: Role;
      password: string;
      studentProfile?: {
        rollNumber: string;
        admissionNo: string;
        familyGroupId?: string;
        gradeName: string;
        sectionName: string;
        guardianName: string;
        guardianPhone?: string;
        guardianEmail?: string;
      };
    },
  ) {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (this.db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error('A user with this email address already exists.');
    }

    const newUser: StoredUser = {
      id: `usr_${crypto.randomBytes(5).toString('hex')}`,
      email: normalizedEmail,
      passwordHash: bcrypt.hashSync(input.password, 10),
      fullName: input.fullName.trim(),
      phone: input.phone?.trim() || undefined,
      role: input.role,
      isActive: true,
      deletedAt: null,
      lastLoginAt: null,
      permissions:
        input.role === 'SUB_ADMIN'
          ? [
              { module: 'ADMISSIONS', canRead: true, canWrite: false, canDelete: false },
              { module: 'ATTENDANCE', canRead: true, canWrite: false, canDelete: false },
            ]
          : undefined,
      studentProfile:
        input.role === 'STUDENT' && input.studentProfile
          ? {
              rollNumber: input.studentProfile.rollNumber.trim(),
              admissionNo: input.studentProfile.admissionNo.trim(),
              familyGroupId: input.studentProfile.familyGroupId?.trim() || undefined,
              gradeName: input.studentProfile.gradeName.trim(),
              sectionName: input.studentProfile.sectionName.trim(),
              guardianName: input.studentProfile.guardianName.trim(),
              guardianPhone: input.studentProfile.guardianPhone?.trim() || '',
              guardianEmail: input.studentProfile.guardianEmail?.trim() || '',
            }
          : undefined,
    };

    this.db.users.unshift(newUser);

    if (newUser.role === 'STUDENT' && newUser.studentProfile) {
      const activeSession = this.db.sessions.find((s) => s.isActive) || this.db.sessions[0];
      this.db.enrollments.unshift({
        id: `enr_${crypto.randomBytes(5).toString('hex')}`,
        studentId: newUser.id,
        studentName: newUser.fullName,
        rollNumber: newUser.studentProfile.rollNumber,
        sessionId: activeSession.id,
        sessionCode: activeSession.code,
        gradeName: newUser.studentProfile.gradeName,
        sectionName: newUser.studentProfile.sectionName,
        status: 'ACTIVE',
      });
    }

    this.appendAuditLog(actorName, `USER_CREATED (${newUser.role})`, 'User', newUser.id);
    this.persist(this.db);
    return this.toPublicUser(newUser);
  }

  updateUser(
    actorName: string,
    targetId: string,
    patch: {
      fullName?: string;
      phone?: string;
      role?: Role;
      isActive?: boolean;
      studentProfile?: {
        rollNumber?: string;
        familyGroupId?: string;
        gradeName?: string;
        sectionName?: string;
        guardianName?: string;
        guardianPhone?: string;
      };
    },
  ) {
    const user = this.db.users.find((u) => u.id === targetId);
    if (!user) throw new Error('User record not found.');

    const prevRole = user.role;
    if (patch.fullName !== undefined) user.fullName = patch.fullName.trim();
    if (patch.phone !== undefined) user.phone = patch.phone.trim() || undefined;
    if (patch.role !== undefined) {
      user.role = patch.role;
      if (patch.role === 'SUB_ADMIN' && !user.permissions) {
        user.permissions = [{ module: 'ADMISSIONS', canRead: true, canWrite: false, canDelete: false }];
      }
    }
    if (patch.isActive !== undefined) {
      user.isActive = patch.isActive;
      if (patch.isActive) user.deletedAt = null;
    }
    if (patch.studentProfile && user.studentProfile) {
      if (patch.studentProfile.rollNumber !== undefined)
        user.studentProfile.rollNumber = patch.studentProfile.rollNumber.trim();
      if (patch.studentProfile.familyGroupId !== undefined)
        user.studentProfile.familyGroupId = patch.studentProfile.familyGroupId.trim() || undefined;
      if (patch.studentProfile.gradeName !== undefined)
        user.studentProfile.gradeName = patch.studentProfile.gradeName.trim();
      if (patch.studentProfile.sectionName !== undefined)
        user.studentProfile.sectionName = patch.studentProfile.sectionName.trim();
      if (patch.studentProfile.guardianName !== undefined)
        user.studentProfile.guardianName = patch.studentProfile.guardianName.trim();
      if (patch.studentProfile.guardianPhone !== undefined)
        user.studentProfile.guardianPhone = patch.studentProfile.guardianPhone.trim();
    }

    const action =
      prevRole !== user.role ? `USER_ROLE_CHANGED (${prevRole} -> ${user.role})` : 'USER_UPDATED';
    this.appendAuditLog(actorName, action, 'User', user.id);
    this.persist(this.db);
    return this.toPublicUser(user);
  }

  softDeleteUser(actorName: string, targetId: string, actorId: string) {
    if (targetId === actorId) {
      throw new Error('You cannot archive your own active administrator account.');
    }
    const user = this.db.users.find((u) => u.id === targetId);
    if (!user) throw new Error('User not found.');
    user.isActive = false;
    user.deletedAt = new Date().toISOString();
    this.appendAuditLog(actorName, 'USER_SOFT_DELETED', 'User', user.id);
    this.persist(this.db);
    return this.toPublicUser(user);
  }

  updateSubAdminPermissions(
    actorName: string,
    targetId: string,
    permissions: SubAdminPermissionItem[],
  ) {
    const user = this.db.users.find((u) => u.id === targetId);
    if (!user) throw new Error('User not found.');
    if (user.role !== 'SUB_ADMIN') {
      throw new Error('Granular module permissions apply only to SUB_ADMIN accounts.');
    }
    // Enforce rule: if write or delete is true, canRead is implicitly true; AUDIT_LOGS cannot be granted to SUB_ADMIN
    user.permissions = permissions
      .filter((p) => p.module !== 'AUDIT_LOGS')
      .map((p) => ({
        module: p.module,
        canRead: p.canRead || p.canWrite || p.canDelete,
        canWrite: p.canWrite,
        canDelete: p.canDelete,
      }));
    this.appendAuditLog(actorName, 'SUB_ADMIN_PERMISSIONS_UPDATED', 'User', user.id);
    this.persist(this.db);
    return this.toPublicUser(user);
  }

  bulkImportStudents(
    actorName: string,
    rows: Array<{
      fullName: string;
      email: string;
      rollNumber: string;
      gradeName: string;
      sectionName: string;
      guardianName: string;
      guardianPhone: string;
      familyGroupId?: string;
    }>,
  ) {
    const created: Array<{ fullName: string; email: string; rollNumber: string; tempPassword: string }> = [];
    const skipped: Array<{ email: string; reason: string }> = [];
    const activeSession = this.db.sessions.find((s) => s.isActive) || this.db.sessions[0];

    for (const row of rows) {
      const normalized = row.email.trim().toLowerCase();
      if (this.db.users.some((u) => u.email.toLowerCase() === normalized)) {
        skipped.push({ email: normalized, reason: 'Email already exists' });
        continue;
      }
      const tempPassword = `CS-${crypto.randomBytes(3).toString('hex').toUpperCase()}!`;
      const admNo = `ADM-${new Date().getFullYear()}-${crypto.randomInt(300, 999)}`;
      const newUser: StoredUser = {
        id: `usr_${crypto.randomBytes(5).toString('hex')}`,
        email: normalized,
        passwordHash: bcrypt.hashSync(tempPassword, 10),
        fullName: row.fullName.trim(),
        role: 'STUDENT',
        isActive: true,
        deletedAt: null,
        lastLoginAt: null,
        studentProfile: {
          rollNumber: row.rollNumber.trim(),
          admissionNo: admNo,
          familyGroupId: row.familyGroupId?.trim() || undefined,
          gradeName: row.gradeName.trim(),
          sectionName: row.sectionName.trim(),
          guardianName: row.guardianName.trim(),
          guardianPhone: row.guardianPhone.trim(),
          guardianEmail: '',
        },
      };
      this.db.users.unshift(newUser);
      this.db.enrollments.unshift({
        id: `enr_${crypto.randomBytes(5).toString('hex')}`,
        studentId: newUser.id,
        studentName: newUser.fullName,
        rollNumber: row.rollNumber.trim(),
        sessionId: activeSession.id,
        sessionCode: activeSession.code,
        gradeName: row.gradeName.trim(),
        sectionName: row.sectionName.trim(),
        status: 'ACTIVE',
      });
      created.push({
        fullName: newUser.fullName,
        email: newUser.email,
        rollNumber: row.rollNumber.trim(),
        tempPassword,
      });
    }

    if (created.length > 0) {
      this.appendAuditLog(
        actorName,
        `BULK_STUDENT_IMPORT (${created.length} enrolled)`,
        'User',
        activeSession.code,
      );
      this.persist(this.db);
    }

    return { created, skipped };
  }

  // ============================================================================
  // PHASE 2 MODULE 3: ACADEMICS, PROMOTION & GRADEBOOK LOCKS
  // ============================================================================
  getAcademicsData() {
    const teachers = this.db.users
      .filter((u) => u.role === 'TEACHER' && !u.deletedAt && u.isActive)
      .map((u) => this.toPublicUser(u));
    const students = this.db.users
      .filter((u) => u.role === 'STUDENT' && !u.deletedAt && u.isActive)
      .map((u) => this.toPublicUser(u));

    return {
      sessions: this.db.sessions,
      classes: this.db.classes,
      sections: this.db.sections,
      subjects: this.db.subjects,
      teacherAssignments: this.db.teacherAssignments,
      enrollments: this.db.enrollments,
      gradebookLedgers: this.db.gradebookLedgers,
      teachers,
      students,
    };
  }

  createSession(
    actorName: string,
    input: { code: string; name: string; startDate: string; endDate: string; setActive?: boolean },
  ) {
    if (this.db.sessions.some((s) => s.code.toLowerCase() === input.code.toLowerCase())) {
      throw new Error('An academic session with this code already exists.');
    }
    if (input.setActive) {
      this.db.sessions.forEach((s) => {
        s.isActive = false;
        if (s.status === 'ACTIVE') s.status = 'ARCHIVED';
      });
    }
    const record: AcademicSessionItem = {
      id: `sess_${crypto.randomBytes(4).toString('hex')}`,
      code: input.code,
      name: input.name,
      startDate: input.startDate,
      endDate: input.endDate,
      status: input.setActive ? 'ACTIVE' : 'UPCOMING',
      isActive: Boolean(input.setActive),
    };
    this.db.sessions.unshift(record);
    this.appendAuditLog(actorName, 'SESSION_CREATED', 'AcademicSession', record.code);
    this.persist(this.db);
    return record;
  }

  activateSession(actorName: string, sessionId: string) {
    const target = this.db.sessions.find((s) => s.id === sessionId);
    if (!target) throw new Error('Academic session not found.');
    this.db.sessions.forEach((s) => {
      if (s.id === sessionId) {
        s.isActive = true;
        s.status = 'ACTIVE';
      } else {
        s.isActive = false;
        if (s.status === 'ACTIVE') s.status = 'ARCHIVED';
      }
    });
    this.appendAuditLog(actorName, 'SESSION_ACTIVATED', 'AcademicSession', target.code);
    this.persist(this.db);
    return target;
  }

  createClassGrade(
    actorName: string,
    input: { name: string; level: ClassGradeItem['level']; orderIndex: number },
  ) {
    const activeSession = this.db.sessions.find((s) => s.isActive) || this.db.sessions[0];
    const record: ClassGradeItem = {
      id: `cls_${crypto.randomBytes(4).toString('hex')}`,
      name: input.name,
      level: input.level,
      orderIndex: input.orderIndex,
      sessionId: activeSession.id,
    };
    this.db.classes.push(record);
    this.appendAuditLog(actorName, 'CLASS_CREATED', 'ClassGrade', record.name);
    this.persist(this.db);
    return record;
  }

  createSection(
    actorName: string,
    input: { classGradeId: string; name: string; roomNumber: string; capacity: number },
  ) {
    const cls = this.db.classes.find((c) => c.id === input.classGradeId);
    if (!cls) throw new Error('Selected class/grade does not exist.');
    const record: SectionItem = {
      id: `sec_${crypto.randomBytes(4).toString('hex')}`,
      ...input,
    };
    this.db.sections.push(record);
    this.appendAuditLog(actorName, 'SECTION_CREATED', 'Section', `${cls.name} · ${record.name}`);
    this.persist(this.db);
    return record;
  }

  createSubject(
    actorName: string,
    input: { code: string; name: string; classGradeId: string; creditHours: number },
  ) {
    const record: SubjectItem = {
      id: `sub_${crypto.randomBytes(4).toString('hex')}`,
      code: input.code.toUpperCase(),
      name: input.name,
      classGradeId: input.classGradeId,
      creditHours: input.creditHours,
    };
    this.db.subjects.push(record);
    this.appendAuditLog(actorName, 'SUBJECT_CREATED', 'Subject', record.code);
    this.persist(this.db);
    return record;
  }

  createTeacherAssignment(
    actorName: string,
    input: { teacherId: string; sectionId: string; subjectId: string },
  ) {
    const teacher = this.findUserById(input.teacherId);
    const section = this.db.sections.find((s) => s.id === input.sectionId);
    const subject = this.db.subjects.find((s) => s.id === input.subjectId);
    if (!teacher || teacher.role !== 'TEACHER') throw new Error('Valid active teacher required.');
    if (!section) throw new Error('Section not found.');
    if (!subject) throw new Error('Subject not found.');
    const cls = this.db.classes.find((c) => c.id === section.classGradeId);
    const activeSession = this.db.sessions.find((s) => s.isActive) || this.db.sessions[0];

    const record: TeacherAssignmentItem = {
      id: `ta_${crypto.randomBytes(4).toString('hex')}`,
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      sectionId: section.id,
      sectionLabel: `${cls?.name || 'Class'} · ${section.name}`,
      subjectId: subject.id,
      subjectLabel: `${subject.code} · ${subject.name}`,
      sessionId: activeSession.id,
    };
    this.db.teacherAssignments.unshift(record);
    this.appendAuditLog(actorName, 'TEACHER_ASSIGNED', 'TeacherAssignment', `${teacher.fullName} -> ${subject.code}`);
    this.persist(this.db);
    return record;
  }

  deleteTeacherAssignment(actorName: string, assignmentId: string) {
    const idx = this.db.teacherAssignments.findIndex((a) => a.id === assignmentId);
    if (idx === -1) throw new Error('Assignment not found.');
    const [removed] = this.db.teacherAssignments.splice(idx, 1);
    this.appendAuditLog(actorName, 'TEACHER_ASSIGNMENT_REMOVED', 'TeacherAssignment', removed.id);
    this.persist(this.db);
  }

  promoteStudents(
    actorName: string,
    input: {
      studentIds: string[];
      targetSessionId: string;
      targetGradeName: string;
      targetSectionName: string;
    },
  ) {
    const session = this.db.sessions.find((s) => s.id === input.targetSessionId);
    if (!session) throw new Error('Target academic session not found.');

    const now = new Date().toISOString();
    let promotedCount = 0;

    for (const studentId of input.studentIds) {
      const student = this.db.users.find(
        (u) => u.id === studentId && u.role === 'STUDENT' && !u.deletedAt,
      );
      if (!student || !student.studentProfile) continue;

      // Mark previous active enrollments as PROMOTED while preserving history
      this.db.enrollments.forEach((enr) => {
        if (enr.studentId === studentId && enr.status === 'ACTIVE') {
          enr.status = 'PROMOTED';
          enr.promotedAt = now;
        }
      });

      student.studentProfile.gradeName = input.targetGradeName;
      student.studentProfile.sectionName = input.targetSectionName;

      this.db.enrollments.unshift({
        id: `enr_${crypto.randomBytes(5).toString('hex')}`,
        studentId: student.id,
        studentName: student.fullName,
        rollNumber: student.studentProfile.rollNumber,
        sessionId: session.id,
        sessionCode: session.code,
        gradeName: input.targetGradeName,
        sectionName: input.targetSectionName,
        status: 'ACTIVE',
      });
      promotedCount++;
    }

    this.appendAuditLog(
      actorName,
      `STUDENTS_PROMOTED (${promotedCount} -> ${input.targetGradeName})`,
      'StudentEnrollment',
      session.code,
    );
    this.persist(this.db);
    return { promotedCount, targetSession: session.code, targetGradeName: input.targetGradeName };
  }

  toggleGradebookLock(actorName: string, ledgerId: string) {
    const ledger = this.db.gradebookLedgers.find((l) => l.id === ledgerId);
    if (!ledger) throw new Error('Gradebook ledger not found.');
    ledger.isLocked = !ledger.isLocked;
    if (ledger.isLocked) {
      ledger.lockedBy = actorName;
      ledger.lockedAt = new Date().toISOString();
    } else {
      ledger.lockedBy = undefined;
      ledger.lockedAt = undefined;
    }
    this.appendAuditLog(
      actorName,
      ledger.isLocked ? 'GRADEBOOK_LOCKED' : 'GRADEBOOK_UNLOCKED',
      'GradebookLedger',
      `${ledger.subjectCode} (${ledger.sectionName})`,
    );
    this.persist(this.db);
    return ledger;
  }

  // ============================================================================
  // PHASE 2 MODULE 4: ADMISSIONS CRM, AUTO-ENROLL & INQUIRIES
  // ============================================================================
  getAdmissionsAndInquiries() {
    return {
      admissions: this.db.admissions,
      inquiries: this.db.inquiries,
      classes: this.db.classes,
      sections: this.db.sections,
    };
  }

  updateAdmissionStatus(
    actorName: string,
    admissionId: string,
    status: AdmissionStatus,
    statusNote: string,
  ) {
    const rec = this.db.admissions.find((a) => a.id === admissionId);
    if (!rec) throw new Error('Admission application not found.');
    rec.status = status;
    rec.statusNote = statusNote;
    rec.updatedAt = new Date().toISOString();
    this.appendAuditLog(
      actorName,
      `ADMISSION_STATUS_${status}`,
      'AdmissionApplication',
      rec.referenceId,
    );
    this.persist(this.db);
    return rec;
  }

  autoEnrollAdmission(
    actorName: string,
    admissionId: string,
    input: { gradeName: string; sectionName: string; familyGroupId?: string },
  ) {
    const rec = this.db.admissions.find((a) => a.id === admissionId);
    if (!rec) throw new Error('Admission application not found.');

    const slugName = rec.applicantName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.+|\.+$/g, '');
    let studentEmail = `${slugName}@student.cornerstoneschool.edu`;
    if (this.db.users.some((u) => u.email.toLowerCase() === studentEmail)) {
      studentEmail = `${slugName}.${crypto.randomInt(10, 99)}@student.cornerstoneschool.edu`;
    }

    const tempPassword = `Scholar@${crypto.randomInt(1000, 9999)}`;
    const rollNumber = `CS-26-${crypto.randomInt(1100, 9999)}`;
    const admissionNo = `ADM-2026-${crypto.randomInt(400, 999)}`;
    const activeSession = this.db.sessions.find((s) => s.isActive) || this.db.sessions[0];

    const studentUser: StoredUser = {
      id: `usr_${crypto.randomBytes(5).toString('hex')}`,
      email: studentEmail,
      passwordHash: bcrypt.hashSync(tempPassword, 10),
      fullName: rec.applicantName,
      role: 'STUDENT',
      isActive: true,
      deletedAt: null,
      lastLoginAt: null,
      studentProfile: {
        rollNumber,
        admissionNo,
        familyGroupId: input.familyGroupId?.trim() || undefined,
        gradeName: input.gradeName,
        sectionName: input.sectionName,
        guardianName: rec.guardianName,
        guardianPhone: rec.guardianPhone,
        guardianEmail: rec.guardianEmail,
      },
    };

    this.db.users.unshift(studentUser);
    this.db.enrollments.unshift({
      id: `enr_${crypto.randomBytes(5).toString('hex')}`,
      studentId: studentUser.id,
      studentName: studentUser.fullName,
      rollNumber,
      sessionId: activeSession.id,
      sessionCode: activeSession.code,
      gradeName: input.gradeName,
      sectionName: input.sectionName,
      status: 'ACTIVE',
    });

    rec.status = 'ACCEPTED';
    rec.statusNote = `Enrolled in ${input.gradeName} · ${input.sectionName} (Roll ${rollNumber}). Portal credentials issued.`;
    rec.updatedAt = new Date().toISOString();

    this.appendAuditLog(
      actorName,
      'ADMISSION_AUTO_ENROLLED',
      'AdmissionApplication',
      `${rec.referenceId} -> ${rollNumber}`,
    );
    this.persist(this.db);

    return {
      admission: rec,
      credentials: {
        studentName: studentUser.fullName,
        email: studentUser.email,
        tempPassword,
        rollNumber,
        admissionNo,
        gradeName: input.gradeName,
        sectionName: input.sectionName,
      },
    };
  }

  updateInquiryStatus(actorName: string, inquiryId: string, status: ContactInquiryRecord['status']) {
    const rec = this.db.inquiries.find((i) => i.id === inquiryId);
    if (!rec) throw new Error('Contact inquiry not found.');
    rec.status = status;
    this.appendAuditLog(actorName, `INQUIRY_STATUS_${status}`, 'ContactInquiry', rec.id);
    this.persist(this.db);
    return rec;
  }

  // ============================================================================
  // PHASE 2 MODULE 5: TIMETABLE WITH AUTOMATIC CONFLICT DETECTION
  // ============================================================================
  getTimetableData() {
    const teachers = this.db.users
      .filter((u) => u.role === 'TEACHER' && !u.deletedAt && u.isActive)
      .map((u) => this.toPublicUser(u));

    const sectionOptions = this.db.sections.map((sec) => {
      const cls = this.db.classes.find((c) => c.id === sec.classGradeId);
      return {
        ...sec,
        label: `${cls?.name || 'Class'} · ${sec.name}`,
      };
    });

    return {
      slots: this.db.timetableSlots,
      sections: sectionOptions,
      subjects: this.db.subjects,
      teachers,
      periodTimes: PERIOD_TIMES,
    };
  }

  createTimetableSlot(
    actorName: string,
    input: {
      sectionId: string;
      dayOfWeek: DayOfWeek;
      periodNumber: number;
      subjectId: string;
      teacherId: string;
      roomNumber: string;
    },
  ) {
    const section = this.db.sections.find((s) => s.id === input.sectionId);
    const subject = this.db.subjects.find((s) => s.id === input.subjectId);
    const teacher = this.findUserById(input.teacherId);
    if (!section || !subject || !teacher) {
      throw new Error('Selected section, subject, or teacher is invalid.');
    }

    const roomNorm = input.roomNumber.trim().toUpperCase();

    // 1. Section already booked in this slot?
    const sectionConflict = this.db.timetableSlots.find(
      (slot) =>
        slot.sectionId === input.sectionId &&
        slot.dayOfWeek === input.dayOfWeek &&
        slot.periodNumber === input.periodNumber,
    );
    if (sectionConflict) {
      const err = new Error(
        `Section conflict: ${sectionConflict.sectionLabel} already has ${sectionConflict.subjectCode} in ${input.dayOfWeek} Period ${input.periodNumber}.`,
      );
      (err as Error & { statusCode?: number }).statusCode = 409;
      throw err;
    }

    // 2. Teacher double-booking conflict?
    const teacherConflict = this.db.timetableSlots.find(
      (slot) =>
        slot.teacherId === input.teacherId &&
        slot.dayOfWeek === input.dayOfWeek &&
        slot.periodNumber === input.periodNumber,
    );
    if (teacherConflict) {
      const err = new Error(
        `Teacher conflict: ${teacher.fullName} is already teaching ${teacherConflict.subjectCode} (${teacherConflict.sectionLabel}) during ${input.dayOfWeek} Period ${input.periodNumber}.`,
      );
      (err as Error & { statusCode?: number }).statusCode = 409;
      throw err;
    }

    // 3. Room double-booking conflict?
    const roomConflict = this.db.timetableSlots.find(
      (slot) =>
        slot.roomNumber.toUpperCase() === roomNorm &&
        slot.dayOfWeek === input.dayOfWeek &&
        slot.periodNumber === input.periodNumber,
    );
    if (roomConflict) {
      const err = new Error(
        `Room conflict: Room ${roomNorm} is already occupied by ${roomConflict.sectionLabel} (${roomConflict.subjectCode}) during ${input.dayOfWeek} Period ${input.periodNumber}.`,
      );
      (err as Error & { statusCode?: number }).statusCode = 409;
      throw err;
    }

    const cls = this.db.classes.find((c) => c.id === section.classGradeId);
    const activeSession = this.db.sessions.find((s) => s.isActive) || this.db.sessions[0];
    const times = PERIOD_TIMES[input.periodNumber] || { start: '08:15', end: '09:05' };

    const record: TimetableSlotItem = {
      id: `tt_${crypto.randomBytes(4).toString('hex')}`,
      sessionId: activeSession.id,
      sectionId: section.id,
      sectionLabel: `${cls?.name || 'Class'} · ${section.name}`,
      dayOfWeek: input.dayOfWeek,
      periodNumber: input.periodNumber,
      startTime: times.start,
      endTime: times.end,
      subjectId: subject.id,
      subjectCode: subject.code,
      subjectName: subject.name,
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      roomNumber: roomNorm,
    };

    this.db.timetableSlots.push(record);
    this.appendAuditLog(
      actorName,
      'TIMETABLE_SLOT_CREATED',
      'TimetableSlot',
      `${record.dayOfWeek} P${record.periodNumber} · ${record.subjectCode} (${record.roomNumber})`,
    );
    this.persist(this.db);
    return record;
  }

  deleteTimetableSlot(actorName: string, slotId: string) {
    const idx = this.db.timetableSlots.findIndex((s) => s.id === slotId);
    if (idx === -1) throw new Error('Timetable slot not found.');
    const [removed] = this.db.timetableSlots.splice(idx, 1);
    this.appendAuditLog(actorName, 'TIMETABLE_SLOT_DELETED', 'TimetableSlot', removed.id);
    this.persist(this.db);
  }

  // ============================================================================
  // PHASE 2 MODULE 6: ATTENDANCE & LEAVE OVERSIGHT
  // ============================================================================
  getAttendanceOverview(date?: string) {
    const activeStudents = this.db.users.filter(
      (u) => u.role === 'STUDENT' && !u.deletedAt && u.isActive,
    );
    const targetDate =
      date ||
      this.db.attendanceRecords
        .map((r) => r.date)
        .sort()
        .at(-1) ||
      new Date().toISOString().slice(0, 10);

    const dayRecords = activeStudents.map((st) => {
      const existing = this.db.attendanceRecords.find(
        (r) => r.studentId === st.id && r.date === targetDate,
      );
      return (
        existing || {
          id: `unmarked_${st.id}_${targetDate}`,
          studentId: st.id,
          studentName: st.fullName,
          rollNumber: st.studentProfile?.rollNumber || '—',
          gradeName: st.studentProfile?.gradeName || '—',
          sectionName: st.studentProfile?.sectionName || '—',
          date: targetDate,
          status: 'PRESENT' as AttendanceStatus,
          remarks: '',
        }
      );
    });

    // Compute per-student cumulative attendance rate for <75% alerts
    const studentSummaries = activeStudents.map((st) => {
      const recs = this.db.attendanceRecords.filter((r) => r.studentId === st.id);
      const total = recs.length;
      const present = recs.filter(
        (r) => r.status === 'PRESENT' || r.status === 'LATE' || r.status === 'EXCUSED',
      ).length;
      const absents = recs.filter((r) => r.status === 'ABSENT').length;
      const pct = total > 0 ? Math.round((present / total) * 100) : 100;
      return {
        studentId: st.id,
        studentName: st.fullName,
        rollNumber: st.studentProfile?.rollNumber || '—',
        gradeName: st.studentProfile?.gradeName || '—',
        sectionName: st.studentProfile?.sectionName || '—',
        guardianPhone: st.studentProfile?.guardianPhone || '—',
        totalDays: total,
        absents,
        attendancePct: pct,
      };
    });

    const lowAttendanceAlerts = studentSummaries
      .filter((s) => s.attendancePct < 75)
      .sort((a, b) => a.attendancePct - b.attendancePct);

    const presentCount = dayRecords.filter(
      (r) => r.status === 'PRESENT' || r.status === 'LATE',
    ).length;

    return {
      selectedDate: targetDate,
      summary: {
        totalStudents: activeStudents.length,
        presentCount,
        absentCount: dayRecords.filter((r) => r.status === 'ABSENT').length,
        lateOrExcusedCount: dayRecords.filter(
          (r) => r.status === 'LATE' || r.status === 'EXCUSED',
        ).length,
        attendancePct:
          activeStudents.length > 0 ? Math.round((presentCount / activeStudents.length) * 100) : 100,
      },
      dayRecords,
      lowAttendanceAlerts,
      leaveRequests: this.db.leaveRequests,
    };
  }

  markAttendance(
    actorName: string,
    date: string,
    entries: Array<{ studentId: string; status: AttendanceStatus; remarks?: string }>,
  ) {
    for (const entry of entries) {
      const student = this.db.users.find((u) => u.id === entry.studentId && u.role === 'STUDENT');
      if (!student) continue;
      const existing = this.db.attendanceRecords.find(
        (r) => r.studentId === entry.studentId && r.date === date,
      );
      if (existing) {
        existing.status = entry.status;
        existing.remarks = entry.remarks;
      } else {
        this.db.attendanceRecords.push({
          id: `att_${student.id}_${date}`,
          studentId: student.id,
          studentName: student.fullName,
          rollNumber: student.studentProfile?.rollNumber || '—',
          gradeName: student.studentProfile?.gradeName || '—',
          sectionName: student.studentProfile?.sectionName || '—',
          date,
          status: entry.status,
          remarks: entry.remarks,
        });
      }
    }
    this.appendAuditLog(actorName, `ATTENDANCE_RECORDED (${entries.length} students)`, 'AttendanceRecord', date);
    this.persist(this.db);
    return this.getAttendanceOverview(date);
  }

  reviewLeaveRequest(
    actorName: string,
    leaveId: string,
    status: LeaveStatus,
    reviewNote?: string,
  ) {
    const leave = this.db.leaveRequests.find((l) => l.id === leaveId);
    if (!leave) throw new Error('Leave request not found.');
    leave.status = status;
    leave.reviewedBy = actorName;
    leave.reviewNote = reviewNote || undefined;
    this.appendAuditLog(actorName, `LEAVE_${status}`, 'LeaveRequest', `${leave.requesterName} (${leave.startDate})`);
    this.persist(this.db);
    return leave;
  }

  // ============================================================================
  // PHASE 2 MODULE 7: FEES, SCHOLARSHIPS, CHALLAN & EXCEL EXPORT
  // ============================================================================
  getPaymentChannels(): PaymentChannelInfo[] {
    return SCHOOL_PAYMENT_CHANNELS;
  }

  getFeesData() {
    const totalBilled = this.db.feeInvoices.reduce((s, i) => s + i.netPayable, 0);
    const totalCollected = this.db.feeInvoices.reduce((s, i) => s + i.amountPaid, 0);
    const totalOutstanding = this.db.feeInvoices.reduce(
      (s, i) => s + Math.max(0, i.netPayable - i.amountPaid),
      0,
    );
    const defaulterCount = this.db.feeInvoices.filter((i) => i.status === 'OVERDUE').length;
    const pendingApprovalInvoices = this.db.feeInvoices.filter(
      (i) => i.status === 'PENDING_VERIFICATION' || i.paymentProof?.verificationStatus === 'PENDING_APPROVAL',
    );
    const pendingApprovalCount = pendingApprovalInvoices.length;
    const pendingVerificationAmount = pendingApprovalInvoices.reduce(
      (s, i) => s + (i.paymentProof?.submittedAmount || Math.max(0, i.netPayable - i.amountPaid)),
      0,
    );

    return {
      structures: this.db.feeStructures,
      invoices: this.db.feeInvoices,
      paymentChannels: SCHOOL_PAYMENT_CHANNELS,
      totals: {
        totalBilled,
        totalCollected,
        totalOutstanding,
        defaulterCount,
        pendingApprovalCount,
        pendingVerificationAmount,
      },
    };
  }

  upsertFeeStructure(
    actorName: string,
    input: {
      gradeName: string;
      tuitionFee: number;
      labFee: number;
      sportsLibraryFee: number;
      siblingDiscountPercent: number;
      lateFinePerMonth: number;
    },
  ) {
    const existing = this.db.feeStructures.find(
      (f) => f.gradeName.toLowerCase() === input.gradeName.toLowerCase(),
    );
    const now = new Date().toISOString();
    if (existing) {
      Object.assign(existing, input, { updatedAt: now });
      this.appendAuditLog(actorName, 'FEE_STRUCTURE_UPDATED', 'FeeStructure', existing.gradeName);
      this.persist(this.db);
      return existing;
    }
    const created: FeeStructureItem = {
      id: `fs_${crypto.randomBytes(4).toString('hex')}`,
      ...input,
      updatedAt: now,
    };
    this.db.feeStructures.push(created);
    this.appendAuditLog(actorName, 'FEE_STRUCTURE_CREATED', 'FeeStructure', created.gradeName);
    this.persist(this.db);
    return created;
  }

  generateMonthlyInvoices(
    actorName: string,
    billingMonth: string,
    dueDate: string,
    scholarshipOverrides: Record<string, number> = {},
  ) {
    const activeStudents = this.db.users.filter(
      (u) => u.role === 'STUDENT' && !u.deletedAt && u.isActive && u.studentProfile,
    );

    // Count siblings per familyGroupId so sibling discounts apply automatically
    const familyCounts = new Map<string, number>();
    for (const st of activeStudents) {
      const fg = st.studentProfile?.familyGroupId;
      if (fg) familyCounts.set(fg, (familyCounts.get(fg) || 0) + 1);
    }

    const generated: FeeInvoiceItem[] = [];
    const skipped: string[] = [];

    for (const st of activeStudents) {
      const prof = st.studentProfile!;
      const exists = this.db.feeInvoices.some(
        (inv) => inv.studentId === st.id && inv.billingMonth === billingMonth,
      );
      if (exists) {
        skipped.push(st.fullName);
        continue;
      }

      const structure =
        this.db.feeStructures.find((f) => f.gradeName === prof.gradeName) ||
        this.db.feeStructures[0];

      const hasSiblings = Boolean(prof.familyGroupId && (familyCounts.get(prof.familyGroupId) || 0) > 1);
      const siblingDiscount = hasSiblings
        ? Math.round((structure.tuitionFee * structure.siblingDiscountPercent) / 100)
        : 0;
      const scholarshipDiscount = Math.max(0, Number(scholarshipOverrides[st.id] || 0));
      const gross = structure.tuitionFee + structure.labFee + structure.sportsLibraryFee;
      const netPayable = Math.max(0, gross - siblingDiscount - scholarshipDiscount);

      const inv: FeeInvoiceItem = {
        id: `inv_${crypto.randomBytes(5).toString('hex')}`,
        invoiceNo: `INV-${billingMonth.replace('-', '')}-${prof.rollNumber.slice(-4)}`,
        studentId: st.id,
        studentName: st.fullName,
        rollNumber: prof.rollNumber,
        gradeName: prof.gradeName,
        sectionName: prof.sectionName,
        guardianName: prof.guardianName,
        familyGroupId: prof.familyGroupId,
        billingMonth,
        dueDate,
        tuitionAmount: structure.tuitionFee,
        labAmount: structure.labFee,
        sportsLibraryAmount: structure.sportsLibraryFee,
        siblingDiscount,
        scholarshipDiscount,
        netPayable,
        amountPaid: 0,
        status: 'PENDING',
        notes: hasSiblings ? `Auto ${structure.siblingDiscountPercent}% sibling discount (${prof.familyGroupId})` : undefined,
        createdAt: new Date().toISOString(),
      };

      this.db.feeInvoices.unshift(inv);
      generated.push(inv);
    }

    if (generated.length > 0) {
      this.appendAuditLog(
        actorName,
        `INVOICES_BULK_GENERATED (${generated.length} for ${billingMonth})`,
        'FeeInvoice',
        billingMonth,
      );
      this.persist(this.db);
    }

    return { generatedCount: generated.length, skippedCount: skipped.length, generated };
  }

  updateInvoice(
    actorName: string,
    invoiceId: string,
    patch: { status: InvoiceStatus; amountPaid: number; scholarshipDiscount?: number; notes?: string },
  ) {
    const inv = this.db.feeInvoices.find((i) => i.id === invoiceId);
    if (!inv) throw new Error('Fee invoice not found.');

    const prevScholarship = inv.scholarshipDiscount;
    if (patch.scholarshipDiscount !== undefined) {
      inv.scholarshipDiscount = patch.scholarshipDiscount;
      const gross = inv.tuitionAmount + inv.labAmount + inv.sportsLibraryAmount;
      inv.netPayable = Math.max(0, gross - inv.siblingDiscount - inv.scholarshipDiscount);
    }

    inv.amountPaid = Math.min(inv.netPayable, Math.max(0, patch.amountPaid));
    inv.status = patch.status;
    if (patch.status === 'PAID') {
      inv.amountPaid = inv.netPayable;
      inv.paidAt = new Date().toISOString();
      if (!inv.receiptNo) {
        inv.receiptNo = `RCP-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
      }
    } else if (patch.status === 'PARTIAL' && inv.amountPaid > 0 && !inv.receiptNo) {
      inv.receiptNo = `RCP-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
    }
    if (patch.notes !== undefined) inv.notes = patch.notes || undefined;

    const action =
      prevScholarship !== inv.scholarshipDiscount
        ? `INVOICE_WAIVER_AND_PAYMENT (${inv.status})`
        : `INVOICE_UPDATED (${inv.status})`;
    this.appendAuditLog(actorName, action, 'FeeInvoice', inv.invoiceNo);
    this.persist(this.db);
    return inv;
  }

  submitStudentFeePayment(
    student: StoredUser,
    invoiceId: string,
    input: {
      method: PaymentMethod;
      transactionId: string;
      senderAccount: string;
      senderName: string;
      submittedAmount: number;
      slipFileId?: string;
      slipFileName?: string;
      slipMimeType?: string;
      studentNote?: string;
    },
  ): FeeInvoiceItem {
    const inv = this.db.feeInvoices.find((i) => i.id === invoiceId);
    if (!inv) throw new Error('Fee invoice not found.');
    // Strict server-side ownership enforcement
    if (inv.studentId !== student.id) {
      throw new Error('You can only submit payment slips for your own fee challans.');
    }
    const remaining = Math.max(0, inv.netPayable - inv.amountPaid);
    if (inv.status === 'PAID' || remaining <= 0) {
      throw new Error('This fee challan is already paid in full.');
    }
    if (input.submittedAmount > remaining + 0.01) {
      throw new Error(`Submitted amount cannot exceed the remaining balance ($${remaining.toFixed(2)}).`);
    }

    const now = new Date().toISOString();
    const proof: PaymentSubmissionProof = {
      id: `prf_${crypto.randomBytes(5).toString('hex')}`,
      method: input.method,
      transactionId: input.transactionId.trim(),
      senderAccount: input.senderAccount.trim(),
      senderName: input.senderName.trim(),
      submittedAmount: Number(input.submittedAmount.toFixed(2)),
      slipFileId: input.slipFileId,
      slipFileName: input.slipFileName,
      slipMimeType: input.slipMimeType,
      studentNote: input.studentNote?.trim() || undefined,
      submittedAt: now,
      verificationStatus: 'PENDING_APPROVAL',
    };

    if (!Array.isArray(inv.paymentHistory)) inv.paymentHistory = [];
    if (inv.paymentProof && !inv.paymentHistory.some((h) => h.id === inv.paymentProof!.id)) {
      inv.paymentHistory.unshift({ ...inv.paymentProof });
    }
    inv.paymentProof = proof;
    // Students can NEVER self-mark PAID; always awaits Sub-Admin / Admin approval
    inv.status = 'PENDING_VERIFICATION';

    this.appendAuditLog(
      student.fullName,
      `STUDENT_FEE_SLIP_SUBMITTED (${input.method} · TID ${proof.transactionId})`,
      'FeeInvoice',
      inv.invoiceNo,
    );
    this.persist(this.db);
    return inv;
  }

  reviewStudentFeePayment(
    actorName: string,
    invoiceId: string,
    input: {
      action: 'APPROVE' | 'REJECT';
      approvedAmount?: number;
      reviewNote?: string;
    },
  ): FeeInvoiceItem {
    const inv = this.db.feeInvoices.find((i) => i.id === invoiceId);
    if (!inv) throw new Error('Fee invoice not found.');
    const proof = inv.paymentProof;
    if (!proof || proof.verificationStatus !== 'PENDING_APPROVAL') {
      throw new Error('This invoice does not have a pending payment slip to review.');
    }

    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    if (!Array.isArray(inv.paymentHistory)) inv.paymentHistory = [];

    if (input.action === 'APPROVE') {
      const remaining = Math.max(0, inv.netPayable - inv.amountPaid);
      const creditAmount = Math.min(
        remaining,
        Math.max(0, Number(input.approvedAmount ?? proof.submittedAmount)),
      );
      inv.amountPaid = Number((inv.amountPaid + creditAmount).toFixed(2));
      if (inv.amountPaid >= inv.netPayable - 0.01) {
        inv.amountPaid = inv.netPayable;
        inv.status = 'PAID';
        inv.paidAt = now;
      } else {
        inv.status = 'PARTIAL';
      }
      if (!inv.receiptNo) {
        inv.receiptNo = `RCP-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
      }
      proof.verificationStatus = 'APPROVED';
      proof.reviewedBy = actorName;
      proof.reviewedAt = now;
      proof.reviewNote =
        input.reviewNote?.trim() ||
        `Verified ${proof.method} transfer (TID: ${proof.transactionId}) · Receipt ${inv.receiptNo} issued.`;
      inv.notes = proof.reviewNote;
      inv.paymentHistory.unshift({ ...proof });

      this.appendAuditLog(
        actorName,
        `FEE_PAYMENT_APPROVED (${proof.method} · $${creditAmount} · ${inv.receiptNo})`,
        'FeeInvoice',
        inv.invoiceNo,
      );
    } else {
      proof.verificationStatus = 'REJECTED';
      proof.reviewedBy = actorName;
      proof.reviewedAt = now;
      proof.reviewNote =
        input.reviewNote?.trim() ||
        'Fee slip or Transaction ID could not be verified. Please re-upload a clear payment screenshot.';
      if (inv.amountPaid > 0) {
        inv.status = 'PARTIAL';
      } else if (inv.dueDate < today) {
        inv.status = 'OVERDUE';
      } else {
        inv.status = 'PENDING';
      }
      inv.paymentHistory.unshift({ ...proof });

      this.appendAuditLog(
        actorName,
        `FEE_PAYMENT_REJECTED (${proof.method} · TID ${proof.transactionId})`,
        'FeeInvoice',
        inv.invoiceNo,
      );
    }

    this.persist(this.db);
    return inv;
  }

  // ============================================================================
  // PHASE 2 MODULE 8: PUBLIC WEBSITE CMS CRUD (IMMEDIATELY UPDATES PUBLIC SITE)
  // ============================================================================
  getCmsData() {
    return {
      blogPosts: this.getBlogPosts(),
      galleryAlbums: this.db.galleryAlbums,
      achievements: this.db.achievements,
      announcements: this.db.announcements,
    };
  }

  createBlogPost(
    actorName: string,
    input: {
      title: string;
      excerpt: string;
      content: string;
      category: string;
      authorName: string;
      authorRole: string;
      coverImage: string;
      isFeatured?: boolean;
    },
  ) {
    const baseSlug = input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64);
    const slug = this.db.blogPosts.some((p) => p.slug === baseSlug)
      ? `${baseSlug}-${crypto.randomInt(10, 99)}`
      : baseSlug;

    const wordCount = input.content.split(/\s+/).length;
    const post: BlogPostItem = {
      id: `post_${crypto.randomBytes(4).toString('hex')}`,
      slug,
      title: input.title,
      excerpt: input.excerpt,
      content: input.content,
      coverImage: input.coverImage,
      category: input.category,
      authorName: input.authorName,
      authorRole: input.authorRole,
      readMinutes: Math.max(2, Math.round(wordCount / 180)),
      seoTitle: `${input.title} | Cornerstone School`,
      seoDescription: input.excerpt,
      isFeatured: Boolean(input.isFeatured),
      publishedAt: new Date().toISOString().slice(0, 10),
    };
    this.db.blogPosts.unshift(post);
    this.appendAuditLog(actorName, 'CMS_BLOG_CREATED', 'BlogPost', post.slug);
    this.persist(this.db);
    return post;
  }

  updateBlogPost(
    actorName: string,
    id: string,
    input: Partial<Omit<BlogPostItem, 'id' | 'slug'>>,
  ) {
    const post = this.db.blogPosts.find((p) => p.id === id);
    if (!post) throw new Error('Blog post not found.');
    Object.assign(post, input);
    if (input.title) post.seoTitle = `${input.title} | Cornerstone School`;
    if (input.excerpt) post.seoDescription = input.excerpt;
    this.appendAuditLog(actorName, 'CMS_BLOG_UPDATED', 'BlogPost', post.slug);
    this.persist(this.db);
    return post;
  }

  deleteBlogPost(actorName: string, id: string) {
    const idx = this.db.blogPosts.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Blog post not found.');
    const [removed] = this.db.blogPosts.splice(idx, 1);
    this.appendAuditLog(actorName, 'CMS_BLOG_DELETED', 'BlogPost', removed.slug);
    this.persist(this.db);
  }

  addGalleryItem(
    actorName: string,
    input: { albumId: string; title: string; caption: string; imageUrl: string },
  ) {
    const album = this.db.galleryAlbums.find((a) => a.id === input.albumId);
    if (!album) throw new Error('Gallery album not found.');
    const item: GalleryPhotoItem = {
      id: `gal_${crypto.randomBytes(4).toString('hex')}`,
      albumId: album.id,
      title: input.title,
      caption: input.caption,
      imageUrl: input.imageUrl,
      takenAt: new Date().toISOString().slice(0, 10),
    };
    album.items.unshift(item);
    this.appendAuditLog(actorName, 'CMS_GALLERY_ITEM_ADDED', 'GalleryItem', item.title);
    this.persist(this.db);
    return item;
  }

  deleteGalleryItem(actorName: string, itemId: string) {
    for (const album of this.db.galleryAlbums) {
      const idx = album.items.findIndex((i) => i.id === itemId);
      if (idx !== -1) {
        const [removed] = album.items.splice(idx, 1);
        this.appendAuditLog(actorName, 'CMS_GALLERY_ITEM_DELETED', 'GalleryItem', removed.title);
        this.persist(this.db);
        return;
      }
    }
    throw new Error('Gallery item not found.');
  }

  createGalleryAlbum(
    actorName: string,
    input: {
      title: string;
      category: string;
      description: string;
      eventDate: string;
      coverImage?: string;
    },
  ): GalleryAlbumItem {
    const slug = `${input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}-${crypto.randomBytes(2).toString('hex')}`;
    const album: GalleryAlbumItem = {
      id: `alb_${crypto.randomBytes(4).toString('hex')}`,
      slug,
      title: input.title,
      category: input.category,
      description: input.description,
      eventDate: input.eventDate,
      coverImage:
        input.coverImage || '/src/assets/images/campus_hero_architecture_1798102095148.jpg',
      items: [],
    };
    this.db.galleryAlbums.unshift(album);
    this.appendAuditLog(actorName, 'CMS_EVENT_ALBUM_CREATED', 'GalleryAlbum', album.title);
    this.persist(this.db);
    return album;
  }

  deleteGalleryAlbum(actorName: string, albumId: string) {
    const idx = this.db.galleryAlbums.findIndex((a) => a.id === albumId);
    if (idx === -1) throw new Error('Event section not found.');
    const [removed] = this.db.galleryAlbums.splice(idx, 1);
    this.appendAuditLog(actorName, 'CMS_EVENT_ALBUM_DELETED', 'GalleryAlbum', removed.title);
    this.persist(this.db);
  }

  createAchievement(
    actorName: string,
    input: Omit<AchievementItem, 'id'>,
  ) {
    const rec: AchievementItem = {
      id: `ach_${crypto.randomBytes(4).toString('hex')}`,
      ...input,
    };
    this.db.achievements.unshift(rec);
    this.appendAuditLog(actorName, 'CMS_ACHIEVEMENT_CREATED', 'Achievement', rec.title);
    this.persist(this.db);
    return rec;
  }

  deleteAchievement(actorName: string, id: string) {
    const idx = this.db.achievements.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Achievement not found.');
    const [removed] = this.db.achievements.splice(idx, 1);
    this.appendAuditLog(actorName, 'CMS_ACHIEVEMENT_DELETED', 'Achievement', removed.title);
    this.persist(this.db);
  }

  createAnnouncement(
    actorName: string,
    input: {
      title: string;
      body: string;
      category: string;
      targetRole?: Role | null;
      isPinned?: boolean;
    },
  ) {
    const rec: AnnouncementItem = {
      id: `ann_${crypto.randomBytes(4).toString('hex')}`,
      title: input.title,
      body: input.body,
      category: input.category,
      targetRole: input.targetRole ?? null,
      isPinned: Boolean(input.isPinned),
      publishedAt: new Date().toISOString().slice(0, 10),
    };
    this.db.announcements.unshift(rec);
    this.appendAuditLog(actorName, 'CMS_ANNOUNCEMENT_PUBLISHED', 'Announcement', rec.title);
    this.persist(this.db);
    return rec;
  }

  deleteAnnouncement(actorName: string, id: string) {
    const idx = this.db.announcements.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Announcement not found.');
    const [removed] = this.db.announcements.splice(idx, 1);
    this.appendAuditLog(actorName, 'CMS_ANNOUNCEMENT_DELETED', 'Announcement', removed.title);
    this.persist(this.db);
  }

  // ============================================================================
  // PHASE 2 MODULE 9: AUDIT LOGS (SUPER ADMIN ONLY)
  // ============================================================================
  getAuditLogs(filters: { q?: string; entityType?: string }) {
    const q = (filters.q || '').trim().toLowerCase();
    const entity = (filters.entityType || '').trim();
    const entityTypes = Array.from(new Set(this.db.auditLogs.map((l) => l.entityType))).sort();
    const logs = this.db.auditLogs.filter((l) => {
      if (entity && entity !== 'ALL' && l.entityType !== entity) return false;
      if (q) {
        const hay = `${l.actorName} ${l.action} ${l.entityType} ${l.entityId || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return { logs, entityTypes };
  }

  getHomeData() {
    const activeSession = this.db.sessions.find((s) => s.isActive) || this.db.sessions[0];
    return {
      activeSession,
      stats: {
        studentsEnrolled: 1240,
        facultyScholars: 94,
        boardDistinctionRate: '98.6%',
        yearsOfHeritage: 38,
      },
      announcements: this.db.announcements.filter((a) => !a.targetRole),
      featuredAchievements: this.db.achievements.filter((a) => a.isHighlighted).slice(0, 4),
      latestPosts: this.db.blogPosts.slice(0, 3),
    };
  }

  getBlogPosts(): BlogPostItem[] {
    return [...this.db.blogPosts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }

  getBlogBySlug(slug: string): { post: BlogPostItem; related: BlogPostItem[] } | null {
    const post = this.db.blogPosts.find((p) => p.slug === slug);
    if (!post) return null;
    const related = this.db.blogPosts.filter((p) => p.slug !== slug).slice(0, 3);
    return { post, related };
  }

  getGalleryAlbums(): GalleryAlbumItem[] {
    return this.db.galleryAlbums;
  }

  getAchievements(): AchievementItem[] {
    return this.db.achievements;
  }

  createContactInquiry(input: Omit<ContactInquiryRecord, 'id' | 'status' | 'createdAt'>): ContactInquiryRecord {
    const record: ContactInquiryRecord = {
      id: `inq_${crypto.randomBytes(6).toString('hex')}`,
      ...input,
      status: 'NEW',
      createdAt: new Date().toISOString(),
    };
    this.db.inquiries.unshift(record);
    this.appendAuditLog(input.fullName, 'CONTACT_INQUIRY_CREATED', 'ContactInquiry', record.id);
    this.persist(this.db);
    return record;
  }

  saveFileAsset(asset: Omit<StoredFileAsset, 'id' | 'createdAt'>): StoredFileAsset {
    const record: StoredFileAsset = {
      id: `fil_${crypto.randomBytes(6).toString('hex')}`,
      ...asset,
      createdAt: new Date().toISOString(),
    };
    this.db.files.unshift(record);
    this.persist(this.db);
    return record;
  }

  findFileById(id: string): StoredFileAsset | undefined {
    return this.db.files.find((f) => f.id === id);
  }

  createAdmissionApplication(
    input: Omit<
      AdmissionRecord,
      'id' | 'referenceId' | 'status' | 'statusNote' | 'createdAt' | 'updatedAt'
    >,
  ): AdmissionRecord {
    const randNum = crypto.randomInt(1000, 9999);
    const referenceId = `CS-2026-${randNum}`;
    const now = new Date().toISOString();
    const record: AdmissionRecord = {
      id: `adm_${crypto.randomBytes(6).toString('hex')}`,
      referenceId,
      ...input,
      status: 'SUBMITTED',
      statusNote:
        'Application received by the Admissions Office. Our registrar will verify documents and schedule your campus assessment within 3 business days.',
      createdAt: now,
      updatedAt: now,
    };
    this.db.admissions.unshift(record);
    this.appendAuditLog(input.guardianName, 'ADMISSION_SUBMITTED', 'AdmissionApplication', referenceId);
    this.persist(this.db);
    return record;
  }

  findAdmissionByReference(referenceId: string): AdmissionRecord | undefined {
    const norm = referenceId.trim().toUpperCase();
    return this.db.admissions.find((a) => a.referenceId.toUpperCase() === norm);
  }

  getAdminWorkspaceOverview() {
    const students = this.db.users.filter((u) => u.role === 'STUDENT' && !u.deletedAt);
    const teachers = this.db.users.filter((u) => u.role === 'TEACHER' && !u.deletedAt);
    const siblingGroups = new Set(
      students
        .map((s) => s.studentProfile?.familyGroupId)
        .filter((gid): gid is string => Boolean(gid)),
    );

    return {
      activeSession: this.db.sessions.find((s) => s.isActive),
      counts: {
        users: this.db.users.length,
        students: students.length,
        teachers: teachers.length,
        familyGroups: siblingGroups.size,
        admissions: this.db.admissions.length,
        inquiries: this.db.inquiries.length,
        blogPosts: this.db.blogPosts.length,
        aiReadyTests: this.db.sampleTests.length,
      },
      recentAdmissions: this.db.admissions.slice(0, 6),
      recentInquiries: this.db.inquiries.slice(0, 6),
      auditLogs: this.db.auditLogs.slice(0, 8),
      users: this.db.users.map((u) => this.toPublicUser(u)),
    };
  }

  getTeacherWorkspaceOverview(teacherId: string) {
    const teacher = this.findUserById(teacherId);
    const students = this.db.users
      .filter((u) => u.role === 'STUDENT' && !u.deletedAt)
      .map((u) => this.toPublicUser(u));

    return {
      activeSession: this.db.sessions.find((s) => s.isActive),
      teacherName: teacher?.fullName || 'Faculty Member',
      assignedSections: [
        {
          id: 'sec_10a',
          grade: 'Grade 10 — O-Level',
          section: 'Cedar (A)',
          subject: 'PHY-10 · Physics & Experimental Mechanics',
          room: 'SCI-301',
          enrolledCount: 3,
        },
        {
          id: 'sec_8a',
          grade: 'Grade 8 — Middle School',
          section: 'Oak (A)',
          subject: 'ENG-08 · World Literature & Rhetoric',
          room: 'NORTH-204',
          enrolledCount: 2,
        },
      ],
      tests: this.db.sampleTests,
      roster: students,
      announcements: this.db.announcements.slice(0, 4),
    };
  }

  getStudentWorkspaceOverview(studentId: string) {
    const student = this.findUserById(studentId);
    const familyGroupId = student?.studentProfile?.familyGroupId;
    const siblings = familyGroupId
      ? this.db.users
          .filter(
            (u) =>
              u.id !== studentId &&
              u.role === 'STUDENT' &&
              u.studentProfile?.familyGroupId === familyGroupId,
          )
          .map((u) => this.toPublicUser(u))
      : [];

    return {
      activeSession: this.db.sessions.find((s) => s.isActive),
      student: student ? this.toPublicUser(student) : null,
      siblings,
      upcomingTests: this.db.sampleTests,
      announcements: this.db.announcements.filter(
        (a) => !a.targetRole || a.targetRole === 'STUDENT',
      ),
      weeklySchedule: [
        { day: 'Monday', time: '08:30 – 09:20', subject: 'Physics & Mechanics', room: 'SCI-301' },
        { day: 'Monday', time: '09:30 – 10:20', subject: 'Additional Mathematics', room: 'NORTH-202' },
        { day: 'Tuesday', time: '10:45 – 11:35', subject: 'World Literature Seminar', room: 'LIB-104' },
        { day: 'Wednesday', time: '11:45 – 12:45', subject: 'Experimental Lab Studio', room: 'WEST-LAB' },
      ],
    };
  }

  quickSearch(query: string, role: Role) {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const results: Array<{ type: string; title: string; subtitle: string; href: string }> = [];

    for (const post of this.db.blogPosts) {
      if (post.title.toLowerCase().includes(q) || post.category.toLowerCase().includes(q)) {
        results.push({
          type: 'Journal',
          title: post.title,
          subtitle: `${post.category} · ${post.authorName}`,
          href: `/blog/${post.slug}`,
        });
      }
    }

    if (role === 'SUPER_ADMIN' || role === 'SUB_ADMIN') {
      for (const adm of this.db.admissions) {
        if (
          adm.applicantName.toLowerCase().includes(q) ||
          adm.referenceId.toLowerCase().includes(q)
        ) {
          results.push({
            type: 'Admission',
            title: `${adm.applicantName} (${adm.referenceId})`,
            subtitle: `${adm.applyingForGrade} · ${adm.status}`,
            href: '/admin/admissions',
          });
        }
      }
    }

    if (role !== 'STUDENT') {
      for (const user of this.db.users) {
        if (
          user.fullName.toLowerCase().includes(q) ||
          user.email.toLowerCase().includes(q) ||
          user.studentProfile?.rollNumber.toLowerCase().includes(q)
        ) {
          results.push({
            type: user.role,
            title: user.fullName,
            subtitle: user.studentProfile
              ? `${user.studentProfile.rollNumber} · ${user.studentProfile.gradeName}`
              : user.email,
            href: role === 'TEACHER' ? '/teacher/classes' : '/admin/users',
          });
        }
      }
    }

    for (const test of this.db.tests) {
      if (test.title.toLowerCase().includes(q) || test.subjectCode.toLowerCase().includes(q)) {
        results.push({
          type: 'Assessment',
          title: test.title,
          subtitle: `${test.subjectCode} · ${test.durationMinutes} min · ${test.status}`,
          href: role === 'STUDENT' ? '/student/tests' : '/teacher/tests',
        });
      }
    }

    return results.slice(0, 8);
  }
}

export const schoolStore = new SchoolStore();
