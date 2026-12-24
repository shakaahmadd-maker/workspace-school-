import { GoogleGenAI } from '@google/genai';
import type { QuestionType, TestDifficulty } from '../shared/phase3Types.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Configure it in Settings > Secrets or your Dokploy environment variables.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : '';
      const isNonRetryable =
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('400') ||
        msg.includes('403') ||
        msg.includes('not configured');
      if (isNonRetryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

export interface GeneratedQuestionOutput {
  questionType: QuestionType;
  prompt: string;
  options: string[];
  correctAnswer: string;
  gradingRubric: string;
  maxMarks: number;
}

export interface GeneratedTestOutput {
  title: string;
  instructions: string;
  suggestedDurationMinutes: number;
  questions: GeneratedQuestionOutput[];
}

export interface AiGradeOutput {
  suggestedScore: number;
  feedback: string;
  strengths: string[];
  improvementTip: string;
}

export async function generateTestWithGemini(params: {
  subjectName: string;
  gradeName: string;
  topic: string;
  difficulty: TestDifficulty;
  questionCount: number;
  questionTypes: QuestionType[];
}): Promise<GeneratedTestOutput> {
  const ai = getGeminiClient();

  const prompt = [
    `Create a rigorous academic examination paper for Cornerstone School.`,
    `Subject: ${params.subjectName}`,
    `Grade / Level: ${params.gradeName}`,
    `Topic / Syllabus Scope: ${params.topic}`,
    `Difficulty: ${params.difficulty}`,
    `Exact Question Count: ${params.questionCount}`,
    `Allowed Question Types (distribute thoughtfully across these): ${params.questionTypes.join(', ')}`,
    ``,
    `Rules:`,
    `- For MCQ questions, provide exactly 4 distinct options in "options" and set "correctAnswer" to the exact matching option text.`,
    `- For TRUE_FALSE questions, set "options" to ["True", "False"] and "correctAnswer" to "True" or "False".`,
    `- For FILL_BLANK, SHORT_ANSWER, and LONG_ESSAY questions, set "options" to [] and provide a clear model "correctAnswer" plus a concrete point-by-point "gradingRubric".`,
    `- Assign sensible "maxMarks" (e.g., 1-2 for MCQ/TRUE_FALSE/FILL_BLANK, 3-5 for SHORT_ANSWER, 8-10 for LONG_ESSAY).`,
  ].join('\n');

  return withRetry(async () => {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are a senior curriculum assessment specialist at an academic prep school. Output strictly valid JSON matching the requested schema with clear, accurate, grade-appropriate questions and rubrics.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Formal title for the test paper.' },
            instructions: {
              type: 'string',
              description: 'Concise examination instructions for students.',
            },
            suggestedDurationMinutes: {
              type: 'integer',
              description: 'Recommended time limit in minutes.',
            },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  questionType: {
                    type: 'string',
                    enum: ['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER', 'LONG_ESSAY'],
                  },
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctAnswer: { type: 'string' },
                  gradingRubric: { type: 'string' },
                  maxMarks: { type: 'integer' },
                },
                required: [
                  'questionType',
                  'prompt',
                  'options',
                  'correctAnswer',
                  'gradingRubric',
                  'maxMarks',
                ],
              },
            },
          },
          required: ['title', 'instructions', 'suggestedDurationMinutes', 'questions'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new Error('Gemini returned an empty response while generating the test.');
    }

    const parsed = JSON.parse(raw) as GeneratedTestOutput;
    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      throw new Error('Gemini response did not include any generated questions.');
    }

    return {
      title: parsed.title || `${params.subjectName}: ${params.topic}`,
      instructions:
        parsed.instructions ||
        'Read all questions carefully. Attempt all sections within the allocated time.',
      suggestedDurationMinutes: Math.max(10, Math.min(180, Number(parsed.suggestedDurationMinutes) || 35)),
      questions: parsed.questions.slice(0, params.questionCount).map((q) => ({
        questionType: params.questionTypes.includes(q.questionType)
          ? q.questionType
          : params.questionTypes[0],
        prompt: String(q.prompt || '').trim(),
        options: Array.isArray(q.options) ? q.options.map((o) => String(o).trim()).filter(Boolean) : [],
        correctAnswer: String(q.correctAnswer || '').trim(),
        gradingRubric: String(q.gradingRubric || 'Award marks based on accuracy and clarity.').trim(),
        maxMarks: Math.max(1, Math.min(50, Math.round(Number(q.maxMarks) || 2))),
      })),
    };
  });
}

export async function regenerateSingleQuestionWithGemini(params: {
  subjectName: string;
  gradeName: string;
  topic: string;
  difficulty: TestDifficulty;
  questionType: QuestionType;
  maxMarks: number;
  previousPrompt?: string;
}): Promise<GeneratedQuestionOutput> {
  const ai = getGeminiClient();

  const prompt = [
    `Generate ONE fresh, alternative ${params.questionType} question for Cornerstone School.`,
    `Subject: ${params.subjectName} | Grade: ${params.gradeName} | Topic: ${params.topic}`,
    `Difficulty: ${params.difficulty} | Max Marks: ${params.maxMarks}`,
    params.previousPrompt ? `Do NOT repeat this previous question: "${params.previousPrompt}"` : '',
    params.questionType === 'MCQ'
      ? 'Provide 4 distinct options and set correctAnswer to the exact matching option.'
      : params.questionType === 'TRUE_FALSE'
        ? 'Set options to ["True", "False"] and correctAnswer to "True" or "False".'
        : 'Set options to [] and provide a thorough correctAnswer and point-by-point gradingRubric.',
  ]
    .filter(Boolean)
    .join('\n');

  return withRetry(async () => {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are an expert school examiner. Output strictly valid JSON for a single high-quality exam question.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questionType: {
              type: 'string',
              enum: ['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER', 'LONG_ESSAY'],
            },
            prompt: { type: 'string' },
            options: { type: 'array', items: { type: 'string' } },
            correctAnswer: { type: 'string' },
            gradingRubric: { type: 'string' },
            maxMarks: { type: 'integer' },
          },
          required: [
            'questionType',
            'prompt',
            'options',
            'correctAnswer',
            'gradingRubric',
            'maxMarks',
          ],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new Error('Gemini returned an empty response while regenerating the question.');
    }
    const q = JSON.parse(raw) as GeneratedQuestionOutput;
    return {
      questionType: params.questionType,
      prompt: String(q.prompt || '').trim(),
      options:
        params.questionType === 'TRUE_FALSE'
          ? ['True', 'False']
          : Array.isArray(q.options)
            ? q.options.map((o) => String(o).trim()).filter(Boolean)
            : [],
      correctAnswer: String(q.correctAnswer || '').trim(),
      gradingRubric: String(q.gradingRubric || '').trim(),
      maxMarks: params.maxMarks,
    };
  });
}

export async function gradeAnswerWithGemini(params: {
  subjectName: string;
  gradeName: string;
  questionPrompt: string;
  modelAnswer: string;
  gradingRubric: string;
  maxMarks: number;
  studentAnswer: string;
}): Promise<AiGradeOutput> {
  const ai = getGeminiClient();

  const prompt = [
    `Evaluate the student's subjective exam answer fairly against the teacher's rubric.`,
    `Subject: ${params.subjectName} (${params.gradeName})`,
    `Question: ${params.questionPrompt}`,
    `Max Marks: ${params.maxMarks}`,
    `Teacher's Model Answer: ${params.modelAnswer}`,
    `Grading Rubric: ${params.gradingRubric}`,
    `Student's Submitted Answer: ${params.studentAnswer || '(No answer provided)'}`,
    ``,
    `Award a fair suggestedScore between 0 and ${params.maxMarks} (half-point precision allowed, e.g., 3.5).`,
    `Provide concise, constructive academic feedback suitable for teacher review.`,
  ].join('\n');

  return withRetry(async () => {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are a careful academic grading assistant helping a school teacher review subjective answers. Always stay strictly within [0, maxMarks] and never penalize valid alternative phrasing that meets the rubric.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            suggestedScore: { type: 'number' },
            feedback: { type: 'string' },
            strengths: { type: 'array', items: { type: 'string' } },
            improvementTip: { type: 'string' },
          },
          required: ['suggestedScore', 'feedback', 'strengths', 'improvementTip'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new Error('Gemini returned an empty grading evaluation.');
    }

    const parsed = JSON.parse(raw) as AiGradeOutput;
    const clampedScore = Math.max(
      0,
      Math.min(params.maxMarks, Math.round(Number(parsed.suggestedScore || 0) * 2) / 2),
    );

    return {
      suggestedScore: clampedScore,
      feedback: String(parsed.feedback || 'Evaluated against grading rubric.').trim(),
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
      improvementTip: String(parsed.improvementTip || '').trim(),
    };
  });
}
