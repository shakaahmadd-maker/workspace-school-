/**
 * Cornerstone School — Prisma Seed Script (PostgreSQL)
 *
 * Run on Dokploy / local PostgreSQL:
 *   npx prisma migrate deploy
 *   npx prisma db seed
 *
 * Seeded Demo Credentials (Development / Staging):
 *   - Super Admin : admin@cornerstoneschool.edu       / Admin@Cornerstone2026
 *   - Sub-Admin   : registrar@cornerstoneschool.edu   / Registrar@2026
 *   - Teacher 1   : dr.hannah.brooks@cornerstoneschool.edu / Teacher@2026
 *   - Teacher 2   : mr.tariq.mahmood@cornerstoneschool.edu / Teacher@2026
 *   - Student 1   : amina.farooq@student.cornerstoneschool.edu / Student@2026  (Sibling: FAM-FAROOQ-2026)
 *   - Student 2   : zain.farooq@student.cornerstoneschool.edu  / Student@2026  (Sibling: FAM-FAROOQ-2026)
 *   - Student 3   : clara.bennett@student.cornerstoneschool.edu / Student@2026
 *   - Student 4   : omar.siddiqui@student.cornerstoneschool.edu / Student@2026
 *   - Student 5   : maya.lin@student.cornerstoneschool.edu      / Student@2026
 */

import { PrismaClient, Role, PermissionModule, SessionStatus, AcademicStage, TestStatus, QuestionType, AchievementCategory } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Cornerstone School PostgreSQL database...');

  const hash = (pw: string) => bcrypt.hash(pw, 10);

  // 1. Users (1 Super Admin, 1 Sub-Admin, 2 Teachers, 5 Students)
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@cornerstoneschool.edu' },
    update: {},
    create: {
      email: 'admin@cornerstoneschool.edu',
      passwordHash: await hash('Admin@Cornerstone2026'),
      fullName: 'Dr. Eleanor Vance',
      phone: '+1 (555) 210-4001',
      role: Role.SUPER_ADMIN,
    },
  });

  const subAdmin = await prisma.user.upsert({
    where: { email: 'registrar@cornerstoneschool.edu' },
    update: {},
    create: {
      email: 'registrar@cornerstoneschool.edu',
      passwordHash: await hash('Registrar@2026'),
      fullName: 'Marcus Holloway',
      phone: '+1 (555) 210-4002',
      role: Role.SUB_ADMIN,
    },
  });

  const subAdminPerms: Array<{ module: PermissionModule; canRead: boolean; canWrite: boolean; canDelete: boolean }> = [
    { module: PermissionModule.ADMISSIONS, canRead: true, canWrite: true, canDelete: false },
    { module: PermissionModule.ACADEMICS, canRead: true, canWrite: true, canDelete: false },
    { module: PermissionModule.ATTENDANCE, canRead: true, canWrite: true, canDelete: false },
    { module: PermissionModule.FEES, canRead: true, canWrite: true, canDelete: false },
    { module: PermissionModule.CMS, canRead: true, canWrite: true, canDelete: true },
  ];

  for (const perm of subAdminPerms) {
    await prisma.subAdminPermission.upsert({
      where: { userId_module: { userId: subAdmin.id, module: perm.module } },
      update: perm,
      create: { userId: subAdmin.id, ...perm },
    });
  }

  const teacher1 = await prisma.user.upsert({
    where: { email: 'dr.hannah.brooks@cornerstoneschool.edu' },
    update: {},
    create: {
      email: 'dr.hannah.brooks@cornerstoneschool.edu',
      passwordHash: await hash('Teacher@2026'),
      fullName: 'Dr. Hannah Brooks',
      phone: '+1 (555) 210-4110',
      role: Role.TEACHER,
    },
  });

  const teacher2 = await prisma.user.upsert({
    where: { email: 'mr.tariq.mahmood@cornerstoneschool.edu' },
    update: {},
    create: {
      email: 'mr.tariq.mahmood@cornerstoneschool.edu',
      passwordHash: await hash('Teacher@2026'),
      fullName: 'Tariq Mahmood',
      phone: '+1 (555) 210-4111',
      role: Role.TEACHER,
    },
  });

  // 2. Academic Session
  const activeSession = await prisma.academicSession.upsert({
    where: { code: '2026-2027' },
    update: { isActive: true, status: SessionStatus.ACTIVE },
    create: {
      code: '2026-2027',
      name: 'Academic Year 2026–2027',
      startDate: new Date('2026-08-24'),
      endDate: new Date('2027-06-15'),
      status: SessionStatus.ACTIVE,
      isActive: true,
    },
  });

  // 3. Classes, Sections & Subjects
  const grade8 = await prisma.classGrade.upsert({
    where: { code: 'G08' },
    update: {},
    create: {
      code: 'G08',
      name: 'Grade 8 — Middle School',
      stage: AcademicStage.MIDDLE,
      orderIndex: 8,
    },
  });

  const grade10 = await prisma.classGrade.upsert({
    where: { code: 'G10' },
    update: {},
    create: {
      code: 'G10',
      name: 'Grade 10 — O-Level / Matric',
      stage: AcademicStage.HIGH,
      orderIndex: 10,
    },
  });

  const sec8A = await prisma.section.upsert({
    where: { classGradeId_name: { classGradeId: grade8.id, name: 'Oak (A)' } },
    update: {},
    create: {
      classGradeId: grade8.id,
      name: 'Oak (A)',
      capacity: 28,
      roomNumber: 'NORTH-204',
      classTeacherId: teacher2.id,
    },
  });

  const sec10A = await prisma.section.upsert({
    where: { classGradeId_name: { classGradeId: grade10.id, name: 'Cedar (A)' } },
    update: {},
    create: {
      classGradeId: grade10.id,
      name: 'Cedar (A)',
      capacity: 26,
      roomNumber: 'SCI-301',
      classTeacherId: teacher1.id,
    },
  });

  const physics = await prisma.subject.upsert({
    where: { classGradeId_code: { classGradeId: grade10.id, code: 'PHY-10' } },
    update: {},
    create: {
      code: 'PHY-10',
      name: 'Physics & Experimental Mechanics',
      classGradeId: grade10.id,
      creditHours: 4,
    },
  });

  const literature = await prisma.subject.upsert({
    where: { classGradeId_code: { classGradeId: grade8.id, code: 'ENG-08' } },
    update: {},
    create: {
      code: 'ENG-08',
      name: 'World Literature & Rhetoric',
      classGradeId: grade8.id,
      creditHours: 4,
    },
  });

  await prisma.teacherAssignment.upsert({
    where: {
      teacherId_subjectId_sectionId_sessionId: {
        teacherId: teacher1.id,
        subjectId: physics.id,
        sectionId: sec10A.id,
        sessionId: activeSession.id,
      },
    },
    update: {},
    create: {
      teacherId: teacher1.id,
      subjectId: physics.id,
      sectionId: sec10A.id,
      sessionId: activeSession.id,
    },
  });

  await prisma.teacherAssignment.upsert({
    where: {
      teacherId_subjectId_sectionId_sessionId: {
        teacherId: teacher2.id,
        subjectId: literature.id,
        sectionId: sec8A.id,
        sessionId: activeSession.id,
      },
    },
    update: {},
    create: {
      teacherId: teacher2.id,
      subjectId: literature.id,
      sectionId: sec8A.id,
      sessionId: activeSession.id,
    },
  });

  // 4. 5 Students (2 siblings sharing familyGroupId: FAM-FAROOQ-2026)
  const studentPasswordHash = await hash('Student@2026');
  const studentSeeds = [
    {
      email: 'amina.farooq@student.cornerstoneschool.edu',
      fullName: 'Amina Farooq',
      rollNumber: 'CS-26-1001',
      admissionNo: 'ADM-2023-104',
      familyGroupId: 'FAM-FAROOQ-2026',
      guardianName: 'Salman Farooq',
      guardianPhone: '+1 (555) 390-1122',
      guardianEmail: 'salman.farooq@example.com',
      classGradeId: grade10.id,
      sectionId: sec10A.id,
    },
    {
      email: 'zain.farooq@student.cornerstoneschool.edu',
      fullName: 'Zain Farooq',
      rollNumber: 'CS-26-0802',
      admissionNo: 'ADM-2024-219',
      familyGroupId: 'FAM-FAROOQ-2026',
      guardianName: 'Salman Farooq',
      guardianPhone: '+1 (555) 390-1122',
      guardianEmail: 'salman.farooq@example.com',
      classGradeId: grade8.id,
      sectionId: sec8A.id,
    },
    {
      email: 'clara.bennett@student.cornerstoneschool.edu',
      fullName: 'Clara Bennett',
      rollNumber: 'CS-26-1003',
      admissionNo: 'ADM-2022-087',
      familyGroupId: 'FAM-BENNETT-2026',
      guardianName: 'Rachel Bennett',
      guardianPhone: '+1 (555) 390-2244',
      guardianEmail: 'rachel.bennett@example.com',
      classGradeId: grade10.id,
      sectionId: sec10A.id,
    },
    {
      email: 'omar.siddiqui@student.cornerstoneschool.edu',
      fullName: 'Omar Siddiqui',
      rollNumber: 'CS-26-1004',
      admissionNo: 'ADM-2023-141',
      familyGroupId: 'FAM-SIDDIQUI-2026',
      guardianName: 'Kamran Siddiqui',
      guardianPhone: '+1 (555) 390-3355',
      guardianEmail: 'kamran.siddiqui@example.com',
      classGradeId: grade10.id,
      sectionId: sec10A.id,
    },
    {
      email: 'maya.lin@student.cornerstoneschool.edu',
      fullName: 'Maya Lin',
      rollNumber: 'CS-26-0805',
      admissionNo: 'ADM-2024-262',
      familyGroupId: 'FAM-LIN-2026',
      guardianName: 'David Lin',
      guardianPhone: '+1 (555) 390-4466',
      guardianEmail: 'david.lin@example.com',
      classGradeId: grade8.id,
      sectionId: sec8A.id,
    },
  ];

  for (const s of studentSeeds) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: {
        email: s.email,
        passwordHash: studentPasswordHash,
        fullName: s.fullName,
        role: Role.STUDENT,
      },
    });

    const profile = await prisma.studentProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        rollNumber: s.rollNumber,
        admissionNo: s.admissionNo,
        familyGroupId: s.familyGroupId,
        guardianName: s.guardianName,
        guardianPhone: s.guardianPhone,
        guardianEmail: s.guardianEmail,
      },
    });

    await prisma.studentEnrollment.upsert({
      where: { studentId_sessionId: { studentId: profile.id, sessionId: activeSession.id } },
      update: {},
      create: {
        studentId: profile.id,
        sessionId: activeSession.id,
        classGradeId: s.classGradeId,
        sectionId: s.sectionId,
      },
    });
  }

  // 5. Sample AI-Ready Test & Ledger Column
  const existingTest = await prisma.test.findFirst({
    where: { title: 'Mid-Term Physics & Kinematics Diagnostic' },
  });

  if (!existingTest) {
    const sampleTest = await prisma.test.create({
      data: {
        title: 'Mid-Term Physics & Kinematics Diagnostic',
        description: 'AI-assisted conceptual assessment covering projectile motion, Newton laws, and experimental error analysis.',
        subjectId: physics.id,
        sectionId: sec10A.id,
        sessionId: activeSession.id,
        createdById: teacher1.id,
        isAiAssisted: true,
        durationMinutes: 45,
        totalMarks: 30,
        status: TestStatus.PUBLISHED,
        questions: {
          create: [
            {
              orderIndex: 1,
              questionType: QuestionType.MCQ,
              prompt: 'At the highest point of a projectile trajectory (neglecting air resistance), which quantity equals zero?',
              optionsJson: ['Horizontal velocity', 'Vertical velocity', 'Gravitational acceleration', 'Total momentum'],
              correctAnswer: 'Vertical velocity',
              marks: 5,
            },
            {
              orderIndex: 2,
              questionType: QuestionType.SHORT_ANSWER,
              prompt: 'Explain why increasing the launch angle from 45° to 60° reduces horizontal range on level ground while increasing flight time.',
              rubric: 'Award 5 marks for referencing sin(2θ) symmetry and 5 marks for decomposing vertical velocity v·sin(θ).',
              marks: 10,
            },
            {
              orderIndex: 3,
              questionType: QuestionType.ESSAY,
              prompt: 'Design a simple pendulum experiment to measure local gravitational acceleration g, identifying two systematic error sources and how to minimize them.',
              rubric: 'Award 5 marks for apparatus & T=2π√(L/g), 5 marks for small-angle approximation, 5 marks for parallax/timing mitigation.',
              marks: 15,
            },
          ],
        },
      },
    });

    await prisma.ledgerColumn.create({
      data: {
        sessionId: activeSession.id,
        sectionId: sec10A.id,
        subjectId: physics.id,
        title: 'Mid-Term Diagnostic',
        category: 'EXAM',
        maxMarks: 30,
        weightage: 25,
        orderIndex: 1,
        testId: sampleTest.id,
      },
    });
  }

  // 6. CMS: 4 Blog Posts
  const blogPosts = [
    {
      slug: 'inquiry-led-science-new-west-wing-laboratories',
      title: 'Inquiry-Led Science: Inside Our Renovated West Wing Laboratories',
      excerpt: 'How dedicated optics, robotics, and wet-chemistry studios are transforming practical O-Level and Middle School scientific inquiry.',
      content: 'This autumn, Cornerstone School formally opened the West Wing Science & Fabrication Studios—four sunlit oak-and-glass laboratories designed around collaborative experimental inquiry rather than passive lecture rows.\n\nEvery student from Grade 6 upward now spends at least four weekly hours designing hypotheses, logging precision sensor measurements, and defending lab notebooks in small faculty seminars.\n\nEarly results from our fall diagnostic cycle show a 28% rise in independent lab design scores and record participation in the Regional Robotics & Physics Olympiad.',
      coverImage: '/src/assets/images/science_innovation_lab_1798102096442.jpg',
      category: 'Academics',
      authorName: 'Dr. Hannah Brooks',
      authorRole: 'Chair of Physical Sciences',
      readMinutes: 5,
      isFeatured: true,
      publishedAt: new Date('2026-11-12'),
    },
    {
      slug: 'cultivating-deep-reading-in-an-age-of-speed',
      title: 'Cultivating Deep Reading in an Age of Constant Notifications',
      excerpt: 'Why our Upper Library preserves 45 minutes of daily unhurried reading and seminar discussion across every grade.',
      content: 'Walk through the Cornerstone Reading Hall at ten o’clock on a Tuesday morning and you will hear only turning pages and quiet pencil notes.\n\nOur faculty believes sustained attention is an ethical and intellectual habit that must be practiced deliberately. Rather than banning technology indiscriminately, we pair structured digital research periods with device-free primary-text seminars.\n\nParents consistently note that students carry these reflective habits home into their independent study routines.',
      coverImage: '/src/assets/images/library_reading_hall_1798102097597.jpg',
      category: 'Editorial',
      authorName: 'Dr. Eleanor Vance',
      authorRole: 'Principal & Head of School',
      readMinutes: 6,
      isFeatured: false,
      publishedAt: new Date('2026-10-28'),
    },
    {
      slug: 'cornerstone-scholars-national-olympiad-honors',
      title: 'Cornerstone Scholars Earn Four Gold Distinctions at National Olympiads',
      excerpt: 'Senior and Middle School delegates bring home top national awards in Mathematics, Applied Physics, and Parliamentary Debate.',
      content: 'Competing against 140 institutions nationwide, Cornerstone School’s delegation secured four Gold Distinctions and the Overall Academic Sportsmanship Citation.\n\nGrade 10 student Amina Farooq placed first in Experimental Physics, while the Middle School Robotics quartet won Best Engineering Documentation.\n\nFaculty mentors praised the students’ collaborative preparation sessions held weekly in the West Wing.',
      coverImage: '/src/assets/images/campus_hero_architecture_1798102095148.jpg',
      category: 'Achievements',
      authorName: 'Marcus Holloway',
      authorRole: 'Office of Academic Affairs',
      readMinutes: 4,
      isFeatured: false,
      publishedAt: new Date('2026-10-14'),
    },
    {
      slug: 'autumn-studio-exhibition-ceramics-and-plein-air',
      title: 'Autumn Studio Exhibition: Ceramics, Architecture & Plein Air Studies',
      excerpt: 'Over ninety student works went on view in the North Atelier, celebrating craftsmanship, patient observation, and visual storytelling.',
      content: 'The annual Autumn Studio Exhibition gathered families, alumni, and visiting sculptors to celebrate work produced across Pre-School through Grade 10.\n\nHighlights included hand-thrown stoneware vessels, botanical ink drawings from our courtyard oak grove, and timber scale models developed jointly with the Mathematics department.',
      coverImage: '/src/assets/images/arts_auditorium_studio_1798102099691.jpg',
      category: 'Campus Life',
      authorName: 'Tariq Mahmood',
      authorRole: 'Director of Humanities & Arts',
      readMinutes: 4,
      isFeatured: false,
      publishedAt: new Date('2026-09-30'),
    },
  ];

  for (const post of blogPosts) {
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      update: {},
      create: {
        ...post,
        seoTitle: `${post.title} | Cornerstone School Journal`,
        seoDescription: post.excerpt,
      },
    });
  }

  // 7. CMS: Achievements
  const existingAchievements = await prisma.achievement.count();
  if (existingAchievements === 0) {
    await prisma.achievement.createMany({
      data: [
        {
          title: 'Cambridge Outstanding Learner — Top in Region (Physics)',
          recipientName: 'Amina Farooq (Grade 10)',
          category: AchievementCategory.ACADEMIC,
          year: 2026,
          awardLevel: 'Regional Distinction',
          summary: 'Achieved 98.4% overall distinction across Physics, Additional Mathematics, and Chemistry.',
          imageUrl: '/src/assets/images/science_innovation_lab_1798102096442.jpg',
          isHighlighted: true,
        },
        {
          title: 'National Mathematics & Robotics Olympiad Gold Medalist',
          recipientName: 'Omar Siddiqui & Robotics Quartet',
          category: AchievementCategory.OLYMPIAD,
          year: 2026,
          awardLevel: 'National 1st Place',
          summary: 'Designed an autonomous environmental telemetry rover calibrated in the West Wing lab.',
          imageUrl: '/src/assets/images/science_innovation_lab_1798102096442.jpg',
          isHighlighted: true,
        },
        {
          title: 'Inter-School Track & Field Championship Shield',
          recipientName: 'Cornerstone Varsity Athletics',
          category: AchievementCategory.SPORTS,
          year: 2026,
          awardLevel: 'Regional Champions',
          summary: 'Captured 11 podium finishes across 400m relay, middle-distance, and high jump.',
          imageUrl: '/src/assets/images/sports_athletics_complex_1798102098255.jpg',
          isHighlighted: true,
        },
        {
          title: 'Rhodes & Full Merit Engineering Fellowship Recipient',
          recipientName: 'Dr. Nadia Qureshi (Class of 2018)',
          category: AchievementCategory.ALUMNI,
          year: 2025,
          awardLevel: 'Alumni Spotlight',
          summary: 'Leads sustainable water-filtration research after graduating with First-Class Honors.',
          imageUrl: '/src/assets/images/library_reading_hall_1798102097597.jpg',
          isHighlighted: true,
        },
      ],
    });
  }

  // 8. CMS: Gallery Albums & Items
  const campusAlbum = await prisma.galleryAlbum.upsert({
    where: { slug: 'campus-architecture' },
    update: {},
    create: {
      slug: 'campus-architecture',
      title: 'Campus Architecture & Grounds',
      description: 'Limestone colonnades, the oak courtyard, and our vaulted library hall.',
      category: 'Campus',
      coverImage: '/src/assets/images/campus_hero_architecture_1798102095148.jpg',
      orderIndex: 1,
      items: {
        create: [
          {
            title: 'The Main Limestone Courtyard',
            caption: 'Golden-hour light across the central quad and colonnade walkway.',
            imageUrl: '/src/assets/images/campus_hero_architecture_1798102095148.jpg',
            orderIndex: 1,
          },
          {
            title: 'Upper Library Reading Hall',
            caption: '24,000 curated volumes under clerestory morning light.',
            imageUrl: '/src/assets/images/library_reading_hall_1798102097597.jpg',
            orderIndex: 2,
          },
        ],
      },
    },
  });

  await prisma.galleryAlbum.upsert({
    where: { slug: 'labs-and-studios' },
    update: {},
    create: {
      slug: 'labs-and-studios',
      title: 'Science Labs, Arts & Athletics',
      description: 'Hands-on inquiry across our laboratories, fine arts atelier, and sports pavilion.',
      category: 'Academics & Life',
      coverImage: '/src/assets/images/science_innovation_lab_1798102096442.jpg',
      orderIndex: 2,
      items: {
        create: [
          {
            title: 'West Wing Physics & Robotics Studio',
            caption: 'Senior students testing optical instruments and embedded robotics.',
            imageUrl: '/src/assets/images/science_innovation_lab_1798102096442.jpg',
            orderIndex: 1,
          },
          {
            title: 'North Fine Arts Atelier',
            caption: 'Oil study, ceramics, and botanical illustration sessions.',
            imageUrl: '/src/assets/images/arts_auditorium_studio_1798102099691.jpg',
            orderIndex: 2,
          },
          {
            title: 'Timber Athletics Pavilion & Track',
            caption: 'Morning conditioning on the 400m championship oval.',
            imageUrl: '/src/assets/images/sports_athletics_complex_1798102098255.jpg',
            orderIndex: 3,
          },
        ],
      },
    },
  });

  // 9. Announcements
  const announcementCount = await prisma.announcement.count();
  if (announcementCount === 0) {
    await prisma.announcement.createMany({
      data: [
        {
          title: 'Admissions Open for Academic Session 2027–2028',
          body: 'Online applications for Pre-School through Grade 10 (O-Level & Matric) are now open. Early-decision assessments take place February 14.',
          category: 'Admissions',
          isPinned: true,
          createdById: superAdmin.id,
        },
        {
          title: 'Winter Parent–Faculty Academic Review Week',
          body: 'Individual 20-minute conferences may be booked through the registrar office between January 18 and January 22.',
          category: 'Academic Calendar',
          isPinned: false,
          createdById: subAdmin.id,
        },
      ],
    });
  }

  console.log(`Seed complete! Albums ready: ${campusAlbum.slug}`);
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
