import artsStudioImg from '../assets/images/arts_auditorium_studio_1798102099691.jpg';
import heroCourtyardImg from '../assets/images/campus_hero_architecture_1798102095148.jpg';
import eventArtsDramaImg from '../assets/images/event_arts_drama_1798111479533.jpg';
import eventDebateMunImg from '../assets/images/event_debate_mun_1798111482350.jpg';
import eventFieldTripImg from '../assets/images/event_field_trip_1798111481736.jpg';
import eventFoundersConvocationImg from '../assets/images/event_founders_convocation_1798111479017.jpg';
import eventScienceExpoImg from '../assets/images/event_science_expo_1798111478720.jpg';
import eventSportsDayImg from '../assets/images/event_sports_day_1798111477083.jpg';
import libraryHallImg from '../assets/images/library_reading_hall_1798102097597.jpg';
import principalPortraitImg from '../assets/images/principal_editorial_portrait_1798102099302.jpg';
import quizHumanHeartImg from '../assets/images/quiz_human_heart_1798108875261.jpg';
import quizMicroscopeImg from '../assets/images/quiz_optics_microscope_1798108877268.jpg';
import quizPlantCellImg from '../assets/images/quiz_plant_cell_1798108875945.jpg';
import quizSolarSystemImg from '../assets/images/quiz_solar_system_1798108877261.jpg';
import quizWaterCycleImg from '../assets/images/quiz_water_cycle_1798108877339.jpg';
import quizWorldLandmarksImg from '../assets/images/quiz_world_landmarks_1798108877813.jpg';
import scienceLabImg from '../assets/images/science_innovation_lab_1798102096442.jpg';
import sportsComplexImg from '../assets/images/sports_athletics_complex_1798102098255.jpg';

export const CAMPUS_MEDIA = {
  heroCourtyard: heroCourtyardImg,
  scienceLab: scienceLabImg,
  libraryHall: libraryHallImg,
  sportsComplex: sportsComplexImg,
  principalPortrait: principalPortraitImg,
  artsStudio: artsStudioImg,
} as const;

export const EVENT_MEDIA = {
  sportsDay: eventSportsDayImg,
  scienceExpo: eventScienceExpoImg,
  foundersConvocation: eventFoundersConvocationImg,
  artsDrama: eventArtsDramaImg,
  debateMun: eventDebateMunImg,
  fieldTrip: eventFieldTripImg,
} as const;

const STATIC_MEDIA_MAP: Record<string, string> = {
  '/src/assets/images/campus_hero_architecture_1798102095148.jpg': heroCourtyardImg,
  '/src/assets/images/science_innovation_lab_1798102096442.jpg': scienceLabImg,
  '/src/assets/images/library_reading_hall_1798102097597.jpg': libraryHallImg,
  '/src/assets/images/sports_athletics_complex_1798102098255.jpg': sportsComplexImg,
  '/src/assets/images/principal_editorial_portrait_1798102099302.jpg': principalPortraitImg,
  '/src/assets/images/arts_auditorium_studio_1798102099691.jpg': artsStudioImg,
  '/src/assets/images/event_sports_day_1798111477083.jpg': eventSportsDayImg,
  '/src/assets/images/event_science_expo_1798111478720.jpg': eventScienceExpoImg,
  '/src/assets/images/event_founders_convocation_1798111479017.jpg': eventFoundersConvocationImg,
  '/src/assets/images/event_arts_drama_1798111479533.jpg': eventArtsDramaImg,
  '/src/assets/images/event_debate_mun_1798111482350.jpg': eventDebateMunImg,
  '/src/assets/images/event_field_trip_1798111481736.jpg': eventFieldTripImg,
  '/src/assets/images/quiz_plant_cell_1798108875945.jpg': quizPlantCellImg,
  '/src/assets/images/quiz_human_heart_1798108875261.jpg': quizHumanHeartImg,
  '/src/assets/images/quiz_solar_system_1798108877261.jpg': quizSolarSystemImg,
  '/src/assets/images/quiz_water_cycle_1798108877339.jpg': quizWaterCycleImg,
  '/src/assets/images/quiz_world_landmarks_1798108877813.jpg': quizWorldLandmarksImg,
  '/src/assets/images/quiz_optics_microscope_1798108877268.jpg': quizMicroscopeImg,
};

export function resolvePublicMediaUrl(url: string): string {
  if (!url) return heroCourtyardImg;
  return STATIC_MEDIA_MAP[url] || url;
}
