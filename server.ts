import bcrypt from 'bcryptjs';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import {
  clearSessionCookie,
  createRateLimiter,
  extractSessionFromRequest,
  requireAuth,
  requireRoles,
  setSessionCookie,
  signSessionToken,
  verifyCsrf,
  type AuthenticatedRequest,
} from './src/server/security.ts';
import {
  ALLOWED_UPLOAD_MIMES,
  MAX_UPLOAD_BYTES,
  storageProvider,
} from './src/server/storage.ts';
import { adminRouter } from './src/server/adminRoutes.ts';
import { aiRouter } from './src/server/aiRoutes.ts';
import { studentRouter } from './src/server/studentRoutes.ts';
import { schoolStore } from './src/server/store.ts';
import { teacherRouter } from './src/server/teacherRoutes.ts';
import {
  admissionApplicationSchema,
  contactInquirySchema,
  forgotPasswordSchema,
  loginSchema,
  trackAdmissionSchema,
} from './src/shared/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const upload = multer({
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

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Baseline security headers (avoid X-Frame-Options so AI Studio preview iframe works cleanly)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  const authLimiter = createRateLimiter({
    name: 'auth',
    windowMs: 15 * 60 * 1000,
    maxRequests: 25,
  });

  const publicFormLimiter = createRateLimiter({
    name: 'public_form',
    windowMs: 10 * 60 * 1000,
    maxRequests: 20,
  });

  // ============================================================================
  // HEALTH CHECK (Dokploy / Container Readiness)
  // ============================================================================
  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'cornerstone-school',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      storageMode: process.env.DATABASE_URL ? 'postgresql-ready' : 'local-seeded-store',
    });
  });

  // ============================================================================
  // AUTHENTICATION & RBAC API
  // ============================================================================
  app.post('/api/auth/login', authLimiter, verifyCsrf, async (req, res) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials.' });
        return;
      }

      const user = schoolStore.findUserByEmail(parsed.data.email);
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const passwordValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
      if (!passwordValid) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      schoolStore.recordLogin(user.id);
      const token = signSessionToken({
        sub: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
      });

      setSessionCookie(req, res, token);
      res.status(200).json({
        user: schoolStore.toPublicUser(user),
        sessionToken: token,
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: err instanceof Error ? err.message : 'Internal server error during login.' });
    }
  });

  app.post('/api/auth/logout', verifyCsrf, (req, res) => {
    clearSessionCookie(req, res);
    res.status(200).json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const session = extractSessionFromRequest(req);
    if (!session) {
      res.status(200).json({ user: null });
      return;
    }
    const user = schoolStore.findUserById(session.sub);
    if (!user) {
      clearSessionCookie(req, res);
      res.status(200).json({ user: null });
      return;
    }
    res.status(200).json({ user: schoolStore.toPublicUser(user) });
  });

  app.post('/api/auth/forgot-password', authLimiter, verifyCsrf, (req, res) => {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Enter a valid email.' });
      return;
    }
    // Always return identical success message to prevent account enumeration; ready for SMTP/Stalwart hook
    res.status(200).json({
      message:
        'If an active Cornerstone School account matches that email, password recovery instructions will be dispatched via campus mail.',
      smtpConfigured: Boolean(process.env.SMTP_HOST),
    });
  });

  // ============================================================================
  // PUBLIC CMS & INSTITUTIONAL ENDPOINTS
  // ============================================================================
  app.get('/api/public/home', (_req, res) => {
    res.json(schoolStore.getHomeData());
  });

  app.get('/api/public/blog', (_req, res) => {
    res.json({ posts: schoolStore.getBlogPosts() });
  });

  app.get('/api/public/blog/:slug', (req, res) => {
    const data = schoolStore.getBlogBySlug(req.params.slug);
    if (!data) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }
    res.json(data);
  });

  app.get('/api/public/gallery', (_req, res) => {
    res.json({ albums: schoolStore.getGalleryAlbums() });
  });

  app.get('/api/public/achievements', (_req, res) => {
    res.json({ achievements: schoolStore.getAchievements() });
  });

  // ============================================================================
  // CONTACT INQUIRY & ONLINE ADMISSIONS
  // ============================================================================
  app.post('/api/contact', publicFormLimiter, verifyCsrf, (req, res) => {
    const parsed = contactInquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid inquiry form.' });
      return;
    }

    const inquiry = schoolStore.createContactInquiry({
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone || undefined,
      department: parsed.data.department,
      subject: parsed.data.subject,
      message: parsed.data.message,
    });

    res.status(201).json({
      inquiry,
      message: 'Your inquiry has been logged with Cornerstone School. We respond within one school day.',
    });
  });

  app.post(
    '/api/admissions',
    publicFormLimiter,
    verifyCsrf,
    (req, res, next) => {
      upload.single('document')(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err.message || 'Invalid uploaded document.' });
          return;
        }
        next();
      });
    },
    async (req, res) => {
      const parsed = admissionApplicationSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Please complete all required fields.',
        });
        return;
      }

      let documentFileId: string | undefined;
      let documentFileName: string | undefined;

      if (req.file) {
        try {
          const saved = await storageProvider.saveBuffer({
            buffer: req.file.buffer,
            originalName: req.file.originalname,
            mimeType: req.file.mimetype,
            folder: 'admissions',
          });
          const asset = schoolStore.saveFileAsset({
            originalName: saved.originalName,
            storageKey: saved.storageKey,
            mimeType: saved.mimeType,
            sizeBytes: saved.sizeBytes,
            category: 'ADMISSION_DOC',
            isPublic: false,
            uploadedById: null,
          });
          documentFileId = asset.id;
          documentFileName = asset.originalName;
        } catch (err) {
          res.status(400).json({
            error: err instanceof Error ? err.message : 'Failed to store uploaded document.',
          });
          return;
        }
      }

      const application = schoolStore.createAdmissionApplication({
        applicantName: parsed.data.applicantName,
        dateOfBirth: parsed.data.dateOfBirth,
        gender: parsed.data.gender,
        applyingForGrade: parsed.data.applyingForGrade,
        previousSchool: parsed.data.previousSchool || undefined,
        guardianName: parsed.data.guardianName,
        guardianPhone: parsed.data.guardianPhone,
        guardianEmail: parsed.data.guardianEmail,
        address: parsed.data.address,
        statement: parsed.data.statement || undefined,
        documentFileId,
        documentFileName,
      });

      res.status(201).json({
        application,
        message: 'Application submitted successfully.',
      });
    },
  );

  app.get('/api/admissions/track/:referenceId', (req, res) => {
    const parsed = trackAdmissionSchema.safeParse({ referenceId: req.params.referenceId });
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid reference ID.' });
      return;
    }

    const record = schoolStore.findAdmissionByReference(parsed.data.referenceId);
    if (!record) {
      res.status(404).json({
        error: 'No admission application matched that reference ID. Please double-check your receipt.',
      });
      return;
    }

    // Return privacy-scoped public status tracker payload (omit residential address & phone)
    res.json({
      application: {
        referenceId: record.referenceId,
        applicantName: record.applicantName,
        applyingForGrade: record.applyingForGrade,
        status: record.status,
        statusNote: record.statusNote,
        documentFileName: record.documentFileName || null,
        submittedAt: record.createdAt,
        updatedAt: record.updatedAt,
      },
    });
  });

  // Protected file download route with path traversal confinement
  app.get('/api/files/:id', (req, res) => {
    const asset = schoolStore.findFileById(req.params.id);
    if (!asset) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    if (!asset.isPublic) {
      const session = extractSessionFromRequest(req);
      if (!session) {
        res.status(401).json({ error: 'Sign in required to access this document.' });
        return;
      }
      const isAdmin = session.role === 'SUPER_ADMIN' || session.role === 'SUB_ADMIN';
      const isTeacher = session.role === 'TEACHER';
      const isAllowedResource =
        (asset.category === 'STUDY_RESOURCE' || asset.category === 'TEST_MEDIA') &&
        (isAdmin || isTeacher || session.role === 'STUDENT');
      const isAllowedHomework =
        asset.category === 'HOMEWORK_SUBMISSION' &&
        (isAdmin || isTeacher || asset.uploadedById === session.sub);
      const isAllowedFeeSlip =
        asset.category === 'FEE_SLIP' && (isAdmin || asset.uploadedById === session.sub);

      if (!isAdmin && !isAllowedResource && !isAllowedHomework && !isAllowedFeeSlip) {
        res.status(403).json({ error: 'You are not authorized to download this file.' });
        return;
      }
    }
    try {
      const fullPath = storageProvider.resolveReadablePath(asset.storageKey);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Type', asset.mimeType);
      res.setHeader('Content-Disposition', `inline; filename="${asset.originalName.replace(/"/g, '')}"`);
      res.sendFile(fullPath);
    } catch {
      res.status(404).json({ error: 'File payload unavailable.' });
    }
  });

  // ============================================================================
  // ROLE-PROTECTED WORKSPACE & AI APIs
  // ============================================================================
  app.use('/api/admin', adminRouter);
  app.use('/api/teacher', teacherRouter);
  app.use('/api/student', studentRouter);
  app.use('/api/ai', aiRouter);

  app.get(
    '/api/workspace/admin',
    requireRoles(['SUPER_ADMIN', 'SUB_ADMIN']),
    (_req: AuthenticatedRequest, res) => {
      res.json(schoolStore.getAdminWorkspaceOverview());
    },
  );

  app.get(
    '/api/workspace/teacher',
    requireRoles(['TEACHER', 'SUPER_ADMIN']),
    (req: AuthenticatedRequest, res) => {
      res.json(schoolStore.getTeacherWorkspaceOverview(req.auth!.sub));
    },
  );

  app.get(
    '/api/workspace/student',
    requireRoles(['STUDENT', 'SUPER_ADMIN']),
    (req: AuthenticatedRequest, res) => {
      res.json(schoolStore.getStudentWorkspaceOverview(req.auth!.sub));
    },
  );

  app.get('/api/workspace/search', requireAuth, (req: AuthenticatedRequest, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    res.json({ results: schoolStore.quickSearch(q, req.auth!.role) });
  });

  // Server-side RBAC guard for direct browser page requests when session cookie exists with wrong role
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.includes('.')) {
      next();
      return;
    }
    const session = extractSessionFromRequest(req);
    if (!session) {
      next();
      return;
    }
    if (req.path.startsWith('/admin') && session.role !== 'SUPER_ADMIN' && session.role !== 'SUB_ADMIN') {
      res.redirect('/unauthorized');
      return;
    }
    if (req.path.startsWith('/teacher') && session.role !== 'TEACHER' && session.role !== 'SUPER_ADMIN') {
      res.redirect('/unauthorized');
      return;
    }
    if (req.path.startsWith('/student') && session.role !== 'STUDENT' && session.role !== 'SUPER_ADMIN') {
      res.redirect('/unauthorized');
      return;
    }
    next();
  });

  // Ensure unmatched /api/* endpoints and API errors always return JSON
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path.startsWith('/api/')) {
      const message = err instanceof Error ? err.message : 'Internal server error.';
      res.status(400).json({ error: message });
      return;
    }
    next(err);
  });

  // ============================================================================
  // FRONTEND SERVING (Vite dev middleware or built production assets)
  // ============================================================================
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(503).send('Application build missing.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cornerstone School server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Cornerstone School server:', err);
  process.exit(1);
});
