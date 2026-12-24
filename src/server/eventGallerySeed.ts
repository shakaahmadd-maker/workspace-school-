import type { GalleryAlbumItem } from '../shared/types.ts';

const PHOTO = {
  // Section 1: Mountain & Nature Trail Expeditions
  trailWalkersHd: '/assets/aistudio/6007D555-8E34-4474-A78E-B2347803654C_8a46eeb7.webp',
  valleyOverlook: '/assets/aistudio/images__24__3bba1a09.jfif',
  summitCheers: '/assets/aistudio/images__23__ea88b418.jfif',
  trailFriendsHd: '/assets/aistudio/image0__2__76050077.webp',
  canyonHikers: '/assets/aistudio/images__21__f8d39002.jfif',

  // Section 2: STEM, Robotics & Innovation Workshops
  humanoidRobot: '/assets/aistudio/images__17__ba83fa7e.jfif',
  roboticArmKit: '/assets/aistudio/images__18__29ee24bb.jfif',
  oscilloscopeLab:
    '/assets/aistudio/children-learning-robotics-elementary-school-260nw-2479625283_7b3824b9.webp',
  winterFieldWalk: '/assets/aistudio/images__19__615aa53c.jfif',
  campusArrival: '/assets/aistudio/images__14__d8755940.jfif',

  // Section 3: Active Farm, Heritage & Cultural Field Trips
  activeFarmHd: '/assets/aistudio/Field-Trip-Active-farms2_6930b812.jpeg',
  heritageArch: '/assets/aistudio/images__5__68a48836.jfif',
  lighthouseGirls: '/assets/aistudio/images__2__6edb1aaf.jfif',
  parkScholars: '/assets/aistudio/images__1__f7931b40.jfif',
  amphitheaterGroup: '/assets/aistudio/images__4__bf06ebdb.jfif',

  // Section 4: School Coach Journeys & Travel Memories
  coachBoarding: '/assets/aistudio/images__9__66f9b971.jfif',
  busSmilesSquare: '/assets/aistudio/images__13__3d80f0d8.jfif',
  busRollCall: '/assets/aistudio/images__12__05e5b4e9.jfif',
  juniorBusRide: '/assets/aistudio/images__11__67d0615c.jfif',
  seniorBusChat: '/assets/aistudio/images__10__9b0a1ca1.jfif',

  // Section 5: Annual Fun Day & Adventure Park Outings
  bouncyCastle: '/assets/aistudio/images__6__b75658ed.jfif',
  foggyMountainPark: '/assets/aistudio/images__20__5b57cc82.jfif',
  neonTripCoach: '/assets/aistudio/images__16__30287cd2.jfif',
  primaryParkCollage: '/assets/aistudio/images__7__939a060e.jfif',
  meadowBenchKids: '/assets/aistudio/images__25__9aa7021a.jfif',

  // Section 6: Prefects, Class Portraits & Annual Memories
  mountainClassGroup: '/assets/aistudio/images__22__39691ded.jfif',
  prefectsWalk: '/assets/aistudio/images__8__cb1d6911.jfif',
  courtyardAerial: '/assets/aistudio/images__27__ed430dea.jfif',
  batchFarewellCoach: '/assets/aistudio/images__26__536d08db.jfif',
  welcomePosterBoys: '/assets/aistudio/images__15__40d03f76.jfif',
};

/**
 * 6 Curated Event Sections x 5 Real Campus & Excursion Photographs = 30 Gallery Images
 * Each section opens with a crisp wide landscape photograph for lead framing,
 * followed by naturally proportioned landscape, square, and portrait photographs.
 */
export function buildEventGalleryAlbums(): GalleryAlbumItem[] {
  return [
    {
      id: 'alb_mountain_expeditions',
      slug: 'mountain-nature-expeditions-2026',
      title: 'Mountain & Nature Trail Expeditions',
      description:
        'Senior and Middle School outdoor leadership treks, ecological conservation walks, canyon trail pauses, and high-altitude valley overlooks.',
      category: 'Outdoor & Eco Expeditions',
      coverImage: PHOTO.trailWalkersHd,
      eventDate: '2026-11-18',
      items: [
        {
          id: 'evt_img_01',
          albumId: 'alb_mountain_expeditions',
          title: 'Eco-Trail & Conservation Hike',
          caption:
            'High School volunteers hiking the ridge path after morning trail restoration and native flora cataloging.',
          imageUrl: PHOTO.trailWalkersHd,
          takenAt: '2026-11-18',
        },
        {
          id: 'evt_img_02',
          albumId: 'alb_mountain_expeditions',
          title: 'High-Altitude Valley Overlook',
          caption:
            'Expedition scholars pausing on the terraced hillside to take in panoramic mountain geology and heritage sites.',
          imageUrl: PHOTO.valleyOverlook,
          takenAt: '2026-11-18',
        },
        {
          id: 'evt_img_03',
          albumId: 'alb_mountain_expeditions',
          title: 'Summit Celebration with the Senior Cohort',
          caption:
            'Celebrating the final viewpoint climb together after a four-hour guided trek across the northern ridge.',
          imageUrl: PHOTO.summitCheers,
          takenAt: '2026-11-18',
        },
        {
          id: 'evt_img_04',
          albumId: 'alb_mountain_expeditions',
          title: 'Camaraderie Along the Ridge Trail',
          caption:
            'Teammates trekking side by side through the woodland trailhead during the autumn outdoor leadership camp.',
          imageUrl: PHOTO.trailFriendsHd,
          takenAt: '2026-11-17',
        },
        {
          id: 'evt_img_05',
          albumId: 'alb_mountain_expeditions',
          title: 'Canyon Rest Stop & Field Briefing',
          caption:
            'Middle School hikers taking a hydration break along the sandstone canyon trail before the afternoon descent.',
          imageUrl: PHOTO.canyonHikers,
          takenAt: '2026-11-17',
        },
      ],
    },
    {
      id: 'alb_science_robotics',
      slug: 'stem-robotics-workshops-2026',
      title: 'STEM, Robotics & Innovation Workshops',
      description:
        'Hands-on robotics engineering, servo calibration, circuit testing with oscilloscopes, and faculty-guided outdoor science walks.',
      category: 'STEM & Academics',
      coverImage: PHOTO.humanoidRobot,
      eventDate: '2026-11-06',
      items: [
        {
          id: 'evt_img_06',
          albumId: 'alb_science_robotics',
          title: 'Bipedal Humanoid Robotics Calibration',
          caption:
            'Scholars inspecting actuator wiring and programming balance routines on the robotics club bipedal prototype.',
          imageUrl: PHOTO.humanoidRobot,
          takenAt: '2026-11-06',
        },
        {
          id: 'evt_img_07',
          albumId: 'alb_science_robotics',
          title: 'Hands-On Robotic Arm & Circuit Assembly',
          caption:
            'Faculty mentor guiding junior innovators through articulated arm assembly and microcontroller testing.',
          imageUrl: PHOTO.roboticArmKit,
          takenAt: '2026-11-06',
        },
        {
          id: 'evt_img_08',
          albumId: 'alb_science_robotics',
          title: 'Junior Oscilloscope & Electronics Lab',
          caption:
            'Elementary STEM cohort observing live sine-wave signals and modular circuit boards in the electronics studio.',
          imageUrl: PHOTO.oscilloscopeLab,
          takenAt: '2026-11-05',
        },
        {
          id: 'evt_img_09',
          albumId: 'alb_science_robotics',
          title: 'Guided Geography & Field Research Walk',
          caption:
            'Humanities and earth-science faculty leading students through historic village architecture during autumn fieldwork.',
          imageUrl: PHOTO.winterFieldWalk,
          takenAt: '2026-11-04',
        },
        {
          id: 'evt_img_10',
          albumId: 'alb_science_robotics',
          title: 'Morning Arrival at the Innovation Wing',
          caption:
            'Students heading into the academic quadrangle ahead of the Friday STEM workshop showcase.',
          imageUrl: PHOTO.campusArrival,
          takenAt: '2026-11-06',
        },
      ],
    },
    {
      id: 'alb_farm_heritage_trips',
      slug: 'farm-heritage-field-trips-2026',
      title: 'Active Farm, Heritage & Cultural Field Trips',
      description:
        'Sustainable agriculture field studies, botanical garden walks, heritage sculpture courtyards, and interactive outdoor learning days.',
      category: 'Field Trips & Ecology',
      coverImage: PHOTO.activeFarmHd,
      eventDate: '2026-10-28',
      items: [
        {
          id: 'evt_img_11',
          albumId: 'alb_farm_heritage_trips',
          title: 'Active Farm Ecology & Botany Study',
          caption:
            'Middle School scholars gathered beneath the shade canopy during their sustainable farming and soil-science excursion.',
          imageUrl: PHOTO.activeFarmHd,
          takenAt: '2026-10-28',
        },
        {
          id: 'evt_img_12',
          albumId: 'alb_farm_heritage_trips',
          title: 'Heritage Park & Sculpture Courtyard Tour',
          caption:
            'Primary students exploring classical cultural installations and outdoor museum exhibits with their homeroom teachers.',
          imageUrl: PHOTO.heritageArch,
          takenAt: '2026-10-26',
        },
        {
          id: 'evt_img_13',
          albumId: 'alb_farm_heritage_trips',
          title: 'Junior Wing Lighthouse Botanical Excursion',
          caption:
            'Junior scholars wearing matching field-trip visors in front of the blooming garden border and heritage lighthouse.',
          imageUrl: PHOTO.lighthouseGirls,
          takenAt: '2026-10-25',
        },
        {
          id: 'evt_img_14',
          albumId: 'alb_farm_heritage_trips',
          title: 'Primary Scholars in the Botanical Park',
          caption:
            'Smiling Grade 4 and Grade 5 students touring the shaded tree grove with field badges and notebooks.',
          imageUrl: PHOTO.parkScholars,
          takenAt: '2026-10-24',
        },
        {
          id: 'evt_img_15',
          albumId: 'alb_farm_heritage_trips',
          title: 'Amphitheater Group Gathering at the Heritage Grounds',
          caption:
            'Entire Middle Wing cohort assembling on the open-air stone steps for the closing excursion photograph.',
          imageUrl: PHOTO.amphitheaterGroup,
          takenAt: '2026-10-28',
        },
      ],
    },
    {
      id: 'alb_bus_excursions',
      slug: 'school-coach-journeys-2026',
      title: 'School Coach Journeys & Travel Memories',
      description:
        'Safe, faculty-chaperoned morning departures, attendance checks, and cheerful sing-along moments aboard our school excursion coaches.',
      category: 'Student Excursions',
      coverImage: PHOTO.coachBoarding,
      eventDate: '2026-10-16',
      items: [
        {
          id: 'evt_img_16',
          albumId: 'alb_bus_excursions',
          title: 'Morning Departure at the Campus Coach Bay',
          caption:
            'House sections lining up cleanly in front of the chartered excursion coach ahead of the city museum trip.',
          imageUrl: PHOTO.coachBoarding,
          takenAt: '2026-10-16',
        },
        {
          id: 'evt_img_17',
          albumId: 'alb_bus_excursions',
          title: 'All Smiles Aboard the Junior Excursion Bus',
          caption:
            'Primary students waving from their coach seats as the morning convoy rolls out from the main gate.',
          imageUrl: PHOTO.busSmilesSquare,
          takenAt: '2026-10-16',
        },
        {
          id: 'evt_img_18',
          albumId: 'alb_bus_excursions',
          title: 'Faculty Roll Call Before Highway Departure',
          caption:
            'Chaperone teacher completing the safety headcount and itinerary briefing before setting off for the reserve.',
          imageUrl: PHOTO.busRollCall,
          takenAt: '2026-10-15',
        },
        {
          id: 'evt_img_19',
          albumId: 'alb_bus_excursions',
          title: 'Early Years Window-Seat Excursion Ride',
          caption:
            'Youngest learners enjoying their first supervised educational outing with backpacks ready.',
          imageUrl: PHOTO.juniorBusRide,
          takenAt: '2026-10-15',
        },
        {
          id: 'evt_img_20',
          albumId: 'alb_bus_excursions',
          title: 'Senior Scholars Travelling Together on Coach',
          caption:
            'Grade 10 classmates sharing highlights and photography notes on the return leg of the regional tour.',
          imageUrl: PHOTO.seniorBusChat,
          takenAt: '2026-10-16',
        },
      ],
    },
    {
      id: 'alb_fun_park_day',
      slug: 'annual-fun-day-adventure-park-2026',
      title: 'Annual Fun Day & Adventure Park Outings',
      description:
        'Unforgettable post-exam recreation days featuring inflatable obstacle courses, amusement parks, sunny picnics, and lively coach rides.',
      category: 'Campus Life & Recreation',
      coverImage: PHOTO.bouncyCastle,
      eventDate: '2026-10-04',
      items: [
        {
          id: 'evt_img_21',
          albumId: 'alb_fun_park_day',
          title: 'Junior Fun Day Inflatable Adventure Zone',
          caption:
            'Primary scholars enjoying the giant inflatable slide and obstacle zone during the campus Fun Fair.',
          imageUrl: PHOTO.bouncyCastle,
          takenAt: '2026-10-04',
        },
        {
          id: 'evt_img_22',
          albumId: 'alb_fun_park_day',
          title: 'Foggy Mountain Adventure Park Entrance',
          caption:
            'Teachers and students arriving at Foggy Mountain Resort for a full day of rides and group games.',
          imageUrl: PHOTO.foggyMountainPark,
          takenAt: '2026-10-03',
        },
        {
          id: 'evt_img_23',
          albumId: 'alb_fun_park_day',
          title: 'Celebratory Music & Cheers on the Return Coach',
          caption:
            'Unmatched school-trip energy as classmates celebrate together under festive coach lights on the way home.',
          imageUrl: PHOTO.neonTripCoach,
          takenAt: '2026-10-04',
        },
        {
          id: 'evt_img_24',
          albumId: 'alb_fun_park_day',
          title: 'Primary Wing Amusement Park Highlights',
          caption:
            'Snapshot collage from Grade 1 Coed sections boarding coaches, marching with class signs, and enjoying rides.',
          imageUrl: PHOTO.primaryParkCollage,
          takenAt: '2026-10-03',
        },
        {
          id: 'evt_img_25',
          albumId: 'alb_fun_park_day',
          title: 'Sunny Meadow Picnic & Playground Break',
          caption:
            'Friends relaxing together on the shaded park bench between outdoor relays and lunch.',
          imageUrl: PHOTO.meadowBenchKids,
          takenAt: '2026-10-04',
        },
      ],
    },
    {
      id: 'alb_student_leadership',
      slug: 'prefects-class-portraits-2026',
      title: 'Prefects, Class Portraits & Annual Memories',
      description:
        'Student Prefect leadership moments, graduating class portraits, event welcome squads, and keepsake photographs from across the school year.',
      category: 'Student Leadership & Community',
      coverImage: PHOTO.mountainClassGroup,
      eventDate: '2026-09-24',
      items: [
        {
          id: 'evt_img_26',
          albumId: 'alb_student_leadership',
          title: 'Senior Class Retreat Group Portrait',
          caption:
            'Graduating scholars gathered against the highland peaks during their annual leadership retreat.',
          imageUrl: PHOTO.mountainClassGroup,
          takenAt: '2026-09-24',
        },
        {
          id: 'evt_img_27',
          albumId: 'alb_student_leadership',
          title: 'Student Prefects on Campus Duty',
          caption:
            'Senior Prefects in ceremonial sashes coordinating student arrivals along the main promenade.',
          imageUrl: PHOTO.prefectsWalk,
          takenAt: '2026-09-22',
        },
        {
          id: 'evt_img_28',
          albumId: 'alb_student_leadership',
          title: 'Courtyard Aerial Class Photograph',
          caption:
            'Whole-section keepsake portrait captured from the upper brick balcony on Class Photo Day.',
          imageUrl: PHOTO.courtyardAerial,
          takenAt: '2026-09-20',
        },
        {
          id: 'evt_img_29',
          albumId: 'alb_student_leadership',
          title: 'Graduating Batch Tour Farewell Portrait',
          caption:
            'A chapter never forgotten — senior friends posing before the excursion coaches at the close of their final tour.',
          imageUrl: PHOTO.batchFarewellCoach,
          takenAt: '2026-09-24',
        },
        {
          id: 'evt_img_30',
          albumId: 'alb_student_leadership',
          title: 'Student Volunteers Welcoming Event Guests',
          caption:
            'House volunteers greeting visiting students and families with their hand-lettered event banner.',
          imageUrl: PHOTO.welcomePosterBoys,
          takenAt: '2026-09-19',
        },
      ],
    },
  ];
}
