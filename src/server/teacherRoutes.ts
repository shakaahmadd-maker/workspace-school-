import express from 'express';
import multer from 'multer';
import { readSheet } from 'read-excel-file/node';
import writeXlsxFile from 'write-excel-file/node';
import { markAttendanceSchema } from '../shared/adminTypes.ts';
import {
  approveSubmissionScoresSchema,
  createHomeworkSchema,
  createLedgerColumnSchema,
  createOrUpdateTestSchema,
  createStudyResourceSchema,
  offlineScoreEntrySchema,
  reviewHomeworkSubmissionSchema,
  teacherAnnouncementSchema,
  updateLedgerColumnSchema,
  updateTestStatusSchema,
  upsertLedgerEntriesSchema,
} from '../shared/phase3Types.ts';
import { phase3Store } from './phase3Store.ts';
import { requireRoles, verifyCsrf, type AuthenticatedRequest } from './security.ts';
import { ALLOWED_UPLOAD_MIMES, MAX_UPLOAD_BYTES, storageProvider } from './storage.ts';
import { schoolStore } from './store.ts';

export const teacherRouter = express.Router();

teacherRouter.use(verifyCsrf);
teacherRouter.use(requireRoles(['TEACHER', 'SUPER_ADMIN']));

const resourceUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_UPLOAD_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, JPG, PNG, and WEBP documents are accepted.'));
    }
  },
});

const sheetUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
});

function handleError(res: express.Response, err: unknown) {
  const msg = err instanceof Error ? err.message : 'Request failed.';
  if (msg.includes('locked') || msg.includes('Unauthorized') || msg.includes('not assigned')) {
    res.status(403).json({ error: msg });
    return;
  }
  if (msg.includes('not found')) {
    res.status(404).json({ error: msg });
    return;
  }
  res.status(400).json({ error: msg });
}

function parseCsvLines(text: string): string[][] {
  const rows: string[][] = [];
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);
  for (const line of lines) {
    const cols: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cols.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cols.push(current.trim());
    rows.push(cols);
  }
  return rows;
}

function excelColLetter(zeroIdx: number): string {
  let n = zeroIdx;
  let letter = '';
  while (n >= 0) {
    letter = String.fromCharCode((n % 26) + 65) + letter;
    n = Math.floor(n / 26) - 1;
  }
  return letter;
}

// ============================================================================
// 1. TEACHER DASHBOARD & CLASSES
// ============================================================================
teacherRouter.get('/dashboard', (req: AuthenticatedRequest, res) => {
  try {
    res.json(phase3Store.getTeacherDashboard(req.auth!.sub, req.auth!.role));
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.get('/classes', (req: AuthenticatedRequest, res) => {
  try {
    res.json(phase3Store.getTeacherClasses(req.auth!.sub, req.auth!.role));
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.get('/students/:studentId', (req: AuthenticatedRequest, res) => {
  try {
    res.json(phase3Store.getStudentPerformanceProfile(String(req.params.studentId)));
  } catch (err) {
    handleError(res, err);
  }
});

// ============================================================================
// 2. TEACHER DAILY ATTENDANCE & MONTHLY EXCEL EXPORT
// ============================================================================
teacherRouter.get('/attendance', (req: AuthenticatedRequest, res) => {
  try {
    const date =
      typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : new Date().toISOString().slice(0, 10);
    const sectionId = typeof req.query.sectionId === 'string' ? req.query.sectionId : undefined;
    res.json(phase3Store.getTeacherAttendance(req.auth!.sub, req.auth!.role, date, sectionId));
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.post('/attendance', (req: AuthenticatedRequest, res) => {
  const parsed = markAttendanceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid attendance sheet.' });
    return;
  }
  try {
    const result = schoolStore.markAttendance(
      req.auth!.fullName,
      parsed.data.date,
      parsed.data.entries,
    );
    res.json(result);
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.get('/attendance/export-xlsx', async (req: AuthenticatedRequest, res) => {
  try {
    const month =
      typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
        ? req.query.month
        : new Date().toISOString().slice(0, 7);
    const sectionId = typeof req.query.sectionId === 'string' ? req.query.sectionId : undefined;

    const exportData = phase3Store.getMonthlyAttendanceExport(
      req.auth!.sub,
      req.auth!.role,
      month,
      sectionId,
    );

    const headerStyle = { fontWeight: 'bold' as const, color: '#FFFFFF', backgroundColor: '#002157' };
    const headerRow = [
      'Roll No',
      'Student Name',
      ...exportData.dates.map((d) => d.slice(5)),
      'Present',
      'Late',
      'Absent',
      'Excused',
      'Attendance %',
    ].map((value) => ({ value, ...headerStyle }));

    const dataRows = exportData.rows.map((r) => [
      { type: String, value: r.rollNumber },
      { type: String, value: r.studentName },
      ...exportData.dates.map((d) => ({ type: String, value: r.byDate[d] || '—' })),
      { type: Number, value: r.present },
      { type: Number, value: r.late },
      { type: Number, value: r.absent },
      { type: Number, value: r.excused },
      { type: Number, value: r.pct },
    ]);

    const buffer = await writeXlsxFile([
      {
        sheet: `Attendance ${month}`,
        data: [headerRow, ...dataRows],
        columns: [
          { width: 14 },
          { width: 24 },
          ...exportData.dates.map(() => ({ width: 8 })),
          { width: 10 },
          { width: 8 },
          { width: 10 },
          { width: 10 },
          { width: 14 },
        ],
      },
    ]).toBuffer();

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="cornerstone-attendance-${month}.xlsx"`,
    );
    res.send(buffer);
  } catch (err) {
    handleError(res, err);
  }
});

// ============================================================================
// 3. EXCEL-STYLE GRADEBOOK LEDGER, IMPORT & EXPORT
// ============================================================================
teacherRouter.get('/ledger', (req: AuthenticatedRequest, res) => {
  try {
    res.json(phase3Store.getTeacherLedgers(req.auth!.sub, req.auth!.role));
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.post('/ledger/:ledgerId/columns', (req: AuthenticatedRequest, res) => {
  const parsed = createLedgerColumnSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid column details.' });
    return;
  }
  try {
    const column = phase3Store.createLedgerColumn(
      req.auth!.sub,
      req.auth!.role,
      String(req.params.ledgerId),
      parsed.data,
    );
    res.status(201).json({ column });
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.patch('/ledger/columns/:colId', (req: AuthenticatedRequest, res) => {
  const parsed = updateLedgerColumnSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid column patch.' });
    return;
  }
  try {
    const column = phase3Store.updateLedgerColumn(
      req.auth!.sub,
      req.auth!.role,
      String(req.params.colId),
      parsed.data,
    );
    res.json({ column });
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.delete('/ledger/columns/:colId', (req: AuthenticatedRequest, res) => {
  try {
    phase3Store.deleteLedgerColumn(req.auth!.sub, req.auth!.role, String(req.params.colId));
    res.json({ ok: true });
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.put('/ledger/:ledgerId/entries', (req: AuthenticatedRequest, res) => {
  const parsed = upsertLedgerEntriesSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid score entry.' });
    return;
  }
  try {
    const result = phase3Store.upsertLedgerEntries(
      req.auth!.sub,
      req.auth!.role,
      String(req.params.ledgerId),
      parsed.data.entries,
    );
    res.json(result);
  } catch (err) {
    handleError(res, err);
  }
});

// Upload .xlsx or .csv file -> parse headers & sample rows so teacher can map columns
teacherRouter.post(
  '/ledger/:ledgerId/import-parse',
  (req, res, next) => {
    sheetUpload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Invalid marksheet file.' });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res) => {
    try {
      phase3Store.assertLedgerUnlocked(String(req.params.ledgerId), req.auth!.sub, req.auth!.role);
      if (!req.file) {
        res.status(400).json({ error: 'Please upload a .xlsx or .csv marksheet file.' });
        return;
      }
      const lowerName = req.file.originalname.toLowerCase();
      let grid: string[][] = [];
      if (lowerName.endsWith('.xlsx')) {
        const rawSheet = await readSheet(req.file.buffer);
        grid = rawSheet.map((row) => row.map((cell) => (cell === null || cell === undefined ? '' : String(cell).trim())));
      } else if (lowerName.endsWith('.csv') || req.file.mimetype.includes('csv') || req.file.mimetype.includes('text')) {
        grid = parseCsvLines(req.file.buffer.toString('utf-8'));
      } else {
        res.status(400).json({ error: 'Unsupported format. Please upload an .xlsx or .csv file.' });
        return;
      }

      if (grid.length < 2) {
        res.status(400).json({ error: 'Marksheet must include a header row and at least one student row.' });
        return;
      }

      const headers = grid[0].map((h, i) => h || `Column ${i + 1}`);
      const rows = grid.slice(1).map((r) => {
        const obj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          obj[h] = r[idx] ?? '';
        });
        return obj;
      });

      res.json({ headers, rows, totalRows: rows.length });
    } catch (err) {
      handleError(res, err);
    }
  },
);

// Dry-run validation preview & optional commit for mapped marksheet import
teacherRouter.post('/ledger/:ledgerId/import-validate', (req: AuthenticatedRequest, res) => {
  try {
    const ledgerId = String(req.params.ledgerId);
    phase3Store.assertLedgerUnlocked(ledgerId, req.auth!.sub, req.auth!.role);

    const { rows, rollNumberHeader, columnMapping, commit } = req.body as {
      rows?: Array<Record<string, string>>;
      rollNumberHeader?: string;
      columnMapping?: Record<string, string>; // ledgerColumnId -> sheetHeader
      commit?: boolean;
    };

    if (!Array.isArray(rows) || !rollNumberHeader || !columnMapping) {
      res.status(400).json({ error: 'Provide parsed rows, Roll Number column, and score column mapping.' });
      return;
    }

    const { ledgers } = phase3Store.getTeacherLedgers(req.auth!.sub, req.auth!.role);
    const detail = ledgers.find((l) => l.ledger.id === ledgerId);
    if (!detail) {
      res.status(404).json({ error: 'Ledger not found.' });
      return;
    }

    const studentByRoll = new Map(
      detail.students.map((s) => [s.rollNumber.trim().toUpperCase(), s]),
    );
    const colById = new Map(detail.columns.map((c) => [c.id, c]));

    const validEntries: Array<{ studentId: string; columnId: string; score: number }> = [];
    const previewRows = rows.map((row, idx) => {
      const rollRaw = String(row[rollNumberHeader] || '').trim();
      const matchedStudent = studentByRoll.get(rollRaw.toUpperCase());
      const issues: string[] = [];
      const parsedScores: Record<string, number | null> = {};

      if (!rollRaw) {
        issues.push('Missing roll number');
      } else if (!matchedStudent) {
        issues.push(`Roll number "${rollRaw}" not found in this section`);
      }

      for (const [colId, headerName] of Object.entries(columnMapping)) {
        if (!headerName) continue;
        const col = colById.get(colId);
        if (!col) continue;
        const cellVal = String(row[headerName] ?? '').trim();
        if (cellVal === '') {
          parsedScores[colId] = null;
          continue;
        }
        const num = Number(cellVal);
        if (Number.isNaN(num) || num < 0) {
          issues.push(`${col.title}: invalid number "${cellVal}"`);
          parsedScores[colId] = null;
        } else if (num > col.maxMarks) {
          issues.push(`${col.title}: ${num} exceeds max (${col.maxMarks})`);
          parsedScores[colId] = num;
        } else {
          parsedScores[colId] = num;
          if (matchedStudent) {
            validEntries.push({ studentId: matchedStudent.id, columnId: colId, score: num });
          }
        }
      }

      return {
        rowNumber: idx + 2,
        rollNumber: rollRaw,
        studentName: matchedStudent?.fullName || 'Unknown Student',
        parsedScores,
        valid: issues.length === 0 && Boolean(matchedStudent),
        issues,
      };
    });

    const validCount = previewRows.filter((r) => r.valid).length;
    const invalidCount = previewRows.length - validCount;

    if (commit) {
      if (validEntries.length === 0) {
        res.status(400).json({ error: 'No valid score cells available to import.' });
        return;
      }
      const saved = phase3Store.upsertLedgerEntries(
        req.auth!.sub,
        req.auth!.role,
        ledgerId,
        validEntries,
      );
      res.json({
        committed: true,
        savedCount: saved.savedCount,
        validCount,
        invalidCount,
        previewRows,
      });
      return;
    }

    res.json({ committed: false, validCount, invalidCount, previewRows });
  } catch (err) {
    handleError(res, err);
  }
});

// Formatted Excel Class Ledger export with live Excel formulas for Totals & Averages
teacherRouter.get('/ledger/:ledgerId/export-xlsx', async (req: AuthenticatedRequest, res) => {
  try {
    const ledgerId = String(req.params.ledgerId);
    const { ledgers } = phase3Store.getTeacherLedgers(req.auth!.sub, req.auth!.role);
    const detail = ledgers.find((l) => l.ledger.id === ledgerId);
    if (!detail) {
      res.status(404).json({ error: 'Ledger not found.' });
      return;
    }

    const { ledger, columns, computedRows } = detail;
    const headerStyle = { fontWeight: 'bold' as const, color: '#FFFFFF', backgroundColor: '#002157' };
    const summaryStyle = { fontWeight: 'bold' as const, backgroundColor: '#EEF2F7' };

    const headers = [
      'Roll No',
      'Student Name',
      ...columns.map((c) => `${c.title} (/${c.maxMarks}, ${c.weightage}%)`),
      'Raw Total',
      'Weighted %',
      'Grade',
      'GPA',
      'Rank',
    ].map((value) => ({ value, ...headerStyle }));

    const firstScoreColIdx = 2;
    const lastScoreColIdx = 2 + columns.length - 1;
    const firstScoreLetter = excelColLetter(firstScoreColIdx);
    const lastScoreLetter = excelColLetter(Math.max(firstScoreColIdx, lastScoreColIdx));

    const dataRows = computedRows.map((row, idx) => {
      const excelRowNum = idx + 2;
      const totalFormula =
        columns.length > 0 ? `SUM(${firstScoreLetter}${excelRowNum}:${lastScoreLetter}${excelRowNum})` : '0';

      return [
        { type: String, value: row.rollNumber },
        { type: String, value: row.studentName },
        ...columns.map((c) => {
          const score = row.scores[c.id];
          return score === null || score === undefined
            ? { type: String, value: '' }
            : { type: Number, value: score };
        }),
        { type: 'Formula' as const, value: totalFormula },
        { type: Number, value: row.weightedPercentage },
        { type: String, value: row.letterGrade },
        { type: Number, value: row.gpa },
        { type: Number, value: row.rank },
      ];
    });

    const lastStudentExcelRow = computedRows.length + 1;
    const avgRow = [
      { value: 'CLASS AVERAGE', ...summaryStyle },
      { value: `${computedRows.length} Students`, ...summaryStyle },
      ...columns.map((_c, idx) => {
        const colLetter = excelColLetter(firstScoreColIdx + idx);
        return computedRows.length > 0
          ? {
              type: 'Formula' as const,
              value: `AVERAGE(${colLetter}2:${colLetter}${lastStudentExcelRow})`,
              ...summaryStyle,
            }
          : { value: 0, ...summaryStyle };
      }),
      {
        type: 'Formula' as const,
        value:
          computedRows.length > 0
            ? `AVERAGE(${excelColLetter(lastScoreColIdx + 1)}2:${excelColLetter(lastScoreColIdx + 1)}${lastStudentExcelRow})`
            : '0',
        ...summaryStyle,
      },
      {
        type: 'Formula' as const,
        value:
          computedRows.length > 0
            ? `AVERAGE(${excelColLetter(lastScoreColIdx + 2)}2:${excelColLetter(lastScoreColIdx + 2)}${lastStudentExcelRow})`
            : '0',
        ...summaryStyle,
      },
      { value: '—', ...summaryStyle },
      {
        type: 'Formula' as const,
        value:
          computedRows.length > 0
            ? `AVERAGE(${excelColLetter(lastScoreColIdx + 4)}2:${excelColLetter(lastScoreColIdx + 4)}${lastStudentExcelRow})`
            : '0',
        ...summaryStyle,
      },
      { value: '—', ...summaryStyle },
    ];

    const buffer = await writeXlsxFile([
      {
        sheet: `${ledger.subjectCode} Ledger`.slice(0, 31),
        data: [headers, ...dataRows, avgRow],
        columns: [
          { width: 14 },
          { width: 24 },
          ...columns.map(() => ({ width: 20 })),
          { width: 14 },
          { width: 14 },
          { width: 10 },
          { width: 10 },
          { width: 10 },
        ],
      },
    ]).toBuffer();

    const safeCode = ledger.subjectCode.replace(/[^a-zA-Z0-9_-]/g, '');
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="cornerstone-ledger-${safeCode}.xlsx"`,
    );
    res.send(buffer);
  } catch (err) {
    handleError(res, err);
  }
});

// ============================================================================
// 4. TESTS COMPOSER & GRADING ROUTES
// ============================================================================
teacherRouter.get('/tests', (req: AuthenticatedRequest, res) => {
  try {
    res.json(phase3Store.getTeacherTests(req.auth!.sub, req.auth!.role));
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.post('/tests', (req: AuthenticatedRequest, res) => {
  const parsed = createOrUpdateTestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid test payload.' });
    return;
  }
  try {
    const test = phase3Store.saveTest(req.auth!.sub, req.auth!.role, parsed.data);
    res.status(201).json({ test });
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.patch('/tests/:id', (req: AuthenticatedRequest, res) => {
  const parsed = createOrUpdateTestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid test update.' });
    return;
  }
  try {
    const test = phase3Store.saveTest(req.auth!.sub, req.auth!.role, {
      ...parsed.data,
      id: String(req.params.id),
    });
    res.json({ test });
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.post('/tests/:id/status', (req: AuthenticatedRequest, res) => {
  const parsed = updateTestStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid test status.' });
    return;
  }
  try {
    const test = phase3Store.updateTestStatus(
      req.auth!.sub,
      req.auth!.role,
      String(req.params.id),
      parsed.data.status,
    );
    res.json({ test });
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.delete('/tests/:id', (req: AuthenticatedRequest, res) => {
  try {
    phase3Store.deleteTest(req.auth!.sub, req.auth!.role, String(req.params.id));
    res.json({ ok: true });
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.get('/tests/:id/grading', (req: AuthenticatedRequest, res) => {
  try {
    res.json(
      phase3Store.getTestGradingDetail(req.auth!.sub, req.auth!.role, String(req.params.id)),
    );
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.patch('/tests/:id/submissions/:subId/approve', (req: AuthenticatedRequest, res) => {
  const parsed = approveSubmissionScoresSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid score approval.' });
    return;
  }
  try {
    const submission = phase3Store.approveSubmissionScores(
      req.auth!.sub,
      req.auth!.role,
      String(req.params.id),
      String(req.params.subId),
      parsed.data,
    );
    res.json({ submission });
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.post('/tests/:id/offline-score', (req: AuthenticatedRequest, res) => {
  const parsed = offlineScoreEntrySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid offline marks.' });
    return;
  }
  try {
    const submission = phase3Store.recordOfflinePaperMarks(
      req.auth!.sub,
      req.auth!.role,
      String(req.params.id),
      parsed.data,
    );
    res.status(201).json({ submission });
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.post('/tests/:id/release', (req: AuthenticatedRequest, res) => {
  try {
    const result = phase3Store.releaseTestResults(
      req.auth!.sub,
      req.auth!.role,
      String(req.params.id),
    );
    res.json(result);
  } catch (err) {
    handleError(res, err);
  }
});

// ============================================================================
// 5. STUDY RESOURCES, HOMEWORK & CLASS NOTICES
// ============================================================================
teacherRouter.get('/resources', (req: AuthenticatedRequest, res) => {
  try {
    res.json(phase3Store.getTeacherResources(req.auth!.sub, req.auth!.role));
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.post(
  '/resources',
  (req, res, next) => {
    resourceUpload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Invalid uploaded material.' });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res) => {
    const parsed = createStudyResourceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid resource fields.' });
      return;
    }
    try {
      let fileAssetId: string | undefined;
      let fileName: string | undefined;
      if (req.file) {
        const saved = await storageProvider.saveBuffer({
          buffer: req.file.buffer,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          folder: 'study-materials',
        });
        const asset = schoolStore.saveFileAsset({
          originalName: saved.originalName,
          storageKey: saved.storageKey,
          mimeType: saved.mimeType,
          sizeBytes: saved.sizeBytes,
          category: 'STUDY_RESOURCE',
          isPublic: false,
          uploadedById: req.auth!.sub,
        });
        fileAssetId = asset.id;
        fileName = asset.originalName;
      }

      const resource = phase3Store.createStudyResource(req.auth!.sub, req.auth!.role, {
        ...parsed.data,
        fileAssetId,
        fileName,
      });
      res.status(201).json({ resource });
    } catch (err) {
      handleError(res, err);
    }
  },
);

teacherRouter.delete('/resources/:id', (req: AuthenticatedRequest, res) => {
  try {
    phase3Store.deleteStudyResource(req.auth!.sub, req.auth!.role, String(req.params.id));
    res.json({ ok: true });
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.post(
  '/homework',
  (req, res, next) => {
    resourceUpload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Invalid attachment.' });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res) => {
    const parsed = createHomeworkSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid homework fields.' });
      return;
    }
    try {
      let attachmentFileId: string | undefined;
      let attachmentFileName: string | undefined;
      if (req.file) {
        const saved = await storageProvider.saveBuffer({
          buffer: req.file.buffer,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          folder: 'homework-attachments',
        });
        const asset = schoolStore.saveFileAsset({
          originalName: saved.originalName,
          storageKey: saved.storageKey,
          mimeType: saved.mimeType,
          sizeBytes: saved.sizeBytes,
          category: 'STUDY_RESOURCE',
          isPublic: false,
          uploadedById: req.auth!.sub,
        });
        attachmentFileId = asset.id;
        attachmentFileName = asset.originalName;
      }

      const homework = phase3Store.createHomework(req.auth!.sub, req.auth!.role, {
        ...parsed.data,
        attachmentFileId,
        attachmentFileName,
      });
      res.status(201).json({ homework });
    } catch (err) {
      handleError(res, err);
    }
  },
);

teacherRouter.patch('/homework/submissions/:subId', (req: AuthenticatedRequest, res) => {
  const parsed = reviewHomeworkSubmissionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid review fields.' });
    return;
  }
  try {
    const submission = phase3Store.reviewHomeworkSubmission(
      req.auth!.sub,
      req.auth!.role,
      String(req.params.subId),
      parsed.data,
    );
    res.json({ submission });
  } catch (err) {
    handleError(res, err);
  }
});

teacherRouter.post('/announcements', (req: AuthenticatedRequest, res) => {
  const parsed = teacherAnnouncementSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid notice.' });
    return;
  }
  try {
    const announcement = phase3Store.postClassAnnouncement(
      req.auth!.sub,
      req.auth!.role,
      parsed.data,
    );
    res.status(201).json({ announcement });
  } catch (err) {
    handleError(res, err);
  }
});

// Upload custom diagram/photo for Quizizz or Image-Labeling questions
teacherRouter.post(
  '/tests/upload-image',
  (req, res, next) => {
    resourceUpload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Invalid image file.' });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'Attach a JPG, PNG, or WEBP diagram image.' });
      return;
    }
    if (!req.file.mimetype.startsWith('image/')) {
      res.status(400).json({ error: 'Only image files (JPG, PNG, WEBP) are allowed for questions.' });
      return;
    }
    try {
      const saved = await storageProvider.saveBuffer({
        buffer: req.file.buffer,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        folder: 'test-images',
      });
      const asset = schoolStore.saveFileAsset({
        originalName: saved.originalName,
        storageKey: saved.storageKey,
        mimeType: saved.mimeType,
        sizeBytes: saved.sizeBytes,
        category: 'TEST_MEDIA',
        isPublic: false,
        uploadedById: req.auth!.sub,
      });
      res.status(201).json({
        fileAssetId: asset.id,
        fileName: asset.originalName,
        url: `/api/files/${asset.id}`,
      });
    } catch (err) {
      handleError(res, err);
    }
  },
);

