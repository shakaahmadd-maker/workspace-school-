import crypto from 'crypto';
import type { AttendanceStatus } from '../shared/adminTypes.ts';
import {
  computeLedgerSummaryRows,
  percentageToGradeAndGpa,
  type AiUsageRecord,
  type FullTestItem,
  type HomeworkAssignmentItem,
  type HomeworkSubmissionItem,
  type LedgerColumnCategory,
  type LedgerColumnItem,
  type MeritCategory,
  type MeritPointRecord,
  type PublishedResultCard,
  type ResourceType,
  type SchoolHouseName,
  type StudyResourceItem,
  type SubmissionAnswerItem,
  type TestFormat,
  type TestQuestionItem,
  type TestStatus,
  type TestSubmissionItem,
} from '../shared/phase3Types.ts';
import type { Role } from '../shared/types.ts';
import { schoolStore, type StoredUser } from './store.ts';

const DAILY_AI_LIMIT = 25;

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getEffectiveTeacher(authUserId: string, role: Role): StoredUser {
  const db = schoolStore.getDb();
  if (role === 'TEACHER') {
    const exact = db.users.find((u) => u.id === authUserId && !u.deletedAt);
    if (exact) return exact;
  }
  // When SUPER_ADMIN previews /teacher, default to Dr. Hannah Brooks (usr_teacher_1)
  const fallback =
    db.users.find((u) => u.id === 'usr_teacher_1' && !u.deletedAt) ||
    db.users.find((u) => u.role === 'TEACHER' && !u.deletedAt);
  if (!fallback) throw new Error('No active teacher account found.');
  return fallback;
}

function getEffectiveStudent(authUserId: string, role: Role): StoredUser {
  const db = schoolStore.getDb();
  if (role === 'STUDENT') {
    const exact = db.users.find((u) => u.id === authUserId && !u.deletedAt);
    if (exact) return exact;
  }
  // When SUPER_ADMIN previews /student, default to Amina Farooq (usr_student_1)
  const fallback =
    db.users.find((u) => u.id === 'usr_student_1' && !u.deletedAt) ||
    db.users.find((u) => u.role === 'STUDENT' && !u.deletedAt);
  if (!fallback) throw new Error('No active student account found.');
  return fallback;
}

function getStudentsForSection(sectionId: string): StoredUser[] {
  const db = schoolStore.getDb();
  const section = db.sections.find((s) => s.id === sectionId);
  if (!section) return [];
  const cls = db.classes.find((c) => c.id === section.classGradeId);
  if (!cls) return [];
  return db.users.filter(
    (u) =>
      u.role === 'STUDENT' &&
      u.isActive &&
      !u.deletedAt &&
      u.studentProfile?.gradeName === cls.name &&
      u.studentProfile?.sectionName === section.name,
  );
}

function getStudentSectionId(student: StoredUser): string | null {
  const db = schoolStore.getDb();
  const profile = student.studentProfile;
  if (!profile) return null;
  const cls = db.classes.find((c) => c.name === profile.gradeName);
  if (!cls) return null;
  const sec = db.sections.find((s) => s.classGradeId === cls.id && s.name === profile.sectionName);
  return sec?.id || null;
}

function computeAttendancePctForStudent(studentId: string): {
  percentage: number;
  present: number;
  late: number;
  absent: number;
  excused: number;
  totalDays: number;
} {
  const db = schoolStore.getDb();
  const recs = db.attendanceRecords.filter((r) => r.studentId === studentId);
  const present = recs.filter((r) => r.status === 'PRESENT').length;
  const late = recs.filter((r) => r.status === 'LATE').length;
  const absent = recs.filter((r) => r.status === 'ABSENT').length;
  const excused = recs.filter((r) => r.status === 'EXCUSED').length;
  const totalDays = recs.length;
  const percentage = totalDays > 0 ? Math.round(((present + late) / totalDays) * 100) : 100;
  return { percentage, present, late, absent, excused, totalDays };
}

function recalcSubmissionTotals(test: FullTestItem, submission: TestSubmissionItem): void {
  let totalScore = 0;
  for (const q of test.questions) {
    const ans = submission.answers.find((a) => a.questionId === q.id);
    if (ans && typeof ans.teacherApprovedScore === 'number') {
      totalScore += ans.teacherApprovedScore;
    }
  }
  submission.totalScore = Number(totalScore.toFixed(1));
  submission.totalMarks = test.totalMarks;
  submission.percentage =
    test.totalMarks > 0 ? Number(((submission.totalScore / test.totalMarks) * 100).toFixed(1)) : 0;
}

export const phase3Store = {
  // ============================================================================
  // AI DAILY QUOTA TRACKING (Per-teacher rate limiting)
  // ============================================================================
  getAiUsage(authUserId: string, role: Role): AiUsageRecord {
    const teacher = getEffectiveTeacher(authUserId, role);
    const db = schoolStore.getDb();
    const dateKey = todayIso();
    let rec = db.aiUsage.find((u) => u.teacherId === teacher.id && u.dateKey === dateKey);
    if (!rec) {
      rec = {
        teacherId: teacher.id,
        dateKey,
        generateCount: 0,
        gradeCount: 0,
        dailyLimit: DAILY_AI_LIMIT,
      };
      db.aiUsage.push(rec);
      schoolStore.persistDb();
    }
    return rec;
  },

  consumeAiUsage(authUserId: string, role: Role, kind: 'generate' | 'grade'): AiUsageRecord {
    const rec = this.getAiUsage(authUserId, role);
    if (rec.generateCount + rec.gradeCount >= rec.dailyLimit) {
      throw new Error(
        `Daily AI quota reached (${rec.dailyLimit} requests/day). Quota resets tomorrow at 00:00 UTC.`,
      );
    }
    if (kind === 'generate') rec.generateCount += 1;
    else rec.gradeCount += 1;
    schoolStore.persistDb();
    return rec;
  },

  // ============================================================================
  // TEACHER DASHBOARD OVERVIEW
  // ============================================================================
  getTeacherDashboard(authUserId: string, role: Role) {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const isSuper = role === 'SUPER_ADMIN';

    const assignments = isSuper
      ? db.teacherAssignments
      : db.teacherAssignments.filter((a) => a.teacherId === teacher.id);
    const sectionIds = new Set(assignments.map((a) => a.sectionId));

    const schedule = (isSuper
      ? db.timetableSlots.filter((s) => s.teacherId === teacher.id)
      : db.timetableSlots.filter((s) => s.teacherId === teacher.id)
    ).sort((a, b) => a.periodNumber - b.periodNumber);

    const teacherTests = isSuper
      ? db.tests
      : db.tests.filter((t) => t.teacherId === teacher.id);
    const testIds = new Set(teacherTests.map((t) => t.id));

    const pendingSubmissions = db.testSubmissions.filter((sub) => {
      if (!testIds.has(sub.testId)) return false;
      if (sub.status === 'RELEASED') return false;
      return sub.answers.some((a) => a.teacherApprovedScore === null || a.teacherApprovedScore === undefined);
    });

    const teacherHomeworks = isSuper
      ? db.homeworkAssignments
      : db.homeworkAssignments.filter((h) => h.teacherId === teacher.id);

    const pendingHomeworkReviews = db.homeworkSubmissions.filter(
      (s) =>
        s.status === 'SUBMITTED' &&
        teacherHomeworks.some((h) => h.id === s.assignmentId),
    );

    const uniqueStudentIds = new Set<string>();
    for (const secId of sectionIds) {
      for (const st of getStudentsForSection(secId)) {
        uniqueStudentIds.add(st.id);
      }
    }

    const aiUsage = this.getAiUsage(authUserId, role);

    return {
      teacher: schoolStore.toPublicUser(teacher),
      activeSession: db.sessions.find((s) => s.isActive) || db.sessions[0],
      kpis: {
        assignedSections: sectionIds.size,
        totalStudents: uniqueStudentIds.size,
        pendingSubjectiveChecks: pendingSubmissions.length,
        activeHomeworks: teacherHomeworks.length,
        pendingHomeworkReviews: pendingHomeworkReviews.length,
        publishedTests: teacherTests.filter((t) => t.status === 'PUBLISHED').length,
      },
      todaySchedule: schedule.slice(0, 6),
      pendingGradingQueue: pendingSubmissions.map((sub) => {
        const test = teacherTests.find((t) => t.id === sub.testId);
        return {
          submissionId: sub.id,
          testId: sub.testId,
          testTitle: test?.title || 'Assessment',
          subjectCode: test?.subjectCode || '',
          studentName: sub.studentName,
          rollNumber: sub.rollNumber,
          submittedAt: sub.submittedAt,
          ungradedQuestions: sub.answers.filter(
            (a) => a.teacherApprovedScore === null || a.teacherApprovedScore === undefined,
          ).length,
        };
      }),
      upcomingDeadlines: [...teacherHomeworks]
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 5)
        .map((hw) => ({
          ...hw,
          submissionCount: db.homeworkSubmissions.filter((s) => s.assignmentId === hw.id).length,
        })),
      aiUsage,
    };
  },

  // ============================================================================
  // TEACHER CLASSES, ROSTERS & INDIVIDUAL STUDENT PERFORMANCE PROFILE
  // ============================================================================
  getTeacherClasses(authUserId: string, role: Role) {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const isSuper = role === 'SUPER_ADMIN';

    const assignments = isSuper
      ? db.teacherAssignments
      : db.teacherAssignments.filter((a) => a.teacherId === teacher.id);

    const uniqueSectionIds = Array.from(new Set(assignments.map((a) => a.sectionId)));
    const sections = uniqueSectionIds.map((sectionId) => {
      const sec = db.sections.find((s) => s.id === sectionId);
      const cls = db.classes.find((c) => c.id === sec?.classGradeId);
      const secAssignments = assignments.filter((a) => a.sectionId === sectionId);
      const students = getStudentsForSection(sectionId).map((st) => {
        const att = computeAttendancePctForStudent(st.id);
        // Compute average ledger percentage for this student across all ledgers in this grade/section
        const matchingLedgers = db.gradebookLedgers.filter(
          (l) => l.gradeName === cls?.name && l.sectionName === sec?.name,
        );
        let pctSum = 0;
        let pctCount = 0;
        for (const ldg of matchingLedgers) {
          const cols = db.ledgerColumns.filter((c) => c.ledgerId === ldg.id);
          const entries = db.ledgerEntries.filter((e) => e.ledgerId === ldg.id);
          const summary = computeLedgerSummaryRows({
            students: [
              {
                id: st.id,
                fullName: st.fullName,
                rollNumber: st.studentProfile?.rollNumber || 'N/A',
              },
            ],
            columns: cols,
            entries,
          })[0];
          if (summary && summary.rawMax > 0) {
            pctSum += summary.weightedPercentage;
            pctCount += 1;
          }
        }
        const avgPct = pctCount > 0 ? Number((pctSum / pctCount).toFixed(1)) : 0;
        const { letterGrade, gpa } = percentageToGradeAndGpa(avgPct);
        return {
          id: st.id,
          fullName: st.fullName,
          email: st.email,
          rollNumber: st.studentProfile?.rollNumber || 'N/A',
          admissionNo: st.studentProfile?.admissionNo || 'N/A',
          familyGroupId: st.studentProfile?.familyGroupId || null,
          gradeName: st.studentProfile?.gradeName || cls?.name || '',
          sectionName: st.studentProfile?.sectionName || sec?.name || '',
          guardianName: st.studentProfile?.guardianName || '—',
          guardianPhone: st.studentProfile?.guardianPhone || '—',
          guardianEmail: st.studentProfile?.guardianEmail || '—',
          attendancePct: att.percentage,
          presentDays: att.present + att.late,
          totalAttendanceDays: att.totalDays,
          avgPercentage: avgPct,
          letterGrade,
          gpa,
        };
      });

      return {
        sectionId,
        sectionName: sec?.name || '',
        gradeName: cls?.name || '',
        roomNumber: sec?.roomNumber || '',
        capacity: sec?.capacity || 28,
        subjects: secAssignments.map((a) => ({
          subjectId: a.subjectId,
          subjectLabel: a.subjectLabel,
          teacherName: a.teacherName,
        })),
        students,
      };
    });

    return { teacher: schoolStore.toPublicUser(teacher), sections };
  },

  getStudentPerformanceProfile(studentId: string) {
    const db = schoolStore.getDb();
    const student = db.users.find(
      (u) => u.id === studentId && u.role === 'STUDENT' && !u.deletedAt,
    );
    if (!student || !student.studentProfile) {
      throw new Error('Student profile not found.');
    }

    const att = computeAttendancePctForStudent(student.id);
    const matchingLedgers = db.gradebookLedgers.filter(
      (l) =>
        l.gradeName === student.studentProfile!.gradeName &&
        l.sectionName === student.studentProfile!.sectionName,
    );

    const classmates = db.users.filter(
      (u) =>
        u.role === 'STUDENT' &&
        !u.deletedAt &&
        u.studentProfile?.gradeName === student.studentProfile!.gradeName &&
        u.studentProfile?.sectionName === student.studentProfile!.sectionName,
    );

    const subjectPerformance = matchingLedgers.map((ldg) => {
      const cols = db.ledgerColumns.filter((c) => c.ledgerId === ldg.id);
      const entries = db.ledgerEntries.filter((e) => e.ledgerId === ldg.id);
      const rows = computeLedgerSummaryRows({
        students: classmates.map((c) => ({
          id: c.id,
          fullName: c.fullName,
          rollNumber: c.studentProfile?.rollNumber || 'N/A',
        })),
        columns: cols,
        entries,
      });
      const mine = rows.find((r) => r.studentId === student.id);
      return {
        ledgerId: ldg.id,
        subjectCode: ldg.subjectCode,
        subjectName: ldg.subjectName,
        termName: ldg.termName,
        teacherName: ldg.teacherName,
        weightedPercentage: mine?.weightedPercentage ?? 0,
        letterGrade: mine?.letterGrade ?? 'N/A',
        gpa: mine?.gpa ?? 0,
        rank: mine?.rank ?? 1,
        classSize: classmates.length,
        breakdown: cols.map((c) => ({
          title: c.title,
          category: c.category,
          score: mine?.scores[c.id] ?? null,
          maxMarks: c.maxMarks,
          weightage: c.weightage,
        })),
      };
    });

    const recentTestSubmissions = db.testSubmissions
      .filter((s) => s.studentId === student.id)
      .map((s) => {
        const t = db.tests.find((x) => x.id === s.testId);
        return {
          id: s.id,
          testTitle: t?.title || 'Assessment',
          subjectCode: t?.subjectCode || '',
          status: s.status,
          totalScore: s.totalScore,
          totalMarks: s.totalMarks,
          percentage: s.percentage,
          submittedAt: s.submittedAt,
        };
      });

    const recentAttendance = db.attendanceRecords
      .filter((r) => r.studentId === student.id)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 12);

    return {
      student: {
        id: student.id,
        fullName: student.fullName,
        email: student.email,
        ...student.studentProfile,
      },
      attendance: att,
      recentAttendance,
      subjectPerformance,
      recentTestSubmissions,
    };
  },

  // ============================================================================
  // TEACHER DAILY ATTENDANCE & MONTHLY EXPORT DATA
  // ============================================================================
  getTeacherAttendance(authUserId: string, role: Role, date: string, sectionId?: string) {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const isSuper = role === 'SUPER_ADMIN';

    const assignments = isSuper
      ? db.teacherAssignments
      : db.teacherAssignments.filter((a) => a.teacherId === teacher.id);
    const assignedSectionIds = Array.from(new Set(assignments.map((a) => a.sectionId)));

    const sections = assignedSectionIds.map((secId) => {
      const sec = db.sections.find((s) => s.id === secId);
      const cls = db.classes.find((c) => c.id === sec?.classGradeId);
      return {
        id: secId,
        label: `${cls?.name || 'Class'} · ${sec?.name || ''}`,
        gradeName: cls?.name || '',
        sectionName: sec?.name || '',
      };
    });

    const activeSectionId =
      sectionId && assignedSectionIds.includes(sectionId)
        ? sectionId
        : assignedSectionIds[0] || '';

    const students = activeSectionId ? getStudentsForSection(activeSectionId) : [];
    const roster = students.map((st) => {
      const existing = db.attendanceRecords.find(
        (r) => r.studentId === st.id && r.date === date,
      );
      const att = computeAttendancePctForStudent(st.id);
      return {
        studentId: st.id,
        studentName: st.fullName,
        rollNumber: st.studentProfile?.rollNumber || 'N/A',
        status: (existing?.status || 'PRESENT') as AttendanceStatus,
        remarks: existing?.remarks || '',
        isRecorded: Boolean(existing),
        overallPct: att.percentage,
      };
    });

    return {
      date,
      activeSectionId,
      sections,
      roster,
    };
  },

  getMonthlyAttendanceExport(authUserId: string, role: Role, monthPrefix: string, sectionId?: string) {
    const db = schoolStore.getDb();
    const { activeSectionId, sections } = this.getTeacherAttendance(
      authUserId,
      role,
      `${monthPrefix}-01`,
      sectionId,
    );
    const secMeta = sections.find((s) => s.id === activeSectionId);
    const students = activeSectionId ? getStudentsForSection(activeSectionId) : [];
    const studentIds = new Set(students.map((s) => s.id));

    const monthRecords = db.attendanceRecords.filter(
      (r) => r.date.startsWith(monthPrefix) && studentIds.has(r.studentId),
    );
    const uniqueDates = Array.from(new Set(monthRecords.map((r) => r.date))).sort();

    const rows = students.map((st) => {
      const byDate: Record<string, string> = {};
      let present = 0;
      let late = 0;
      let absent = 0;
      let excused = 0;
      for (const d of uniqueDates) {
        const rec = monthRecords.find((r) => r.studentId === st.id && r.date === d);
        const status = rec?.status || '—';
        byDate[d] = status === 'PRESENT' ? 'P' : status === 'ABSENT' ? 'A' : status === 'LATE' ? 'L' : status === 'EXCUSED' ? 'E' : '—';
        if (status === 'PRESENT') present += 1;
        else if (status === 'LATE') late += 1;
        else if (status === 'ABSENT') absent += 1;
        else if (status === 'EXCUSED') excused += 1;
      }
      const total = uniqueDates.length;
      const pct = total > 0 ? Math.round(((present + late) / total) * 100) : 100;
      return {
        rollNumber: st.studentProfile?.rollNumber || 'N/A',
        studentName: st.fullName,
        byDate,
        present,
        late,
        absent,
        excused,
        pct,
      };
    });

    return {
      monthPrefix,
      sectionLabel: secMeta?.label || 'Assigned Class',
      dates: uniqueDates,
      rows,
    };
  },

  // ============================================================================
  // TEACHER EXCEL-STYLE LEDGER ENGINE
  // ============================================================================
  getTeacherLedgers(authUserId: string, role: Role) {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const isSuper = role === 'SUPER_ADMIN';

    const ledgers = isSuper
      ? db.gradebookLedgers
      : db.gradebookLedgers.filter((l) => l.teacherName === teacher.fullName);

    const detailed = ledgers.map((ldg) => {
      const students = db.users
        .filter(
          (u) =>
            u.role === 'STUDENT' &&
            u.isActive &&
            !u.deletedAt &&
            u.studentProfile?.gradeName === ldg.gradeName &&
            u.studentProfile?.sectionName === ldg.sectionName,
        )
        .map((s) => ({
          id: s.id,
          fullName: s.fullName,
          rollNumber: s.studentProfile?.rollNumber || 'N/A',
        }));

      const columns = db.ledgerColumns
        .filter((c) => c.ledgerId === ldg.id)
        .sort((a, b) => a.orderIndex - b.orderIndex);
      const entries = db.ledgerEntries.filter((e) => e.ledgerId === ldg.id);
      const computedRows = computeLedgerSummaryRows({ students, columns, entries });

      return {
        ledger: ldg,
        columns,
        entries,
        students,
        computedRows,
      };
    });

    return { teacher: schoolStore.toPublicUser(teacher), ledgers: detailed };
  },

  assertLedgerUnlocked(ledgerId: string, authUserId: string, role: Role) {
    const db = schoolStore.getDb();
    const ledger = db.gradebookLedgers.find((l) => l.id === ledgerId);
    if (!ledger) throw new Error('Gradebook ledger not found.');
    const teacher = getEffectiveTeacher(authUserId, role);
    if (role !== 'SUPER_ADMIN' && ledger.teacherName !== teacher.fullName) {
      throw new Error('You are not assigned to edit this gradebook ledger.');
    }
    if (ledger.isLocked) {
      throw new Error(
        `This gradebook ledger was locked by ${ledger.lockedBy || 'Administration'}. Request an Admin unlock to modify scores.`,
      );
    }
    return ledger;
  },

  createLedgerColumn(
    authUserId: string,
    role: Role,
    ledgerId: string,
    input: { title: string; category: LedgerColumnCategory; maxMarks: number; weightage: number },
  ): LedgerColumnItem {
    const ledger = this.assertLedgerUnlocked(ledgerId, authUserId, role);
    const db = schoolStore.getDb();
    const existing = db.ledgerColumns.filter((c) => c.ledgerId === ledger.id);
    const col: LedgerColumnItem = {
      id: `col_${crypto.randomBytes(4).toString('hex')}`,
      ledgerId: ledger.id,
      title: input.title,
      category: input.category,
      maxMarks: input.maxMarks,
      weightage: input.weightage,
      orderIndex: existing.length + 1,
    };
    db.ledgerColumns.push(col);
    schoolStore.appendAuditLog(
      getEffectiveTeacher(authUserId, role).fullName,
      'LEDGER_COLUMN_ADDED',
      'LedgerColumn',
      `${ledger.subjectCode} · ${col.title}`,
    );
    schoolStore.persistDb();
    return col;
  },

  updateLedgerColumn(
    authUserId: string,
    role: Role,
    columnId: string,
    patch: { title?: string; category?: LedgerColumnCategory; maxMarks?: number; weightage?: number },
  ): LedgerColumnItem {
    const db = schoolStore.getDb();
    const col = db.ledgerColumns.find((c) => c.id === columnId);
    if (!col) throw new Error('Ledger column not found.');
    this.assertLedgerUnlocked(col.ledgerId, authUserId, role);
    if (patch.title !== undefined) col.title = patch.title;
    if (patch.category !== undefined) col.category = patch.category;
    if (patch.maxMarks !== undefined) col.maxMarks = patch.maxMarks;
    if (patch.weightage !== undefined) col.weightage = patch.weightage;
    schoolStore.persistDb();
    return col;
  },

  deleteLedgerColumn(authUserId: string, role: Role, columnId: string): void {
    const db = schoolStore.getDb();
    const idx = db.ledgerColumns.findIndex((c) => c.id === columnId);
    if (idx === -1) throw new Error('Ledger column not found.');
    const col = db.ledgerColumns[idx];
    this.assertLedgerUnlocked(col.ledgerId, authUserId, role);
    db.ledgerColumns.splice(idx, 1);
    db.ledgerEntries = db.ledgerEntries.filter((e) => e.columnId !== columnId);
    schoolStore.appendAuditLog(
      getEffectiveTeacher(authUserId, role).fullName,
      'LEDGER_COLUMN_DELETED',
      'LedgerColumn',
      col.title,
    );
    schoolStore.persistDb();
  },

  upsertLedgerEntries(
    authUserId: string,
    role: Role,
    ledgerId: string,
    entries: Array<{ studentId: string; columnId: string; score: number | null; remarks?: string }>,
  ) {
    const ledger = this.assertLedgerUnlocked(ledgerId, authUserId, role);
    const db = schoolStore.getDb();
    const now = new Date().toISOString();

    for (const item of entries) {
      const col = db.ledgerColumns.find((c) => c.id === item.columnId && c.ledgerId === ledger.id);
      if (!col) throw new Error(`Invalid ledger column reference (${item.columnId}).`);
      if (item.score !== null && item.score > col.maxMarks) {
        throw new Error(`Score ${item.score} exceeds max marks (${col.maxMarks}) for "${col.title}".`);
      }

      const existing = db.ledgerEntries.find(
        (e) =>
          e.ledgerId === ledger.id &&
          e.columnId === item.columnId &&
          e.studentId === item.studentId,
      );
      if (existing) {
        existing.score = item.score;
        if (item.remarks !== undefined) existing.remarks = item.remarks;
        existing.updatedAt = now;
      } else {
        db.ledgerEntries.push({
          id: `le_${crypto.randomBytes(5).toString('hex')}`,
          ledgerId: ledger.id,
          columnId: item.columnId,
          studentId: item.studentId,
          score: item.score,
          remarks: item.remarks,
          updatedAt: now,
        });
      }
    }
    schoolStore.persistDb();
    return { savedCount: entries.length, updatedAt: now };
  },

  // ============================================================================
  // TEACHER TESTS, QUESTIONS, GRADING & RELEASE
  // ============================================================================
  getTeacherTests(authUserId: string, role: Role) {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const isSuper = role === 'SUPER_ADMIN';

    const assignments = isSuper
      ? db.teacherAssignments
      : db.teacherAssignments.filter((a) => a.teacherId === teacher.id);

    const tests = (isSuper ? db.tests : db.tests.filter((t) => t.teacherId === teacher.id))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((t) => {
        const subs = db.testSubmissions.filter((s) => s.testId === t.id);
        const pendingReviews = subs.filter((s) =>
          s.answers.some((a) => a.teacherApprovedScore === null || a.teacherApprovedScore === undefined),
        ).length;
        return {
          ...t,
          submissionCount: subs.length,
          pendingReviews,
        };
      });

    return {
      teacher: schoolStore.toPublicUser(teacher),
      assignments,
      tests,
      aiUsage: this.getAiUsage(authUserId, role),
    };
  },

  saveTest(
    authUserId: string,
    role: Role,
    input: {
      id?: string;
      title: string;
      subjectId: string;
      sectionId: string;
      termName: string;
      topic: string;
      difficulty: 'EASY' | 'MEDIUM' | 'HARD';
      testFormat?: TestFormat;
      instructions: string;
      durationMinutes: number;
      isAiAssisted: boolean;
      questions: Array<Omit<TestQuestionItem, 'id' | 'orderIndex'> & { id?: string }>;
    },
  ): FullTestItem {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const subject = db.subjects.find((s) => s.id === input.subjectId);
    const section = db.sections.find((s) => s.id === input.sectionId);
    if (!subject || !section) {
      throw new Error('Selected subject or section does not exist.');
    }
    const cls = db.classes.find((c) => c.id === section.classGradeId);
    const normalizedQuestions: TestQuestionItem[] = input.questions.map((q, idx) => ({
      id: q.id || `q_${crypto.randomBytes(4).toString('hex')}`,
      orderIndex: idx + 1,
      questionType: q.questionType,
      prompt: q.prompt,
      options:
        q.questionType === 'TRUE_FALSE'
          ? ['True', 'False']
          : q.questionType === 'MCQ'
            ? (q.options || []).filter(Boolean)
            : [],
      correctAnswer: q.correctAnswer,
      gradingRubric: q.gradingRubric,
      maxMarks: q.maxMarks,
      imageUrl: q.imageUrl || undefined,
      imageCaption: q.imageCaption || undefined,
      subjectTag: q.subjectTag || undefined,
      hint: q.hint || undefined,
      explanation: q.explanation || undefined,
      labelPoints:
        q.questionType === 'IMAGE_LABEL' && Array.isArray(q.labelPoints)
          ? q.labelPoints
          : undefined,
    }));
    const totalMarks = normalizedQuestions.reduce((acc, q) => acc + q.maxMarks, 0);
    const now = new Date().toISOString();

    if (input.id) {
      const existing = db.tests.find((t) => t.id === input.id);
      if (!existing) throw new Error('Test not found.');
      if (role !== 'SUPER_ADMIN' && existing.teacherId !== teacher.id) {
        throw new Error('You can only edit tests you created.');
      }
      if (existing.status === 'LOCKED') {
        throw new Error('Locked tests cannot be edited.');
      }
      existing.title = input.title;
      existing.subjectId = subject.id;
      existing.subjectCode = subject.code;
      existing.subjectName = subject.name;
      existing.sectionId = section.id;
      existing.sectionLabel = `${cls?.name || 'Class'} · ${section.name}`;
      existing.gradeName = cls?.name || '';
      existing.termName = input.termName;
      existing.topic = input.topic;
      existing.difficulty = input.difficulty;
      existing.testFormat = input.testFormat || existing.testFormat || 'STANDARD';
      existing.instructions = input.instructions;
      existing.durationMinutes = input.durationMinutes;
      existing.isAiAssisted = input.isAiAssisted;
      existing.questions = normalizedQuestions;
      existing.totalMarks = totalMarks;
      existing.updatedAt = now;
      schoolStore.persistDb();
      return existing;
    }

    const created: FullTestItem = {
      id: `tst_${crypto.randomBytes(4).toString('hex')}`,
      title: input.title,
      subjectId: subject.id,
      subjectCode: subject.code,
      subjectName: subject.name,
      sectionId: section.id,
      sectionLabel: `${cls?.name || 'Class'} · ${section.name}`,
      gradeName: cls?.name || '',
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      termName: input.termName,
      topic: input.topic,
      difficulty: input.difficulty,
      testFormat: input.testFormat || 'STANDARD',
      instructions: input.instructions,
      durationMinutes: input.durationMinutes,
      totalMarks,
      status: 'DRAFT',
      isAiAssisted: input.isAiAssisted,
      resultsReleased: false,
      questions: normalizedQuestions,
      createdAt: now,
      updatedAt: now,
    };
    db.tests.unshift(created);
    schoolStore.appendAuditLog(
      teacher.fullName,
      input.isAiAssisted ? 'AI_TEST_CREATED' : 'TEST_CREATED',
      'Test',
      created.title,
    );
    schoolStore.persistDb();
    return created;
  },

  updateTestStatus(authUserId: string, role: Role, testId: string, status: TestStatus): FullTestItem {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const test = db.tests.find((t) => t.id === testId);
    if (!test) throw new Error('Test not found.');
    if (role !== 'SUPER_ADMIN' && test.teacherId !== teacher.id) {
      throw new Error('Unauthorized to change status of this test.');
    }
    test.status = status;
    test.updatedAt = new Date().toISOString();
    schoolStore.appendAuditLog(teacher.fullName, `TEST_STATUS_${status}`, 'Test', test.title);
    schoolStore.persistDb();
    return test;
  },

  deleteTest(authUserId: string, role: Role, testId: string): void {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const idx = db.tests.findIndex((t) => t.id === testId);
    if (idx === -1) throw new Error('Test not found.');
    const test = db.tests[idx];
    if (role !== 'SUPER_ADMIN' && test.teacherId !== teacher.id) {
      throw new Error('Unauthorized to delete this test.');
    }
    db.tests.splice(idx, 1);
    db.testSubmissions = db.testSubmissions.filter((s) => s.testId !== testId);
    schoolStore.appendAuditLog(teacher.fullName, 'TEST_DELETED', 'Test', test.title);
    schoolStore.persistDb();
  },

  getTestGradingDetail(authUserId: string, role: Role, testId: string) {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const test = db.tests.find((t) => t.id === testId);
    if (!test) throw new Error('Test not found.');
    if (role !== 'SUPER_ADMIN' && test.teacherId !== teacher.id) {
      throw new Error('Unauthorized to grade this test.');
    }
    const sectionStudents = getStudentsForSection(test.sectionId).map((st) => ({
      id: st.id,
      fullName: st.fullName,
      rollNumber: st.studentProfile?.rollNumber || 'N/A',
    }));
    const submissions = db.testSubmissions.filter((s) => s.testId === test.id);
    return {
      test,
      sectionStudents,
      submissions,
      aiUsage: this.getAiUsage(authUserId, role),
    };
  },

  saveAiGradingSuggestion(
    testId: string,
    submissionId: string,
    questionId: string,
    suggestedScore: number,
    feedback: string,
  ): SubmissionAnswerItem {
    const db = schoolStore.getDb();
    const submission = db.testSubmissions.find(
      (s) => s.id === submissionId && s.testId === testId,
    );
    if (!submission) throw new Error('Submission not found.');
    let ans = submission.answers.find((a) => a.questionId === questionId);
    if (!ans) {
      ans = { questionId, studentAnswer: '', isAutoGraded: false };
      submission.answers.push(ans);
    }
    ans.aiSuggestedScore = suggestedScore;
    ans.aiFeedback = feedback;
    schoolStore.persistDb();
    return ans;
  },

  approveSubmissionScores(
    authUserId: string,
    role: Role,
    testId: string,
    submissionId: string,
    input: {
      answers: Array<{
        questionId: string;
        teacherApprovedScore: number;
        teacherFeedback?: string;
      }>;
      teacherComment?: string;
      markGraded: boolean;
    },
  ): TestSubmissionItem {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const test = db.tests.find((t) => t.id === testId);
    if (!test) throw new Error('Test not found.');
    if (role !== 'SUPER_ADMIN' && test.teacherId !== teacher.id) {
      throw new Error('Unauthorized to approve grades for this test.');
    }
    const submission = db.testSubmissions.find(
      (s) => s.id === submissionId && s.testId === testId,
    );
    if (!submission) throw new Error('Submission not found.');

    const now = new Date().toISOString();
    for (const item of input.answers) {
      const q = test.questions.find((x) => x.id === item.questionId);
      if (!q) continue;
      if (item.teacherApprovedScore > q.maxMarks) {
        throw new Error(
          `Approved score (${item.teacherApprovedScore}) exceeds max marks (${q.maxMarks}) on Q${q.orderIndex}.`,
        );
      }
      let ans = submission.answers.find((a) => a.questionId === q.id);
      if (!ans) {
        ans = { questionId: q.id, studentAnswer: '', isAutoGraded: false };
        submission.answers.push(ans);
      }
      ans.teacherApprovedScore = item.teacherApprovedScore;
      if (item.teacherFeedback !== undefined) {
        ans.teacherFeedback = item.teacherFeedback;
      }
      ans.approvedAt = now;
    }

    if (input.teacherComment !== undefined) {
      submission.teacherComment = input.teacherComment;
    }

    recalcSubmissionTotals(test, submission);
    if (input.markGraded && submission.status !== 'RELEASED') {
      submission.status = 'GRADED';
    }

    schoolStore.appendAuditLog(
      teacher.fullName,
      'SUBMISSION_GRADED',
      'TestSubmission',
      `${submission.studentName} · ${test.subjectCode} (${submission.totalScore}/${test.totalMarks})`,
    );
    schoolStore.persistDb();
    return submission;
  },

  recordOfflinePaperMarks(
    authUserId: string,
    role: Role,
    testId: string,
    input: {
      studentId: string;
      teacherComment?: string;
      scores: Array<{ questionId: string; score: number; feedback?: string }>;
    },
  ): TestSubmissionItem {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const test = db.tests.find((t) => t.id === testId);
    if (!test) throw new Error('Test not found.');
    if (role !== 'SUPER_ADMIN' && test.teacherId !== teacher.id) {
      throw new Error('Unauthorized to enter offline marks for this test.');
    }
    const student = db.users.find(
      (u) => u.id === input.studentId && u.role === 'STUDENT' && !u.deletedAt,
    );
    if (!student) throw new Error('Student not found.');

    const now = new Date().toISOString();
    let submission = db.testSubmissions.find(
      (s) => s.testId === test.id && s.studentId === student.id,
    );
    const answers: SubmissionAnswerItem[] = test.questions.map((q) => {
      const entry = input.scores.find((s) => s.questionId === q.id);
      const score = Math.min(q.maxMarks, Math.max(0, entry?.score ?? 0));
      return {
        questionId: q.id,
        studentAnswer: '(Offline Paper Submission)',
        isAutoGraded: false,
        teacherApprovedScore: score,
        teacherFeedback: entry?.feedback || 'Graded on offline paper script.',
        approvedAt: now,
      };
    });

    if (submission) {
      submission.mode = 'OFFLINE';
      submission.answers = answers;
      submission.status = test.resultsReleased ? 'RELEASED' : 'GRADED';
      submission.teacherComment = input.teacherComment;
      submission.submittedAt = submission.submittedAt || now;
    } else {
      submission = {
        id: `subm_${crypto.randomBytes(4).toString('hex')}`,
        testId: test.id,
        studentId: student.id,
        studentName: student.fullName,
        rollNumber: student.studentProfile?.rollNumber || 'N/A',
        mode: 'OFFLINE',
        status: test.resultsReleased ? 'RELEASED' : 'GRADED',
        startedAt: now,
        submittedAt: now,
        releasedAt: test.resultsReleased ? now : null,
        totalScore: 0,
        totalMarks: test.totalMarks,
        percentage: 0,
        teacherComment: input.teacherComment,
        answers,
      };
      db.testSubmissions.push(submission);
    }

    recalcSubmissionTotals(test, submission);
    schoolStore.appendAuditLog(
      teacher.fullName,
      'OFFLINE_MARKS_RECORDED',
      'TestSubmission',
      `${student.fullName} · ${test.title}`,
    );
    schoolStore.persistDb();
    return submission;
  },

  releaseTestResults(authUserId: string, role: Role, testId: string) {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const test = db.tests.find((t) => t.id === testId);
    if (!test) throw new Error('Test not found.');
    if (role !== 'SUPER_ADMIN' && test.teacherId !== teacher.id) {
      throw new Error('Unauthorized to release results for this test.');
    }

    const subs = db.testSubmissions.filter((s) => s.testId === test.id);
    const hasUnapproved = subs.some((s) =>
      s.answers.some((a) => a.teacherApprovedScore === null || a.teacherApprovedScore === undefined),
    );
    if (hasUnapproved) {
      throw new Error(
        'Please review and approve all subjective answers before releasing grades to students.',
      );
    }

    const now = new Date().toISOString();
    test.resultsReleased = true;
    test.status = 'LOCKED';
    test.updatedAt = now;
    for (const s of subs) {
      recalcSubmissionTotals(test, s);
      s.status = 'RELEASED';
      s.releasedAt = now;
    }

    schoolStore.appendAuditLog(teacher.fullName, 'TEST_RESULTS_RELEASED', 'Test', test.title);
    schoolStore.persistDb();
    return { test, releasedCount: subs.length };
  },

  // ============================================================================
  // TEACHER RESOURCES, HOMEWORK & CLASS NOTICES
  // ============================================================================
  getTeacherResources(authUserId: string, role: Role) {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const isSuper = role === 'SUPER_ADMIN';

    const assignments = isSuper
      ? db.teacherAssignments
      : db.teacherAssignments.filter((a) => a.teacherId === teacher.id);

    const resources = (isSuper
      ? db.studyResources
      : db.studyResources.filter((r) => r.teacherId === teacher.id)
    ).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

    const homeworks = (isSuper
      ? db.homeworkAssignments
      : db.homeworkAssignments.filter((h) => h.teacherId === teacher.id)
    )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((hw) => ({
        ...hw,
        submissions: db.homeworkSubmissions.filter((s) => s.assignmentId === hw.id),
      }));

    const announcements = db.announcements
      .filter((a) => a.category === 'Class Notice' || a.targetRole === 'STUDENT')
      .slice(0, 12);

    return { teacher: schoolStore.toPublicUser(teacher), assignments, resources, homeworks, announcements };
  },

  createStudyResource(
    authUserId: string,
    role: Role,
    input: {
      title: string;
      description: string;
      subjectCode: string;
      sectionId: string;
      resourceType: ResourceType;
      fileAssetId?: string;
      fileName?: string;
      externalUrl?: string;
    },
  ): StudyResourceItem {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const section = db.sections.find((s) => s.id === input.sectionId);
    const cls = db.classes.find((c) => c.id === section?.classGradeId);
    const subj = db.subjects.find((s) => s.code === input.subjectCode);
    const item: StudyResourceItem = {
      id: `res_${crypto.randomBytes(4).toString('hex')}`,
      title: input.title,
      description: input.description,
      subjectCode: input.subjectCode,
      subjectName: subj?.name || input.subjectCode,
      sectionId: input.sectionId,
      sectionLabel: `${cls?.name || 'Class'} · ${section?.name || ''}`,
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      resourceType: input.resourceType,
      fileAssetId: input.fileAssetId,
      fileName: input.fileName,
      externalUrl: input.externalUrl || undefined,
      publishedAt: new Date().toISOString(),
    };
    db.studyResources.unshift(item);
    schoolStore.persistDb();
    return item;
  },

  deleteStudyResource(authUserId: string, role: Role, resourceId: string): void {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const idx = db.studyResources.findIndex((r) => r.id === resourceId);
    if (idx === -1) throw new Error('Resource not found.');
    if (role !== 'SUPER_ADMIN' && db.studyResources[idx].teacherId !== teacher.id) {
      throw new Error('Unauthorized to delete this resource.');
    }
    db.studyResources.splice(idx, 1);
    schoolStore.persistDb();
  },

  createHomework(
    authUserId: string,
    role: Role,
    input: {
      title: string;
      description: string;
      subjectCode: string;
      sectionId: string;
      dueDate: string;
      maxMarks: number;
      attachmentFileId?: string;
      attachmentFileName?: string;
    },
  ): HomeworkAssignmentItem {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const section = db.sections.find((s) => s.id === input.sectionId);
    const cls = db.classes.find((c) => c.id === section?.classGradeId);
    const subj = db.subjects.find((s) => s.code === input.subjectCode);
    const hw: HomeworkAssignmentItem = {
      id: `hw_${crypto.randomBytes(4).toString('hex')}`,
      title: input.title,
      description: input.description,
      subjectCode: input.subjectCode,
      subjectName: subj?.name || input.subjectCode,
      sectionId: input.sectionId,
      sectionLabel: `${cls?.name || 'Class'} · ${section?.name || ''}`,
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      dueDate: input.dueDate,
      maxMarks: input.maxMarks,
      attachmentFileId: input.attachmentFileId,
      attachmentFileName: input.attachmentFileName,
      createdAt: new Date().toISOString(),
    };
    db.homeworkAssignments.unshift(hw);
    schoolStore.persistDb();
    return hw;
  },

  reviewHomeworkSubmission(
    authUserId: string,
    role: Role,
    submissionId: string,
    input: { score: number; teacherRemarks: string },
  ): HomeworkSubmissionItem {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const sub = db.homeworkSubmissions.find((s) => s.id === submissionId);
    if (!sub) throw new Error('Homework submission not found.');
    const hw = db.homeworkAssignments.find((h) => h.id === sub.assignmentId);
    if (!hw) throw new Error('Parent homework assignment not found.');
    if (role !== 'SUPER_ADMIN' && hw.teacherId !== teacher.id) {
      throw new Error('Unauthorized to grade this homework submission.');
    }
    if (input.score > hw.maxMarks) {
      throw new Error(`Score (${input.score}) exceeds assignment max marks (${hw.maxMarks}).`);
    }
    sub.score = input.score;
    sub.teacherRemarks = input.teacherRemarks;
    sub.status = 'REVIEWED';
    sub.reviewedAt = new Date().toISOString();
    schoolStore.persistDb();
    return sub;
  },

  postClassAnnouncement(
    authUserId: string,
    role: Role,
    input: { title: string; body: string; sectionLabel: string },
  ) {
    const db = schoolStore.getDb();
    const teacher = getEffectiveTeacher(authUserId, role);
    const announcement = {
      id: `ann_${crypto.randomBytes(4).toString('hex')}`,
      title: `[${input.sectionLabel}] ${input.title}`,
      body: `${input.body} — Posted by ${teacher.fullName}`,
      category: 'Class Notice',
      targetRole: 'STUDENT' as Role,
      isPinned: false,
      publishedAt: new Date().toISOString(),
    };
    db.announcements.unshift(announcement);
    schoolStore.persistDb();
    return announcement;
  },

  // ============================================================================
  // STUDENT WORKSPACE QUERIES & ACTIONS (STRICTLY SELF-SCOPED)
  // ============================================================================
  getStudentDashboard(authUserId: string, role: Role) {
    const db = schoolStore.getDb();
    const student = getEffectiveStudent(authUserId, role);
    const sectionId = getStudentSectionId(student);
    const att = computeAttendancePctForStudent(student.id);

    const todaySlots = sectionId
      ? db.timetableSlots
          .filter((s) => s.sectionId === sectionId)
          .sort((a, b) => a.periodNumber - b.periodNumber)
          .slice(0, 6)
      : [];

    const availableTests = db.tests.filter(
      (t) => t.sectionId === sectionId && t.status !== 'DRAFT',
    );
    const myTestSubs = db.testSubmissions.filter((s) => s.studentId === student.id);
    const pendingTests = availableTests.filter(
      (t) =>
        t.status === 'PUBLISHED' &&
        !myTestSubs.some((s) => s.testId === t.id && s.status !== 'IN_PROGRESS'),
    );

    const myHomeworks = db.homeworkAssignments.filter((h) => h.sectionId === sectionId);
    const myHwSubs = db.homeworkSubmissions.filter((s) => s.studentId === student.id);
    const pendingHomeworks = myHomeworks.filter(
      (h) => !myHwSubs.some((s) => s.assignmentId === h.id),
    );

    const ledgerData = this.getStudentLedger(authUserId, role);
    const announcements = db.announcements
      .filter((a) => !a.targetRole || a.targetRole === 'STUDENT')
      .slice(0, 5);

    return {
      student: schoolStore.toPublicUser(student),
      activeSession: db.sessions.find((s) => s.isActive) || db.sessions[0],
      kpis: {
        attendancePct: att.percentage,
        overallGpa: ledgerData.summary.overallGpa,
        overallPercentage: ledgerData.summary.overallPercentage,
        classRank: ledgerData.summary.overallRank,
        classSize: ledgerData.summary.classSize,
        pendingTestsCount: pendingTests.length,
        pendingHomeworksCount: pendingHomeworks.length,
      },
      todayClasses: todaySlots,
      upcomingTests: pendingTests.map((t) => ({
        id: t.id,
        title: t.title,
        subjectCode: t.subjectCode,
        durationMinutes: t.durationMinutes,
        totalMarks: t.totalMarks,
        questionCount: t.questions.length,
      })),
      pendingHomeworks: pendingHomeworks.slice(0, 4),
      announcements,
    };
  },

  getStudentClasses(authUserId: string, role: Role) {
    const db = schoolStore.getDb();
    const student = getEffectiveStudent(authUserId, role);
    const sectionId = getStudentSectionId(student);

    const timetable = sectionId
      ? db.timetableSlots.filter((s) => s.sectionId === sectionId)
      : [];
    const assignments = sectionId
      ? db.teacherAssignments.filter((a) => a.sectionId === sectionId)
      : [];
    const subjects = assignments.map((a) => {
      const subj = db.subjects.find((s) => s.id === a.subjectId);
      const teacher = db.users.find((u) => u.id === a.teacherId);
      return {
        subjectId: a.subjectId,
        code: subj?.code || a.subjectLabel.split(' · ')[0],
        name: subj?.name || a.subjectLabel,
        creditHours: subj?.creditHours || 4,
        teacherName: a.teacherName,
        teacherEmail: teacher?.email || '',
      };
    });
    const resources = sectionId
      ? db.studyResources
          .filter((r) => r.sectionId === sectionId)
          .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
      : [];

    return {
      student: schoolStore.toPublicUser(student),
      timetable,
      subjects,
      resources,
    };
  },

  getStudentTests(authUserId: string, role: Role) {
    const db = schoolStore.getDb();
    const student = getEffectiveStudent(authUserId, role);
    const sectionId = getStudentSectionId(student);

    const tests = db.tests
      .filter((t) => t.sectionId === sectionId && t.status !== 'DRAFT')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((t) => {
        const sub = db.testSubmissions.find(
          (s) => s.testId === t.id && s.studentId === student.id,
        );
        const showAnswers = Boolean(t.resultsReleased && sub?.status === 'RELEASED');
        return {
          id: t.id,
          title: t.title,
          subjectCode: t.subjectCode,
          subjectName: t.subjectName,
          teacherName: t.teacherName,
          topic: t.topic,
          difficulty: t.difficulty,
          testFormat: t.testFormat || 'STANDARD',
          instructions: t.instructions,
          durationMinutes: t.durationMinutes,
          totalMarks: t.totalMarks,
          status: t.status,
          resultsReleased: t.resultsReleased,
          questionCount: t.questions.length,
          // Never leak correctAnswer, expectedLabel, or gradingRubric before results are released!
          questions: t.questions.map((q) => ({
            id: q.id,
            orderIndex: q.orderIndex,
            questionType: q.questionType,
            prompt: q.prompt,
            options: q.options || [],
            maxMarks: q.maxMarks,
            imageUrl: q.imageUrl,
            imageCaption: q.imageCaption,
            subjectTag: q.subjectTag,
            hint: q.hint,
            explanation: showAnswers ? q.explanation : undefined,
            labelPoints: q.labelPoints?.map((pt) => ({
              id: pt.id,
              marker: pt.marker,
              x: pt.x,
              y: pt.y,
              expectedLabel: showAnswers ? pt.expectedLabel : '',
            })),
            correctAnswer: showAnswers ? q.correctAnswer : undefined,
          })),
          submission: sub
            ? {
                id: sub.id,
                status: sub.status,
                startedAt: sub.startedAt,
                submittedAt: sub.submittedAt,
                releasedAt: sub.releasedAt,
                totalScore: showAnswers ? sub.totalScore : null,
                totalMarks: sub.totalMarks,
                percentage: showAnswers ? sub.percentage : null,
                teacherComment: showAnswers ? sub.teacherComment : undefined,
                answers: sub.answers.map((a) => ({
                  questionId: a.questionId,
                  studentAnswer: a.studentAnswer,
                  teacherApprovedScore: showAnswers ? a.teacherApprovedScore : null,
                  teacherFeedback: showAnswers ? a.teacherFeedback : null,
                  aiFeedback: showAnswers ? a.aiFeedback : null,
                })),
              }
            : null,
        };
      });

    return { student: schoolStore.toPublicUser(student), tests };
  },

  startStudentTest(authUserId: string, role: Role, testId: string): TestSubmissionItem {
    const db = schoolStore.getDb();
    const student = getEffectiveStudent(authUserId, role);
    const sectionId = getStudentSectionId(student);
    const test = db.tests.find((t) => t.id === testId && t.sectionId === sectionId);
    if (!test) throw new Error('Assessment not available for your section.');
    if (test.status !== 'PUBLISHED') throw new Error('This assessment is not open for taking.');

    const existing = db.testSubmissions.find(
      (s) => s.testId === test.id && s.studentId === student.id,
    );
    if (existing) {
      if (existing.status !== 'IN_PROGRESS') {
        throw new Error('You have already submitted this assessment.');
      }
      return existing;
    }

    const sub: TestSubmissionItem = {
      id: `subm_${crypto.randomBytes(4).toString('hex')}`,
      testId: test.id,
      studentId: student.id,
      studentName: student.fullName,
      rollNumber: student.studentProfile?.rollNumber || 'N/A',
      mode: 'ONLINE',
      status: 'IN_PROGRESS',
      startedAt: new Date().toISOString(),
      submittedAt: null,
      releasedAt: null,
      totalScore: 0,
      totalMarks: test.totalMarks,
      percentage: 0,
      answers: test.questions.map((q) => ({
        questionId: q.id,
        studentAnswer: '',
        isAutoGraded: false,
        teacherApprovedScore: null,
      })),
    };
    db.testSubmissions.push(sub);
    schoolStore.persistDb();
    return sub;
  },

  saveStudentTestAnswers(
    authUserId: string,
    role: Role,
    testId: string,
    answers: Array<{ questionId: string; studentAnswer: string }>,
  ) {
    const db = schoolStore.getDb();
    const student = getEffectiveStudent(authUserId, role);
    const sub = db.testSubmissions.find(
      (s) => s.testId === testId && s.studentId === student.id,
    );
    if (!sub) throw new Error('Start the test before saving answers.');
    if (sub.status !== 'IN_PROGRESS') throw new Error('Test has already been submitted.');

    for (const item of answers) {
      const existing = sub.answers.find((a) => a.questionId === item.questionId);
      if (existing) {
        existing.studentAnswer = item.studentAnswer;
      } else {
        sub.answers.push({
          questionId: item.questionId,
          studentAnswer: item.studentAnswer,
          isAutoGraded: false,
          teacherApprovedScore: null,
        });
      }
    }
    schoolStore.persistDb();
    return { savedAt: new Date().toISOString() };
  },

  submitStudentTest(
    authUserId: string,
    role: Role,
    testId: string,
    answers?: Array<{ questionId: string; studentAnswer: string }>,
  ): TestSubmissionItem {
    const db = schoolStore.getDb();
    const student = getEffectiveStudent(authUserId, role);
    const test = db.tests.find((t) => t.id === testId);
    if (!test) throw new Error('Assessment not found.');

    let sub = db.testSubmissions.find(
      (s) => s.testId === testId && s.studentId === student.id,
    );
    if (!sub) {
      sub = this.startStudentTest(authUserId, role, testId);
    }
    if (sub.status !== 'IN_PROGRESS') {
      throw new Error('This assessment has already been submitted.');
    }

    if (answers && answers.length > 0) {
      for (const item of answers) {
        const existing = sub.answers.find((a) => a.questionId === item.questionId);
        if (existing) existing.studentAnswer = item.studentAnswer;
        else {
          sub.answers.push({
            questionId: item.questionId,
            studentAnswer: item.studentAnswer,
            isAutoGraded: false,
            teacherApprovedScore: null,
          });
        }
      }
    }

    const now = new Date().toISOString();
    // Instant auto-grading for MCQ & TRUE_FALSE questions
    let allAutoGraded = true;
    for (const q of test.questions) {
      let ans = sub.answers.find((a) => a.questionId === q.id);
      if (!ans) {
        ans = { questionId: q.id, studentAnswer: '', isAutoGraded: false, teacherApprovedScore: null };
        sub.answers.push(ans);
      }
      if (q.questionType === 'MCQ' || q.questionType === 'TRUE_FALSE') {
        const isCorrect =
          ans.studentAnswer.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
        ans.isAutoGraded = true;
        ans.teacherApprovedScore = isCorrect ? q.maxMarks : 0;
        ans.teacherFeedback = isCorrect
          ? `Auto-graded ${q.questionType} (Correct).`
          : `Auto-graded ${q.questionType} (Incorrect).`;
        ans.approvedAt = now;
      } else if (q.questionType === 'IMAGE_LABEL' && q.labelPoints && q.labelPoints.length > 0) {
        // Parse structured student answer like "A: Nucleus | B: Vacuole | C: Chloroplast"
        const parts = ans.studentAnswer.split('|').map((s) => s.trim());
        const map = new Map<string, string>();
        for (const p of parts) {
          const colonIdx = p.indexOf(':');
          if (colonIdx > 0) {
            map.set(p.slice(0, colonIdx).trim().toUpperCase(), p.slice(colonIdx + 1).trim().toLowerCase());
          }
        }
        let matched = 0;
        for (const pt of q.labelPoints) {
          const given = map.get(pt.marker.toUpperCase()) || '';
          const expected = pt.expectedLabel.trim().toLowerCase();
          if (given && (given === expected || given.includes(expected) || expected.includes(given))) {
            matched += 1;
          }
        }
        const computed = Number(((matched / q.labelPoints.length) * q.maxMarks).toFixed(1));
        ans.isAutoGraded = true;
        ans.aiSuggestedScore = computed;
        ans.teacherApprovedScore = computed;
        ans.teacherFeedback = `Matched ${matched}/${q.labelPoints.length} diagram pin labels.`;
        ans.approvedAt = now;
      } else {
        allAutoGraded = false;
      }
    }

    sub.submittedAt = now;
    sub.status = allAutoGraded ? 'RELEASED' : 'SUBMITTED';
    if (allAutoGraded) {
      sub.releasedAt = now;
      test.resultsReleased = true;
    }
    recalcSubmissionTotals(test, sub);
    schoolStore.persistDb();
    return sub;
  },

  getStudentAssignments(authUserId: string, role: Role) {
    const db = schoolStore.getDb();
    const student = getEffectiveStudent(authUserId, role);
    const sectionId = getStudentSectionId(student);

    const assignments = db.homeworkAssignments
      .filter((h) => h.sectionId === sectionId)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .map((hw) => {
        const sub = db.homeworkSubmissions.find(
          (s) => s.assignmentId === hw.id && s.studentId === student.id,
        );
        return {
          ...hw,
          submission: sub || null,
        };
      });

    return { student: schoolStore.toPublicUser(student), assignments };
  },

  submitStudentHomework(
    authUserId: string,
    role: Role,
    assignmentId: string,
    input: { notes: string; fileAssetId?: string; fileName?: string },
  ): HomeworkSubmissionItem {
    const db = schoolStore.getDb();
    const student = getEffectiveStudent(authUserId, role);
    const sectionId = getStudentSectionId(student);
    const hw = db.homeworkAssignments.find(
      (h) => h.id === assignmentId && h.sectionId === sectionId,
    );
    if (!hw) throw new Error('Homework assignment not found for your section.');

    const now = new Date().toISOString();
    const existing = db.homeworkSubmissions.find(
      (s) => s.assignmentId === hw.id && s.studentId === student.id,
    );
    if (existing) {
      existing.notes = input.notes;
      if (input.fileAssetId) {
        existing.fileAssetId = input.fileAssetId;
        existing.fileName = input.fileName;
      }
      existing.submittedAt = now;
      schoolStore.persistDb();
      return existing;
    }

    const created: HomeworkSubmissionItem = {
      id: `hwsub_${crypto.randomBytes(4).toString('hex')}`,
      assignmentId: hw.id,
      studentId: student.id,
      studentName: student.fullName,
      rollNumber: student.studentProfile?.rollNumber || 'N/A',
      notes: input.notes,
      fileAssetId: input.fileAssetId,
      fileName: input.fileName,
      status: 'SUBMITTED',
      score: null,
      submittedAt: now,
      reviewedAt: null,
    };
    db.homeworkSubmissions.unshift(created);
    schoolStore.persistDb();
    return created;
  },

  getStudentLedger(authUserId: string, role: Role) {
    const db = schoolStore.getDb();
    const student = getEffectiveStudent(authUserId, role);
    const profile = student.studentProfile;
    const att = computeAttendancePctForStudent(student.id);

    const matchingLedgers = profile
      ? db.gradebookLedgers.filter(
          (l) => l.gradeName === profile.gradeName && l.sectionName === profile.sectionName,
        )
      : [];

    const classmates = profile
      ? db.users.filter(
          (u) =>
            u.role === 'STUDENT' &&
            u.isActive &&
            !u.deletedAt &&
            u.studentProfile?.gradeName === profile.gradeName &&
            u.studentProfile?.sectionName === profile.sectionName,
        )
      : [student];

    const subjects = matchingLedgers.map((ldg) => {
      const cols = db.ledgerColumns
        .filter((c) => c.ledgerId === ldg.id)
        .sort((a, b) => a.orderIndex - b.orderIndex);
      const entries = db.ledgerEntries.filter((e) => e.ledgerId === ldg.id);
      const rows = computeLedgerSummaryRows({
        students: classmates.map((c) => ({
          id: c.id,
          fullName: c.fullName,
          rollNumber: c.studentProfile?.rollNumber || 'N/A',
        })),
        columns: cols,
        entries,
      });
      const mine = rows.find((r) => r.studentId === student.id);
      const classAvg =
        rows.length > 0
          ? Number(
              (rows.reduce((acc, r) => acc + r.weightedPercentage, 0) / rows.length).toFixed(1),
            )
          : 0;
      return {
        ledgerId: ldg.id,
        termName: ldg.termName,
        sessionCode: ldg.sessionCode,
        subjectCode: ldg.subjectCode,
        subjectName: ldg.subjectName,
        teacherName: ldg.teacherName,
        isLocked: ldg.isLocked,
        rawObtained: mine?.rawObtained ?? 0,
        rawMax: mine?.rawMax ?? 0,
        weightedPercentage: mine?.weightedPercentage ?? 0,
        classAverage: classAvg,
        letterGrade: mine?.letterGrade ?? 'N/A',
        gpa: mine?.gpa ?? 0,
        rank: mine?.rank ?? 1,
        assessments: cols.map((c) => ({
          title: c.title,
          category: c.category,
          score: mine?.scores[c.id] ?? null,
          maxMarks: c.maxMarks,
          weightage: c.weightage,
        })),
      };
    });

    // Compute overall class rank across all subjects for classmates
    const classmateAgg = classmates.map((c) => {
      let sum = 0;
      let count = 0;
      for (const ldg of matchingLedgers) {
        const cols = db.ledgerColumns.filter((col) => col.ledgerId === ldg.id);
        const entries = db.ledgerEntries.filter((e) => e.ledgerId === ldg.id);
        const row = computeLedgerSummaryRows({
          students: [
            { id: c.id, fullName: c.fullName, rollNumber: c.studentProfile?.rollNumber || 'N/A' },
          ],
          columns: cols,
          entries,
        })[0];
        if (row && row.rawMax > 0) {
          sum += row.weightedPercentage;
          count += 1;
        }
      }
      return { studentId: c.id, avg: count > 0 ? sum / count : 0 };
    });
    classmateAgg.sort((a, b) => b.avg - a.avg);
    const overallRank = Math.max(1, classmateAgg.findIndex((x) => x.studentId === student.id) + 1);

    const overallPercentage =
      subjects.length > 0
        ? Number(
            (subjects.reduce((acc, s) => acc + s.weightedPercentage, 0) / subjects.length).toFixed(1),
          )
        : 0;
    const { letterGrade: overallGrade, gpa: overallGpa } = percentageToGradeAndGpa(overallPercentage);

    const verificationCode = `CS-VER-${(profile?.rollNumber || student.id).replace(/[^A-Z0-9]/gi, '').slice(-6)}-${crypto
      .createHash('sha256')
      .update(`${student.id}:${overallPercentage}:2026-2027`)
      .digest('hex')
      .slice(0, 6)
      .toUpperCase()}`;

    const publishedResultCards = (db.publishedResultCards || [])
      .filter((c) => c.studentId === student.id || c.rollNumber === profile?.rollNumber)
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt));

    return {
      student: {
        id: student.id,
        fullName: student.fullName,
        email: student.email,
        ...student.studentProfile,
      },
      activeSession: db.sessions.find((s) => s.isActive) || db.sessions[0],
      attendance: att,
      subjects,
      publishedResultCards,
      summary: {
        overallPercentage,
        overallGrade,
        overallGpa,
        overallRank,
        classSize: classmates.length,
        verificationCode,
      },
    };
  },

  getStudentAttendance(authUserId: string, role: Role, monthPrefix?: string) {
    const db = schoolStore.getDb();
    const student = getEffectiveStudent(authUserId, role);
    const allRecs = db.attendanceRecords
      .filter((r) => r.studentId === student.id)
      .sort((a, b) => a.date.localeCompare(b.date));

    const defaultMonth =
      monthPrefix ||
      allRecs.at(-1)?.date.slice(0, 7) ||
      new Date().toISOString().slice(0, 7);

    const monthRecs = allRecs.filter((r) => r.date.startsWith(defaultMonth));
    const overall = computeAttendancePctForStudent(student.id);

    const monthSummary = {
      present: monthRecs.filter((r) => r.status === 'PRESENT').length,
      late: monthRecs.filter((r) => r.status === 'LATE').length,
      absent: monthRecs.filter((r) => r.status === 'ABSENT').length,
      excused: monthRecs.filter((r) => r.status === 'EXCUSED').length,
      total: monthRecs.length,
    };

    return {
      student: schoolStore.toPublicUser(student),
      month: defaultMonth,
      overall,
      monthSummary,
      records: monthRecs,
      allRecords: allRecs,
    };
  },

  getStudentFees(authUserId: string, role: Role) {
    const db = schoolStore.getDb();
    const student = getEffectiveStudent(authUserId, role);
    const invoices = db.feeInvoices
      .filter((inv) => inv.studentId === student.id)
      .sort((a, b) => b.billingMonth.localeCompare(a.billingMonth));
    const totalPaid = invoices.reduce((sum, inv) => sum + inv.amountPaid, 0);
    const totalBalance = invoices.reduce(
      (sum, inv) => sum + Math.max(0, inv.netPayable - inv.amountPaid),
      0,
    );
    const pendingVerificationInvoices = invoices.filter(
      (inv) =>
        inv.status === 'PENDING_VERIFICATION' ||
        inv.paymentProof?.verificationStatus === 'PENDING_APPROVAL',
    );
    const pendingVerificationAmount = pendingVerificationInvoices.reduce(
      (sum, inv) => sum + (inv.paymentProof?.submittedAmount || Math.max(0, inv.netPayable - inv.amountPaid)),
      0,
    );
    const unpaidCount = invoices.filter(
      (inv) => inv.status === 'PENDING' || inv.status === 'PARTIAL' || inv.status === 'OVERDUE',
    ).length;
    const overdueCount = invoices.filter((inv) => inv.status === 'OVERDUE').length;

    return {
      student: schoolStore.toPublicUser(student),
      invoices,
      paymentChannels: schoolStore.getPaymentChannels(),
      summary: {
        totalPaid,
        totalBalance,
        pendingVerificationAmount,
        pendingVerificationCount: pendingVerificationInvoices.length,
        unpaidCount,
        overdueCount,
        totalInvoices: invoices.length,
      },
    };
  },

  submitStudentFeePayment(
    authUserId: string,
    role: Role,
    invoiceId: string,
    input: {
      method: 'EASYPAISA' | 'JAZZCASH' | 'BANK_TRANSFER' | 'CASH_COUNTER';
      transactionId: string;
      senderAccount: string;
      senderName: string;
      submittedAmount: number;
      slipFileId?: string;
      slipFileName?: string;
      slipMimeType?: string;
      studentNote?: string;
    },
  ) {
    const student = getEffectiveStudent(authUserId, role);
    return schoolStore.submitStudentFeePayment(student, invoiceId, input);
  },

  getStudentIdCard(authUserId: string, role: Role) {
    const db = schoolStore.getDb();
    const student = getEffectiveStudent(authUserId, role);
    const activeSession = db.sessions.find((s) => s.isActive) || db.sessions[0];
    const profile = student.studentProfile;
    const verificationToken = `CORNERSTONE-ID|${profile?.rollNumber || student.id}|${profile?.admissionNo || 'ADM'}|${activeSession.code}`;
    return {
      studentId: student.id,
      fullName: student.fullName,
      email: student.email,
      rollNumber: profile?.rollNumber || 'CS-26-0000',
      admissionNo: profile?.admissionNo || 'ADM-2026-000',
      gradeName: profile?.gradeName || 'Cornerstone Scholar',
      sectionName: profile?.sectionName || 'A',
      guardianName: profile?.guardianName || 'Guardian on File',
      guardianPhone: profile?.guardianPhone || '+1 (555) 210-4000',
      familyGroupId: profile?.familyGroupId || null,
      sessionName: activeSession.name,
      validThru: activeSession.endDate,
      campusAddress: '420 Heritage Quadrangle · Cornerstone School',
      verificationToken,
    };
  },

  // ============================================================================
  // MASTER RESULTS EXCEL & BULK PDF DISPATCH (MULTI-CLASS & MULTI-SECTION)
  // ============================================================================
  getMasterResultsOverview() {
    const db = schoolStore.getDb();
    const activeSession = db.sessions.find((s) => s.isActive) || db.sessions[0];
    const activeStudents = db.users.filter(
      (u) => u.role === 'STUDENT' && u.isActive && !u.deletedAt && u.studentProfile,
    );

    const sectionsSummary = db.sections.map((sec) => {
      const cls = db.classes.find((c) => c.id === sec.classGradeId);
      const secStudents = activeStudents.filter(
        (u) => u.studentProfile?.gradeName === cls?.name && u.studentProfile?.sectionName === sec.name,
      );
      const publishedCount = (db.publishedResultCards || []).filter(
        (c) => c.gradeName === cls?.name && c.sectionName === sec.name,
      ).length;
      const pointsTotal = (db.meritPoints || [])
        .filter((p) => p.sectionId === sec.id)
        .reduce((acc, p) => acc + p.points, 0);

      return {
        sectionId: sec.id,
        classGradeId: sec.classGradeId,
        gradeName: cls?.name || 'Unassigned',
        level: cls?.level || 'HIGH',
        sectionName: sec.name,
        roomNumber: sec.roomNumber,
        capacity: sec.capacity,
        studentCount: secStudents.length,
        publishedCount,
        pointsTotal,
      };
    });

    const studentDirectory = activeStudents.map((u) => {
      const att = computeAttendancePctForStudent(u.id);
      const pts = (db.meritPoints || [])
        .filter((p) => p.studentId === u.id)
        .reduce((acc, p) => acc + p.points, 0);
      return {
        studentId: u.id,
        fullName: u.fullName,
        email: u.email,
        rollNumber: u.studentProfile!.rollNumber,
        gradeName: u.studentProfile!.gradeName,
        sectionName: u.studentProfile!.sectionName,
        attendancePct: att.percentage,
        conductPoints: Math.max(25, pts || 35),
      };
    });

    return {
      activeSession,
      classes: db.classes,
      sections: sectionsSummary,
      students: studentDirectory,
      publishedResultCards: [...(db.publishedResultCards || [])].sort((a, b) =>
        b.sentAt.localeCompare(a.sentAt),
      ),
    };
  },

  bulkDispatchResultCards(
    actorName: string,
    input: {
      termName: string;
      notifyPortal: boolean;
      rows: Array<{
        studentId: string;
        rollNumber: string;
        studentName: string;
        gradeName: string;
        sectionName: string;
        subjects: Array<{ subjectName: string; obtained: number; maxMarks: number }>;
        attendancePct: number;
        conductPoints: number;
        remarks: string;
      }>;
    },
  ): { batchId: string; dispatchedCount: number; cards: PublishedResultCard[] } {
    const db = schoolStore.getDb();
    const activeSession = db.sessions.find((s) => s.isActive) || db.sessions[0];
    const batchId = `batch_${crypto.randomBytes(4).toString('hex')}`;
    const sentAt = new Date().toISOString();

    // Compute totals & percentages first
    const preliminary = input.rows.map((r) => {
      const subjects = r.subjects.map((s) => {
        const pct = s.maxMarks > 0 ? Number(((s.obtained / s.maxMarks) * 100).toFixed(1)) : 0;
        const { letterGrade } = percentageToGradeAndGpa(pct);
        return {
          subjectName: s.subjectName,
          obtained: Number(s.obtained.toFixed(1)),
          maxMarks: Number(s.maxMarks.toFixed(1)),
          percentage: pct,
          grade: letterGrade,
        };
      });
      const totalObtained = Number(subjects.reduce((acc, s) => acc + s.obtained, 0).toFixed(1));
      const totalMax = Number(subjects.reduce((acc, s) => acc + s.maxMarks, 0).toFixed(1));
      const percentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(1)) : 0;
      const { letterGrade, gpa } = percentageToGradeAndGpa(percentage);
      return {
        ...r,
        subjects,
        totalObtained,
        totalMax,
        percentage,
        letterGrade,
        gpa,
      };
    });

    // Compute per-(gradeName, sectionName) rank
    const bySection = new Map<string, typeof preliminary>();
    for (const item of preliminary) {
      const key = `${item.gradeName}::${item.sectionName}`;
      const list = bySection.get(key) || [];
      list.push(item);
      bySection.set(key, list);
    }

    const cards: PublishedResultCard[] = [];
    for (const [, list] of bySection.entries()) {
      const sorted = [...list].sort((a, b) => b.percentage - a.percentage);
      sorted.forEach((item, idx) => {
        const rank =
          idx > 0 && item.percentage === sorted[idx - 1].percentage ? idx : idx + 1;
        const verHash = crypto
          .createHash('sha256')
          .update(`${item.rollNumber}:${input.termName}:${item.percentage}:${batchId}`)
          .digest('hex')
          .slice(0, 6)
          .toUpperCase();
        const card: PublishedResultCard = {
          id: `prc_${crypto.randomBytes(4).toString('hex')}`,
          batchId,
          termName: input.termName,
          sessionCode: activeSession.code,
          studentId: item.studentId,
          rollNumber: item.rollNumber,
          studentName: item.studentName,
          gradeName: item.gradeName,
          sectionName: item.sectionName,
          subjects: item.subjects,
          totalObtained: item.totalObtained,
          totalMax: item.totalMax,
          percentage: item.percentage,
          letterGrade: item.letterGrade,
          gpa: item.gpa,
          sectionRank: rank,
          sectionSize: sorted.length,
          attendancePct: item.attendancePct,
          conductPoints: item.conductPoints,
          remarks: item.remarks,
          verificationCode: `CS-PDF-${item.rollNumber.slice(-4)}-${verHash}`,
          sentBy: actorName,
          sentAt,
          deliveryStatus: 'SENT_TO_PORTAL_AND_EMAIL',
        };
        cards.push(card);
      });
    }

    if (!Array.isArray(db.publishedResultCards)) {
      db.publishedResultCards = [];
    }
    // Upsert per studentId + termName so re-dispatching updates cleanly
    for (const card of cards) {
      const existingIdx = db.publishedResultCards.findIndex(
        (c) => c.studentId === card.studentId && c.termName === card.termName,
      );
      if (existingIdx >= 0) {
        db.publishedResultCards[existingIdx] = card;
      } else {
        db.publishedResultCards.unshift(card);
      }
    }

    if (input.notifyPortal) {
      const sectionLabels = Array.from(
        new Set(cards.map((c) => `${c.gradeName} · ${c.sectionName}`)),
      );
      db.announcements.unshift({
        id: `ann_${crypto.randomBytes(4).toString('hex')}`,
        title: `Official PDF Results Released — ${input.termName}`,
        body: `Verified Report Card PDFs have been dispatched to ${cards.length} scholar(s) across ${sectionLabels.length} section(s). Open Progress & Report Card to download your signed PDF.`,
        category: 'Examinations',
        targetRole: 'STUDENT',
        isPinned: true,
        publishedAt: sentAt,
      });
    }

    schoolStore.appendAuditLog(
      actorName,
      'BULK_PDF_RESULTS_DISPATCHED',
      'PublishedResultBatch',
      `${input.termName} · ${cards.length} students`,
    );
    schoolStore.persistDb();
    return { batchId, dispatchedCount: cards.length, cards };
  },

  // ============================================================================
  // ADMIN SECTIONS & MERIT / HOUSE POINTS OVERVIEW (20 SECTIONS + 20 POINTS)
  // ============================================================================
  getMeritPointsOverview() {
    const db = schoolStore.getDb();
    const points = [...(db.meritPoints || [])].sort((a, b) =>
      b.awardedAt.localeCompare(a.awardedAt),
    );
    const houses: SchoolHouseName[] = [
      'Sovereign Blue',
      'Heritage Gold',
      'Laurel Green',
      'Crimson Oak',
    ];
    const houseLeaderboard = houses
      .map((houseName) => {
        const matching = points.filter((p) => p.houseName === houseName);
        return {
          houseName,
          totalPoints: matching.reduce((acc, p) => acc + p.points, 0),
          awardsCount: matching.length,
        };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints);

    const sectionOverview = db.sections.map((sec) => {
      const cls = db.classes.find((c) => c.id === sec.classGradeId);
      const enrolled = db.users.filter(
        (u) =>
          u.role === 'STUDENT' &&
          u.isActive &&
          !u.deletedAt &&
          u.studentProfile?.gradeName === cls?.name &&
          u.studentProfile?.sectionName === sec.name,
      ).length;
      const secPoints = points
        .filter((p) => p.sectionId === sec.id)
        .reduce((acc, p) => acc + p.points, 0);
      return {
        sectionId: sec.id,
        classGradeId: sec.classGradeId,
        gradeName: cls?.name || 'Class',
        level: cls?.level || 'HIGH',
        sectionName: sec.name,
        roomNumber: sec.roomNumber,
        capacity: sec.capacity,
        enrolledCount: enrolled,
        pointsTotal: secPoints,
      };
    });

    return {
      points,
      houseLeaderboard,
      sectionOverview,
      totalPointsAwarded: points.reduce((acc, p) => acc + p.points, 0),
    };
  },

  awardMeritPoint(
    actorName: string,
    input: {
      studentId?: string;
      studentName: string;
      rollNumber?: string;
      sectionId: string;
      houseName: SchoolHouseName;
      category: MeritCategory;
      points: number;
      reason: string;
    },
  ): MeritPointRecord {
    const db = schoolStore.getDb();
    const sec = db.sections.find((s) => s.id === input.sectionId);
    if (!sec) throw new Error('Selected section does not exist.');
    const cls = db.classes.find((c) => c.id === sec.classGradeId);

    const record: MeritPointRecord = {
      id: `mp_${crypto.randomBytes(4).toString('hex')}`,
      studentId: input.studentId || undefined,
      studentName: input.studentName,
      rollNumber: input.rollNumber || undefined,
      gradeName: cls?.name || 'Cornerstone Class',
      sectionId: sec.id,
      sectionName: sec.name,
      houseName: input.houseName,
      category: input.category,
      points: input.points,
      reason: input.reason,
      awardedBy: actorName,
      awardedAt: new Date().toISOString(),
    };
    if (!Array.isArray(db.meritPoints)) db.meritPoints = [];
    db.meritPoints.unshift(record);
    schoolStore.appendAuditLog(
      actorName,
      'MERIT_POINTS_AWARDED',
      'MeritPoint',
      `${record.studentName} (${record.points >= 0 ? '+' : ''}${record.points} pts · ${record.houseName})`,
    );
    schoolStore.persistDb();
    return record;
  },

  deleteMeritPoint(actorName: string, id: string): void {
    const db = schoolStore.getDb();
    const idx = (db.meritPoints || []).findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Merit point record not found.');
    const [removed] = db.meritPoints.splice(idx, 1);
    schoolStore.appendAuditLog(
      actorName,
      'MERIT_POINTS_DELETED',
      'MeritPoint',
      `${removed.studentName} (${removed.points} pts)`,
    );
    schoolStore.persistDb();
  },
};
