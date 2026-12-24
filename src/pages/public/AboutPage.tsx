import { EditorialImage } from '../../components/EditorialImage.tsx';
import { PageBanner } from '../../components/PageBanner.tsx';
import { PublicLayout } from '../../components/PublicLayout.tsx';
import { usePageMeta } from '../../lib/auth.tsx';
import { CAMPUS_MEDIA } from '../../lib/media.ts';

const TIMELINE = [
  {
    year: '1988',
    title: 'Founding of Cornerstone School',
    detail:
      'Opened with 64 Primary scholars in the original limestone manor house, guided by a commitment to seminar learning and ethical citizenship.',
  },
  {
    year: '1998',
    title: 'Cambridge O-Level & National Board Affiliation',
    detail:
      'Graduated our inaugural High School cohort with 100% university placement and dual national and international examination credentials.',
  },
  {
    year: '2012',
    title: 'Upper Library Reading Hall & Fine Arts Atelier',
    detail:
      'Dedicated the 24,000-volume vaulted timber reading hall and north-lit visual arts wing overlooking the courtyard oaks.',
  },
  {
    year: '2026',
    title: 'West Wing Science Studios & Digital Academic Ledger',
    detail:
      'Inaugurated four optics, chemistry, and robotics laboratories alongside our integrated academic portal for families and faculty.',
  },
];

const LEADERSHIP = [
  {
    name: 'Dr. Eleanor Vance',
    role: 'Principal & Head of School',
    credentials: 'Ph.D. Educational Leadership · 24 years in independent academies',
    office: 'Founders Hall, Suite 101',
  },
  {
    name: 'Marcus Holloway',
    role: 'Registrar & Deputy Head of Operations',
    credentials: 'M.A. Institutional Governance · Admissions & Academic Records',
    office: 'Registrar Office, East Colonnade',
  },
  {
    name: 'Dr. Hannah Brooks',
    role: 'Chair of Physical Sciences & STEM',
    credentials: 'Ph.D. Applied Physics · Lead Mentor, Robotics & Olympiad Society',
    office: 'West Wing Lab 301',
  },
  {
    name: 'Tariq Mahmood',
    role: 'Director of Humanities & Visual Arts',
    credentials: 'M.Phil. Comparative Literature · Middle School Curriculum Lead',
    office: 'North Wing 204',
  },
];

const ACCREDITATIONS = [
  {
    body: 'Cambridge Assessment International Education',
    scope: 'Registered O-Level Examination & Curriculum Center (Center #CS-4410)',
  },
  {
    body: 'National Board of Secondary Education',
    scope: 'Full Matriculation Sciences & Humanities Accreditation (Grade 9–10)',
  },
  {
    body: 'Council of Independent K–12 Academies',
    scope: 'Renewed 10-Year Institutional Quality & Safeguarding Seal (2024–2034)',
  },
];

export function AboutPage() {
  usePageMeta(
    'About Us & Heritage | Cornerstone School',
    'Discover Cornerstone School’s mission, vision, Principal’s message, 38-year history timeline, accreditation, and academic leadership.',
  );

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="About Cornerstone School · Est. 1988"
        title="An enduring community of scholars, mentors, and principled leaders."
        description="We believe education is neither hurried test preparation nor passive memorization—it is the patient craft of learning to read deeply, measure honestly, and serve one’s community with moral clarity."
        backgroundImage={CAMPUS_MEDIA.heroCourtyard}
      />

      {/* Mission & Vision Diptych */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white border border-[#DCE3EC] border-t-4 border-t-[#0B1F3A] rounded-md p-8 sm:p-10 space-y-4">
            <p className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">
              01 · Institutional Mission
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#0B1F3A]">
              Cultivating Rigorous Thought &amp; Compassionate Character
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              To provide an intellectually demanding, disciplined, and well-ordered academic home
              where every student develops mastery across sciences, literature, mathematics, and the
              arts while practicing humility, integrity, and civic responsibility.
            </p>
          </div>
          <div className="bg-white border border-[#DCE3EC] border-t-4 border-t-[#C59B27] rounded-md p-8 sm:p-10 space-y-4">
            <p className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">
              02 · Institutional Vision
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#0B1F3A]">
              Graduates Prepared for a Lifetime of Leadership &amp; Inquiry
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              To stand as a benchmark independent school whose alumni enter leading universities and
              professions equipped not only with top examination distinctions, but with calm
              judgment, analytical precision, and genuine care for the common good.
            </p>
          </div>
        </div>
      </section>

      {/* Principal's Message */}
      <section className="border-y border-[#DCE3EC] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <div className="max-w-md">
                <EditorialImage
                  src={CAMPUS_MEDIA.principalPortrait}
                  alt="Dr. Eleanor Vance, Principal of Cornerstone School, in the Founders Library"
                  figureLabel="Principal’s Office"
                  caption="Dr. Eleanor Vance, Principal & Head of School since 2016."
                  className="w-full aspect-[3/4] object-cover rounded-md border border-[#DCE3EC]"
                />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6 max-w-2xl">
              <div className="flex items-center gap-3">
                <span className="h-[2px] w-8 bg-[#C59B27]" aria-hidden="true" />
                <p className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">
                  Message from the Principal
                </p>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B1F3A]">
                “Attention is the rarest and purest form of generosity.”
              </h2>

              <div className="space-y-4 text-base text-[#334155] leading-[1.8]">
                <p className="first-letter:text-5xl first-letter:font-serif first-letter:font-medium first-letter:float-left first-letter:mr-3 first-letter:leading-none first-letter:text-[#0B1F3A]">
                  When families walk beneath the arches of our central quadrangle for the first
                  time, they often remark on the unhurried focus inside our classrooms and
                  laboratories. That atmosphere is never accidental—it is the result of deliberate
                  class sizes, faculty who know each child’s intellectual voice, and daily rhythms
                  that prize depth over speed.
                </p>
                <p>
                  Whether a four-year-old is discovering patterns in our Early Years courtyard or a
                  Grade 10 candidate is calibrating optical lenses in the West Wing ahead of
                  Cambridge O-Level examinations, our expectation remains the same: ask sharper
                  questions, verify your work honestly, and lift the peers beside you.
                </p>
                <p>
                  I warmly invite prospective families to visit our campus, speak directly with our
                  teachers, and experience the Cornerstone community firsthand.
                </p>
              </div>

              <div className="pt-6 border-t border-[#DCE3EC]">
                <p className="font-serif text-lg font-semibold text-[#0B1F3A]">Dr. Eleanor Vance</p>
                <p className="text-xs text-[#475569]">Principal &amp; Head of School · Cornerstone School</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* School History Timeline */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="max-w-2xl mb-12 space-y-2">
          <p className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">
            Institutional Chronicle
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B1F3A]">
            Four Decades of Academic Stewardship
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {TIMELINE.map((item) => (
            <div key={item.year} className="pt-6 border-t-2 border-[#0B1F3A] space-y-3">
              <p className="font-mono text-2xl font-semibold text-[#8A6710] tabular-nums">
                {item.year}
              </p>
              <h3 className="font-serif text-lg font-semibold text-[#0B1F3A]">{item.title}</h3>
              <p className="text-sm text-[#475569] leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Accreditation & Leadership Directory */}
      <section className="border-t border-[#DCE3EC] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-20 grid grid-cols-1 lg:grid-cols-12 gap-14">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">Accreditation</p>
              <h2 className="font-serif text-3xl font-medium text-[#0B1F3A]">
                Verified Examination &amp; Governance Standards
              </h2>
            </div>
            <div className="divide-y divide-[#DCE3EC] border-y border-[#DCE3EC]">
              {ACCREDITATIONS.map((acc) => (
                <div key={acc.body} className="py-5 space-y-1">
                  <h3 className="text-sm font-semibold text-[#0B1F3A]">{acc.body}</h3>
                  <p className="text-sm text-[#475569]">{acc.scope}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">
                Leadership Directory
              </p>
              <h2 className="font-serif text-3xl font-medium text-[#0B1F3A]">
                Academic &amp; Administrative Council
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {LEADERSHIP.map((leader) => (
                <article
                  key={leader.name}
                  className="bg-[#F6F8FB] border border-[#DCE3EC] rounded-md p-6 space-y-2"
                >
                  <h3 className="font-serif text-xl font-semibold text-[#0B1F3A]">{leader.name}</h3>
                  <p className="text-xs font-semibold text-[#8A6710]">{leader.role}</p>
                  <p className="text-sm text-[#475569] pt-1">{leader.credentials}</p>
                  <p className="text-xs font-mono text-[#64748B] pt-2">{leader.office}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
