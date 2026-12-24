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
import { build20MeritPointSeed, buildSeedPublishedResultCards } from './clientDemoSeed.ts';
import { buildRich30QuestionAssessments } from './richAssessmentSeed.ts';

export interface Phase3Collections {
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

export function buildPhase3Seed(): Phase3Collections {
  const now = '2026-12-20T09:00:00.000Z';

  // Columns across all 4 seeded GradebookLedgers (ldg_1 PHY-10 locked, ldg_2 ENG-10 open, ldg_3 SCI-08 open, ldg_4 ENG-08 locked)
  const ledgerColumns: LedgerColumnItem[] = [
    // ldg_1: PHY-10 Grade 10 Cedar A (Dr. Hannah Brooks - LOCKED by Admin)
    { id: 'col_phy10_q1', ledgerId: 'ldg_1', title: 'Quiz 1: Kinematics', category: 'QUIZ', maxMarks: 20, weightage: 15, orderIndex: 1 },
    { id: 'col_phy10_lab', ledgerId: 'ldg_1', title: 'Optics Lab Practical', category: 'LAB', maxMarks: 25, weightage: 20, orderIndex: 2 },
    { id: 'col_phy10_mid', ledgerId: 'ldg_1', title: 'Autumn Midterm', category: 'MIDTERM', maxMarks: 50, weightage: 35, orderIndex: 3 },
    { id: 'col_phy10_asg', ledgerId: 'ldg_1', title: 'Mechanics Problem Set', category: 'ASSIGNMENT', maxMarks: 30, weightage: 30, orderIndex: 4 },

    // ldg_2: ENG-10 Grade 10 Cedar A (Tariq Mahmood - OPEN)
    { id: 'col_eng10_q1', ledgerId: 'ldg_2', title: 'Rhetoric Quiz', category: 'QUIZ', maxMarks: 20, weightage: 20, orderIndex: 1 },
    { id: 'col_eng10_es', ledgerId: 'ldg_2', title: 'Literary Essay', category: 'ASSIGNMENT', maxMarks: 30, weightage: 30, orderIndex: 2 },
    { id: 'col_eng10_mid', ledgerId: 'ldg_2', title: 'Midterm Paper', category: 'MIDTERM', maxMarks: 50, weightage: 50, orderIndex: 3 },

    // ldg_3: SCI-08 Grade 8 Oak A (Dr. Hannah Brooks - OPEN so teacher can edit live!)
    { id: 'col_sci08_q1', ledgerId: 'ldg_3', title: 'Quiz 1: Forces & Energy', category: 'QUIZ', maxMarks: 20, weightage: 20, orderIndex: 1 },
    { id: 'col_sci08_lab', ledgerId: 'ldg_3', title: 'Robotics Sensor Lab', category: 'LAB', maxMarks: 25, weightage: 25, orderIndex: 2 },
    { id: 'col_sci08_asg', ledgerId: 'ldg_3', title: 'Circuit Design Task', category: 'ASSIGNMENT', maxMarks: 25, weightage: 20, orderIndex: 3 },
    { id: 'col_sci08_mid', ledgerId: 'ldg_3', title: 'Autumn Midterm Exam', category: 'MIDTERM', maxMarks: 50, weightage: 35, orderIndex: 4 },

    // ldg_4: ENG-08 Grade 8 Oak A (Tariq Mahmood - LOCKED)
    { id: 'col_eng08_q1', ledgerId: 'ldg_4', title: 'Grammar & Vocabulary', category: 'QUIZ', maxMarks: 20, weightage: 25, orderIndex: 1 },
    { id: 'col_eng08_mid', ledgerId: 'ldg_4', title: 'Midterm Comprehension', category: 'MIDTERM', maxMarks: 50, weightage: 75, orderIndex: 2 },
  ];

  // Students:
  // Grade 10 Cedar A: usr_student_1 (Amina Farooq), usr_student_3 (Clara Bennett), usr_student_4 (Omar Siddiqui)
  // Grade 8 Oak A: usr_student_2 (Zain Farooq), usr_student_5 (Maya Lin)
  const ledgerEntries: LedgerEntryItem[] = [
    // PHY-10 (ldg_1)
    { id: 'le_1', ledgerId: 'ldg_1', columnId: 'col_phy10_q1', studentId: 'usr_student_1', score: 19, updatedAt: now },
    { id: 'le_2', ledgerId: 'ldg_1', columnId: 'col_phy10_lab', studentId: 'usr_student_1', score: 24, updatedAt: now },
    { id: 'le_3', ledgerId: 'ldg_1', columnId: 'col_phy10_mid', studentId: 'usr_student_1', score: 46, updatedAt: now },
    { id: 'le_4', ledgerId: 'ldg_1', columnId: 'col_phy10_asg', studentId: 'usr_student_1', score: 28, updatedAt: now },

    { id: 'le_5', ledgerId: 'ldg_1', columnId: 'col_phy10_q1', studentId: 'usr_student_3', score: 17, updatedAt: now },
    { id: 'le_6', ledgerId: 'ldg_1', columnId: 'col_phy10_lab', studentId: 'usr_student_3', score: 22, updatedAt: now },
    { id: 'le_7', ledgerId: 'ldg_1', columnId: 'col_phy10_mid', studentId: 'usr_student_3', score: 43, updatedAt: now },
    { id: 'le_8', ledgerId: 'ldg_1', columnId: 'col_phy10_asg', studentId: 'usr_student_3', score: 26, updatedAt: now },

    { id: 'le_9', ledgerId: 'ldg_1', columnId: 'col_phy10_q1', studentId: 'usr_student_4', score: 15, updatedAt: now },
    { id: 'le_10', ledgerId: 'ldg_1', columnId: 'col_phy10_lab', studentId: 'usr_student_4', score: 19, updatedAt: now },
    { id: 'le_11', ledgerId: 'ldg_1', columnId: 'col_phy10_mid', studentId: 'usr_student_4', score: 37, updatedAt: now },
    { id: 'le_12', ledgerId: 'ldg_1', columnId: 'col_phy10_asg', studentId: 'usr_student_4', score: 22, updatedAt: now },

    // ENG-10 (ldg_2)
    { id: 'le_13', ledgerId: 'ldg_2', columnId: 'col_eng10_q1', studentId: 'usr_student_1', score: 18, updatedAt: now },
    { id: 'le_14', ledgerId: 'ldg_2', columnId: 'col_eng10_es', studentId: 'usr_student_1', score: 27, updatedAt: now },
    { id: 'le_15', ledgerId: 'ldg_2', columnId: 'col_eng10_mid', studentId: 'usr_student_1', score: 44, updatedAt: now },

    { id: 'le_16', ledgerId: 'ldg_2', columnId: 'col_eng10_q1', studentId: 'usr_student_3', score: 19, updatedAt: now },
    { id: 'le_17', ledgerId: 'ldg_2', columnId: 'col_eng10_es', studentId: 'usr_student_3', score: 28, updatedAt: now },
    { id: 'le_18', ledgerId: 'ldg_2', columnId: 'col_eng10_mid', studentId: 'usr_student_3', score: 45, updatedAt: now },

    { id: 'le_19', ledgerId: 'ldg_2', columnId: 'col_eng10_q1', studentId: 'usr_student_4', score: 14, updatedAt: now },
    { id: 'le_20', ledgerId: 'ldg_2', columnId: 'col_eng10_es', studentId: 'usr_student_4', score: 21, updatedAt: now },
    { id: 'le_21', ledgerId: 'ldg_2', columnId: 'col_eng10_mid', studentId: 'usr_student_4', score: 36, updatedAt: now },

    // SCI-08 (ldg_3 - OPEN for Dr. Hannah Brooks)
    { id: 'le_22', ledgerId: 'ldg_3', columnId: 'col_sci08_q1', studentId: 'usr_student_2', score: 16, updatedAt: now },
    { id: 'le_23', ledgerId: 'ldg_3', columnId: 'col_sci08_lab', studentId: 'usr_student_2', score: 21, updatedAt: now },
    { id: 'le_24', ledgerId: 'ldg_3', columnId: 'col_sci08_asg', studentId: 'usr_student_2', score: 20, updatedAt: now },
    { id: 'le_25', ledgerId: 'ldg_3', columnId: 'col_sci08_mid', studentId: 'usr_student_2', score: 40, updatedAt: now },

    { id: 'le_26', ledgerId: 'ldg_3', columnId: 'col_sci08_q1', studentId: 'usr_student_5', score: 19, updatedAt: now },
    { id: 'le_27', ledgerId: 'ldg_3', columnId: 'col_sci08_lab', studentId: 'usr_student_5', score: 24, updatedAt: now },
    { id: 'le_28', ledgerId: 'ldg_3', columnId: 'col_sci08_asg', studentId: 'usr_student_5', score: 23, updatedAt: now },
    { id: 'le_29', ledgerId: 'ldg_3', columnId: 'col_sci08_mid', studentId: 'usr_student_5', score: 47, updatedAt: now },

    // ENG-08 (ldg_4)
    { id: 'le_30', ledgerId: 'ldg_4', columnId: 'col_eng08_q1', studentId: 'usr_student_2', score: 17, updatedAt: now },
    { id: 'le_31', ledgerId: 'ldg_4', columnId: 'col_eng08_mid', studentId: 'usr_student_2', score: 41, updatedAt: now },
    { id: 'le_32', ledgerId: 'ldg_4', columnId: 'col_eng08_q1', studentId: 'usr_student_5', score: 18, updatedAt: now },
    { id: 'le_33', ledgerId: 'ldg_4', columnId: 'col_eng08_mid', studentId: 'usr_student_5', score: 45, updatedAt: now },
  ];

  // Full LMS Tests with Questions + Rubrics
  const tests: FullTestItem[] = [
    {
      id: 'tst_phy10_kinematics',
      title: 'Unit 2 Assessment: Kinematics & Newton’s Laws',
      subjectId: 'sub_phy10',
      subjectCode: 'PHY-10',
      subjectName: 'Physics & Experimental Mechanics',
      sectionId: 'sec_g10_a',
      sectionLabel: 'Grade 10 — O-Level · Cedar (A)',
      gradeName: 'Grade 10 — O-Level',
      teacherId: 'usr_teacher_1',
      teacherName: 'Dr. Hannah Brooks',
      termName: 'Autumn Term 2026',
      topic: 'Kinematics, Velocity-Time Graphs & Newton’s Second Law',
      difficulty: 'MEDIUM',
      instructions:
        'Attempt all questions clearly. Show SI units and intermediate reasoning for short-answer responses. Electronic calculators permitted.',
      durationMinutes: 30,
      totalMarks: 15,
      status: 'PUBLISHED',
      isAiAssisted: true,
      resultsReleased: false,
      createdAt: '2026-12-15T10:00:00.000Z',
      updatedAt: '2026-12-18T11:30:00.000Z',
      questions: [
        {
          id: 'q_phy_1',
          orderIndex: 1,
          questionType: 'MCQ',
          prompt: 'What physical quantity is represented by the area under a velocity–time graph?',
          options: ['Acceleration', 'Displacement', 'Net Force', 'Momentum'],
          correctAnswer: 'Displacement',
          gradingRubric: 'Exact match: Displacement (2 marks).',
          maxMarks: 2,
        },
        {
          id: 'q_phy_2',
          orderIndex: 2,
          questionType: 'TRUE_FALSE',
          prompt: 'An object moving at constant speed in a circular path has zero acceleration.',
          options: ['True', 'False'],
          correctAnswer: 'False',
          gradingRubric: 'Exact match: False — direction of velocity continuously changes, producing centripetal acceleration (2 marks).',
          maxMarks: 2,
        },
        {
          id: 'q_phy_3',
          orderIndex: 3,
          questionType: 'FILL_BLANK',
          prompt: 'A 4 kg trolley experiences a net horizontal force of 12 N. Its acceleration is ____ m/s².',
          options: [],
          correctAnswer: '3',
          gradingRubric: 'Award 2 marks for 3 or 3 m/s² using a = F / m = 12 / 4.',
          maxMarks: 2,
        },
        {
          id: 'q_phy_4',
          orderIndex: 4,
          questionType: 'SHORT_ANSWER',
          prompt:
            'Explain, using Newton’s First and Second Laws, why wearing a seat belt reduces injury during a sudden vehicle stop.',
          options: [],
          correctAnswer:
            'By Newton’s First Law, a passenger tends to continue moving forward at constant velocity when the car decelerates abruptly. A seat belt applies a restraining force over a slightly longer stopping time, reducing peak deceleration and therefore lowering the impact force (F = ma = Δp/Δt) on the passenger.',
          gradingRubric:
            '2 marks for referencing inertia / Newton’s 1st Law (tendency to stay in motion); 2 marks for explaining increased stopping time / distance lowers deceleration; 1 mark for connecting smaller deceleration to smaller impact force via F = ma.',
          maxMarks: 5,
        },
        {
          id: 'q_phy_5',
          orderIndex: 5,
          questionType: 'SHORT_ANSWER',
          prompt:
            'A cyclist accelerates uniformly from rest to 10 m/s in 5 seconds, then maintains constant velocity for 8 seconds. Calculate the total distance traveled.',
          options: [],
          correctAnswer:
            'Phase 1 (acceleration): d1 = 0.5 × 10 × 5 = 25 m. Phase 2 (constant velocity): d2 = 10 × 8 = 80 m. Total distance = 25 + 80 = 105 m.',
          gradingRubric:
            '1.5 marks for correct acceleration phase distance (25 m); 1.5 marks for constant velocity phase distance (80 m); 1 mark for final sum (105 m) with SI unit.',
          maxMarks: 4,
        },
      ],
    },
    {
      id: 'tst_eng10_rhetoric',
      title: 'Rhetorical Analysis & Modern Prose Quiz',
      subjectId: 'sub_eng10',
      subjectCode: 'ENG-10',
      subjectName: 'English Literature & Composition',
      sectionId: 'sec_g10_a',
      sectionLabel: 'Grade 10 — O-Level · Cedar (A)',
      gradeName: 'Grade 10 — O-Level',
      teacherId: 'usr_teacher_2',
      teacherName: 'Tariq Mahmood',
      termName: 'Autumn Term 2026',
      topic: 'Ethos, Pathos, Logos & Unseen Prose Commentary',
      difficulty: 'MEDIUM',
      instructions: 'Answer concisely and support textual claims with precise terminology.',
      durationMinutes: 25,
      totalMarks: 10,
      status: 'LOCKED',
      isAiAssisted: false,
      resultsReleased: true,
      createdAt: '2026-12-08T09:00:00.000Z',
      updatedAt: '2026-12-14T15:00:00.000Z',
      questions: [
        {
          id: 'q_eng_1',
          orderIndex: 1,
          questionType: 'MCQ',
          prompt: 'Which rhetorical appeal establishes the speaker’s credibility and moral authority?',
          options: ['Ethos', 'Pathos', 'Logos', 'Anaphora'],
          correctAnswer: 'Ethos',
          gradingRubric: 'Exact match: Ethos (2 marks).',
          maxMarks: 2,
        },
        {
          id: 'q_eng_2',
          orderIndex: 2,
          questionType: 'TRUE_FALSE',
          prompt: 'Anaphora refers to the deliberate repetition of a word or phrase at the start of successive clauses.',
          options: ['True', 'False'],
          correctAnswer: 'True',
          gradingRubric: 'Exact match: True (2 marks).',
          maxMarks: 2,
        },
        {
          id: 'q_eng_3',
          orderIndex: 3,
          questionType: 'SHORT_ANSWER',
          prompt:
            'Briefly explain how contrasting short declarative sentences with long periodic sentences affects pacing in narrative prose.',
          options: [],
          correctAnswer:
            'Long periodic sentences build suspense, rhythm, and descriptive richness by delaying the main clause, whereas sudden short declarative sentences accelerate pacing and deliver sharp emotional or dramatic emphasis.',
          gradingRubric:
            '3 marks for explaining the suspense/accumulation effect of long periodic syntax; 3 marks for contrasting with the abrupt emphasis/pace shift of short declarative sentences.',
          maxMarks: 6,
        },
      ],
    },
    {
      id: 'tst_sci08_robotics',
      title: 'Draft Quiz: Robotics Sensors & Control Loops',
      subjectId: 'sub_sci08',
      subjectCode: 'SCI-08',
      subjectName: 'Integrated Sciences & Robotics',
      sectionId: 'sec_g8_a',
      sectionLabel: 'Grade 8 — Middle School · Oak (A)',
      gradeName: 'Grade 8 — Middle School',
      teacherId: 'usr_teacher_1',
      teacherName: 'Dr. Hannah Brooks',
      termName: 'Autumn Term 2026',
      topic: 'Ultrasonic Sensors, Infrared Line Following & Feedback Loops',
      difficulty: 'EASY',
      instructions: 'Complete all questions independently. Diagrams may be described in text.',
      durationMinutes: 20,
      totalMarks: 9,
      status: 'DRAFT',
      isAiAssisted: true,
      resultsReleased: false,
      createdAt: '2026-12-19T14:20:00.000Z',
      updatedAt: '2026-12-19T14:20:00.000Z',
      questions: [
        {
          id: 'q_sci_1',
          orderIndex: 1,
          questionType: 'MCQ',
          prompt: 'Which physical wave does an ultrasonic distance sensor emit to measure obstacles?',
          options: ['High-frequency sound waves', 'Visible red light', 'Radio waves', 'X-rays'],
          correctAnswer: 'High-frequency sound waves',
          gradingRubric: 'Exact match: High-frequency sound waves (2 marks).',
          maxMarks: 2,
        },
        {
          id: 'q_sci_2',
          orderIndex: 2,
          questionType: 'TRUE_FALSE',
          prompt: 'A closed-loop control system uses sensor feedback to adjust actuator behavior continuously.',
          options: ['True', 'False'],
          correctAnswer: 'True',
          gradingRubric: 'Exact match: True (2 marks).',
          maxMarks: 2,
        },
        {
          id: 'q_sci_3',
          orderIndex: 3,
          questionType: 'SHORT_ANSWER',
          prompt: 'Describe how an infrared line-following robot detects when it drifts off a dark tape track.',
          options: [],
          correctAnswer:
            'The IR emitter shines infrared light onto the floor. Dark tape absorbs most IR light while the light floor reflects it back to the photodiode; when reflected signal changes on one side sensor, the controller slows or reverses the opposite motor to steer back onto the line.',
          gradingRubric:
            '2 marks for IR reflection difference between dark line and light surface; 3 marks for feedback steering correction by motors.',
          maxMarks: 5,
        },
      ],
    },
  ];

  // Seed submissions:
  // 1) Clara Bennett & Omar Siddiqui already submitted PHY-10 Kinematics (pending subjective teacher grading + AI grading assist!)
  //    Amina Farooq has NOT taken PHY-10 yet so signing in as Amina lets you take a live timed test!
  // 2) Amina Farooq has a RELEASED graded submission for ENG-10 Rhetoric so she can inspect feedback immediately!
  const testSubmissions: TestSubmissionItem[] = [
    {
      id: 'subm_clara_phy10',
      testId: 'tst_phy10_kinematics',
      studentId: 'usr_student_3',
      studentName: 'Clara Bennett',
      rollNumber: 'CS-26-1003',
      mode: 'ONLINE',
      status: 'SUBMITTED',
      startedAt: '2026-12-19T09:00:00.000Z',
      submittedAt: '2026-12-19T09:24:00.000Z',
      releasedAt: null,
      totalScore: 4,
      totalMarks: 15,
      percentage: 26.7,
      answers: [
        {
          questionId: 'q_phy_1',
          studentAnswer: 'Displacement',
          isAutoGraded: true,
          teacherApprovedScore: 2,
          teacherFeedback: 'Auto-graded MCQ (Correct).',
          approvedAt: '2026-12-19T09:24:00.000Z',
        },
        {
          questionId: 'q_phy_2',
          studentAnswer: 'False',
          isAutoGraded: true,
          teacherApprovedScore: 2,
          teacherFeedback: 'Auto-graded True/False (Correct).',
          approvedAt: '2026-12-19T09:24:00.000Z',
        },
        {
          questionId: 'q_phy_3',
          studentAnswer: '3 m/s²',
          isAutoGraded: false,
          teacherApprovedScore: null,
        },
        {
          questionId: 'q_phy_4',
          studentAnswer:
            'Because of inertia (Newton’s First Law), your body keeps moving forward when the car brakes hard. The seat belt stretches slightly to increase the time taken to stop, which lowers deceleration and reduces the force on your chest according to F = ma.',
          isAutoGraded: false,
          teacherApprovedScore: null,
        },
        {
          questionId: 'q_phy_5',
          studentAnswer:
            'First 5s triangle area = 1/2 * 5 * 10 = 25 m. Next 8s rectangle area = 8 * 10 = 80 m. Total distance = 105 m.',
          isAutoGraded: false,
          teacherApprovedScore: null,
        },
      ],
    },
    {
      id: 'subm_omar_phy10',
      testId: 'tst_phy10_kinematics',
      studentId: 'usr_student_4',
      studentName: 'Omar Siddiqui',
      rollNumber: 'CS-26-1004',
      mode: 'ONLINE',
      status: 'SUBMITTED',
      startedAt: '2026-12-19T09:05:00.000Z',
      submittedAt: '2026-12-19T09:29:00.000Z',
      releasedAt: null,
      totalScore: 2,
      totalMarks: 15,
      percentage: 13.3,
      answers: [
        {
          questionId: 'q_phy_1',
          studentAnswer: 'Displacement',
          isAutoGraded: true,
          teacherApprovedScore: 2,
          teacherFeedback: 'Auto-graded MCQ (Correct).',
          approvedAt: '2026-12-19T09:29:00.000Z',
        },
        {
          questionId: 'q_phy_2',
          studentAnswer: 'True',
          isAutoGraded: true,
          teacherApprovedScore: 0,
          teacherFeedback: 'Auto-graded True/False (Incorrect — expected False).',
          approvedAt: '2026-12-19T09:29:00.000Z',
        },
        {
          questionId: 'q_phy_3',
          studentAnswer: '3',
          isAutoGraded: false,
          teacherApprovedScore: null,
        },
        {
          questionId: 'q_phy_4',
          studentAnswer:
            'The seat belt stops you from hitting the windshield because your body keeps moving forward due to inertia.',
          isAutoGraded: false,
          teacherApprovedScore: null,
        },
        {
          questionId: 'q_phy_5',
          studentAnswer: '10 * 5 = 50 m and 10 * 8 = 80 m so total = 130 m.',
          isAutoGraded: false,
          teacherApprovedScore: null,
        },
      ],
    },
    {
      id: 'subm_amina_eng10',
      testId: 'tst_eng10_rhetoric',
      studentId: 'usr_student_1',
      studentName: 'Amina Farooq',
      rollNumber: 'CS-26-1001',
      mode: 'ONLINE',
      status: 'RELEASED',
      startedAt: '2026-12-12T10:00:00.000Z',
      submittedAt: '2026-12-12T10:21:00.000Z',
      releasedAt: '2026-12-14T15:00:00.000Z',
      totalScore: 9.5,
      totalMarks: 10,
      percentage: 95,
      teacherComment: 'Exemplary rhetorical analysis with crisp syntax commentary.',
      answers: [
        {
          questionId: 'q_eng_1',
          studentAnswer: 'Ethos',
          isAutoGraded: true,
          teacherApprovedScore: 2,
          teacherFeedback: 'Correct.',
          approvedAt: '2026-12-14T14:30:00.000Z',
        },
        {
          questionId: 'q_eng_2',
          studentAnswer: 'True',
          isAutoGraded: true,
          teacherApprovedScore: 2,
          teacherFeedback: 'Correct.',
          approvedAt: '2026-12-14T14:30:00.000Z',
        },
        {
          questionId: 'q_eng_3',
          studentAnswer:
            'Long periodic sentences suspend the reader’s anticipation by layering subordinate details before the main verb, creating a measured, reflective tempo. Following them with a short declarative sentence breaks that rhythm abruptly to underscore a pivotal turning point.',
          isAutoGraded: false,
          aiSuggestedScore: 5.5,
          aiFeedback:
            'Clearly articulates both suspense/delay in periodic sentences and the rhythmic contrast of short declarative clauses. Including a brief textual example would make it a full 6/6.',
          teacherApprovedScore: 5.5,
          teacherFeedback:
            'Strong command of syntactic pacing. Next time anchor the contrast with a concrete quotation from the set text.',
          approvedAt: '2026-12-14T14:40:00.000Z',
        },
      ],
    },
  ];

  const studyResources: StudyResourceItem[] = [
    {
      id: 'res_1',
      title: 'Kinematics & Velocity-Time Graph Revision Booklet',
      description:
        'Worked graphical derivation sheets, SI unit checklists, and past O-Level mechanics drills for Grade 10 Cedar.',
      subjectCode: 'PHY-10',
      subjectName: 'Physics & Experimental Mechanics',
      sectionId: 'sec_g10_a',
      sectionLabel: 'Grade 10 — O-Level · Cedar (A)',
      teacherId: 'usr_teacher_1',
      teacherName: 'Dr. Hannah Brooks',
      resourceType: 'STUDY_NOTES',
      externalUrl: 'https://openstax.org/books/college-physics-2e/pages/2-introduction-to-one-dimensional-kinematics',
      publishedAt: '2026-12-10T08:00:00.000Z',
    },
    {
      id: 'res_2',
      title: 'Week 14 Lesson Plan: Optics & Thin Lens Lab',
      description:
        'Lab bench setup, ray-box safety protocol, and focal-length graphing criteria.',
      subjectCode: 'PHY-10',
      subjectName: 'Physics & Experimental Mechanics',
      sectionId: 'sec_g10_a',
      sectionLabel: 'Grade 10 — O-Level · Cedar (A)',
      teacherId: 'usr_teacher_1',
      teacherName: 'Dr. Hannah Brooks',
      resourceType: 'LESSON_PLAN',
      publishedAt: '2026-12-16T09:15:00.000Z',
    },
    {
      id: 'res_3',
      title: 'Close Reading Toolkit: Rhetoric & Syntax Analysis',
      description:
        'Annotated excerpts demonstrating ethos, pathos, logos, periodic sentences, and narrative voice.',
      subjectCode: 'ENG-10',
      subjectName: 'English Literature & Composition',
      sectionId: 'sec_g10_a',
      sectionLabel: 'Grade 10 — O-Level · Cedar (A)',
      teacherId: 'usr_teacher_2',
      teacherName: 'Tariq Mahmood',
      resourceType: 'SLIDES',
      publishedAt: '2026-12-11T10:30:00.000Z',
    },
    {
      id: 'res_4',
      title: 'Robotics Sensor Calibration Worksheet (Grade 8)',
      description: 'Ultrasonic and IR line-following thresholds table for Oak (A) lab teams.',
      subjectCode: 'SCI-08',
      subjectName: 'Integrated Sciences & Robotics',
      sectionId: 'sec_g8_a',
      sectionLabel: 'Grade 8 — Middle School · Oak (A)',
      teacherId: 'usr_teacher_1',
      teacherName: 'Dr. Hannah Brooks',
      resourceType: 'WORKSHEET',
      publishedAt: '2026-12-17T11:00:00.000Z',
    },
  ];

  const homeworkAssignments: HomeworkAssignmentItem[] = [
    {
      id: 'hw_1',
      title: 'Experimental Error & Pendulum Lab Report',
      description:
        'Plot T² against length L from your Tuesday lab readings, compute gravitational acceleration g from the gradient, and discuss two systematic error sources.',
      subjectCode: 'PHY-10',
      subjectName: 'Physics & Experimental Mechanics',
      sectionId: 'sec_g10_a',
      sectionLabel: 'Grade 10 — O-Level · Cedar (A)',
      teacherId: 'usr_teacher_1',
      teacherName: 'Dr. Hannah Brooks',
      dueDate: '2026-12-30',
      maxMarks: 20,
      createdAt: '2026-12-18T11:00:00.000Z',
    },
    {
      id: 'hw_2',
      title: 'Comparative Rhetoric Essay (600 Words)',
      description:
        'Compare how two speeches from the Term Anthology deploy ethos and structural repetition to persuade skeptical audiences.',
      subjectCode: 'ENG-10',
      subjectName: 'English Literature & Composition',
      sectionId: 'sec_g10_a',
      sectionLabel: 'Grade 10 — O-Level · Cedar (A)',
      teacherId: 'usr_teacher_2',
      teacherName: 'Tariq Mahmood',
      dueDate: '2026-12-28',
      maxMarks: 25,
      createdAt: '2026-12-14T13:00:00.000Z',
    },
    {
      id: 'hw_3',
      title: 'Line-Follower PID Pseudocode Draft',
      description:
        'Write a clear flowchart or pseudocode describing how your two IR sensors steer the chassis through a 90-degree curve.',
      subjectCode: 'SCI-08',
      subjectName: 'Integrated Sciences & Robotics',
      sectionId: 'sec_g8_a',
      sectionLabel: 'Grade 8 — Middle School · Oak (A)',
      teacherId: 'usr_teacher_1',
      teacherName: 'Dr. Hannah Brooks',
      dueDate: '2026-12-29',
      maxMarks: 15,
      createdAt: '2026-12-19T12:00:00.000Z',
    },
  ];

  const homeworkSubmissions: HomeworkSubmissionItem[] = [
    {
      id: 'hwsub_1',
      assignmentId: 'hw_2',
      studentId: 'usr_student_1',
      studentName: 'Amina Farooq',
      rollNumber: 'CS-26-1001',
      notes:
        'Completed comparative analysis focusing on ethos-building openings and anaphoric cadence across both speeches.',
      status: 'REVIEWED',
      score: 23,
      teacherRemarks: 'Lucid comparative structure and compelling textual evidence. Well done, Amina.',
      submittedAt: '2026-12-19T16:40:00.000Z',
      reviewedAt: '2026-12-20T08:30:00.000Z',
    },
    {
      id: 'hwsub_2',
      assignmentId: 'hw_1',
      studentId: 'usr_student_3',
      studentName: 'Clara Bennett',
      rollNumber: 'CS-26-1003',
      notes:
        'Attached T² vs L table. Computed g = 9.76 m/s² from gradient; discussed reaction-time parallax and air drag.',
      status: 'SUBMITTED',
      score: null,
      submittedAt: '2026-12-21T14:15:00.000Z',
      reviewedAt: null,
    },
  ];

  return {
    ledgerColumns,
    ledgerEntries,
    tests: [...buildRich30QuestionAssessments(), ...tests],
    testSubmissions,
    studyResources,
    homeworkAssignments,
    homeworkSubmissions,
    aiUsage: [],
    publishedResultCards: buildSeedPublishedResultCards(),
    meritPoints: build20MeritPointSeed(),
  };
}
