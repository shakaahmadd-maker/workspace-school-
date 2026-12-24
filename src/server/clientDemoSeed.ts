import type {
  ClassGradeItem,
  SectionItem,
  StudentEnrollmentRecord,
} from '../shared/adminTypes.ts';
import type {
  MeritPointRecord,
  PublishedResultCard,
} from '../shared/phase3Types.ts';
import type { StoredUser } from './store.ts';

/**
 * Rich Client-Overview Seed Data:
 * - Expands school to 10 Classes & 20 Sections across Pre-School, Primary, Middle & Senior School
 * - Expands to 20 total Students distributed across multiple classes/sections
 * - Seeds 20 Merit & House Points entries for Admin/Client dashboard overview
 * - Seeds initial Published Result Cards for instant PDF preview in both Admin & Student portals
 */
export function buildExtraClassesAndSections(): {
  extraClasses: ClassGradeItem[];
  extraSections: SectionItem[];
} {
  const extraClasses: ClassGradeItem[] = [
    { id: 'cls_g1', name: 'Grade 1 — Primary', level: 'PRIMARY', orderIndex: 2, sessionId: 'sess_2026_2027' },
    { id: 'cls_g3', name: 'Grade 3 — Primary', level: 'PRIMARY', orderIndex: 3, sessionId: 'sess_2026_2027' },
    { id: 'cls_g6', name: 'Grade 6 — Middle School', level: 'MIDDLE', orderIndex: 5, sessionId: 'sess_2026_2027' },
    { id: 'cls_g7', name: 'Grade 7 — Middle School', level: 'MIDDLE', orderIndex: 6, sessionId: 'sess_2026_2027' },
    { id: 'cls_g11', name: 'Grade 11 — A-Level (AS)', level: 'HIGH', orderIndex: 9, sessionId: 'sess_2026_2027' },
    { id: 'cls_g12', name: 'Grade 12 — A-Level (A2)', level: 'HIGH', orderIndex: 10, sessionId: 'sess_2026_2027' },
  ];

  // 15 extra sections + 5 original = 20 total sections!
  const extraSections: SectionItem[] = [
    { id: 'sec_pre_b', classGradeId: 'cls_pre', name: 'Willow (B)', roomNumber: 'EY-102', capacity: 18 },
    { id: 'sec_g1_a', classGradeId: 'cls_g1', name: 'Pine (A)', roomNumber: 'PRI-104', capacity: 24 },
    { id: 'sec_g1_b', classGradeId: 'cls_g1', name: 'Pine (B)', roomNumber: 'PRI-105', capacity: 24 },
    { id: 'sec_g3_a', classGradeId: 'cls_g3', name: 'Aspen (A)', roomNumber: 'PRI-112', capacity: 25 },
    { id: 'sec_g3_b', classGradeId: 'cls_g3', name: 'Aspen (B)', roomNumber: 'PRI-113', capacity: 25 },
    { id: 'sec_g5_b', classGradeId: 'cls_g5', name: 'Maple (B)', roomNumber: 'PRI-202', capacity: 24 },
    { id: 'sec_g6_a', classGradeId: 'cls_g6', name: 'Elm (A)', roomNumber: 'MID-106', capacity: 26 },
    { id: 'sec_g6_b', classGradeId: 'cls_g6', name: 'Elm (B)', roomNumber: 'MID-107', capacity: 26 },
    { id: 'sec_g7_a', classGradeId: 'cls_g7', name: 'Sycamore (A)', roomNumber: 'MID-114', capacity: 26 },
    { id: 'sec_g7_b', classGradeId: 'cls_g7', name: 'Sycamore (B)', roomNumber: 'MID-115', capacity: 26 },
    { id: 'sec_g8_b', classGradeId: 'cls_g8', name: 'Oak (B)', roomNumber: 'MID-205', capacity: 26 },
    { id: 'sec_g9_b', classGradeId: 'cls_g9', name: 'Birch (B)', roomNumber: 'HS-303', capacity: 28 },
    { id: 'sec_g10_b', classGradeId: 'cls_g10', name: 'Cedar (B)', roomNumber: 'SCI-302', capacity: 28 },
    { id: 'sec_g11_a', classGradeId: 'cls_g11', name: 'Crown (AS-A)', roomNumber: 'AL-401', capacity: 24 },
    { id: 'sec_g12_a', classGradeId: 'cls_g12', name: 'Sovereign (A2-A)', roomNumber: 'AL-405', capacity: 24 },
  ];

  return { extraClasses, extraSections };
}

export function buildExtraDemoStudents(studentPasswordHash: string): {
  extraStudents: StoredUser[];
  extraEnrollments: StudentEnrollmentRecord[];
} {
  const specs: Array<{
    id: string;
    email: string;
    fullName: string;
    rollNumber: string;
    admissionNo: string;
    gradeName: string;
    sectionName: string;
    guardianName: string;
    guardianPhone: string;
  }> = [
    { id: 'usr_student_6', email: 'bilal.qureshi@student.cornerstoneschool.edu', fullName: 'Bilal Qureshi', rollNumber: 'CS-26-1006', admissionNo: 'ADM-2023-118', gradeName: 'Grade 10 — O-Level', sectionName: 'Cedar (A)', guardianName: 'Tariq Qureshi', guardianPhone: '+1 (555) 391-1006' },
    { id: 'usr_student_7', email: 'sara.mirza@student.cornerstoneschool.edu', fullName: 'Sara Mirza', rollNumber: 'CS-26-1007', admissionNo: 'ADM-2023-124', gradeName: 'Grade 10 — O-Level', sectionName: 'Cedar (B)', guardianName: 'Nadia Mirza', guardianPhone: '+1 (555) 391-1007' },
    { id: 'usr_student_8', email: 'hamza.malik@student.cornerstoneschool.edu', fullName: 'Hamza Malik', rollNumber: 'CS-26-1008', admissionNo: 'ADM-2023-129', gradeName: 'Grade 10 — O-Level', sectionName: 'Cedar (B)', guardianName: 'Kamran Malik', guardianPhone: '+1 (555) 391-1008' },
    { id: 'usr_student_9', email: 'hira.sultan@student.cornerstoneschool.edu', fullName: 'Hira Sultan', rollNumber: 'CS-26-0901', admissionNo: 'ADM-2024-091', gradeName: 'Grade 9 — Matric', sectionName: 'Birch (A)', guardianName: 'Imran Sultan', guardianPhone: '+1 (555) 391-0901' },
    { id: 'usr_student_10', email: 'daniel.patel@student.cornerstoneschool.edu', fullName: 'Daniel Patel', rollNumber: 'CS-26-0902', admissionNo: 'ADM-2024-095', gradeName: 'Grade 9 — Matric', sectionName: 'Birch (A)', guardianName: 'Priya Patel', guardianPhone: '+1 (555) 391-0902' },
    { id: 'usr_student_11', email: 'fatima.noor@student.cornerstoneschool.edu', fullName: 'Fatima Noor', rollNumber: 'CS-26-0903', admissionNo: 'ADM-2024-103', gradeName: 'Grade 9 — Matric', sectionName: 'Birch (B)', guardianName: 'Adeel Noor', guardianPhone: '+1 (555) 391-0903' },
    { id: 'usr_student_12', email: 'lucas.wright@student.cornerstoneschool.edu', fullName: 'Lucas Wright', rollNumber: 'CS-26-0806', admissionNo: 'ADM-2024-224', gradeName: 'Grade 8 — Middle School', sectionName: 'Oak (B)', guardianName: 'Hannah Wright', guardianPhone: '+1 (555) 391-0806' },
    { id: 'usr_student_13', email: 'ayesha.khalid@student.cornerstoneschool.edu', fullName: 'Ayesha Khalid', rollNumber: 'CS-26-0807', admissionNo: 'ADM-2024-230', gradeName: 'Grade 8 — Middle School', sectionName: 'Oak (B)', guardianName: 'Usman Khalid', guardianPhone: '+1 (555) 391-0807' },
    { id: 'usr_student_14', email: 'saad.hassan@student.cornerstoneschool.edu', fullName: 'Saad Hassan', rollNumber: 'CS-26-0701', admissionNo: 'ADM-2025-041', gradeName: 'Grade 7 — Middle School', sectionName: 'Sycamore (A)', guardianName: 'Sohail Hassan', guardianPhone: '+1 (555) 391-0701' },
    { id: 'usr_student_15', email: 'emily.chen@student.cornerstoneschool.edu', fullName: 'Emily Chen', rollNumber: 'CS-26-0601', admissionNo: 'ADM-2025-058', gradeName: 'Grade 6 — Middle School', sectionName: 'Elm (A)', guardianName: 'David Chen', guardianPhone: '+1 (555) 391-0601' },
    { id: 'usr_student_16', email: 'rayyan.ahmad@student.cornerstoneschool.edu', fullName: 'Rayyan Ahmad', rollNumber: 'CS-26-0501', admissionNo: 'ADM-2025-074', gradeName: 'Grade 5 — Primary', sectionName: 'Maple (A)', guardianName: 'Faisal Ahmad', guardianPhone: '+1 (555) 391-0501' },
    { id: 'usr_student_17', email: 'zoya.rehman@student.cornerstoneschool.edu', fullName: 'Zoya Rehman', rollNumber: 'CS-26-0502', admissionNo: 'ADM-2025-079', gradeName: 'Grade 5 — Primary', sectionName: 'Maple (B)', guardianName: 'Mona Rehman', guardianPhone: '+1 (555) 391-0502' },
    { id: 'usr_student_18', email: 'oliver.grant@student.cornerstoneschool.edu', fullName: 'Oliver Grant', rollNumber: 'CS-26-0301', admissionNo: 'ADM-2025-112', gradeName: 'Grade 3 — Primary', sectionName: 'Aspen (A)', guardianName: 'Claire Grant', guardianPhone: '+1 (555) 391-0301' },
    { id: 'usr_student_19', email: 'ibrahim.shah@student.cornerstoneschool.edu', fullName: 'Ibrahim Shah', rollNumber: 'CS-26-1101', admissionNo: 'ADM-2022-031', gradeName: 'Grade 11 — A-Level (AS)', sectionName: 'Crown (AS-A)', guardianName: 'Waqar Shah', guardianPhone: '+1 (555) 391-1101' },
    { id: 'usr_student_20', email: 'sophia.alvarez@student.cornerstoneschool.edu', fullName: 'Sophia Alvarez', rollNumber: 'CS-26-1201', admissionNo: 'ADM-2021-014', gradeName: 'Grade 12 — A-Level (A2)', sectionName: 'Sovereign (A2-A)', guardianName: 'Marco Alvarez', guardianPhone: '+1 (555) 391-1201' },
  ];

  const extraStudents: StoredUser[] = specs.map((s) => ({
    id: s.id,
    email: s.email,
    passwordHash: studentPasswordHash,
    fullName: s.fullName,
    role: 'STUDENT',
    isActive: true,
    deletedAt: null,
    lastLoginAt: null,
    studentProfile: {
      rollNumber: s.rollNumber,
      admissionNo: s.admissionNo,
      gradeName: s.gradeName,
      sectionName: s.sectionName,
      guardianName: s.guardianName,
      guardianPhone: s.guardianPhone,
      guardianEmail: `${s.guardianName.toLowerCase().replace(/\s+/g, '.')}@example.com`,
    },
  }));

  const extraEnrollments: StudentEnrollmentRecord[] = specs.map((s, idx) => ({
    id: `enr_extra_${idx + 6}`,
    studentId: s.id,
    studentName: s.fullName,
    rollNumber: s.rollNumber,
    sessionId: 'sess_2026_2027',
    sessionCode: '2026-2027',
    gradeName: s.gradeName,
    sectionName: s.sectionName,
    status: 'ACTIVE',
  }));

  return { extraStudents, extraEnrollments };
}

/**
 * 20 Rich Merit & House Points Entries across all Wings & Houses for Admin/Client Overview
 */
export function build20MeritPointSeed(): MeritPointRecord[] {
  return [
    { id: 'mp_01', studentId: 'usr_student_1', studentName: 'Amina Farooq', rollNumber: 'CS-26-1001', gradeName: 'Grade 10 — O-Level', sectionId: 'sec_g10_a', sectionName: 'Cedar (A)', houseName: 'Sovereign Blue', category: 'QUIZ_CHALLENGE', points: 50, reason: '1st Place — Visual STEM Quizizz Tournament (100% Streak)', awardedBy: 'Dr. Hannah Brooks', awardedAt: '2026-12-22T10:15:00.000Z' },
    { id: 'mp_02', studentId: 'usr_student_3', studentName: 'Clara Bennett', rollNumber: 'CS-26-1003', gradeName: 'Grade 10 — O-Level', sectionId: 'sec_g10_a', sectionName: 'Cedar (A)', houseName: 'Heritage Gold', category: 'ACADEMICS', points: 45, reason: 'Top Term GPA & Exemplary Kinematics Lab Report', awardedBy: 'Dr. Hannah Brooks', awardedAt: '2026-12-21T14:20:00.000Z' },
    { id: 'mp_03', studentId: 'usr_student_5', studentName: 'Maya Lin', rollNumber: 'CS-26-0805', gradeName: 'Grade 8 — Middle School', sectionId: 'sec_g8_a', sectionName: 'Oak (A)', houseName: 'Laurel Green', category: 'ROBOTICS_STEM', points: 60, reason: 'Regional Robotics Line-Follower Gold Medalist', awardedBy: 'Dr. Hannah Brooks', awardedAt: '2026-12-21T11:00:00.000Z' },
    { id: 'mp_04', studentId: 'usr_student_20', studentName: 'Sophia Alvarez', rollNumber: 'CS-26-1201', gradeName: 'Grade 12 — A-Level (A2)', sectionId: 'sec_g12_a', sectionName: 'Sovereign (A2-A)', houseName: 'Sovereign Blue', category: 'LEADERSHIP', points: 55, reason: 'Head Prefect — Annual Model UN Conference Chair', awardedBy: 'Dr. Eleanor Vance', awardedAt: '2026-12-20T16:40:00.000Z' },
    { id: 'mp_05', studentId: 'usr_student_19', studentName: 'Ibrahim Shah', rollNumber: 'CS-26-1101', gradeName: 'Grade 11 — A-Level (AS)', sectionId: 'sec_g11_a', sectionName: 'Crown (AS-A)', houseName: 'Crimson Oak', category: 'DEBATE_ARTS', points: 40, reason: 'Best Parliamentary Debater — Inter-Collegiate Cup', awardedBy: 'Tariq Mahmood', awardedAt: '2026-12-20T12:10:00.000Z' },
    { id: 'mp_06', studentId: 'usr_student_6', studentName: 'Bilal Qureshi', rollNumber: 'CS-26-1006', gradeName: 'Grade 10 — O-Level', sectionId: 'sec_g10_a', sectionName: 'Cedar (A)', houseName: 'Crimson Oak', category: 'SPORTS', points: 35, reason: 'Varsity Hockey Finals — Hat-Trick & Sportsmanship', awardedBy: 'Marcus Holloway', awardedAt: '2026-12-19T15:30:00.000Z' },
    { id: 'mp_07', studentId: 'usr_student_7', studentName: 'Sara Mirza', rollNumber: 'CS-26-1007', gradeName: 'Grade 10 — O-Level', sectionId: 'sec_g10_b', sectionName: 'Cedar (B)', houseName: 'Heritage Gold', category: 'ACADEMICS', points: 40, reason: 'Distinction in Additional Mathematics Olympiad', awardedBy: 'Dr. Hannah Brooks', awardedAt: '2026-12-19T11:45:00.000Z' },
    { id: 'mp_08', studentId: 'usr_student_8', studentName: 'Hamza Malik', rollNumber: 'CS-26-1008', gradeName: 'Grade 10 — O-Level', sectionId: 'sec_g10_b', sectionName: 'Cedar (B)', houseName: 'Laurel Green', category: 'SPORTS', points: 30, reason: 'Inter-House Swimming 200m Freestyle Record', awardedBy: 'Marcus Holloway', awardedAt: '2026-12-18T14:00:00.000Z' },
    { id: 'mp_09', studentId: 'usr_student_9', studentName: 'Hira Sultan', rollNumber: 'CS-26-0901', gradeName: 'Grade 9 — Matric', sectionId: 'sec_g9_a', sectionName: 'Birch (A)', houseName: 'Sovereign Blue', category: 'QUIZ_CHALLENGE', points: 35, reason: 'Perfect Score — Biology Diagram Labeling Sprint', awardedBy: 'Dr. Hannah Brooks', awardedAt: '2026-12-18T09:50:00.000Z' },
    { id: 'mp_10', studentId: 'usr_student_10', studentName: 'Daniel Patel', rollNumber: 'CS-26-0902', gradeName: 'Grade 9 — Matric', sectionId: 'sec_g9_a', sectionName: 'Birch (A)', houseName: 'Heritage Gold', category: 'ROBOTICS_STEM', points: 45, reason: 'Built Automated Greenhouse Soil Sensor Prototype', awardedBy: 'Dr. Hannah Brooks', awardedAt: '2026-12-17T13:20:00.000Z' },
    { id: 'mp_11', studentId: 'usr_student_11', studentName: 'Fatima Noor', rollNumber: 'CS-26-0903', gradeName: 'Grade 9 — Matric', sectionId: 'sec_g9_b', sectionName: 'Birch (B)', houseName: 'Laurel Green', category: 'DEBATE_ARTS', points: 30, reason: 'First Prize — Heritage Calligraphy & Essay Exhibition', awardedBy: 'Tariq Mahmood', awardedAt: '2026-12-17T10:15:00.000Z' },
    { id: 'mp_12', studentId: 'usr_student_2', studentName: 'Zain Farooq', rollNumber: 'CS-26-0802', gradeName: 'Grade 8 — Middle School', sectionId: 'sec_g8_a', sectionName: 'Oak (A)', houseName: 'Sovereign Blue', category: 'SPORTS', points: 35, reason: 'Junior Cricket XI Man of the Match (68* Not Out)', awardedBy: 'Marcus Holloway', awardedAt: '2026-12-16T16:10:00.000Z' },
    { id: 'mp_13', studentId: 'usr_student_12', studentName: 'Lucas Wright', rollNumber: 'CS-26-0806', gradeName: 'Grade 8 — Middle School', sectionId: 'sec_g8_b', sectionName: 'Oak (B)', houseName: 'Crimson Oak', category: 'LEADERSHIP', points: 25, reason: 'Peer Tutoring Coordinator — Middle School Math Club', awardedBy: 'Tariq Mahmood', awardedAt: '2026-12-16T11:30:00.000Z' },
    { id: 'mp_14', studentId: 'usr_student_13', studentName: 'Ayesha Khalid', rollNumber: 'CS-26-0807', gradeName: 'Grade 8 — Middle School', sectionId: 'sec_g8_b', sectionName: 'Oak (B)', houseName: 'Heritage Gold', category: 'ACADEMICS', points: 35, reason: '100% Punctuality & Honor Roll Distinction', awardedBy: 'Dr. Eleanor Vance', awardedAt: '2026-12-15T14:40:00.000Z' },
    { id: 'mp_15', studentId: 'usr_student_14', studentName: 'Saad Hassan', rollNumber: 'CS-26-0701', gradeName: 'Grade 7 — Middle School', sectionId: 'sec_g7_a', sectionName: 'Sycamore (A)', houseName: 'Laurel Green', category: 'QUIZ_CHALLENGE', points: 30, reason: 'Winner — Geography & World Landmarks Visual Bowl', awardedBy: 'Tariq Mahmood', awardedAt: '2026-12-15T10:05:00.000Z' },
    { id: 'mp_16', studentId: 'usr_student_15', studentName: 'Emily Chen', rollNumber: 'CS-26-0601', gradeName: 'Grade 6 — Middle School', sectionId: 'sec_g6_a', sectionName: 'Elm (A)', houseName: 'Sovereign Blue', category: 'DEBATE_ARTS', points: 30, reason: 'Lead Violinist — Winter Founders Assembly Concert', awardedBy: 'Dr. Eleanor Vance', awardedAt: '2026-12-14T15:00:00.000Z' },
    { id: 'mp_17', studentId: 'usr_student_16', studentName: 'Rayyan Ahmad', rollNumber: 'CS-26-0501', gradeName: 'Grade 5 — Primary', sectionId: 'sec_g5_a', sectionName: 'Maple (A)', houseName: 'Heritage Gold', category: 'ROBOTICS_STEM', points: 25, reason: 'Junior Scratch & Micro:bit Traffic Light Project', awardedBy: 'Dr. Hannah Brooks', awardedAt: '2026-12-14T11:20:00.000Z' },
    { id: 'mp_18', studentId: 'usr_student_17', studentName: 'Zoya Rehman', rollNumber: 'CS-26-0502', gradeName: 'Grade 5 — Primary', sectionId: 'sec_g5_b', sectionName: 'Maple (B)', houseName: 'Crimson Oak', category: 'DISCIPLINE', points: 25, reason: 'Green Campus Eco-Ambassador Award', awardedBy: 'Marcus Holloway', awardedAt: '2026-12-13T13:10:00.000Z' },
    { id: 'mp_19', studentId: 'usr_student_18', studentName: 'Oliver Grant', rollNumber: 'CS-26-0301', gradeName: 'Grade 3 — Primary', sectionId: 'sec_g3_a', sectionName: 'Aspen (A)', houseName: 'Laurel Green', category: 'ACADEMICS', points: 20, reason: 'Primary Spelling Bee & Reading Milestone Champion', awardedBy: 'Tariq Mahmood', awardedAt: '2026-12-12T10:45:00.000Z' },
    { id: 'mp_20', studentId: 'usr_student_4', studentName: 'Omar Siddiqui', rollNumber: 'CS-26-1004', gradeName: 'Grade 10 — O-Level', sectionId: 'sec_g10_a', sectionName: 'Cedar (A)', houseName: 'Crimson Oak', category: 'SPORTS', points: 30, reason: 'Inter-School Athletics 400m Sprint Silver Medal', awardedBy: 'Marcus Holloway', awardedAt: '2026-12-11T15:15:00.000Z' },
  ];
}

export function buildSeedPublishedResultCards(): PublishedResultCard[] {
  const sentAt = '2026-12-19T12:00:00.000Z';
  return [
    {
      id: 'prc_amina_2026',
      batchId: 'batch_autumn_2026_seed',
      termName: 'Autumn Term 2026',
      sessionCode: '2026-2027',
      studentId: 'usr_student_1',
      rollNumber: 'CS-26-1001',
      studentName: 'Amina Farooq',
      gradeName: 'Grade 10 — O-Level',
      sectionName: 'Cedar (A)',
      subjects: [
        { subjectName: 'Mathematics', obtained: 94, maxMarks: 100, percentage: 94, grade: 'A+' },
        { subjectName: 'Physics & Mechanics', obtained: 92, maxMarks: 100, percentage: 92, grade: 'A+' },
        { subjectName: 'English Literature', obtained: 89, maxMarks: 100, percentage: 89, grade: 'A' },
        { subjectName: 'Social Studies & History', obtained: 91, maxMarks: 100, percentage: 91, grade: 'A+' },
        { subjectName: 'Computer Science', obtained: 96, maxMarks: 100, percentage: 96, grade: 'A+' },
      ],
      totalObtained: 462,
      totalMax: 500,
      percentage: 92.4,
      letterGrade: 'A+',
      gpa: 4.0,
      sectionRank: 1,
      sectionSize: 4,
      attendancePct: 97,
      conductPoints: 50,
      remarks: 'Outstanding analytical rigor across STEM and Humanities. Principal’s Honor Roll.',
      verificationCode: 'CS-RES-2026-1001',
      sentBy: 'Dr. Eleanor Vance',
      sentAt,
      deliveryStatus: 'SENT_TO_PORTAL_AND_EMAIL',
    },
    {
      id: 'prc_clara_2026',
      batchId: 'batch_autumn_2026_seed',
      termName: 'Autumn Term 2026',
      sessionCode: '2026-2027',
      studentId: 'usr_student_3',
      rollNumber: 'CS-26-1003',
      studentName: 'Clara Bennett',
      gradeName: 'Grade 10 — O-Level',
      sectionName: 'Cedar (A)',
      subjects: [
        { subjectName: 'Mathematics', obtained: 88, maxMarks: 100, percentage: 88, grade: 'A' },
        { subjectName: 'Physics & Mechanics', obtained: 86, maxMarks: 100, percentage: 86, grade: 'A' },
        { subjectName: 'English Literature', obtained: 93, maxMarks: 100, percentage: 93, grade: 'A+' },
        { subjectName: 'Social Studies & History', obtained: 90, maxMarks: 100, percentage: 90, grade: 'A+' },
        { subjectName: 'Computer Science', obtained: 85, maxMarks: 100, percentage: 85, grade: 'A' },
      ],
      totalObtained: 442,
      totalMax: 500,
      percentage: 88.4,
      letterGrade: 'A',
      gpa: 3.8,
      sectionRank: 2,
      sectionSize: 4,
      attendancePct: 95,
      conductPoints: 45,
      remarks: 'Consistently strong scholarship and articulate written commentary.',
      verificationCode: 'CS-RES-2026-1003',
      sentBy: 'Dr. Eleanor Vance',
      sentAt,
      deliveryStatus: 'SENT_TO_PORTAL_AND_EMAIL',
    },
  ];
}
