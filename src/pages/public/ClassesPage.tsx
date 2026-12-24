import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageBanner } from '../../components/PageBanner.tsx';
import { PublicLayout } from '../../components/PublicLayout.tsx';
import { usePageMeta } from '../../lib/auth.tsx';
import { CAMPUS_MEDIA } from '../../lib/media.ts';

type StageKey = 'ALL' | 'PRE_SCHOOL' | 'PRIMARY' | 'MIDDLE' | 'HIGH';

interface AcademicDivision {
  key: Exclude<StageKey, 'ALL'>;
  index: string;
  label: string;
  grades: string;
  ageRange: string;
  classSize: string;
  focus: string;
  subjects: string[];
  assessment: string;
}

const DIVISIONS: AcademicDivision[] = [
  {
    key: 'PRE_SCHOOL',
    index: '01',
    label: 'Pre-School (Early Years)',
    grades: 'Playgroup · Nursery · Kindergarten',
    ageRange: 'Ages 3 – 5',
    classSize: 'Max 18 students (2 educators)',
    focus:
      'Montessori-informed tactile numeracy, joyful phonics, bilingual storytelling, nature exploration, and fine-motor studio crafts.',
    subjects: [
      'Early Literacy & Phonics',
      'Concrete Numeracy',
      'Nature & Courtyard Discovery',
      'Music, Movement & Rhythm',
      'Clay, Watercolor & Storytelling',
    ],
    assessment: 'Narrative developmental portfolios shared with parents each term.',
  },
  {
    key: 'PRIMARY',
    index: '02',
    label: 'Junior School (Primary)',
    grades: 'Grades 1 – 5',
    ageRange: 'Ages 6 – 10',
    classSize: 'Max 24 students',
    focus:
      'Mastering foundational fluency in reading, writing, mental arithmetic, scientific observation, and collaborative civic habits.',
    subjects: [
      'English Language & Reading Seminar',
      'Singapore Mathematics',
      'General Science & Lab Observation',
      'Social Studies & World Geography',
      'Second Language & Calligraphy',
      'Computing Foundations & Visual Arts',
    ],
    assessment: 'Continuous formative checkpoints, studio projects, and biannual term evaluations.',
  },
  {
    key: 'MIDDLE',
    index: '03',
    label: 'Preparatory School (Middle)',
    grades: 'Grades 6 – 8',
    ageRange: 'Ages 11 – 13',
    classSize: 'Max 26 students',
    focus:
      'Transitioning to departmental specialists, structured laboratory notebooks, algebraic proof, essay rhetoric, and robotics engineering.',
    subjects: [
      'World Literature & Rhetoric',
      'Pre-Algebra & Euclidean Geometry',
      'Physics, Chemistry & Biology (Lab-Integrated)',
      'History & Civic Institutions',
      'Computer Science & Embedded Robotics',
      'Fine Arts, Debate & Athletics',
    ],
    assessment: 'Weighted ledger across quizzes, lab practicals, seminar essays, and term exams.',
  },
  {
    key: 'HIGH',
    index: '04',
    label: 'Senior School — O-Level & Matric',
    grades: 'Grades 9 – 10 (Dual Stream)',
    ageRange: 'Ages 14 – 16',
    classSize: 'Max 26 students',
    focus:
      'Dedicated Cambridge International O-Level and National Board Matriculation streams with intensive laboratory preparation and mock examination clinics.',
    subjects: [
      'Physics & Experimental Mechanics (PHY-10)',
      'Chemistry & Quantitative Analysis',
      'Biology / Computer Science (Elective Split)',
      'Mathematics & Additional Mathematics',
      'English Language & Literature',
      'Economics / Business Studies / Regional History',
    ],
    assessment: 'Mock board cycles, weighted digital ledger, and AI-assisted conceptual diagnostics.',
  },
];

const CALENDAR_EVENTS = [
  { date: '2026-08-24', term: 'Autumn Term', milestone: 'Opening Convocation & Classes Commence' },
  { date: '2026-10-12', term: 'Autumn Term', milestone: 'Mid-Term Diagnostics & Lab Practical Week' },
  { date: '2026-12-18', term: 'Autumn Term', milestone: 'Autumn Term Reports & Winter Recess Begins' },
  { date: '2027-01-05', term: 'Spring Term', milestone: 'Spring Term Resumes · New Session Admissions' },
  { date: '2027-01-18', term: 'Spring Term', milestone: 'Parent–Faculty Academic Review Week' },
  { date: '2027-02-14', term: 'Spring Term', milestone: 'Early-Decision Entrance Assessments (2027–28)' },
  { date: '2027-04-26', term: 'Board Cycle', milestone: 'Cambridge O-Level & Matric Board Examinations' },
  { date: '2027-06-15', term: 'Closing', milestone: 'Annual Honors Assembly & Academic Year Concludes' },
];

export function ClassesPage() {
  usePageMeta(
    'Our Schools & Academics | Cornerstone School',
    'Explore Pre-School, Primary, Middle, and High School O-Level and Matriculation curricula, subjects, and the 2026–2027 academic calendar.',
  );

  const [selectedStage, setSelectedStage] = useState<StageKey>('ALL');

  const visibleDivisions =
    selectedStage === 'ALL'
      ? DIVISIONS
      : DIVISIONS.filter((d) => d.key === selectedStage);

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="Our Schools & Academics"
        title="A coherent K–12 curriculum built for depth, fluency, and board excellence."
        description="Every division pairs structured core mastery with laboratory experimentation and humanities seminars, culminating in dual Cambridge O-Level and Matriculation pathways."
        backgroundImage={CAMPUS_MEDIA.libraryHall}
        action={
          <Link
            to="/admissions"
            className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold rounded bg-[#C59B27] text-[#0B1F3A] hover:bg-[#D8B041] transition-colors whitespace-nowrap"
          >
            Apply for 2027–2028
          </Link>
        }
      >
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#132E54] border border-white/15 rounded-md w-fit">
          {(
            [
              { key: 'ALL', label: 'All Divisions' },
              { key: 'PRE_SCHOOL', label: 'Pre-School' },
              { key: 'PRIMARY', label: 'Junior (Primary)' },
              { key: 'MIDDLE', label: 'Preparatory (Middle)' },
              { key: 'HIGH', label: 'Senior (O-Level & Matric)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSelectedStage(tab.key)}
              className={`px-3.5 py-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                selectedStage === tab.key
                  ? 'bg-[#C59B27] text-[#0B1F3A] font-semibold'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </PageBanner>

      {/* Curriculum Breakdown */}
      <section className="max-w-7xl mx-auto px-6 py-16 space-y-8">
        {visibleDivisions.map((div) => (
          <article
            key={div.key}
            className="bg-white border border-[#DCE3EC] border-t-4 border-t-[#0B1F3A] rounded-md p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-2 text-xs text-[#475569]">
                <span className="font-mono text-[#8A6710] font-semibold">{div.index}</span>
                <span aria-hidden="true">·</span>
                <span>{div.grades}</span>
                <span aria-hidden="true">·</span>
                <span>{div.ageRange}</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#0B1F3A]">
                {div.label}
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">{div.focus}</p>
              <div className="pt-3 text-xs text-[#475569] space-y-1 border-t border-[#EEF2F7]">
                <p>
                  <strong className="text-[#0B1F3A]">Cohort Cap:</strong> {div.classSize}
                </p>
                <p>
                  <strong className="text-[#0B1F3A]">Evaluation:</strong> {div.assessment}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 lg:pl-8 lg:border-l border-[#EEF2F7]">
              <h3 className="text-xs font-mono text-[#8A6710] uppercase tracking-wider mb-4">
                Core &amp; Elective Subjects
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                {div.subjects.map((subject) => (
                  <li
                    key={subject}
                    className="py-2.5 border-b border-[#EEF2F7] text-sm text-[#0F172A]"
                  >
                    {subject}
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </section>

      {/* Academic Calendar 2026-2027 Preview */}
      <section className="border-t border-[#DCE3EC] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="max-w-2xl space-y-2 mb-10">
            <p className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">
              Academic Calendar
            </p>
            <h2 className="font-serif text-3xl font-medium text-[#0B1F3A]">
              Key Dates · Session 2026–2027
            </h2>
          </div>

          <div className="overflow-x-auto border border-[#DCE3EC] rounded-md">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0B1F3A] text-xs font-mono text-[#D8B041]">
                  <th className="py-3.5 px-5 font-medium">Date</th>
                  <th className="py-3.5 px-5 font-medium">Term</th>
                  <th className="py-3.5 px-5 font-medium">Academic Milestone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7] text-sm">
                {CALENDAR_EVENTS.map((ev) => (
                  <tr key={`${ev.date}-${ev.milestone}`} className="hover:bg-[#F6F8FB]">
                    <td className="py-3.5 px-5 font-mono text-xs text-[#0B1F3A] font-medium tabular-nums whitespace-nowrap">
                      {ev.date}
                    </td>
                    <td className="py-3.5 px-5 text-[#475569] whitespace-nowrap">{ev.term}</td>
                    <td className="py-3.5 px-5 text-[#0F172A] font-medium">{ev.milestone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
