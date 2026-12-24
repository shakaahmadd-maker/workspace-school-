import React from 'react';
import plantCellImg from '../assets/images/quiz_plant_cell_1798108875945.jpg';
import humanHeartImg from '../assets/images/quiz_human_heart_1798108875261.jpg';
import solarSystemImg from '../assets/images/quiz_solar_system_1798108877261.jpg';
import waterCycleImg from '../assets/images/quiz_water_cycle_1798108877339.jpg';
import worldLandmarksImg from '../assets/images/quiz_world_landmarks_1798108877813.jpg';
import microscopeImg from '../assets/images/quiz_optics_microscope_1798108877268.jpg';
import type { ImageLabelPoint } from '../shared/phase3Types.ts';

export interface VisualLibraryItem {
  key: string;
  title: string;
  category: 'Science' | 'Mathematics' | 'Social Studies' | 'Technology';
  kind: 'photo' | 'svg';
  src?: string;
  description: string;
}

const PHOTO_MAP: Record<string, string> = {
  'visual://plant_cell': plantCellImg,
  'visual://human_heart': humanHeartImg,
  'visual://solar_system': solarSystemImg,
  'visual://water_cycle': waterCycleImg,
  'visual://world_landmarks': worldLandmarksImg,
  'visual://microscope': microscopeImg,
};

export const QUIZ_VISUAL_LIBRARY: VisualLibraryItem[] = [
  {
    key: 'visual://plant_cell',
    title: 'Eukaryotic Plant Cell',
    category: 'Science',
    kind: 'photo',
    src: plantCellImg,
    description: 'Cutaway cell showing cell wall, central vacuole, nucleus, chloroplasts, and mitochondria.',
  },
  {
    key: 'visual://human_heart',
    title: 'Human Heart Cross-Section',
    category: 'Science',
    kind: 'photo',
    src: humanHeartImg,
    description: 'Four-chamber anatomical view with aorta, vena cava, pulmonary artery, and valves.',
  },
  {
    key: 'visual://solar_system',
    title: 'Solar System & Planetary Orbits',
    category: 'Science',
    kind: 'photo',
    src: solarSystemImg,
    description: 'Sun and eight planets along elliptical orbits with the asteroid belt.',
  },
  {
    key: 'visual://water_cycle',
    title: 'Hydrological Water Cycle',
    category: 'Social Studies',
    kind: 'photo',
    src: waterCycleImg,
    description: 'Evaporation, condensation, precipitation, river runoff, and underground aquifers.',
  },
  {
    key: 'visual://world_landmarks',
    title: 'Pyramids of Giza & Ancient Egypt',
    category: 'Social Studies',
    kind: 'photo',
    src: worldLandmarksImg,
    description: 'Ancient Nile civilization monuments and architectural heritage.',
  },
  {
    key: 'visual://microscope',
    title: 'Compound Optical Microscope',
    category: 'Science',
    kind: 'photo',
    src: microscopeImg,
    description: 'Laboratory microscope showing eyepiece, objective turret, stage, and focus controls.',
  },
  {
    key: 'svg://electric_circuit',
    title: 'DC Series-Parallel Electric Circuit',
    category: 'Science',
    kind: 'svg',
    description: 'Schematic with 12V battery, switch, ammeter, lamp, and twin parallel resistors.',
  },
  {
    key: 'svg://earth_layers',
    title: 'Internal Layers of the Earth',
    category: 'Social Studies',
    kind: 'svg',
    description: 'Cross-section of crust, mantle, liquid outer core, and solid inner core.',
  },
  {
    key: 'svg://prism_refraction',
    title: 'Glass Prism Light Dispersion',
    category: 'Science',
    kind: 'svg',
    description: 'White light refracting through a triangular prism into the visible spectrum.',
  },
  {
    key: 'svg://atom_bohr',
    title: 'Bohr Atomic Model (Carbon-12)',
    category: 'Science',
    kind: 'svg',
    description: 'Nucleus with 6 protons and 6 neutrons surrounded by K and L electron shells.',
  },
  {
    key: 'svg://quadratic_graph',
    title: 'Quadratic Parabola Coordinate Plane',
    category: 'Mathematics',
    kind: 'svg',
    description: 'Graph of y = x² - 4x + 3 highlighting vertex (2, -1), roots (1,0) & (3,0), and y-intercept.',
  },
  {
    key: 'svg://geometry_circle',
    title: 'Circle Theorems & Tangent Geometry',
    category: 'Mathematics',
    kind: 'svg',
    description: 'Circle center O with chord, radius, tangent line, and inscribed angle relationships.',
  },
  {
    key: 'svg://food_web',
    title: 'Temperate Ecosystem Food Web',
    category: 'Science',
    kind: 'svg',
    description: 'Trophic energy pyramid from producers to primary, secondary, and apex consumers.',
  },
  {
    key: 'svg://supply_demand',
    title: 'Market Equilibrium Supply & Demand',
    category: 'Social Studies',
    kind: 'svg',
    description: 'Economic price-quantity chart showing equilibrium shift, surplus, and shortage zones.',
  },
  {
    key: 'svg://volcano_anatomy',
    title: 'Stratovolcano Cross-Section',
    category: 'Social Studies',
    kind: 'svg',
    description: 'Magma chamber, main conduit vent, crater, ash plume, and secondary parasitic cone.',
  },
  {
    key: 'svg://human_eye',
    title: 'Human Eye Optical Anatomy',
    category: 'Science',
    kind: 'svg',
    description: 'Cornea, iris, crystalline lens, retina, and optic nerve light-focusing pathway.',
  },
  {
    key: 'svg://binary_logic_gates',
    title: 'Digital Logic Circuit (AND, OR, NOT)',
    category: 'Technology',
    kind: 'svg',
    description: 'Combinational logic diagram with inputs A, B, C feeding AND/NOT/OR gates to output Y.',
  },
  {
    key: 'svg://silk_road_trade',
    title: 'Classical Silk Road & Maritime Routes',
    category: 'Social Studies',
    kind: 'svg',
    description: 'Overland Eurasian caravan corridors and Indian Ocean maritime trade nodes.',
  },
];

function renderBuiltInSvg(key: string): React.ReactNode {
  switch (key) {
    case 'svg://electric_circuit':
      return (
        <svg viewBox="0 0 640 360" className="w-full h-full bg-[#F8FAFC]">
          <defs>
            <pattern id="grid-c" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#E2E8F0" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="640" height="360" fill="url(#grid-c)" />
          {/* Main wire loop */}
          <path d="M 110 90 L 530 90 L 530 270 L 110 270 Z" fill="none" stroke="#002157" strokeWidth="4" />
          {/* Parallel branch */}
          <path d="M 320 90 L 320 185 L 530 185" fill="none" stroke="#002157" strokeWidth="3.5" />
          {/* Battery on left */}
          <rect x="92" y="148" width="36" height="64" fill="#F8FAFC" />
          <line x1="88" y1="162" x2="132" y2="162" stroke="#002157" strokeWidth="4" />
          <line x1="98" y1="176" x2="122" y2="176" stroke="#C8102E" strokeWidth="6" />
          <line x1="88" y1="190" x2="132" y2="190" stroke="#002157" strokeWidth="4" />
          <line x1="98" y1="204" x2="122" y2="204" stroke="#C8102E" strokeWidth="6" />
          <text x="64" y="186" fontSize="14" fontWeight="700" fill="#002157">12V</text>
          {/* Switch top-left */}
          <rect x="175" y="76" width="66" height="28" fill="#F8FAFC" />
          <circle cx="182" cy="90" r="5" fill="#002157" />
          <circle cx="234" cy="90" r="5" fill="#002157" />
          <line x1="184" y1="88" x2="228" y2="66" stroke="#D97706" strokeWidth="4" strokeLinecap="round" />
          {/* Ammeter circle */}
          <circle cx="280" cy="270" r="24" fill="#FFFFFF" stroke="#0284C7" strokeWidth="3.5" />
          <text x="280" y="276" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0284C7">A</text>
          {/* Resistor 1 top right */}
          <rect x="385" y="74" width="84" height="32" fill="#F8FAFC" />
          <polyline points="385,90 395,76 409,104 423,76 437,104 451,76 461,104 469,90" fill="none" stroke="#059669" strokeWidth="3.5" />
          <text x="427" y="64" textAnchor="middle" fontSize="13" fontWeight="700" fill="#065F46">R₁ = 6 Ω</text>
          {/* Resistor 2 middle branch */}
          <rect x="385" y="169" width="84" height="32" fill="#F8FAFC" />
          <polyline points="385,185 395,171 409,199 423,171 437,199 451,171 461,199 469,185" fill="none" stroke="#059669" strokeWidth="3.5" />
          <text x="427" y="160" textAnchor="middle" fontSize="13" fontWeight="700" fill="#065F46">R₂ = 6 Ω</text>
          {/* Lamp bottom right */}
          <circle cx="427" cy="270" r="24" fill="#FEF3C7" stroke="#D97706" strokeWidth="3.5" />
          <line x1="412" y1="255" x2="442" y2="285" stroke="#D97706" strokeWidth="3" />
          <line x1="442" y1="255" x2="412" y2="285" stroke="#D97706" strokeWidth="3" />
          {/* Current arrow */}
          <polygon points="156,83 170,90 156,97" fill="#C8102E" />
        </svg>
      );
    case 'svg://earth_layers':
      return (
        <svg viewBox="0 0 640 360" className="w-full h-full bg-[#0B1D3A]">
          {/* Outer starfield */}
          <circle cx="65" cy="52" r="2" fill="#E2E8F0" />
          <circle cx="570" cy="68" r="2.2" fill="#FDE68A" />
          <circle cx="520" cy="290" r="1.8" fill="#E2E8F0" />
          <circle cx="95" cy="285" r="2" fill="#BAE6FD" />
          {/* Earth full sphere */}
          <circle cx="320" cy="180" r="145" fill="#1D4ED8" stroke="#60A5FA" strokeWidth="4" />
          {/* Continents silhouette on left half */}
          <path d="M 215 110 C 245 95, 275 115, 265 150 C 255 178, 225 190, 232 230 C 210 218, 190 185, 195 145 Z" fill="#15803D" opacity="0.9" />
          <path d="M 255 245 C 278 240, 295 268, 280 296 C 255 288, 240 270, 255 245 Z" fill="#15803D" opacity="0.9" />
          {/* Cutaway wedge (top-right quadrant) */}
          <path d="M 320 180 L 320 35 A 145 145 0 0 1 465 180 Z" fill="#78350F" />
          {/* Mantle */}
          <path d="M 320 180 L 320 50 A 130 130 0 0 1 450 180 Z" fill="#EA580C" />
          {/* Outer Core */}
          <path d="M 320 180 L 320 105 A 75 75 0 0 1 395 180 Z" fill="#F59E0B" />
          {/* Inner Core */}
          <path d="M 320 180 L 320 140 A 40 40 0 0 1 360 180 Z" fill="#FEF08A" />
          <line x1="320" y1="35" x2="320" y2="180" stroke="#0F172A" strokeWidth="2.5" />
          <line x1="320" y1="180" x2="465" y2="180" stroke="#0F172A" strokeWidth="2.5" />
        </svg>
      );
    case 'svg://prism_refraction':
      return (
        <svg viewBox="0 0 640 360" className="w-full h-full bg-[#0F172A]">
          {/* Incoming white beam */}
          <line x1="30" y1="220" x2="255" y2="168" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
          {/* Internal refracted rays */}
          <polygon points="255,168 386,154 398,196" fill="rgba(255,255,255,0.28)" />
          {/* Glass prism */}
          <polygon points="320,52 195,286 445,286" fill="rgba(186,230,253,0.18)" stroke="#7DD3FC" strokeWidth="3.5" />
          {/* Spectrum rays exiting */}
          <line x1="386" y1="154" x2="610" y2="128" stroke="#EF4444" strokeWidth="5" />
          <line x1="388" y1="162" x2="610" y2="152" stroke="#F97316" strokeWidth="5" />
          <line x1="390" y1="170" x2="610" y2="176" stroke="#EAB308" strokeWidth="5" />
          <line x1="392" y1="178" x2="610" y2="200" stroke="#22C55E" strokeWidth="5" />
          <line x1="394" y1="186" x2="610" y2="224" stroke="#3B82F6" strokeWidth="5" />
          <line x1="396" y1="194" x2="610" y2="250" stroke="#6366F1" strokeWidth="5" />
          <line x1="398" y1="202" x2="610" y2="276" stroke="#A855F7" strokeWidth="5" />
          {/* Normal dashed line */}
          <line x1="215" y1="115" x2="295" y2="215" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="5 5" />
        </svg>
      );
    case 'svg://atom_bohr':
      return (
        <svg viewBox="0 0 640 360" className="w-full h-full bg-[#F8FAFC]">
          {/* Electron shells */}
          <circle cx="320" cy="180" r="78" fill="none" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="6 4" />
          <circle cx="320" cy="180" r="134" fill="none" stroke="#64748B" strokeWidth="2.5" />
          {/* Nucleus cluster */}
          <circle cx="320" cy="180" r="32" fill="#FEE2E2" stroke="#DC2626" strokeWidth="2.5" />
          <circle cx="310" cy="172" r="9" fill="#DC2626" />
          <circle cx="330" cy="172" r="9" fill="#475569" />
          <circle cx="310" cy="190" r="9" fill="#475569" />
          <circle cx="330" cy="190" r="9" fill="#DC2626" />
          <circle cx="320" cy="180" r="9" fill="#DC2626" />
          {/* Inner shell electrons (2) */}
          <circle cx="320" cy="102" r="9" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="320" cy="258" r="9" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2" />
          {/* Outer shell valence electrons (4 for Carbon) */}
          <circle cx="320" cy="46" r="10" fill="#002157" stroke="#F4B41A" strokeWidth="2.5" />
          <circle cx="320" cy="314" r="10" fill="#002157" stroke="#F4B41A" strokeWidth="2.5" />
          <circle cx="186" cy="180" r="10" fill="#002157" stroke="#F4B41A" strokeWidth="2.5" />
          <circle cx="454" cy="180" r="10" fill="#002157" stroke="#F4B41A" strokeWidth="2.5" />
          <text x="505" y="70" fontSize="13" fontWeight="700" fill="#002157">6p⁺ · 6n⁰</text>
          <text x="505" y="92" fontSize="12" fill="#475569">Shell K: 2e⁻</text>
          <text x="505" y="110" fontSize="12" fill="#475569">Shell L: 4e⁻</text>
        </svg>
      );
    case 'svg://quadratic_graph':
      return (
        <svg viewBox="0 0 640 360" className="w-full h-full bg-[#FFFFFF]">
          <defs>
            <pattern id="math-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="640" height="360" fill="url(#math-grid)" />
          {/* Axes */}
          <line x1="40" y1="240" x2="600" y2="240" stroke="#0F172A" strokeWidth="2.5" />
          <line x1="200" y1="20" x2="200" y2="340" stroke="#0F172A" strokeWidth="2.5" />
          {/* Axis labels */}
          <text x="590" y="232" fontSize="14" fontWeight="700" fill="#0F172A">x</text>
          <text x="210" y="34" fontSize="14" fontWeight="700" fill="#0F172A">y</text>
          <text x="240" y="258" fontSize="12" fill="#475569">1</text>
          <text x="280" y="258" fontSize="12" fill="#475569">2</text>
          <text x="320" y="258" fontSize="12" fill="#475569">3</text>
          <text x="360" y="258" fontSize="12" fill="#475569">4</text>
          <text x="182" y="124" fontSize="12" fill="#475569">3</text>
          <text x="176" y="284" fontSize="12" fill="#475569">-1</text>
          {/* Axis of symmetry */}
          <line x1="280" y1="30" x2="280" y2="320" stroke="#F4B41A" strokeWidth="2" strokeDasharray="6 5" />
          {/* Parabola y = x² - 4x + 3 mapped with origin (200, 240) and scale 40px/unit */}
          <path
            d="M 160 -80 Q 280 480 400 -80"
            fill="none"
            stroke="#002157"
            strokeWidth="4"
          />
          {/* Key points */}
          <circle cx="200" cy="120" r="6" fill="#0284C7" />
          <circle cx="240" cy="240" r="6" fill="#15803D" />
          <circle cx="320" cy="240" r="6" fill="#15803D" />
          <circle cx="280" cy="280" r="7" fill="#C8102E" />
          <text x="415" y="75" fontSize="16" fontWeight="700" fill="#002157">f(x) = x² − 4x + 3</text>
        </svg>
      );
    case 'svg://geometry_circle':
      return (
        <svg viewBox="0 0 640 360" className="w-full h-full bg-[#F8FAFC]">
          {/* Circle */}
          <circle cx="300" cy="175" r="118" fill="#FFFFFF" stroke="#002157" strokeWidth="3.5" />
          {/* Center O */}
          <circle cx="300" cy="175" r="5" fill="#002157" />
          <text x="284" y="168" fontSize="14" fontWeight="700" fill="#002157">O</text>
          {/* Radius to tangent point T */}
          <line x1="300" y1="175" x2="418" y2="175" stroke="#C8102E" strokeWidth="3" />
          {/* Tangent line */}
          <line x1="418" y1="45" x2="418" y2="315" stroke="#059669" strokeWidth="3.5" />
          {/* Right angle square */}
          <rect x="402" y="159" width="16" height="16" fill="none" stroke="#C8102E" strokeWidth="2" />
          {/* Inscribed triangle PQR */}
          <polygon points="210,98 242,277 418,175" fill="rgba(2,132,199,0.10)" stroke="#0284C7" strokeWidth="2.5" />
          {/* Central angle rays */}
          <line x1="300" y1="175" x2="242" y2="277" stroke="#D97706" strokeWidth="2.5" strokeDasharray="5 4" />
          <text x="192" y="96" fontSize="14" fontWeight="700" fill="#0284C7">P (42°)</text>
          <text x="225" y="298" fontSize="14" fontWeight="700" fill="#0284C7">Q</text>
          <text x="430" y="180" fontSize="14" fontWeight="700" fill="#059669">T</text>
          <text x="348" y="166" fontSize="13" fontWeight="700" fill="#C8102E">r = 8 cm</text>
        </svg>
      );
    case 'svg://food_web':
      return (
        <svg viewBox="0 0 640 360" className="w-full h-full bg-[#F0FDF4]">
          {/* Energy Pyramid levels */}
          <polygon points="320,30 110,320 530,320" fill="#DCFCE7" stroke="#15803D" strokeWidth="3" />
          <line x1="163" y1="248" x2="477" y2="248" stroke="#15803D" strokeWidth="2.5" />
          <line x1="215" y1="175" x2="425" y2="175" stroke="#15803D" strokeWidth="2.5" />
          <line x1="268" y1="102" x2="372" y2="102" stroke="#15803D" strokeWidth="2.5" />
          {/* Band fills */}
          <polygon points="163,248 477,248 530,320 110,320" fill="#86EFAC" opacity="0.65" />
          <polygon points="215,175 425,175 477,248 163,248" fill="#FDE68A" opacity="0.7" />
          <polygon points="268,102 372,102 425,175 215,175" fill="#FDBA74" opacity="0.75" />
          <polygon points="320,30 372,102 268,102" fill="#FCA5A5" opacity="0.85" />
          {/* Energy values on right */}
          <text x="540" y="290" fontSize="13" fontWeight="700" fill="#166534">10,000 kJ</text>
          <text x="490" y="218" fontSize="13" fontWeight="700" fill="#92400E">1,000 kJ</text>
          <text x="438" y="145" fontSize="13" fontWeight="700" fill="#9A3412">100 kJ</text>
          <text x="386" y="76" fontSize="13" fontWeight="700" fill="#991B1B">10 kJ</text>
          <text x="320" y="290" textAnchor="middle" fontSize="14" fontWeight="700" fill="#14532D">Grass & Phytoplankton</text>
          <text x="320" y="218" textAnchor="middle" fontSize="14" fontWeight="700" fill="#78350F">Grasshoppers & Deer</text>
          <text x="320" y="146" textAnchor="middle" fontSize="14" fontWeight="700" fill="#7C2D12">Frogs & Foxes</text>
          <text x="320" y="84" textAnchor="middle" fontSize="13" fontWeight="700" fill="#7F1D1D">Eagle</text>
        </svg>
      );
    case 'svg://supply_demand':
      return (
        <svg viewBox="0 0 640 360" className="w-full h-full bg-[#FFFFFF]">
          {/* Axes */}
          <line x1="90" y1="305" x2="570" y2="305" stroke="#0F172A" strokeWidth="3" />
          <line x1="90" y1="40" x2="90" y2="305" stroke="#0F172A" strokeWidth="3" />
          <text x="35" y="175" fontSize="13" fontWeight="700" fill="#0F172A" transform="rotate(-90 35 175)">Price ($)</text>
          <text x="320" y="340" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0F172A">Quantity (Units)</text>
          {/* Demand D1 */}
          <line x1="130" y1="75" x2="480" y2="285" stroke="#0284C7" strokeWidth="4" />
          <text x="488" y="288" fontSize="14" fontWeight="700" fill="#0284C7">D₁</text>
          {/* Demand D2 shifted right */}
          <line x1="205" y1="60" x2="545" y2="265" stroke="#002157" strokeWidth="3.5" strokeDasharray="8 5" />
          <text x="550" y="268" fontSize="14" fontWeight="700" fill="#002157">D₂</text>
          {/* Supply S1 */}
          <line x1="140" y1="280" x2="500" y2="65" stroke="#C8102E" strokeWidth="4" />
          <text x="508" y="68" fontSize="14" fontWeight="700" fill="#C8102E">S₁</text>
          {/* Equilibrium E1 */}
          <circle cx="312" cy="184" r="7" fill="#D97706" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="90" y1="184" x2="312" y2="184" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="4 4" />
          <line x1="312" y1="184" x2="312" y2="305" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="4 4" />
          <text x="64" y="188" fontSize="12" fontWeight="700" fill="#475569">P₁</text>
          <text x="306" y="324" fontSize="12" fontWeight="700" fill="#475569">Q₁</text>
          {/* Equilibrium E2 */}
          <circle cx="354" cy="154" r="7" fill="#15803D" stroke="#FFFFFF" strokeWidth="2" />
          <text x="366" y="150" fontSize="13" fontWeight="700" fill="#15803D">E₂</text>
        </svg>
      );
    case 'svg://volcano_anatomy':
      return (
        <svg viewBox="0 0 640 360" className="w-full h-full bg-[#E0F2FE]">
          {/* Ash Plume */}
          <path d="M 290 105 C 245 75, 245 25, 320 22 C 385 18, 425 45, 395 85 C 420 98, 375 122, 345 108 Z" fill="#64748B" opacity="0.85" />
          {/* Mountain cone */}
          <polygon points="80,305 290,108 350,108 560,305" fill="#78716C" stroke="#44403C" strokeWidth="3" />
          {/* Ground strata */}
          <rect x="0" y="305" width="640" height="55" fill="#57534E" />
          {/* Magma Chamber */}
          <ellipse cx="320" cy="325" rx="115" ry="32" fill="#EA580C" />
          {/* Main Conduit Pipe */}
          <path d="M 304 305 L 308 108 L 332 108 L 336 305 Z" fill="#F97316" />
          {/* Side Vent */}
          <path d="M 332 200 L 428 178 L 434 190 L 334 218 Z" fill="#F97316" />
          {/* Crater lava glow */}
          <ellipse cx="320" cy="108" rx="30" ry="9" fill="#FACC15" />
        </svg>
      );
    case 'svg://human_eye':
      return (
        <svg viewBox="0 0 640 360" className="w-full h-full bg-[#F8FAFC]">
          {/* Eyeball outer sclera */}
          <circle cx="330" cy="180" r="122" fill="#FFFFFF" stroke="#002157" strokeWidth="4" />
          {/* Cornea bulge left */}
          <path d="M 218 124 C 178 152, 178 208, 218 236" fill="#E0F2FE" stroke="#0284C7" strokeWidth="4" />
          {/* Iris */}
          <rect x="218" y="128" width="12" height="34" rx="4" fill="#0369A1" />
          <rect x="218" y="198" width="12" height="34" rx="4" fill="#0369A1" />
          {/* Lens */}
          <ellipse cx="246" cy="180" rx="14" ry="42" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.5" />
          {/* Retina inner arc right */}
          <path d="M 340 65 A 115 115 0 0 1 340 295" fill="none" stroke="#EA580C" strokeWidth="6" />
          {/* Optic nerve right */}
          <path d="M 448 164 L 575 148 L 575 212 L 448 196 Z" fill="#FDE68A" stroke="#D97706" strokeWidth="3" />
          {/* Light rays focusing on retina */}
          <line x1="70" y1="150" x2="246" y2="155" stroke="#F4B41A" strokeWidth="2.5" />
          <line x1="70" y1="210" x2="246" y2="205" stroke="#F4B41A" strokeWidth="2.5" />
          <line x1="246" y1="155" x2="444" y2="180" stroke="#F4B41A" strokeWidth="2.5" />
          <line x1="246" y1="205" x2="444" y2="180" stroke="#F4B41A" strokeWidth="2.5" />
        </svg>
      );
    case 'svg://binary_logic_gates':
      return (
        <svg viewBox="0 0 640 360" className="w-full h-full bg-[#0F172A]">
          {/* Input wires */}
          <line x1="75" y1="95" x2="195" y2="95" stroke="#38BDF8" strokeWidth="3.5" />
          <line x1="75" y1="145" x2="195" y2="145" stroke="#38BDF8" strokeWidth="3.5" />
          <line x1="75" y1="255" x2="195" y2="255" stroke="#F4B41A" strokeWidth="3.5" />
          <text x="42" y="100" fontSize="16" fontWeight="700" fill="#FFFFFF">A = 1</text>
          <text x="42" y="150" fontSize="16" fontWeight="700" fill="#FFFFFF">B = 0</text>
          <text x="42" y="260" fontSize="16" fontWeight="700" fill="#FFFFFF">C = 0</text>
          {/* AND Gate */}
          <path d="M 195 75 L 250 75 A 45 45 0 0 1 250 165 L 195 165 Z" fill="#1E293B" stroke="#38BDF8" strokeWidth="3" />
          <text x="236" y="126" textAnchor="middle" fontSize="14" fontWeight="700" fill="#E0F2FE">AND</text>
          {/* NOT Gate */}
          <polygon points="195,228 265,255 195,282" fill="#1E293B" stroke="#F4B41A" strokeWidth="3" />
          <circle cx="273" cy="255" r="7" fill="#1E293B" stroke="#F4B41A" strokeWidth="3" />
          <text x="220" y="260" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FEF3C7">NOT</text>
          {/* Connecting wires to OR gate */}
          <path d="M 295 120 L 355 120 L 355 168 L 405 168" fill="none" stroke="#94A3B8" strokeWidth="3.5" />
          <path d="M 280 255 L 355 255 L 355 212 L 405 212" fill="none" stroke="#94A3B8" strokeWidth="3.5" />
          {/* OR Gate */}
          <path d="M 398 145 Q 422 190 398 235 L 455 235 Q 498 235 516 190 Q 498 145 455 145 Z" fill="#1E293B" stroke="#34D399" strokeWidth="3" />
          <text x="454" y="196" textAnchor="middle" fontSize="14" fontWeight="700" fill="#D1FAE5">OR</text>
          {/* Output */}
          <line x1="516" y1="190" x2="575" y2="190" stroke="#34D399" strokeWidth="4" />
          <text x="584" y="196" fontSize="18" fontWeight="700" fill="#34D399">Y</text>
        </svg>
      );
    case 'svg://silk_road_trade':
      return (
        <svg viewBox="0 0 640 360" className="w-full h-full bg-[#FEF9EE]">
          {/* Stylized landmass */}
          <path d="M 40 70 L 580 55 L 605 205 L 515 260 L 420 215 L 365 275 L 270 225 L 185 245 L 90 190 Z" fill="#E7D8B9" stroke="#B49B6B" strokeWidth="2.5" />
          {/* Overland Silk Road */}
          <path d="M 525 148 Q 435 112 340 132 Q 245 152 145 130" fill="none" stroke="#C8102E" strokeWidth="4.5" strokeDasharray="10 5" />
          {/* Maritime Spice Route */}
          <path d="M 530 225 Q 420 315 310 278 Q 200 242 135 178" fill="none" stroke="#0284C7" strokeWidth="4" />
          {/* Trade Hubs */}
          {[
            { x: 525, y: 148, label: "Chang'an" },
            { x: 340, y: 132, label: 'Samarkand' },
            { x: 245, y: 152, label: 'Baghdad' },
            { x: 145, y: 130, label: 'Constantinople' },
            { x: 365, y: 270, label: 'Calicut' },
          ].map((hub) => (
            <g key={hub.label}>
              <circle cx={hub.x} cy={hub.y} r="7" fill="#002157" stroke="#F4B41A" strokeWidth="2.5" />
              <text x={hub.x} y={hub.y - 12} textAnchor="middle" fontSize="12" fontWeight="700" fill="#002157">
                {hub.label}
              </text>
            </g>
          ))}
          <text x="42" y="330" fontSize="12" fontWeight="700" fill="#C8102E">--- Overland Silk Caravan Route</text>
          <text x="275" y="330" fontSize="12" fontWeight="700" fill="#0284C7">─── Indian Ocean Maritime Route</text>
        </svg>
      );
    default:
      return null;
  }
}

export function resolveVisualSrc(imageUrl?: string): string | null {
  if (!imageUrl) return null;
  if (PHOTO_MAP[imageUrl]) return PHOTO_MAP[imageUrl];
  if (imageUrl.startsWith('svg://')) return null;
  return imageUrl;
}

interface QuestionVisualStageProps {
  imageUrl?: string;
  caption?: string;
  labelPoints?: ImageLabelPoint[];
  activeMarker?: string | null;
  answeredMarkers?: Record<string, boolean>;
  onSelectMarker?: (marker: string) => void;
  interactivePinPlacement?: boolean;
  onPlacePin?: (xPercent: number, yPercent: number) => void;
  className?: string;
}

export function QuestionVisualStage({
  imageUrl,
  caption,
  labelPoints = [],
  activeMarker,
  answeredMarkers,
  onSelectMarker,
  interactivePinPlacement = false,
  onPlacePin,
  className = '',
}: QuestionVisualStageProps) {
  if (!imageUrl) return null;
  const isBuiltInSvg = imageUrl.startsWith('svg://');
  const resolvedSrc = resolveVisualSrc(imageUrl);

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactivePinPlacement || !onPlacePin) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    onPlacePin(Math.max(4, Math.min(96, x)), Math.max(4, Math.min(96, y)));
  };

  return (
    <figure className={`space-y-2 ${className}`}>
      <div
        onClick={handleStageClick}
        className={`relative w-full aspect-[16/10] rounded-lg overflow-hidden border border-[#DCE3EC] bg-[#F8FAFC] select-none ${
          interactivePinPlacement ? 'cursor-crosshair ring-2 ring-[#F4B41A]/60' : ''
        }`}
      >
        {isBuiltInSvg ? (
          renderBuiltInSvg(imageUrl)
        ) : resolvedSrc ? (
          <img
            src={resolvedSrc}
            alt={caption || 'Assessment visual diagram'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain bg-[#F8FAFC]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#EEF2F7] text-xs text-[#475569]">
            Visual diagram unavailable
          </div>
        )}

        {/* Interactive Pin Markers for Labeling Questions */}
        {labelPoints.map((pt) => {
          const isActive = activeMarker === pt.marker;
          const isAnswered = Boolean(answeredMarkers?.[pt.marker]);
          return (
            <button
              key={pt.id}
              type="button"
              onClick={(ev) => {
                ev.stopPropagation();
                onSelectMarker?.(pt.marker);
              }}
              style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
              title={`Pin ${pt.marker}`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full font-mono text-xs font-bold shadow-lg border-2 flex items-center justify-center transition-transform cursor-pointer ${
                isActive
                  ? 'bg-[#F4B41A] text-[#002157] border-[#002157] scale-115 z-20'
                  : isAnswered
                    ? 'bg-[#15803D] text-white border-white z-10'
                    : 'bg-[#002157] text-white border-[#F4B41A] hover:scale-110 z-10'
              }`}
            >
              {pt.marker}
            </button>
          );
        })}

        {interactivePinPlacement && (
          <div className="absolute bottom-2.5 left-2.5 bg-[#002157]/90 text-white text-[11px] px-2.5 py-1 rounded">
            Click anywhere on the diagram to place the next labeling pin
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="text-xs text-[#475569] leading-snug">{caption}</figcaption>
      )}
    </figure>
  );
}
