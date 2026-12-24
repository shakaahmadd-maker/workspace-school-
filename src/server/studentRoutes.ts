import express from 'express';
import multer from 'multer';
import { studentSubmitFeePaymentSchema } from '../shared/adminTypes.ts';
import { studentSaveAnswersSchema } from '../shared/phase3Types.ts';
import { phase3Store } from './phase3Store.ts';
import { requireRoles, verifyCsrf, type AuthenticatedRequest } from './security.ts';
import { ALLOWED_UPLOAD_MIMES, MAX_UPLOAD_BYTES, storageProvider } from './storage.ts';
import { schoolStore } from './store.ts';

export const studentRouter = express.Router();

studentRouter.use(verifyCsrf);
studentRouter.use(requireRoles(['STUDENT', 'SUPER_ADMIN']));

const homeworkUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_UPLOAD_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, JPG, PNG, and WEBP submission files are accepted.'));
    }
  },
});

const feeSlipUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_UPLOAD_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Fee slip must be a PNG, JPG, WEBP image, or PDF document (max 6 MB).'));
    }
  },
});

function handleError(res: express.Response, err: unknown) {
  const msg = err instanceof Error ? err.message : 'Student request failed.';
  if (msg.includes('not found') || msg.includes('not available')) {
    res.status(404).json({ error: msg });
    return;
  }
  res.status(400).json({ error: msg });
}

studentRouter.get('/dashboard', (req: AuthenticatedRequest, res) => {
  try {
    res.json(phase3Store.getStudentDashboard(req.auth!.sub, req.auth!.role));
  } catch (err) {
    handleError(res, err);
  }
});

studentRouter.get('/classes', (req: AuthenticatedRequest, res) => {
  try {
    res.json(phase3Store.getStudentClasses(req.auth!.sub, req.auth!.role));
  } catch (err) {
    handleError(res, err);
  }
});

studentRouter.get('/tests', (req: AuthenticatedRequest, res) => {
  try {
    res.json(phase3Store.getStudentTests(req.auth!.sub, req.auth!.role));
  } catch (err) {
    handleError(res, err);
  }
});

studentRouter.post('/tests/:id/start', (req: AuthenticatedRequest, res) => {
  try {
    const submission = phase3Store.startStudentTest(
      req.auth!.sub,
      req.auth!.role,
      String(req.params.id),
    );
    res.status(201).json({ submission });
  } catch (err) {
    handleError(res, err);
  }
});

studentRouter.put('/tests/:id/save', (req: AuthenticatedRequest, res) => {
  const parsed = studentSaveAnswersSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid answer payload.' });
    return;
  }
  try {
    const result = phase3Store.saveStudentTestAnswers(
      req.auth!.sub,
      req.auth!.role,
      String(req.params.id),
      parsed.data.answers,
    );
    res.json(result);
  } catch (err) {
    handleError(res, err);
  }
});

studentRouter.post('/tests/:id/submit', (req: AuthenticatedRequest, res) => {
  const parsed = studentSaveAnswersSchema.safeParse(req.body);
  try {
    const submission = phase3Store.submitStudentTest(
      req.auth!.sub,
      req.auth!.role,
      String(req.params.id),
      parsed.success ? parsed.data.answers : undefined,
    );
    res.json({ submission });
  } catch (err) {
    handleError(res, err);
  }
});

studentRouter.get('/assignments', (req: AuthenticatedRequest, res) => {
  try {
    res.json(phase3Store.getStudentAssignments(req.auth!.sub, req.auth!.role));
  } catch (err) {
    handleError(res, err);
  }
});

studentRouter.post(
  '/assignments/:id/submit',
  (req, res, next) => {
    homeworkUpload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Invalid submission file.' });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res) => {
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';
    if (!notes && !req.file) {
      res.status(400).json({ error: 'Provide written submission notes or attach a document.' });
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
          folder: 'homework-submissions',
        });
        const asset = schoolStore.saveFileAsset({
          originalName: saved.originalName,
          storageKey: saved.storageKey,
          mimeType: saved.mimeType,
          sizeBytes: saved.sizeBytes,
          category: 'HOMEWORK_SUBMISSION',
          isPublic: false,
          uploadedById: req.auth!.sub,
        });
        fileAssetId = asset.id;
        fileName = asset.originalName;
      }

      const submission = phase3Store.submitStudentHomework(
        req.auth!.sub,
        req.auth!.role,
        String(req.params.id),
        { notes: notes || 'Submitted attached file.', fileAssetId, fileName },
      );
      res.status(201).json({ submission });
    } catch (err) {
      handleError(res, err);
    }
  },
);

studentRouter.get('/ledger', (req: AuthenticatedRequest, res) => {
  try {
    res.json(phase3Store.getStudentLedger(req.auth!.sub, req.auth!.role));
  } catch (err) {
    handleError(res, err);
  }
});

studentRouter.get('/attendance', (req: AuthenticatedRequest, res) => {
  try {
    const month =
      typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
        ? req.query.month
        : undefined;
    res.json(phase3Store.getStudentAttendance(req.auth!.sub, req.auth!.role, month));
  } catch (err) {
    handleError(res, err);
  }
});

studentRouter.get('/fees', (req: AuthenticatedRequest, res) => {
  try {
    res.json(phase3Store.getStudentFees(req.auth!.sub, req.auth!.role));
  } catch (err) {
    handleError(res, err);
  }
});

studentRouter.post(
  '/fees/:id/submit-payment',
  (req, res, next) => {
    feeSlipUpload.single('slip')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Invalid fee slip file.' });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res) => {
    const parsed = studentSubmitFeePaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check your payment details and try again.',
      });
      return;
    }

    try {
      let slipFileId: string | undefined;
      let slipFileName: string | undefined;
      let slipMimeType: string | undefined;

      if (req.file) {
        const saved = await storageProvider.saveBuffer({
          buffer: req.file.buffer,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          folder: 'fee-slips',
        });
        const asset = schoolStore.saveFileAsset({
          originalName: saved.originalName,
          storageKey: saved.storageKey,
          mimeType: saved.mimeType,
          sizeBytes: saved.sizeBytes,
          category: 'FEE_SLIP',
          isPublic: false,
          uploadedById: req.auth!.sub,
        });
        slipFileId = asset.id;
        slipFileName = asset.originalName;
        slipMimeType = asset.mimeType;
      }

      const invoice = phase3Store.submitStudentFeePayment(
        req.auth!.sub,
        req.auth!.role,
        String(req.params.id),
        {
          method: parsed.data.method,
          transactionId: parsed.data.transactionId,
          senderAccount: parsed.data.senderAccount,
          senderName: parsed.data.senderName,
          submittedAmount: parsed.data.submittedAmount,
          studentNote: parsed.data.studentNote || undefined,
          slipFileId,
          slipFileName,
          slipMimeType,
        },
      );
      res.status(200).json({ invoice });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit fee payment.';
      if (msg.includes('your own fee challans')) {
        res.status(403).json({ error: msg });
        return;
      }
      handleError(res, err);
    }
  },
);

studentRouter.get('/id-card', (req: AuthenticatedRequest, res) => {
  try {
    res.json(phase3Store.getStudentIdCard(req.auth!.sub, req.auth!.role));
  } catch (err) {
    handleError(res, err);
  }
});
