import multer from 'multer';
import { readSheet } from 'read-excel-file/node';
import writeXlsxFile from 'write-excel-file/node';
import express, { type NextFunction, type Response } from 'express';
import {
  autoEnrollSchema,
  cmsAchievementSchema,
  cmsAnnouncementSchema,
  cmsBlogSchema,
  cmsGalleryItemSchema,
  createAssignmentSchema,
  createClassSchema,
  createSectionSchema,
  createSessionSchema,
  createSubjectSchema,
  createTimetableSlotSchema,
  createUserSchema,
  csvStudentRowSchema,
  generateInvoicesSchema,
  markAttendanceSchema,
  promoteStudentsSchema,
  reviewFeePaymentSchema,
  updateAdmissionSchema,
  updateInquirySchema,
  updateInvoiceSchema,
  updateLeaveSchema,
  updatePermissionsSchema,
  updateUserSchema,
  upsertFeeStructureSchema,
} from '../shared/adminTypes.ts';
import {
  bulkDispatchResultsSchema,
  createMeritPointSchema,
  percentageToGradeAndGpa,
} from '../shared/phase3Types.ts';
import type { PermissionModule, Role } from '../shared/types.ts';
import { z } from 'zod';
import { phase3Store } from './phase3Store.ts';
import {
  extractSessionFromRequest,
  requireRoles,
  verifyCsrf,
  type AuthenticatedRequest,
} from './security.ts';
import { storageProvider } from './storage.ts';
import { schoolStore } from './store.ts';

export const adminRouter = express.Router();

// Enforce CSRF on every mutating Admin API request
adminRouter.use(verifyCsrf);

/**
 * Granular RBAC middleware:
 * - SUPER_ADMIN: full read/write/delete access across all modules.
 * - SUB_ADMIN: verified live against SubAdminPermission in the store.
 * - All other roles: 403 Forbidden.
 */
function requireAdminModule(module: PermissionModule, level: 'read' | 'write' | 'delete') {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const session = extractSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    if (session.role !== 'SUPER_ADMIN' && session.role !== 'SUB_ADMIN') {
      res.status(403).json({ error: 'Administrative privileges required.' });
      return;
    }
    const allowed = schoolStore.hasModulePermission(session.sub, module, level);
    if (!allowed) {
      res.status(403).json({
        error: `Insufficient ${level} permission for the ${module.replace('_', ' ')} module.`,
      });
      return;
    }
    req.auth = session;
    next();
  };
}

function handleStoreError(res: Response, err: unknown) {
  const status = (err as { statusCode?: number })?.statusCode || 400;
  const message = err instanceof Error ? err.message : 'Operation failed.';
  res.status(status).json({ error: message });
}

// ============================================================================
// 1. DASHBOARD OVERVIEW (/api/admin/overview)
// ============================================================================
adminRouter.get(
  '/overview',
  requireRoles(['SUPER_ADMIN', 'SUB_ADMIN']),
  (_req: AuthenticatedRequest, res) => {
    res.json(schoolStore.getAdminDashboardOverview());
  },
);

// ============================================================================
// 2. USERS, ROLES, PERMISSIONS & CSV IMPORT (/api/admin/users)
// ============================================================================
adminRouter.get('/users', requireAdminModule('USERS', 'read'), (req, res) => {
  const includeArchived = req.query.includeArchived === 'true';
  res.json({ users: schoolStore.listUsers(includeArchived) });
});

adminRouter.post('/users', requireAdminModule('USERS', 'write'), (req: AuthenticatedRequest, res) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid user payload.' });
    return;
  }
  if (parsed.data.role === 'SUPER_ADMIN' && req.auth!.role !== 'SUPER_ADMIN') {
    res.status(403).json({ error: 'Only a Super Admin can create Super Admin accounts.' });
    return;
  }
  try {
    const user = schoolStore.createUser(req.auth!.fullName, parsed.data);
    res.status(201).json({ user });
  } catch (err) {
    handleStoreError(res, err);
  }
});

adminRouter.patch('/users/:id', requireAdminModule('USERS', 'write'), (req: AuthenticatedRequest, res) => {
  const parsed = updateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' });
    return;
  }
  if (parsed.data.role === 'SUPER_ADMIN' && req.auth!.role !== 'SUPER_ADMIN') {
    res.status(403).json({ error: 'Only a Super Admin can assign the Super Admin role.' });
    return;
  }
  try {
    const user = schoolStore.updateUser(req.auth!.fullName, String(req.params.id), parsed.data);
    res.json({ user });
  } catch (err) {
    handleStoreError(res, err);
  }
});

adminRouter.delete('/users/:id', requireAdminModule('USERS', 'delete'), (req: AuthenticatedRequest, res) => {
  try {
    const user = schoolStore.softDeleteUser(req.auth!.fullName, String(req.params.id), req.auth!.sub);
    res.json({ user });
  } catch (err) {
    handleStoreError(res, err);
  }
});

adminRouter.patch(
  '/users/:id/permissions',
  requireRoles(['SUPER_ADMIN']),
  (req: AuthenticatedRequest, res) => {
    const parsed = updatePermissionsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid permissions matrix.' });
      return;
    }
    try {
      const user = schoolStore.updateSubAdminPermissions(
        req.auth!.fullName,
        String(req.params.id),
        parsed.data.permissions,
      );
      res.json({ user });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.post(
  '/users/import-preview',
  requireAdminModule('USERS', 'write'),
  (req: AuthenticatedRequest, res) => {
    const rawRows: unknown[] = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (rawRows.length === 0) {
      res.status(400).json({ error: 'No rows found to validate.' });
      return;
    }
    const existingEmails = new Set(
      schoolStore.listUsers(true).map((u) => u.email.toLowerCase()),
    );
    const seenEmails = new Set<string>();

    const preview = rawRows.slice(0, 200).map((row: unknown, idx: number) => {
      const parsed = csvStudentRowSchema.safeParse(row);
      const errors: string[] = [];
      if (!parsed.success) {
        errors.push(...parsed.error.issues.map((i) => `${i.path.join('.') || 'row'}: ${i.message}`));
      } else {
        const em = parsed.data.email.toLowerCase();
        if (existingEmails.has(em)) errors.push('Email already exists in system');
        if (seenEmails.has(em)) errors.push('Duplicate email within uploaded CSV');
        seenEmails.add(em);
      }
      return {
        rowNumber: idx + 1,
        valid: errors.length === 0,
        errors,
        data: parsed.success ? parsed.data : row,
      };
    });

    res.json({
      totalRows: preview.length,
      validCount: preview.filter((p) => p.valid).length,
      invalidCount: preview.filter((p) => !p.valid).length,
      preview,
    });
  },
);

adminRouter.post(
  '/users/import-commit',
  requireAdminModule('USERS', 'write'),
  (req: AuthenticatedRequest, res) => {
    const rawRows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    const validRows = [];
    for (const row of rawRows.slice(0, 200)) {
      const parsed = csvStudentRowSchema.safeParse(row);
      if (parsed.success) validRows.push(parsed.data);
    }
    if (validRows.length === 0) {
      res.status(400).json({ error: 'No valid rows available to import.' });
      return;
    }
    const result = schoolStore.bulkImportStudents(req.auth!.fullName, validRows);
    res.status(201).json(result);
  },
);

// ============================================================================
// 3. ACADEMICS, PROMOTION & GRADEBOOK LOCKS (/api/admin/academics)
// ============================================================================
adminRouter.get('/academics', requireAdminModule('ACADEMICS', 'read'), (_req, res) => {
  res.json(schoolStore.getAcademicsData());
});

adminRouter.post(
  '/academics/sessions',
  requireAdminModule('ACADEMICS', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = createSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid session data.' });
      return;
    }
    try {
      const session = schoolStore.createSession(req.auth!.fullName, parsed.data);
      res.status(201).json({ session });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.patch(
  '/academics/sessions/:id/activate',
  requireAdminModule('ACADEMICS', 'write'),
  (req: AuthenticatedRequest, res) => {
    try {
      const session = schoolStore.activateSession(req.auth!.fullName, String(req.params.id));
      res.json({ session });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.post(
  '/academics/classes',
  requireAdminModule('ACADEMICS', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = createClassSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid class data.' });
      return;
    }
    try {
      const classGrade = schoolStore.createClassGrade(req.auth!.fullName, parsed.data);
      res.status(201).json({ classGrade });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.post(
  '/academics/sections',
  requireAdminModule('ACADEMICS', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = createSectionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid section data.' });
      return;
    }
    try {
      const section = schoolStore.createSection(req.auth!.fullName, parsed.data);
      res.status(201).json({ section });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.post(
  '/academics/subjects',
  requireAdminModule('ACADEMICS', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = createSubjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid subject data.' });
      return;
    }
    try {
      const subject = schoolStore.createSubject(req.auth!.fullName, parsed.data);
      res.status(201).json({ subject });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.post(
  '/academics/assignments',
  requireAdminModule('ACADEMICS', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = createAssignmentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid assignment.' });
      return;
    }
    try {
      const assignment = schoolStore.createTeacherAssignment(req.auth!.fullName, parsed.data);
      res.status(201).json({ assignment });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.delete(
  '/academics/assignments/:id',
  requireAdminModule('ACADEMICS', 'write'),
  (req: AuthenticatedRequest, res) => {
    try {
      schoolStore.deleteTeacherAssignment(req.auth!.fullName, String(req.params.id));
      res.json({ ok: true });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.post(
  '/academics/promote',
  requireAdminModule('ACADEMICS', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = promoteStudentsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid promotion request.' });
      return;
    }
    try {
      const result = schoolStore.promoteStudents(req.auth!.fullName, parsed.data);
      res.json(result);
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.patch(
  '/academics/ledgers/:id/lock',
  requireAdminModule('ACADEMICS', 'write'),
  (req: AuthenticatedRequest, res) => {
    try {
      const ledger = schoolStore.toggleGradebookLock(req.auth!.fullName, String(req.params.id));
      res.json({ ledger });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

// ============================================================================
// 4. ADMISSIONS CRM & CONTACT INQUIRIES (/api/admin/admissions)
// ============================================================================
adminRouter.get('/admissions', requireAdminModule('ADMISSIONS', 'read'), (_req, res) => {
  res.json(schoolStore.getAdmissionsAndInquiries());
});

adminRouter.patch(
  '/admissions/:id',
  requireAdminModule('ADMISSIONS', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = updateAdmissionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid status update.' });
      return;
    }
    try {
      const admission = schoolStore.updateAdmissionStatus(
        req.auth!.fullName,
        String(req.params.id),
        parsed.data.status,
        parsed.data.statusNote,
      );
      res.json({ admission });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.post(
  '/admissions/:id/auto-enroll',
  requireAdminModule('ADMISSIONS', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = autoEnrollSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid enrollment data.' });
      return;
    }
    try {
      const result = schoolStore.autoEnrollAdmission(
        req.auth!.fullName,
        String(req.params.id),
        parsed.data,
      );
      res.status(201).json(result);
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.patch(
  '/inquiries/:id',
  requireAdminModule('ADMISSIONS', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = updateInquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid inquiry status.' });
      return;
    }
    try {
      const inquiry = schoolStore.updateInquiryStatus(
        req.auth!.fullName,
        String(req.params.id),
        parsed.data.status,
      );
      res.json({ inquiry });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

// ============================================================================
// 5. TIMETABLE & CONFLICT DETECTION (/api/admin/timetable)
// ============================================================================
adminRouter.get('/timetable', requireAdminModule('TIMETABLE', 'read'), (_req, res) => {
  res.json(schoolStore.getTimetableData());
});

adminRouter.post(
  '/timetable',
  requireAdminModule('TIMETABLE', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = createTimetableSlotSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid timetable slot.' });
      return;
    }
    try {
      const slot = schoolStore.createTimetableSlot(req.auth!.fullName, parsed.data);
      res.status(201).json({ slot });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.delete(
  '/timetable/:id',
  requireAdminModule('TIMETABLE', 'write'),
  (req: AuthenticatedRequest, res) => {
    try {
      schoolStore.deleteTimetableSlot(req.auth!.fullName, String(req.params.id));
      res.json({ ok: true });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

// ============================================================================
// 6. ATTENDANCE & LEAVE OVERSIGHT (/api/admin/attendance)
// ============================================================================
adminRouter.get('/attendance', requireAdminModule('ATTENDANCE', 'read'), (req, res) => {
  const date = typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
    ? req.query.date
    : undefined;
  res.json(schoolStore.getAttendanceOverview(date));
});

adminRouter.post(
  '/attendance/mark',
  requireAdminModule('ATTENDANCE', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = markAttendanceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid attendance entries.' });
      return;
    }
    try {
      const overview = schoolStore.markAttendance(
        req.auth!.fullName,
        parsed.data.date,
        parsed.data.entries,
      );
      res.json(overview);
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.patch(
  '/leaves/:id',
  requireAdminModule('ATTENDANCE', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = updateLeaveSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid leave decision.' });
      return;
    }
    try {
      const leave = schoolStore.reviewLeaveRequest(
        req.auth!.fullName,
        String(req.params.id),
        parsed.data.status,
        parsed.data.reviewNote,
      );
      res.json({ leave });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

// ============================================================================
// 7. FEES, SCHOLARSHIPS, INVOICES & EXCEL EXPORT (/api/admin/fees)
// ============================================================================
adminRouter.get('/fees', requireAdminModule('FEES', 'read'), (_req, res) => {
  res.json(schoolStore.getFeesData());
});

adminRouter.post(
  '/fees/structures',
  requireAdminModule('FEES', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = upsertFeeStructureSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid fee structure.' });
      return;
    }
    try {
      const structure = schoolStore.upsertFeeStructure(req.auth!.fullName, parsed.data);
      res.status(201).json({ structure });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.post(
  '/fees/generate',
  requireAdminModule('FEES', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = generateInvoicesSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid billing period.' });
      return;
    }
    try {
      const result = schoolStore.generateMonthlyInvoices(
        req.auth!.fullName,
        parsed.data.billingMonth,
        parsed.data.dueDate,
        parsed.data.scholarshipOverrides,
      );
      res.status(201).json(result);
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.patch(
  '/fees/invoices/:id',
  requireAdminModule('FEES', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = updateInvoiceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid invoice update.' });
      return;
    }
    try {
      const invoice = schoolStore.updateInvoice(req.auth!.fullName, String(req.params.id), parsed.data);
      res.json({ invoice });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.post(
  '/fees/invoices/:id/review-payment',
  requireAdminModule('FEES', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = reviewFeePaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid payment review payload.' });
      return;
    }
    try {
      const invoice = schoolStore.reviewStudentFeePayment(
        req.auth!.fullName,
        String(req.params.id),
        parsed.data,
      );
      res.json({ invoice });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.get(
  '/fees/export-xlsx',
  requireAdminModule('FEES', 'read'),
  async (_req: AuthenticatedRequest, res) => {
    try {
      const { invoices } = schoolStore.getFeesData();

      const headerStyle = { fontWeight: 'bold' as const, color: '#FFFFFF', backgroundColor: '#002157' };
      const defaulterHeaderStyle = { fontWeight: 'bold' as const, color: '#FFFFFF', backgroundColor: '#991B1B' };

      const ledgerHeader = [
        'Invoice No',
        'Receipt No',
        'Month',
        'Roll No',
        'Student Name',
        'Grade',
        'Family Group',
        'Tuition ($)',
        'Lab & Sports ($)',
        'Sibling Disc ($)',
        'Scholarship ($)',
        'Net Payable ($)',
        'Amount Paid ($)',
        'Balance ($)',
        'Status',
        'Due Date',
      ].map((value) => ({ value, ...headerStyle }));

      const ledgerData = [
        ledgerHeader,
        ...invoices.map((inv) => [
          { type: String, value: inv.invoiceNo },
          { type: String, value: inv.receiptNo || '—' },
          { type: String, value: inv.billingMonth },
          { type: String, value: inv.rollNumber },
          { type: String, value: inv.studentName },
          { type: String, value: inv.gradeName },
          { type: String, value: inv.familyGroupId || '—' },
          { type: Number, value: inv.tuitionAmount },
          { type: Number, value: inv.labAmount + inv.sportsLibraryAmount },
          { type: Number, value: inv.siblingDiscount },
          { type: Number, value: inv.scholarshipDiscount },
          { type: Number, value: inv.netPayable },
          { type: Number, value: inv.amountPaid },
          { type: Number, value: Math.max(0, inv.netPayable - inv.amountPaid) },
          { type: String, value: inv.status },
          { type: String, value: inv.dueDate },
        ]),
      ];

      const defaulterHeader = [
        'Invoice No',
        'Student Name',
        'Roll No',
        'Guardian',
        'Grade',
        'Status',
        'Due Date',
        'Outstanding ($)',
      ].map((value) => ({ value, ...defaulterHeaderStyle }));

      const defaulterData = [
        defaulterHeader,
        ...invoices
          .filter((inv) => inv.status !== 'PAID')
          .map((inv) => [
            { type: String, value: inv.invoiceNo },
            { type: String, value: inv.studentName },
            { type: String, value: inv.rollNumber },
            { type: String, value: inv.guardianName },
            { type: String, value: inv.gradeName },
            { type: String, value: inv.status },
            { type: String, value: inv.dueDate },
            { type: Number, value: Math.max(0, inv.netPayable - inv.amountPaid) },
          ]),
      ];

      const buffer = await writeXlsxFile([
        {
          sheet: 'Fee Collection Ledger',
          data: ledgerData,
          columns: [
            { width: 18 },
            { width: 18 },
            { width: 12 },
            { width: 14 },
            { width: 22 },
            { width: 14 },
            { width: 18 },
            { width: 14 },
            { width: 16 },
            { width: 16 },
            { width: 16 },
            { width: 16 },
            { width: 16 },
            { width: 14 },
            { width: 14 },
            { width: 14 },
          ],
        },
        {
          sheet: 'Defaulters & Outstanding',
          data: defaulterData,
          columns: [
            { width: 18 },
            { width: 22 },
            { width: 14 },
            { width: 22 },
            { width: 14 },
            { width: 14 },
            { width: 14 },
            { width: 16 },
          ],
        },
      ]).toBuffer();

      const fileName = `cornerstone-finance-report-${new Date().toISOString().slice(0, 10)}.xlsx`;
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.send(buffer);
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

// ============================================================================
// 8. PUBLIC WEBSITE CMS (/api/admin/cms)
// ============================================================================
adminRouter.get('/cms', requireAdminModule('CMS', 'read'), (_req, res) => {
  res.json(schoolStore.getCmsData());
});

adminRouter.post('/cms/blogs', requireAdminModule('CMS', 'write'), (req: AuthenticatedRequest, res) => {
  const parsed = cmsBlogSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid article.' });
    return;
  }
  const post = schoolStore.createBlogPost(req.auth!.fullName, parsed.data);
  res.status(201).json({ post });
});

adminRouter.patch('/cms/blogs/:id', requireAdminModule('CMS', 'write'), (req: AuthenticatedRequest, res) => {
  const parsed = cmsBlogSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid article update.' });
    return;
  }
  try {
    const post = schoolStore.updateBlogPost(req.auth!.fullName, String(req.params.id), parsed.data);
    res.json({ post });
  } catch (err) {
    handleStoreError(res, err);
  }
});

adminRouter.delete('/cms/blogs/:id', requireAdminModule('CMS', 'delete'), (req: AuthenticatedRequest, res) => {
  try {
    schoolStore.deleteBlogPost(req.auth!.fullName, String(req.params.id));
    res.json({ ok: true });
  } catch (err) {
    handleStoreError(res, err);
  }
});

const galleryImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    const ok = /^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.mimetype);
    if (!ok) {
      cb(new Error('Only PNG, JPG, WEBP, or GIF images are allowed.'));
      return;
    }
    cb(null, true);
  },
});

const createEventAlbumSchema = z.object({
  title: z.string().trim().min(3, 'Event section title is required.').max(140),
  category: z.string().trim().min(2, 'Category is required.').max(60),
  description: z.string().trim().min(5, 'Brief event description is required.').max(400),
  eventDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Event date must be YYYY-MM-DD.')
    .default(() => new Date().toISOString().slice(0, 10)),
});

adminRouter.post(
  '/cms/gallery/albums',
  requireAdminModule('CMS', 'write'),
  (req: AuthenticatedRequest, res) => {
    const parsed = createEventAlbumSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid event section.' });
      return;
    }
    try {
      const album = schoolStore.createGalleryAlbum(req.auth!.fullName, parsed.data);
      res.status(201).json({ album });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.delete(
  '/cms/gallery/albums/:id',
  requireAdminModule('CMS', 'delete'),
  (req: AuthenticatedRequest, res) => {
    try {
      schoolStore.deleteGalleryAlbum(req.auth!.fullName, String(req.params.id));
      res.json({ ok: true });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.post(
  '/cms/gallery/upload',
  requireAdminModule('CMS', 'write'),
  (req, res, next) => {
    galleryImageUpload.array('images', 10)(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Image upload failed.' });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res) => {
    const files = (req.files as Express.Multer.File[] | undefined) || [];
    if (files.length === 0) {
      res.status(400).json({ error: 'Select at least one image file (PNG, JPG, WEBP) to upload.' });
      return;
    }
    const albumId = typeof req.body.albumId === 'string' ? req.body.albumId.trim() : '';
    const baseTitle = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const baseCaption = typeof req.body.caption === 'string' ? req.body.caption.trim() : '';

    const albums = schoolStore.getGalleryAlbums();
    const targetAlbum = albums.find((a) => a.id === albumId);
    if (!targetAlbum) {
      res.status(404).json({ error: 'Selected event section was not found.' });
      return;
    }

    try {
      const uploadedItems = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const saved = await storageProvider.saveBuffer({
          buffer: f.buffer,
          originalName: f.originalname,
          mimeType: f.mimetype,
          folder: 'gallery',
        });
        const asset = schoolStore.saveFileAsset({
          originalName: saved.originalName,
          storageKey: saved.storageKey,
          mimeType: saved.mimeType,
          sizeBytes: saved.sizeBytes,
          category: 'GALLERY',
          isPublic: true,
          uploadedById: req.auth!.sub,
        });
        const cleanFileTitle = f.originalname
          .replace(/\.[^.]+$/, '')
          .replace(/[-_]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        const itemTitle =
          baseTitle
            ? files.length > 1
              ? `${baseTitle} (${i + 1})`
              : baseTitle
            : cleanFileTitle || `${targetAlbum.title} Photo ${i + 1}`;
        const itemCaption =
          baseCaption || `Captured during ${targetAlbum.title} at Cornerstone School.`;

        const imageUrl = `/api/files/${asset.id}`;
        const item = schoolStore.addGalleryItem(req.auth!.fullName, {
          albumId: targetAlbum.id,
          title: itemTitle,
          caption: itemCaption,
          imageUrl,
        });
        if (targetAlbum.items.length === 1) {
          targetAlbum.coverImage = imageUrl;
          schoolStore.persistDb();
        }
        uploadedItems.push(item);
      }

      res.status(201).json({
        uploadedCount: uploadedItems.length,
        items: uploadedItems,
      });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.post('/cms/gallery', requireAdminModule('CMS', 'write'), (req: AuthenticatedRequest, res) => {
  const parsed = cmsGalleryItemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid gallery item.' });
    return;
  }
  try {
    const item = schoolStore.addGalleryItem(req.auth!.fullName, parsed.data);
    res.status(201).json({ item });
  } catch (err) {
    handleStoreError(res, err);
  }
});

adminRouter.delete('/cms/gallery/:id', requireAdminModule('CMS', 'delete'), (req: AuthenticatedRequest, res) => {
  try {
    schoolStore.deleteGalleryItem(req.auth!.fullName, String(req.params.id));
    res.json({ ok: true });
  } catch (err) {
    handleStoreError(res, err);
  }
});

adminRouter.post('/cms/achievements', requireAdminModule('CMS', 'write'), (req: AuthenticatedRequest, res) => {
  const parsed = cmsAchievementSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid achievement.' });
    return;
  }
  const achievement = schoolStore.createAchievement(req.auth!.fullName, {
    ...parsed.data,
    isHighlighted: Boolean(parsed.data.isHighlighted),
  });
  res.status(201).json({ achievement });
});

adminRouter.delete('/cms/achievements/:id', requireAdminModule('CMS', 'delete'), (req: AuthenticatedRequest, res) => {
  try {
    schoolStore.deleteAchievement(req.auth!.fullName, String(req.params.id));
    res.json({ ok: true });
  } catch (err) {
    handleStoreError(res, err);
  }
});

adminRouter.post('/cms/announcements', requireAdminModule('CMS', 'write'), (req: AuthenticatedRequest, res) => {
  const parsed = cmsAnnouncementSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid announcement.' });
    return;
  }
  const targetRole: Role | null =
    !parsed.data.targetRole || parsed.data.targetRole === 'ALL' ? null : parsed.data.targetRole;
  const announcement = schoolStore.createAnnouncement(req.auth!.fullName, {
    title: parsed.data.title,
    body: parsed.data.body,
    category: parsed.data.category,
    targetRole,
    isPinned: parsed.data.isPinned,
  });
  res.status(201).json({ announcement });
});

adminRouter.delete('/cms/announcements/:id', requireAdminModule('CMS', 'delete'), (req: AuthenticatedRequest, res) => {
  try {
    schoolStore.deleteAnnouncement(req.auth!.fullName, String(req.params.id));
    res.json({ ok: true });
  } catch (err) {
    handleStoreError(res, err);
  }
});

// ============================================================================
// 9. AUDIT LOGS (SUPER ADMIN ONLY) (/api/admin/audit-logs)
// ============================================================================
adminRouter.get('/audit-logs', requireRoles(['SUPER_ADMIN']), (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const entityType = typeof req.query.entityType === 'string' ? req.query.entityType : 'ALL';
  res.json(schoolStore.getAuditLogs({ q, entityType }));
});

// ============================================================================
// 10. MASTER RESULTS EXCEL -> BULK PDF DISTRIBUTION (/api/admin/results/*)
// ============================================================================
const masterSheetUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 },
});

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);
  for (const line of lines) {
    const cols: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cols.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cols.push(cur.trim());
    rows.push(cols);
  }
  return rows;
}

adminRouter.get(
  '/results/overview',
  requireRoles(['SUPER_ADMIN', 'SUB_ADMIN', 'TEACHER']),
  (_req: AuthenticatedRequest, res) => {
    res.json(phase3Store.getMasterResultsOverview());
  },
);

adminRouter.get(
  '/results/template-xlsx',
  requireRoles(['SUPER_ADMIN', 'SUB_ADMIN', 'TEACHER']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const gradeFilter = typeof req.query.gradeName === 'string' ? req.query.gradeName : '';
      const sectionFilter = typeof req.query.sectionName === 'string' ? req.query.sectionName : '';
      const overview = phase3Store.getMasterResultsOverview();
      const filteredStudents = overview.students.filter((st) => {
        if (gradeFilter && gradeFilter !== 'ALL' && st.gradeName !== gradeFilter) return false;
        if (sectionFilter && sectionFilter !== 'ALL' && st.sectionName !== sectionFilter) return false;
        return true;
      });

      const headerStyle = { fontWeight: 'bold' as const, color: '#FFFFFF', backgroundColor: '#002157' };
      const headers = [
        'Roll Number',
        'Student Name',
        'Class',
        'Section',
        'Mathematics (100)',
        'Science (100)',
        'English (100)',
        'Social Studies (100)',
        'Computer Science (100)',
        'Attendance %',
        'Conduct Points',
        'Remarks',
      ].map((value) => ({ value, ...headerStyle }));

      const dataRows = filteredStudents.map((st, idx) => {
        const base = 76 + ((idx * 7) % 20);
        return [
          { type: String, value: st.rollNumber },
          { type: String, value: st.fullName },
          { type: String, value: st.gradeName },
          { type: String, value: st.sectionName },
          { type: Number, value: Math.min(99, base + 2) },
          { type: Number, value: Math.min(98, base + 4) },
          { type: Number, value: Math.min(97, base - 1) },
          { type: Number, value: Math.min(96, base + 1) },
          { type: Number, value: Math.min(99, base + 3) },
          { type: Number, value: st.attendancePct },
          { type: Number, value: st.conductPoints },
          {
            type: String,
            value:
              base >= 88
                ? 'Outstanding scholarship and steady leadership across subjects.'
                : 'Solid term progress; keep strengthening analytical writing.',
          },
        ];
      });

      const buffer = await writeXlsxFile([
        {
          sheet: 'Master Results Sheet',
          data: [headers, ...dataRows],
          columns: [
            { width: 15 },
            { width: 22 },
            { width: 24 },
            { width: 16 },
            { width: 18 },
            { width: 15 },
            { width: 15 },
            { width: 20 },
            { width: 22 },
            { width: 14 },
            { width: 15 },
            { width: 38 },
          ],
        },
      ]).toBuffer();

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="cornerstone-master-results-template.xlsx"',
      );
      res.send(buffer);
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.post(
  '/results/parse-master-excel',
  requireRoles(['SUPER_ADMIN', 'SUB_ADMIN', 'TEACHER']),
  (req, res, next) => {
    masterSheetUpload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Invalid Excel/CSV file.' });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'Upload a .xlsx or .csv Master Results Sheet.' });
      return;
    }
    try {
      const nameLower = req.file.originalname.toLowerCase();
      let grid: string[][] = [];
      if (nameLower.endsWith('.csv')) {
        grid = parseCsvRows(req.file.buffer.toString('utf-8'));
      } else {
        const rows = await readSheet(req.file.buffer);
        grid = rows.map((row) => row.map((cell) => (cell === null || cell === undefined ? '' : String(cell).trim())));
      }
      if (grid.length < 2) {
        res.status(400).json({ error: 'Spreadsheet must contain a header row and at least one student row.' });
        return;
      }

      const headers = grid[0].map((h) => h.trim());
      const rollIdx = headers.findIndex((h) => /roll/i.test(h));
      const nameIdx = headers.findIndex((h) => /student|name/i.test(h));
      const classIdx = headers.findIndex((h) => /class|grade/i.test(h));
      const secIdx = headers.findIndex((h) => /section/i.test(h));
      const attIdx = headers.findIndex((h) => /attendance/i.test(h));
      const ptsIdx = headers.findIndex((h) => /point|conduct|merit/i.test(h));
      const remIdx = headers.findIndex((h) => /remark|comment/i.test(h));

      if (rollIdx === -1) {
        res.status(400).json({ error: 'Missing "Roll Number" column in Master Excel Sheet.' });
        return;
      }

      const reserved = new Set([rollIdx, nameIdx, classIdx, secIdx, attIdx, ptsIdx, remIdx]);
      const subjectCols = headers
        .map((h, idx) => {
          if (reserved.has(idx) || !h) return null;
          const maxMatch = h.match(/\((\d+)\)/);
          const maxMarks = maxMatch ? Number(maxMatch[1]) : 100;
          const cleanName = h.replace(/\(\d+\)/g, '').trim();
          return { idx, subjectName: cleanName || h, maxMarks };
        })
        .filter((x): x is { idx: number; subjectName: string; maxMarks: number } => Boolean(x));

      if (subjectCols.length === 0) {
        res.status(400).json({ error: 'No subject score columns detected in the uploaded Master Excel Sheet.' });
        return;
      }

      const overview = phase3Store.getMasterResultsOverview();
      const studentByRoll = new Map(
        overview.students.map((s) => [s.rollNumber.toUpperCase(), s]),
      );

      const parsedRows = grid.slice(1).map((cols, i) => {
        const rollNumber = (cols[rollIdx] || '').trim();
        const matched = studentByRoll.get(rollNumber.toUpperCase());
        const issues: string[] = [];

        if (!rollNumber) issues.push('Missing Roll Number');
        if (!matched) issues.push(`Roll Number "${rollNumber}" not found in active directory`);

        const subjects: Array<{ subjectName: string; obtained: number; maxMarks: number }> = [];
        for (const sc of subjectCols) {
          const raw = (cols[sc.idx] || '').trim();
          const num = raw === '' ? 0 : Number(raw);
          if (Number.isNaN(num) || num < 0 || num > sc.maxMarks) {
            issues.push(`${sc.subjectName}: "${raw}" invalid (0–${sc.maxMarks})`);
          } else {
            subjects.push({ subjectName: sc.subjectName, obtained: num, maxMarks: sc.maxMarks });
          }
        }

        const totalObtained = subjects.reduce((s, x) => s + x.obtained, 0);
        const totalMax = subjects.reduce((s, x) => s + x.maxMarks, 0);
        const percentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(1)) : 0;
        const { letterGrade, gpa } = percentageToGradeAndGpa(percentage);

        const attVal = attIdx >= 0 && cols[attIdx] ? Number(cols[attIdx]) : matched?.attendancePct ?? 94;
        const ptsVal = ptsIdx >= 0 && cols[ptsIdx] ? Number(cols[ptsIdx]) : matched?.conductPoints ?? 35;

        return {
          rowNumber: i + 2,
          valid: issues.length === 0 && Boolean(matched),
          issues,
          studentId: matched?.studentId || '',
          rollNumber,
          studentName: matched?.fullName || (nameIdx >= 0 ? cols[nameIdx] : 'Unknown'),
          gradeName: matched?.gradeName || (classIdx >= 0 ? cols[classIdx] : 'Unassigned'),
          sectionName: matched?.sectionName || (secIdx >= 0 ? cols[secIdx] : 'Unassigned'),
          subjects,
          totalObtained,
          totalMax,
          percentage,
          letterGrade,
          gpa,
          attendancePct: Number.isNaN(attVal) ? 94 : Math.max(0, Math.min(100, attVal)),
          conductPoints: Number.isNaN(ptsVal) ? 35 : Math.max(0, Math.min(500, ptsVal)),
          remarks:
            (remIdx >= 0 && cols[remIdx]) ||
            (percentage >= 85
              ? 'Distinction performance across term assessments.'
              : 'Satisfactory progress across subjects.'),
        };
      });

      res.json({
        fileName: req.file.originalname,
        subjectColumns: subjectCols.map((s) => `${s.subjectName} (${s.maxMarks})`),
        totalRows: parsedRows.length,
        validCount: parsedRows.filter((r) => r.valid).length,
        invalidCount: parsedRows.filter((r) => !r.valid).length,
        rows: parsedRows,
      });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.post(
  '/results/bulk-dispatch',
  requireRoles(['SUPER_ADMIN', 'SUB_ADMIN', 'TEACHER']),
  (req: AuthenticatedRequest, res) => {
    const parsed = bulkDispatchResultsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid bulk dispatch payload.' });
      return;
    }
    try {
      const result = phase3Store.bulkDispatchResultCards(req.auth!.fullName, parsed.data);
      res.status(201).json(result);
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

// ============================================================================
// 11. SECTIONS & MERIT / HOUSE POINTS OVERVIEW (/api/admin/points)
// ============================================================================
adminRouter.get(
  '/points',
  requireRoles(['SUPER_ADMIN', 'SUB_ADMIN']),
  (_req: AuthenticatedRequest, res) => {
    res.json(phase3Store.getMeritPointsOverview());
  },
);

adminRouter.post(
  '/points',
  requireRoles(['SUPER_ADMIN', 'SUB_ADMIN']),
  (req: AuthenticatedRequest, res) => {
    const parsed = createMeritPointSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid merit point entry.' });
      return;
    }
    try {
      const record = phase3Store.awardMeritPoint(req.auth!.fullName, parsed.data);
      res.status(201).json({ record });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

adminRouter.delete(
  '/points/:id',
  requireRoles(['SUPER_ADMIN', 'SUB_ADMIN']),
  (req: AuthenticatedRequest, res) => {
    try {
      phase3Store.deleteMeritPoint(req.auth!.fullName, String(req.params.id));
      res.json({ ok: true });
    } catch (err) {
      handleStoreError(res, err);
    }
  },
);

