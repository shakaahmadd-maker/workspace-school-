import type { FullTestItem } from '../shared/phase3Types.ts';

/**
 * 30 Rich Assessment Questions across 3 dedicated assessments:
 * 1) 10 Image-Based Quizizz-Style Questions (QUIZIZZ_VISUAL)
 * 2) 10 Image-Labeling Short Questions with interactive pin markers (IMAGE_LABELING)
 * 3) 10 Long Analytical Questions across Math, Science, Social Studies & Extra (LONG_ANALYTICAL)
 */
export function buildRich30QuestionAssessments(): FullTestItem[] {
  const created = '2026-12-21T08:00:00.000Z';

  // ============================================================================
  // SET 1: 10 IMAGE-BASED QUIZIZZ-STYLE QUESTIONS
  // ============================================================================
  const quizizzVisualTest: FullTestItem = {
    id: 'tst_quizizz_visual_10',
    title: 'Visual Mastery Quizizz Challenge: Science, Math & World Heritage',
    subjectId: 'sub_phy10',
    subjectCode: 'STEM-10',
    subjectName: 'Integrated STEM & Visual Reasoning',
    sectionId: 'sec_g10_a',
    sectionLabel: 'Grade 10 — O-Level · Cedar (A)',
    gradeName: 'Grade 10 — O-Level',
    teacherId: 'usr_teacher_1',
    teacherName: 'Dr. Hannah Brooks',
    termName: 'Autumn Term 2026',
    topic: 'Visual Recognition across Biology, Physics, Astronomy, Geography & Logic',
    difficulty: 'MEDIUM',
    testFormat: 'QUIZIZZ_VISUAL',
    instructions:
      'Examine each high-resolution diagram carefully and choose the best answer. Use keys 1–4 for fast selection and flag any item to revisit before submitting.',
    durationMinutes: 20,
    totalMarks: 20,
    status: 'PUBLISHED',
    isAiAssisted: false,
    resultsReleased: false,
    createdAt: created,
    updatedAt: created,
    questions: [
      {
        id: 'qv_1',
        orderIndex: 1,
        questionType: 'MCQ',
        subjectTag: 'Biology',
        imageUrl: 'visual://plant_cell',
        imageCaption: 'Cutaway view of a eukaryotic plant cell.',
        prompt:
          'In the plant cell cutaway shown above, which bright green disc-stacked organelle captures sunlight to synthesize glucose via photosynthesis?',
        options: ['Chloroplast', 'Central Vacuole', 'Golgi Apparatus', 'Mitochondrion'],
        correctAnswer: 'Chloroplast',
        hint: 'Look for the green oval organelles containing stacked thylakoid grana.',
        explanation:
          'Chloroplasts contain chlorophyll pigments inside thylakoid stacks that convert light energy into chemical energy.',
        gradingRubric: 'Exact match: Chloroplast (2 marks).',
        maxMarks: 2,
      },
      {
        id: 'qv_2',
        orderIndex: 2,
        questionType: 'MCQ',
        subjectTag: 'Human Biology',
        imageUrl: 'visual://human_heart',
        imageCaption: 'Anatomical cross-section of the human heart.',
        prompt:
          'Which large red arched blood vessel at the top of this heart diagram pumps oxygenated blood from the left ventricle to the entire systemic circulation?',
        options: ['Aorta', 'Superior Vena Cava', 'Pulmonary Artery', 'Coronary Sinus'],
        correctAnswer: 'Aorta',
        hint: 'It is the thickest-walled arterial arch leaving the left side of the heart.',
        explanation:
          'The aorta carries oxygen-rich blood under high pressure from the left ventricle to the body.',
        gradingRubric: 'Exact match: Aorta (2 marks).',
        maxMarks: 2,
      },
      {
        id: 'qv_3',
        orderIndex: 3,
        questionType: 'MCQ',
        subjectTag: 'Astronomy',
        imageUrl: 'visual://solar_system',
        imageCaption: 'Planetary order and orbital belts of the Solar System.',
        prompt:
          'Observe the asteroid belt separating the inner rocky planets from the outer gas giants. Between which two planets is this belt located?',
        options: ['Mars and Jupiter', 'Earth and Mars', 'Jupiter and Saturn', 'Venus and Earth'],
        correctAnswer: 'Mars and Jupiter',
        hint: 'Count outward from the Sun: Mercury (1), Venus (2), Earth (3), Mars (4), then the belt.',
        explanation:
          'The main asteroid belt orbits between Mars (4th planet) and Jupiter (5th planet).',
        gradingRubric: 'Exact match: Mars and Jupiter (2 marks).',
        maxMarks: 2,
      },
      {
        id: 'qv_4',
        orderIndex: 4,
        questionType: 'MCQ',
        subjectTag: 'Earth Science',
        imageUrl: 'visual://water_cycle',
        imageCaption: 'Hydrological exchange between ocean, atmosphere, mountains, and aquifers.',
        prompt:
          'Which process shown rising as pale mist above the sunlit ocean converts liquid seawater into atmospheric water vapor?',
        options: ['Evaporation', 'Precipitation', 'Infiltration', 'Sublimation'],
        correctAnswer: 'Evaporation',
        hint: 'Solar thermal energy heats the surface water until molecules escape as gas.',
        explanation:
          'Evaporation drives roughly 86% of global atmospheric moisture from ocean surfaces.',
        gradingRubric: 'Exact match: Evaporation (2 marks).',
        maxMarks: 2,
      },
      {
        id: 'qv_5',
        orderIndex: 5,
        questionType: 'MCQ',
        subjectTag: 'World History',
        imageUrl: 'visual://world_landmarks',
        imageCaption: 'Old Kingdom royal monuments along the Giza Plateau.',
        prompt:
          'Built near the Nile Delta during Egypt’s Old Kingdom, which pharaoh commissioned the largest pyramid shown at the center of this plateau?',
        options: ['Pharaoh Khufu', 'Pharaoh Tutankhamun', 'Emperor Augustus', 'Emperor Shah Jahan'],
        correctAnswer: 'Pharaoh Khufu',
        hint: 'This Fourth Dynasty ruler is also known by the Greek name Cheops.',
        explanation:
          'The Great Pyramid of Giza was constructed around 2570 BCE as the tomb of Pharaoh Khufu.',
        gradingRubric: 'Exact match: Pharaoh Khufu (2 marks).',
        maxMarks: 2,
      },
      {
        id: 'qv_6',
        orderIndex: 6,
        questionType: 'MCQ',
        subjectTag: 'Lab Optics',
        imageUrl: 'visual://microscope',
        imageCaption: 'Compound binocular optical laboratory microscope.',
        prompt:
          'If the eyepiece lens magnifies 10× and the selected brass objective lens on the revolving nosepiece magnifies 40×, what is the total specimen magnification?',
        options: ['400×', '50×', '40×', '4,000×'],
        correctAnswer: '400×',
        hint: 'Total magnification equals eyepiece power multiplied by objective power.',
        explanation: '10× ocular magnification × 40× objective lens = 400× total magnification.',
        gradingRubric: 'Exact match: 400× (2 marks).',
        maxMarks: 2,
      },
      {
        id: 'qv_7',
        orderIndex: 7,
        questionType: 'MCQ',
        subjectTag: 'Physics',
        imageUrl: 'svg://electric_circuit',
        imageCaption: 'DC circuit featuring two identical 6 Ω resistors wired in parallel.',
        prompt:
          'In the circuit schematic above, two 6 Ω resistors (R₁ and R₂) are connected in parallel. What is their combined equivalent resistance?',
        options: ['3 Ω', '12 Ω', '6 Ω', '1.5 Ω'],
        correctAnswer: '3 Ω',
        hint: 'Use 1/R_eq = 1/R₁ + 1/R₂ for parallel branches.',
        explanation: '1/R_eq = 1/6 + 1/6 = 2/6 = 1/3, so R_eq = 3 Ω.',
        gradingRubric: 'Exact match: 3 Ω (2 marks).',
        maxMarks: 2,
      },
      {
        id: 'qv_8',
        orderIndex: 8,
        questionType: 'MCQ',
        subjectTag: 'Physics Optics',
        imageUrl: 'svg://prism_refraction',
        imageCaption: 'Dispersion of white light through an equilateral glass prism.',
        prompt:
          'Examine the emerging visible spectrum. Which color of light bends (refracts) the MOST because it travels slowest in glass?',
        options: ['Violet', 'Red', 'Yellow', 'Orange'],
        correctAnswer: 'Violet',
        hint: 'Shorter wavelengths experience a higher refractive index in optical glass.',
        explanation:
          'Violet light has the shortest wavelength in the visible spectrum and therefore undergoes maximum refraction.',
        gradingRubric: 'Exact match: Violet (2 marks).',
        maxMarks: 2,
      },
      {
        id: 'qv_9',
        orderIndex: 9,
        questionType: 'MCQ',
        subjectTag: 'Mathematics',
        imageUrl: 'svg://quadratic_graph',
        imageCaption: 'Coordinate plot of f(x) = x² − 4x + 3 with symmetry axis.',
        prompt:
          'From the parabola f(x) = x² − 4x + 3 plotted above, what are the coordinates of the minimum turning point (red vertex dot)?',
        options: ['(2, −1)', '(1, 0)', '(0, 3)', '(3, −1)'],
        correctAnswer: '(2, −1)',
        hint: 'Find x = −b / 2a along the dashed gold axis of symmetry, then substitute into f(x).',
        explanation: 'At x = 2, f(2) = 4 − 8 + 3 = −1, placing the vertex at (2, −1).',
        gradingRubric: 'Exact match: (2, −1) (2 marks).',
        maxMarks: 2,
      },
      {
        id: 'qv_10',
        orderIndex: 10,
        questionType: 'MCQ',
        subjectTag: 'Computer Science',
        imageUrl: 'svg://binary_logic_gates',
        imageCaption: 'Combinational logic diagram with inputs A=1, B=0, C=0.',
        prompt:
          'Trace the binary signals A = 1, B = 0, and C = 0 through the AND, NOT, and OR gates above. What is the final output value Y?',
        options: ['1', '0', 'Undefined', '2'],
        correctAnswer: '1',
        hint: 'Evaluate (A AND B) first, then (NOT C), then combine both with OR.',
        explanation: '(1 AND 0) = 0, while (NOT 0) = 1. Finally, (0 OR 1) = 1.',
        gradingRubric: 'Exact match: 1 (2 marks).',
        maxMarks: 2,
      },
    ],
  };

  // ============================================================================
  // SET 2: 10 IMAGE-LABELING SHORT QUESTIONS (Interactive Pin Markers A, B, C)
  // ============================================================================
  const imageLabelingTest: FullTestItem = {
    id: 'tst_image_labeling_10',
    title: 'Diagram Labeling & Visual Short-Answer Lab (10 Illustrated Plates)',
    subjectId: 'sub_phy10',
    subjectCode: 'LAB-10',
    subjectName: 'Visual Sciences, Geography & Engineering Diagrams',
    sectionId: 'sec_g10_a',
    sectionLabel: 'Grade 10 — O-Level · Cedar (A)',
    gradeName: 'Grade 10 — O-Level',
    teacherId: 'usr_teacher_1',
    teacherName: 'Dr. Hannah Brooks',
    termName: 'Autumn Term 2026',
    topic: 'Interactive Diagram Labeling across Cell Biology, Anatomy, Geology, Optics & Economics',
    difficulty: 'MEDIUM',
    testFormat: 'IMAGE_LABELING',
    instructions:
      'Click each glowing pin (A, B, C) on the diagram and type the exact scientific, mathematical, or geographic label in the matching box. Spelling clarity matters.',
    durationMinutes: 25,
    totalMarks: 30,
    status: 'PUBLISHED',
    isAiAssisted: false,
    resultsReleased: false,
    createdAt: created,
    updatedAt: created,
    questions: [
      {
        id: 'ql_1',
        orderIndex: 1,
        questionType: 'IMAGE_LABEL',
        subjectTag: 'Biology',
        imageUrl: 'visual://plant_cell',
        imageCaption: 'Plate 1 — Eukaryotic Plant Cell Structure.',
        prompt: 'Identify the three organelles pinned A, B, and C on this plant cell diagram.',
        labelPoints: [
          { id: 'lp_1a', marker: 'A', x: 58, y: 24, expectedLabel: 'Nucleus' },
          { id: 'lp_1b', marker: 'B', x: 43, y: 50, expectedLabel: 'Central Vacuole' },
          { id: 'lp_1c', marker: 'C', x: 30, y: 27, expectedLabel: 'Chloroplast' },
        ],
        correctAnswer: 'A: Nucleus | B: Central Vacuole | C: Chloroplast',
        hint: 'A stores DNA, B regulates turgor pressure, and C performs photosynthesis.',
        gradingRubric: '1 mark each for accurate identification of A (Nucleus), B (Central Vacuole), and C (Chloroplast).',
        maxMarks: 3,
      },
      {
        id: 'ql_2',
        orderIndex: 2,
        questionType: 'IMAGE_LABEL',
        subjectTag: 'Human Anatomy',
        imageUrl: 'visual://human_heart',
        imageCaption: 'Plate 2 — Mammalian Cardiac Chambers & Great Vessels.',
        prompt: 'Label the three anatomical structures marked A, B, and C on the human heart.',
        labelPoints: [
          { id: 'lp_2a', marker: 'A', x: 50, y: 18, expectedLabel: 'Aorta' },
          { id: 'lp_2b', marker: 'B', x: 35, y: 50, expectedLabel: 'Right Atrium' },
          { id: 'lp_2c', marker: 'C', x: 64, y: 68, expectedLabel: 'Left Ventricle' },
        ],
        correctAnswer: 'A: Aorta | B: Right Atrium | C: Left Ventricle',
        hint: 'Remember anatomical left/right is reversed when viewing a diagram from the front.',
        gradingRubric: '1 mark each for A (Aorta), B (Right Atrium), C (Left Ventricle).',
        maxMarks: 3,
      },
      {
        id: 'ql_3',
        orderIndex: 3,
        questionType: 'IMAGE_LABEL',
        subjectTag: 'Astronomy',
        imageUrl: 'visual://solar_system',
        imageCaption: 'Plate 3 — Planetary Arrangement in the Solar System.',
        prompt: 'Name the three celestial bodies pinned A, B, and C along the orbital plane.',
        labelPoints: [
          { id: 'lp_3a', marker: 'A', x: 36, y: 50, expectedLabel: 'Earth' },
          { id: 'lp_3b', marker: 'B', x: 59, y: 50, expectedLabel: 'Jupiter' },
          { id: 'lp_3c', marker: 'C', x: 75, y: 49, expectedLabel: 'Saturn' },
        ],
        correctAnswer: 'A: Earth | B: Jupiter | C: Saturn',
        hint: 'A is the third planet (blue oceans), B is the largest banded planet, C has prominent golden rings.',
        gradingRubric: '1 mark each for Earth, Jupiter, and Saturn.',
        maxMarks: 3,
      },
      {
        id: 'ql_4',
        orderIndex: 4,
        questionType: 'IMAGE_LABEL',
        subjectTag: 'Geography',
        imageUrl: 'visual://water_cycle',
        imageCaption: 'Plate 4 — Hydrological Cycle Processes.',
        prompt: 'Label the three stages of the water cycle indicated by pins A, B, and C.',
        labelPoints: [
          { id: 'lp_4a', marker: 'A', x: 82, y: 48, expectedLabel: 'Evaporation' },
          { id: 'lp_4b', marker: 'B', x: 67, y: 21, expectedLabel: 'Condensation' },
          { id: 'lp_4c', marker: 'C', x: 24, y: 26, expectedLabel: 'Precipitation' },
        ],
        correctAnswer: 'A: Evaporation | B: Condensation | C: Precipitation',
        hint: 'A rises from sea, B forms clouds, C falls as rain over the mountains.',
        gradingRubric: '1 mark each for Evaporation, Condensation, and Precipitation.',
        maxMarks: 3,
      },
      {
        id: 'ql_5',
        orderIndex: 5,
        questionType: 'IMAGE_LABEL',
        subjectTag: 'Lab Skills',
        imageUrl: 'visual://microscope',
        imageCaption: 'Plate 5 — Compound Optical Microscope Parts.',
        prompt: 'Identify the three laboratory microscope parts tagged A, B, and C.',
        labelPoints: [
          { id: 'lp_5a', marker: 'A', x: 33, y: 18, expectedLabel: 'Eyepiece' },
          { id: 'lp_5b', marker: 'B', x: 52, y: 39, expectedLabel: 'Objective Lens' },
          { id: 'lp_5c', marker: 'C', x: 47, y: 52, expectedLabel: 'Stage' },
        ],
        correctAnswer: 'A: Eyepiece | B: Objective Lens | C: Stage',
        hint: 'You look through A, rotate B to change power, and clamp the glass slide onto C.',
        gradingRubric: '1 mark each for Eyepiece (or Ocular Lens), Objective Lens, and Stage.',
        maxMarks: 3,
      },
      {
        id: 'ql_6',
        orderIndex: 6,
        questionType: 'IMAGE_LABEL',
        subjectTag: 'Geology',
        imageUrl: 'svg://earth_layers',
        imageCaption: 'Plate 6 — Concentric Internal Layers of Earth.',
        prompt: 'Label the three geological strata marked A, B, and C in the cutaway wedge.',
        labelPoints: [
          { id: 'lp_6a', marker: 'A', x: 58, y: 25, expectedLabel: 'Mantle' },
          { id: 'lp_6b', marker: 'B', x: 57, y: 39, expectedLabel: 'Outer Core' },
          { id: 'lp_6c', marker: 'C', x: 53, y: 46, expectedLabel: 'Inner Core' },
        ],
        correctAnswer: 'A: Mantle | B: Outer Core | C: Inner Core',
        hint: 'Moving inward from the thin brown crust: semi-molten A, liquid metallic B, solid iron-nickel C.',
        gradingRubric: '1 mark each for Mantle, Outer Core, and Inner Core.',
        maxMarks: 3,
      },
      {
        id: 'ql_7',
        orderIndex: 7,
        questionType: 'IMAGE_LABEL',
        subjectTag: 'Physics',
        imageUrl: 'svg://electric_circuit',
        imageCaption: 'Plate 7 — Standard Electrical Circuit Symbols.',
        prompt: 'Identify the three electrical components pinned A, B, and C.',
        labelPoints: [
          { id: 'lp_7a', marker: 'A', x: 32, y: 23, expectedLabel: 'Switch' },
          { id: 'lp_7b', marker: 'B', x: 44, y: 75, expectedLabel: 'Ammeter' },
          { id: 'lp_7c', marker: 'C', x: 67, y: 75, expectedLabel: 'Lamp' },
        ],
        correctAnswer: 'A: Switch | B: Ammeter | C: Lamp',
        hint: 'A opens/closes the loop, B measures current in amperes, and C emits light.',
        gradingRubric: '1 mark each for Switch, Ammeter, and Lamp (or Bulb).',
        maxMarks: 3,
      },
      {
        id: 'ql_8',
        orderIndex: 8,
        questionType: 'IMAGE_LABEL',
        subjectTag: 'Biology Optics',
        imageUrl: 'svg://human_eye',
        imageCaption: 'Plate 8 — Optical Pathway of the Human Eye.',
        prompt: 'Label the three eye structures indicated by pins A, B, and C.',
        labelPoints: [
          { id: 'lp_8a', marker: 'A', x: 38, y: 50, expectedLabel: 'Lens' },
          { id: 'lp_8b', marker: 'B', x: 70, y: 50, expectedLabel: 'Retina' },
          { id: 'lp_8c', marker: 'C', x: 82, y: 50, expectedLabel: 'Optic Nerve' },
        ],
        correctAnswer: 'A: Lens | B: Retina | C: Optic Nerve',
        hint: 'A focuses light, B is the photoreceptor screen at the back, and C sends signals to the brain.',
        gradingRubric: '1 mark each for Lens, Retina, and Optic Nerve.',
        maxMarks: 3,
      },
      {
        id: 'ql_9',
        orderIndex: 9,
        questionType: 'IMAGE_LABEL',
        subjectTag: 'Earth Science',
        imageUrl: 'svg://volcano_anatomy',
        imageCaption: 'Plate 9 — Cross-Section of a Composite Stratovolcano.',
        prompt: 'Name the three volcanic features marked A, B, and C.',
        labelPoints: [
          { id: 'lp_9a', marker: 'A', x: 50, y: 18, expectedLabel: 'Ash Cloud' },
          { id: 'lp_9b', marker: 'B', x: 50, y: 56, expectedLabel: 'Main Vent' },
          { id: 'lp_9c', marker: 'C', x: 50, y: 90, expectedLabel: 'Magma Chamber' },
        ],
        correctAnswer: 'A: Ash Cloud | B: Main Vent | C: Magma Chamber',
        hint: 'Molten rock rises from reservoir C through central conduit B and erupts into plume A.',
        gradingRubric: '1 mark each for Ash Cloud/Plume, Main Vent/Conduit, and Magma Chamber.',
        maxMarks: 3,
      },
      {
        id: 'ql_10',
        orderIndex: 10,
        questionType: 'IMAGE_LABEL',
        subjectTag: 'Chemistry',
        imageUrl: 'svg://atom_bohr',
        imageCaption: 'Plate 10 — Bohr Shell Representation of a Carbon-12 Atom.',
        prompt: 'Identify the atomic regions/particles marked A, B, and C.',
        labelPoints: [
          { id: 'lp_10a', marker: 'A', x: 50, y: 50, expectedLabel: 'Nucleus' },
          { id: 'lp_10b', marker: 'B', x: 50, y: 28, expectedLabel: 'Inner Electron' },
          { id: 'lp_10c', marker: 'C', x: 71, y: 50, expectedLabel: 'Valence Electron' },
        ],
        correctAnswer: 'A: Nucleus | B: Inner Electron | C: Valence Electron',
        hint: 'A holds protons and neutrons; B sits in the first shell; C sits in the outermost bonding shell.',
        gradingRubric: '1 mark each for Nucleus, Inner/Core Electron, and Valence/Outer Electron.',
        maxMarks: 3,
      },
    ],
  };

  // ============================================================================
  // SET 3: 10 LONG ANALYTICAL QUESTIONS (Math, Science, Social Studies & Extra)
  // ============================================================================
  const longAnalyticalTest: FullTestItem = {
    id: 'tst_long_comprehensive_10',
    title: 'Comprehensive Long-Answer Paper: Mathematics, Science, Social Studies & Extra',
    subjectId: 'sub_mth10',
    subjectCode: 'EXAM-10',
    subjectName: 'Interdisciplinary Honors Examination',
    sectionId: 'sec_g10_a',
    sectionLabel: 'Grade 10 — O-Level · Cedar (A)',
    gradeName: 'Grade 10 — O-Level',
    teacherId: 'usr_teacher_1',
    teacherName: 'Dr. Hannah Brooks',
    termName: 'Autumn Term 2026',
    topic: 'Structured Problem Solving in Mathematics, Science, Social Studies, Economics & CS',
    difficulty: 'HARD',
    testFormat: 'LONG_ANALYTICAL',
    instructions:
      'Provide well-structured, step-by-step derivations or analytical paragraphs. Use the built-in Math/Science Symbol Toolbar (², √, π, Δ, θ, →) where needed. Each question carries 8 marks.',
    durationMinutes: 60,
    totalMarks: 80,
    status: 'PUBLISHED',
    isAiAssisted: false,
    resultsReleased: false,
    createdAt: created,
    updatedAt: created,
    questions: [
      {
        id: 'qlong_1',
        orderIndex: 1,
        questionType: 'LONG_ESSAY',
        subjectTag: 'Mathematics',
        imageUrl: 'svg://quadratic_graph',
        imageCaption: 'Reference Exhibit 1 — Parabola f(x) = x² − 4x + 3.',
        prompt:
          '[Mathematics · Quadratic Analysis] Given f(x) = x² − 4x + 3: (a) Rewrite f(x) in vertex form a(x − h)² + k by completing the square. (b) Determine the x-intercepts, y-intercept, and line of symmetry. (c) If the graph is translated 3 units up and 2 units left to form g(x), write the simplified equation of g(x) and state whether g(x) has real roots (prove using the discriminant Δ = b² − 4ac).',
        correctAnswer:
          '(a) f(x) = (x − 2)² − 1. (b) Roots at x = 1 and x = 3; y-intercept (0, 3); symmetry axis x = 2. (c) Shifting left 2 replaces x with (x + 2) and up 3 adds 3: g(x) = (x + 2 − 2)² − 1 + 3 = x² + 2. Discriminant Δ = 0² − 4(1)(2) = −8 < 0, therefore g(x) has no real roots.',
        gradingRubric:
          '2 marks for vertex form; 2 marks for roots/intercepts/symmetry; 2 marks for transformed equation g(x) = x² + 2; 2 marks for discriminant proof.',
        maxMarks: 8,
      },
      {
        id: 'qlong_2',
        orderIndex: 2,
        questionType: 'LONG_ESSAY',
        subjectTag: 'Mathematics',
        imageUrl: 'svg://geometry_circle',
        imageCaption: 'Reference Exhibit 2 — Circle O with radius r = 8 cm and tangent at T.',
        prompt:
          '[Mathematics · Circle Theorems & Mensuration] In the circle of radius r = 8 cm with center O, angle QPT = 42° where P, Q, and T lie on the circumference and the green line is tangent at T. (a) Calculate central angle QOT and justify using the Inscribed Angle Theorem. (b) Find the length of minor arc QT and the area of sector OQT (leave answers in terms of π and to 1 decimal place). (c) Explain why angle OTR = 90° and compute the distance from O to a point S on the tangent 15 cm from T.',
        correctAnswer:
          '(a) Central angle QOT = 2 × 42° = 84° (angle at center is twice angle at circumference subtended by same arc). (b) Arc length = (84/360) × 2π(8) = (56/15)π ≈ 11.7 cm; Sector area = (84/360) × π(8²) = (224/15)π ≈ 46.9 cm². (c) A radius drawn to a point of tangency is perpendicular to the tangent (90°). By Pythagoras, OS = √(8² + 15²) = √289 = 17 cm.',
        gradingRubric:
          '2 marks for central angle + theorem statement; 3 marks for arc length and sector area; 3 marks for tangent perpendicularity + 17 cm Pythagoras calculation.',
        maxMarks: 8,
      },
      {
        id: 'qlong_3',
        orderIndex: 3,
        questionType: 'LONG_ESSAY',
        subjectTag: 'Mathematics',
        prompt:
          '[Mathematics · Linear Programming & Rates] A school robotics workshop builds two kits: Rover-A requires 2 hours of assembly and 1 hour of coding ($45 profit), while Drone-B requires 1 hour of assembly and 3 hours of coding ($65 profit). Weekly limits are 40 assembly hours and 45 coding hours. (a) Write all linear inequalities for x (Rover-A) and y (Drone-B). (b) Find the intersection vertex of the two resource constraints algebraically. (c) Evaluate total profit P = 45x + 65y at every feasible corner point to recommend the optimal weekly production plan.',
        correctAnswer:
          '(a) 2x + y ≤ 40, x + 3y ≤ 45, x ≥ 0, y ≥ 0. (b) Solving 2x + y = 40 and x + 3y = 45: from first, y = 40 − 2x → x + 3(40 − 2x) = 45 → −5x = −75 → x = 15, y = 10. (c) Corner points: (0,0) → $0; (20,0) → $900; (0,15) → $975; (15,10) → 45(15) + 65(10) = 675 + 650 = $1,325. Optimal plan: 15 Rover-A and 10 Drone-B kits.',
        gradingRubric:
          '2 marks for constraints; 3 marks for solving intersection (15, 10); 3 marks for evaluating all vertices and identifying $1,325 maximum.',
        maxMarks: 8,
      },
      {
        id: 'qlong_4',
        orderIndex: 4,
        questionType: 'LONG_ESSAY',
        subjectTag: 'Science · Physics',
        imageUrl: 'svg://electric_circuit',
        imageCaption: 'Reference Exhibit 4 — 12V DC Mixed Circuit with R₁ = 6 Ω, R₂ = 6 Ω, and Lamp (R = 3 Ω).',
        prompt:
          '[Science · Physics Electricity] Suppose the lamp in the schematic above has a steady resistance of 3 Ω and the switch is closed. (a) Compute the total equivalent resistance of the entire circuit. (b) Calculate the ammeter reading (total current I) using Ohm’s Law. (c) Determine the voltage drop across the parallel resistor bank vs. the lamp, and compute the total electrical power dissipated by the circuit (P = VI).',
        correctAnswer:
          '(a) Parallel bank R_p = (6×6)/(6+6) = 3 Ω. Total series resistance R_total = R_p + R_lamp = 3 + 3 = 6 Ω. (b) I = V / R_total = 12 / 6 = 2.0 A. (c) Voltage across parallel bank = I × R_p = 2 × 3 = 6 V; voltage across lamp = 2 × 3 = 6 V. Total power P = 12 V × 2 A = 24 W.',
        gradingRubric:
          '2 marks for total resistance (6 Ω); 2 marks for total current (2 A); 2 marks for voltage split (6 V each); 2 marks for power calculation (24 W).',
        maxMarks: 8,
      },
      {
        id: 'qlong_5',
        orderIndex: 5,
        questionType: 'LONG_ESSAY',
        subjectTag: 'Science · Biology',
        imageUrl: 'svg://food_web',
        imageCaption: 'Reference Exhibit 5 — Trophic Energy Pyramid (10% Rule).',
        prompt:
          '[Science · Ecology & Energy Transfer] Refer to the ecological energy pyramid above. (a) Explain why approximately 90% of energy is lost between each trophic level, citing at least three biological mechanisms. (b) Explain why terrestrial ecosystems rarely sustain more than four or five trophic levels. (c) Predict two cascading ecological consequences if a pesticide eliminates 80% of the primary consumers (grasshoppers and deer) in this food web.',
        correctAnswer:
          '(a) Energy is lost via cellular respiration (heat), unconsumed biomass (roots/bones), and egested/excreted waste. (b) Because only ~10% transfers upward, by level 5 available energy (<1 kJ) is too small to support a viable predator population. (c) Producer biomass surges initially due to reduced grazing while secondary consumers (frogs/foxes) suffer sharp population decline, cascading upward to apex predators (eagles).',
        gradingRubric:
          '3 marks for biological heat/respiration/waste mechanisms; 2 marks for trophic length limit explanation; 3 marks for bidirectional trophic cascade analysis.',
        maxMarks: 8,
      },
      {
        id: 'qlong_6',
        orderIndex: 6,
        questionType: 'LONG_ESSAY',
        subjectTag: 'Science · Chemistry',
        imageUrl: 'svg://atom_bohr',
        imageCaption: 'Reference Exhibit 6 — Carbon-12 Atomic Structure.',
        prompt:
          '[Science · Chemical Bonding & Isotopes] Using the Carbon-12 model shown: (a) Explain why carbon has a valency of 4 and forms strong covalent bonds rather than ionic C⁴⁺ or C⁴⁻ ions. (b) Compare the structure and electrical conductivity of two carbon allotropes: diamond and graphite. (c) Define an isotope and explain how Carbon-14 differs from Carbon-12 in subatomic composition and archaeological use.',
        correctAnswer:
          '(a) With 4 valence electrons, gaining or losing 4 electrons requires excessive ionization/electron-repulsion energy, so carbon shares 4 pairs covalently. (b) Diamond has a rigid 3D tetrahedral network with no free electrons (insulator, extremely hard); graphite has layered hexagonal sheets with delocalized π-electrons (conducts electricity, soft/lubricating). (c) Isotopes share proton number (6) but differ in neutrons: Carbon-14 has 8 neutrons vs 6 in C-12, and its radioactive decay enables radiocarbon dating of organic artifacts.',
        gradingRubric:
          '2 marks for covalent bonding energy argument; 3 marks for diamond vs graphite bonding/conductivity; 3 marks for C-14 neutron count and radiocarbon dating.',
        maxMarks: 8,
      },
      {
        id: 'qlong_7',
        orderIndex: 7,
        questionType: 'LONG_ESSAY',
        subjectTag: 'Social Studies · History',
        imageUrl: 'svg://silk_road_trade',
        imageCaption: 'Reference Exhibit 7 — Overland Silk Road & Maritime Spice Corridors.',
        prompt:
          '[Social Studies · World History] Examine the trade map above. (a) Beyond luxury goods like silk and spices, analyze three major cultural, scientific, or technological exchanges transmitted along the Silk Road between East Asia, the Islamic Golden Age, and Europe. (b) Explain how geography (monsoon winds vs. mountain passes) shaped the rise of Indian Ocean maritime ports relative to overland caravans. (c) Evaluate one unintended negative consequence of intensified Eurasian connectivity in the 14th century.',
        correctAnswer:
          '(a) Papermaking and printing moved westward from China; algebraic notation, optics, and astronomy flowed through Baghdad and Samarkand; Buddhism, Islam, and artistic motifs spread across regions. (b) Predictable seasonal monsoon winds allowed larger bulk cargoes (timber, grain, porcelain) faster and cheaper by sea than camel caravans crossing deserts and high mountain passes. (c) Rapid transmission of bubonic plague (Black Death) along trade ports and caravan routes devastated Eurasian populations and transformed feudal labor systems.',
        gradingRubric:
          '3 marks for three specific cultural/scientific exchanges; 3 marks for monsoon vs overland geography comparison; 2 marks for Black Death/economic impact.',
        maxMarks: 8,
      },
      {
        id: 'qlong_8',
        orderIndex: 8,
        questionType: 'LONG_ESSAY',
        subjectTag: 'Social Studies · Economics',
        imageUrl: 'svg://supply_demand',
        imageCaption: 'Reference Exhibit 8 — Rightward Demand Shift from D₁ to D₂.',
        prompt:
          '[Social Studies · Economics & Civics] Using the Supply & Demand diagram above: (a) Identify two non-price determinants that could cause the demand curve for electric bicycles to shift rightward from D₁ to D₂. (b) Trace how the market adjusts from original equilibrium E₁ (P₁, Q₁) to new equilibrium E₂, explaining why a temporary shortage occurs at price P₁. (c) Discuss one government fiscal policy (subsidy or tax) that could shift supply S₁ rightward to make green transit more affordable.',
        correctAnswer:
          '(a) Higher fuel prices for cars (substitute good), rising household incomes, or greater environmental awareness. (b) At P₁ under D₂, quantity demanded exceeds quantity supplied (shortage), bidding prices upward until equilibrium settles at higher price P₂ and higher quantity Q₂ (E₂). (c) A per-unit production subsidy or green R&D tax credit lowers manufacturers’ marginal costs, shifting S₁ rightward and reducing equilibrium price while expanding adoption.',
        gradingRubric:
          '2 marks for valid non-price demand shifters; 3 marks for shortage and price-mechanism adjustment to E₂; 3 marks for policy impact on supply S₁.',
        maxMarks: 8,
      },
      {
        id: 'qlong_9',
        orderIndex: 9,
        questionType: 'LONG_ESSAY',
        subjectTag: 'Extra · Geography & Climate',
        imageUrl: 'visual://water_cycle',
        imageCaption: 'Reference Exhibit 9 — Watershed, Surface Runoff & Aquifer Recharge.',
        prompt:
          '[Extra · Environmental Geography] Refer to the hydrological cutaway above. (a) Contrast how rapid urbanization (impervious asphalt and concrete) alters surface runoff versus aquifer infiltration during heavy storms. (b) Explain the difference between an unconfined aquifer and a confined aquifer in terms of recharge rate and contamination vulnerability. (c) Propose two practical urban engineering measures a city can adopt to restore natural groundwater recharge.',
        correctAnswer:
          '(a) Impervious pavements prevent rainwater percolation, sharply increasing flash surface runoff and flood peaks while starving groundwater tables. (b) Unconfined aquifers sit directly beneath permeable topsoil, recharging quickly but facing high risk from surface pollutants; confined aquifers are sealed beneath impermeable rock strata, recharging slowly from distant highlands but better protected. (c) Permeable paving stones, bioswales/rain gardens, and rainwater harvesting recharge wells.',
        gradingRubric:
          '3 marks for urbanization runoff vs infiltration analysis; 3 marks for unconfined vs confined comparison; 2 marks for two concrete sponge-city solutions.',
        maxMarks: 8,
      },
      {
        id: 'qlong_10',
        orderIndex: 10,
        questionType: 'LONG_ESSAY',
        subjectTag: 'Extra · Computer Science',
        imageUrl: 'svg://binary_logic_gates',
        imageCaption: 'Reference Exhibit 10 — Combinational Boolean Logic Circuit.',
        prompt:
          '[Extra · Computer Science & Digital Logic] Examine the logic circuit above with inputs A, B, and C. (a) Write the exact Boolean expression for output Y in terms of A, B, and C. (b) Construct the complete 8-row truth table for all combinations of (A, B, C) from 000 to 111. (c) Identify the exact input combinations for which output Y = 0 and explain a real-world safety alarm scenario where this circuit logic would be useful.',
        correctAnswer:
          '(a) Y = (A · B) + C̄ (i.e. (A AND B) OR (NOT C)). (b) Truth table: whenever C = 0, Y = 1 (4 rows: 000, 010, 100, 110); when C = 1, Y = 1 only if A=1 and B=1 (111); Y = 0 for 001, 011, and 101. (c) Y = 0 only when C = 1 and NOT(A AND B). Example: a lab fume-hood alarm triggers (Y=1) whenever the safety vent sensor fails (C=0) OR when both temperature (A) and gas (B) exceed thresholds simultaneously.',
        gradingRubric:
          '2 marks for Boolean expression Y = (A·B) + NOT C; 4 marks for accurate 8-row truth table; 2 marks for Y=0 cases and coherent real-world application.',
        maxMarks: 8,
      },
    ],
  };

  return [quizizzVisualTest, imageLabelingTest, longAnalyticalTest];
}
