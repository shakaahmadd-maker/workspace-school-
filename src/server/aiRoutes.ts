import express from 'express';
import {
  aiGenerateTestSchema,
  aiGradeAnswerSchema,
  aiRegenerateQuestionSchema,
} from '../shared/phase3Types.ts';
import {
  generateTestWithGemini,
  gradeAnswerWithGemini,
  regenerateSingleQuestionWithGemini,
} from './geminiService.ts';
import { phase3Store } from './phase3Store.ts';
import {
  createRateLimiter,
  requireRoles,
  verifyCsrf,
  type AuthenticatedRequest,
} from './security.ts';
import { schoolStore } from './store.ts';

export const aiRouter = express.Router();

const aiRateLimiter = createRateLimiter({
  name: 'ai_teacher_tools',
  windowMs: 10 * 60 * 1000,
  maxRequests: 20,
});

aiRouter.use(verifyCsrf);
aiRouter.use(requireRoles(['TEACHER', 'SUPER_ADMIN']));

function handleAiError(res: express.Response, err: unknown) {
  const msg = err instanceof Error ? err.message : 'AI request failed.';
  if (msg.includes('Daily AI quota')) {
    res.status(429).json({ error: msg });
    return;
  }
  if (msg.includes('GEMINI_API_KEY') || msg.includes('not configured')) {
    res.status(503).json({ error: msg });
    return;
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    res.status(429).json({
      error: 'Gemini API rate limit reached. Please wait a moment and try again.',
    });
    return;
  }
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
    res.status(502).json({
      error: 'Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }
  res.status(500).json({ error: msg });
}

aiRouter.get('/usage', (req: AuthenticatedRequest, res) => {
  try {
    const usage = phase3Store.getAiUsage(req.auth!.sub, req.auth!.role);
    res.json({ usage });
  } catch (err) {
    handleAiError(res, err);
  }
});

aiRouter.post('/generate-test', aiRateLimiter, async (req: AuthenticatedRequest, res) => {
  const parsed = aiGenerateTestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid AI test prompt.' });
    return;
  }

  try {
    // Check quota before calling Gemini
    const current = phase3Store.getAiUsage(req.auth!.sub, req.auth!.role);
    if (current.generateCount + current.gradeCount >= current.dailyLimit) {
      res.status(429).json({
        error: `Daily AI quota reached (${current.dailyLimit} requests/day).`,
      });
      return;
    }

    const generated = await generateTestWithGemini(parsed.data);
    const usage = phase3Store.consumeAiUsage(req.auth!.sub, req.auth!.role, 'generate');
    res.json({ generated, usage });
  } catch (err) {
    handleAiError(res, err);
  }
});

aiRouter.post('/regenerate-question', aiRateLimiter, async (req: AuthenticatedRequest, res) => {
  const parsed = aiRegenerateQuestionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid question options.' });
    return;
  }

  try {
    const current = phase3Store.getAiUsage(req.auth!.sub, req.auth!.role);
    if (current.generateCount + current.gradeCount >= current.dailyLimit) {
      res.status(429).json({
        error: `Daily AI quota reached (${current.dailyLimit} requests/day).`,
      });
      return;
    }

    const question = await regenerateSingleQuestionWithGemini(parsed.data);
    const usage = phase3Store.consumeAiUsage(req.auth!.sub, req.auth!.role, 'generate');
    res.json({ question, usage });
  } catch (err) {
    handleAiError(res, err);
  }
});

aiRouter.post('/grade-answer', aiRateLimiter, async (req: AuthenticatedRequest, res) => {
  const parsed = aiGradeAnswerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid grading request.' });
    return;
  }

  try {
    const db = schoolStore.getDb();
    const test = db.tests.find((t) => t.id === parsed.data.testId);
    if (!test) {
      res.status(404).json({ error: 'Test not found.' });
      return;
    }
    if (req.auth!.role !== 'SUPER_ADMIN' && test.teacherId !== req.auth!.sub) {
      res.status(403).json({ error: 'You are not authorized to grade submissions for this test.' });
      return;
    }
    const question = test.questions.find((q) => q.id === parsed.data.questionId);
    if (!question) {
      res.status(404).json({ error: 'Question not found in test.' });
      return;
    }
    const submission = db.testSubmissions.find(
      (s) => s.id === parsed.data.submissionId && s.testId === test.id,
    );
    if (!submission) {
      res.status(404).json({ error: 'Student submission not found.' });
      return;
    }
    const answer = submission.answers.find((a) => a.questionId === question.id);

    const current = phase3Store.getAiUsage(req.auth!.sub, req.auth!.role);
    if (current.generateCount + current.gradeCount >= current.dailyLimit) {
      res.status(429).json({
        error: `Daily AI quota reached (${current.dailyLimit} requests/day).`,
      });
      return;
    }

    const result = await gradeAnswerWithGemini({
      subjectName: test.subjectName,
      gradeName: test.gradeName,
      questionPrompt: question.prompt,
      modelAnswer: question.correctAnswer,
      gradingRubric: question.gradingRubric,
      maxMarks: question.maxMarks,
      studentAnswer: answer?.studentAnswer || '',
    });

    const formattedFeedback = [
      result.feedback,
      result.improvementTip ? `Suggestion: ${result.improvementTip}` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const updatedAnswer = phase3Store.saveAiGradingSuggestion(
      test.id,
      submission.id,
      question.id,
      result.suggestedScore,
      formattedFeedback,
    );
    const usage = phase3Store.consumeAiUsage(req.auth!.sub, req.auth!.role, 'grade');

    res.json({
      evaluation: result,
      answer: updatedAnswer,
      usage,
    });
  } catch (err) {
    handleAiError(res, err);
  }
});
