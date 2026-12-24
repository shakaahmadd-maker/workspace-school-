import { EditorialImage } from '../../components/EditorialImage.tsx';
import { PageBanner } from '../../components/PageBanner.tsx';
import { PublicLayout } from '../../components/PublicLayout.tsx';
import { usePageMeta } from '../../lib/auth.tsx';
import { CAMPUS_MEDIA } from '../../lib/media.ts';

const SIGNATURE_FACILITIES = [
  {
    index: '01',
    title: 'Science, Optics & Computing Laboratories',
    detail:
      'Four purpose-built West Wing studios for Physics, Chemistry, Biology, and Embedded Robotics—equipped with digital oscilloscopes, fume hoods, and 48 Linux/Python workstations.',
    image: CAMPUS_MEDIA.scienceLab,
    caption: 'West Wing Physics & Robotics Studio — 48 lab stations.',
  },
  {
    index: '02',
    title: 'Upper Library & Archival Reading Hall',
    detail:
      'Over 24,000 curated volumes, quiet seminar alcoves, academic journal subscriptions, and a dedicated children’s reading conservatory supervised by two full-time librarians.',
    image: CAMPUS_MEDIA.libraryHall,
    caption: 'Vaulted Reading Hall open daily 07:30–17:00.',
  },
  {
    index: '03',
    title: 'Athletics Pavilion & Track Complex',
    detail:
      'An eight-lane 400m athletics track, regulation turf football and cricket pitches, indoor hardwood badminton and basketball courts, and certified physical education coaches.',
    image: CAMPUS_MEDIA.sportsComplex,
    caption: 'Morning varsity athletics complex & timber pavilion.',
  },
  {
    index: '04',
    title: 'North Fine Arts Atelier & Auditorium',
    detail:
      'Sunlit painting easels, ceramic pottery wheels with an electric kiln, woodshop design benches, and a 420-seat acoustic auditorium for theater and chamber ensembles.',
    image: CAMPUS_MEDIA.artsStudio,
    caption: 'North Fine Arts Atelier — visual arts & ceramics studio.',
  },
];

const TRANSPORT_ROUTES = [
  { code: 'RT-01', corridor: 'North Oakridge & Pinecrest', stops: '6 stops', pickup: '06:55 AM', arrival: '07:40 AM' },
  { code: 'RT-02', corridor: 'Central Brookside & Elmwood', stops: '8 stops', pickup: '07:00 AM', arrival: '07:42 AM' },
  { code: 'RT-03', corridor: 'East Meadows & Riverview', stops: '7 stops', pickup: '06:50 AM', arrival: '07:38 AM' },
  { code: 'RT-04', corridor: 'Westgate Commons & University Rd', stops: '5 stops', pickup: '07:05 AM', arrival: '07:45 AM' },
];

const CAMPUS_SERVICES = [
  {
    title: 'Nutrition-First Campus Cafeteria',
    description:
      'Freshly prepared daily hot lunches, allergen-labeled menus reviewed quarterly by a pediatric nutritionist, and filtered chilled hydration stations across every wing.',
  },
  {
    title: 'Student Counseling & Academic Advising',
    description:
      'Two licensed school counselors provide confidential socio-emotional support, study-skills coaching, and O-Level / university subject selection guidance.',
  },
  {
    title: 'After-School Clubs & Societies',
    description:
      'Over 18 faculty-mentored clubs including Robotics & Drones, Parliamentary Debate, Literary Gazette, Botanical Gardening, Chess Guild, and Chamber Choir.',
  },
  {
    title: 'Campus Health Infirmary & Safeguarding',
    description:
      'Full-time registered nurse on campus during all school and athletics hours, paired with verified visitor access logging and CCTV-monitored perimeter gates.',
  },
];

export function ServicesPage() {
  usePageMeta(
    'Sports, Labs & Campus Facilities | Cornerstone School',
    'Explore Cornerstone School’s science and computing laboratories, library, sports complex, transport routes, cafeteria, counseling, and after-school clubs.',
  );

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="Sports, Labs & Campus Services"
        title="Spaces designed to invite focus, experimentation, and sporting excellence."
        description="Our 12-acre Oakridge campus pairs stately architecture with modern scientific equipment, championship grounds, safe transport corridors, and attentive student support."
        backgroundImage={CAMPUS_MEDIA.sportsComplex}
      />

      {/* Four Photographic Facility Showcases */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          {SIGNATURE_FACILITIES.map((fac) => (
            <article
              key={fac.index}
              className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3]">
                <EditorialImage
                  src={fac.image}
                  alt={fac.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-7 space-y-2.5">
                <p className="text-xs font-mono text-[#8A6710]">
                  Facility {fac.index} · {fac.caption}
                </p>
                <h2 className="font-serif text-2xl font-medium text-[#0B1F3A]">{fac.title}</h2>
                <p className="text-sm text-[#475569] leading-relaxed">{fac.detail}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Operational Student Services */}
      <section className="border-y border-[#DCE3EC] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="max-w-2xl space-y-2 mb-12">
            <p className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">
              Daily Student Support
            </p>
            <h2 className="font-serif text-3xl font-medium text-[#0B1F3A]">
              Wellbeing, Nutrition &amp; Co-Curricular Societies
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {CAMPUS_SERVICES.map((svc) => (
              <div
                key={svc.title}
                className="p-7 rounded-md bg-[#F6F8FB] border border-[#DCE3EC] space-y-2.5"
              >
                <h3 className="font-serif text-xl font-semibold text-[#0B1F3A]">{svc.title}</h3>
                <p className="text-sm text-[#475569] leading-relaxed">{svc.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Transport Routes Schedule */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="max-w-2xl space-y-2 mb-10">
          <p className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">
            Campus Transport
          </p>
          <h2 className="font-serif text-3xl font-medium text-[#0B1F3A]">
            GPS-Monitored School Bus Corridors
          </h2>
          <p className="text-sm text-[#475569]">
            Every bus operates with an attendant, seatbelts on all seats, and digital boarding
            confirmation for parents.
          </p>
        </div>

        <div className="overflow-x-auto bg-white border border-[#DCE3EC] rounded-md">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0B1F3A] text-xs font-mono text-[#D8B041]">
                <th className="py-3.5 px-5 font-medium">Route</th>
                <th className="py-3.5 px-5 font-medium">Coverage Corridor</th>
                <th className="py-3.5 px-5 font-medium">Stops</th>
                <th className="py-3.5 px-5 font-medium">First Pickup</th>
                <th className="py-3.5 px-5 font-medium">Campus Arrival</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-sm">
              {TRANSPORT_ROUTES.map((r) => (
                <tr key={r.code} className="hover:bg-[#F6F8FB]">
                  <td className="py-3.5 px-5 font-mono text-xs text-[#0B1F3A] font-semibold">
                    {r.code}
                  </td>
                  <td className="py-3.5 px-5 font-medium text-[#0F172A]">{r.corridor}</td>
                  <td className="py-3.5 px-5 text-[#475569] tabular-nums">{r.stops}</td>
                  <td className="py-3.5 px-5 font-mono text-xs text-[#475569] tabular-nums">
                    {r.pickup}
                  </td>
                  <td className="py-3.5 px-5 font-mono text-xs text-[#0B1F3A] font-medium tabular-nums">
                    {r.arrival}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </PublicLayout>
  );
}
