import type { SignatureItem } from './signatures.ts';

export interface SensoryProfile {
  acidity: number; // 0..10
  sweetness: number; // 0..10
  body: number; // 0..10
  clarity: number; // 0..10
  finish: number; // 0..10
}

export interface SignatureMeta {
  sensory: SensoryProfile;
  matchBrew: 'pour-over' | 'espresso' | 'cold' | 'bakery';
  matchMood: 'bright' | 'rich' | 'comfort' | 'indulgent';
  pairWithId: string;
  variants: readonly string[];
  originTag: string;
}

export const SIGNATURE_META: Record<SignatureItem['id'], SignatureMeta> = {
  'ratnagiri-pourover': {
    sensory: { acidity: 8.5, sweetness: 7.5, body: 4.5, clarity: 9.5, finish: 8.0 },
    matchBrew: 'pour-over',
    matchMood: 'bright',
    pairWithId: 'pistachio-cardamom-tart',
    variants: ['Hot · V60', 'Over Flash Ice', '250g Whole Bean'],
    originTag: '1,380 masl · Washed · Chikmagalur',
  },
  'sbr-house-espresso': {
    sensory: { acidity: 4.5, sweetness: 7.8, body: 9.2, clarity: 6.2, finish: 8.8 },
    matchBrew: 'espresso',
    matchMood: 'rich',
    pairWithId: 'burnt-basque',
    variants: ['Double Shot', 'With Oat Milk', 'Cortado'],
    originTag: '1,180 masl · House Blend · Dual Origin',
  },
  'araku-cold-brew': {
    sensory: { acidity: 6.8, sweetness: 8.4, body: 6.5, clarity: 8.2, finish: 8.5 },
    matchBrew: 'cold',
    matchMood: 'bright',
    pairWithId: 'country-sourdough',
    variants: ['On Clear Ice', 'Citrus Tonic Top', '250ml Bottle'],
    originTag: '1,220 masl · Red Honey · Araku Valley',
  },
  'pistachio-cardamom-tart': {
    sensory: { acidity: 3.0, sweetness: 8.2, body: 7.8, clarity: 6.8, finish: 8.6 },
    matchBrew: 'bakery',
    matchMood: 'comfort',
    pairWithId: 'ratnagiri-pourover',
    variants: ['Room Temp', 'Lightly Warmed', 'Box of 2'],
    originTag: 'Deck Oven · Roasted Green Pistachio',
  },
  'country-sourdough': {
    sensory: { acidity: 6.2, sweetness: 5.8, body: 8.8, clarity: 7.5, finish: 8.4 },
    matchBrew: 'bakery',
    matchMood: 'comfort',
    pairWithId: 'araku-cold-brew',
    variants: ['Whole Boule', 'Sliced Thick', 'Half Loaf + Butter'],
    originTag: '36h Cold Proof · Stone-Milled Wheat',
  },
  'burnt-basque': {
    sensory: { acidity: 3.8, sweetness: 8.6, body: 9.4, clarity: 7.0, finish: 9.2 },
    matchBrew: 'bakery',
    matchMood: 'indulgent',
    pairWithId: 'sbr-house-espresso',
    variants: ['Chilled Slice', 'With Sea Salt', 'Whole 6" Cake'],
    originTag: 'High-Heat Bake · Vanilla Custard',
  },
};

export interface RoastTelemetry {
  batchCode: string;
  batchId: string;
  name: string;
  origin: string;
  roasterName: string;
  roastDate: string;
  batchSizeKg: number;
  qScore: number;
  agtronWhole: number;
  agtronGround: number;
  chargeTempC: number;
  turningPointSec: number;
  firstCrackSec: number;
  dropSec: number;
  dropTempC: number;
  developmentPct: number;
  /** Bean temp in Celsius sampled every 60s from 0 to drop */
  beanTempCurve: readonly number[];
  /** Rate of rise (°C/min) corresponding to curve */
  rorCurve: readonly number[];
  qcNotes: string;
}

export const ROAST_TELEMETRY: readonly RoastTelemetry[] = [
  {
    batchCode: 'KRA-2612-01',
    batchId: 'batch-ratnagiri-washed',
    name: 'Ratnagiri Estate Lot 14',
    origin: 'Chikmagalur, Karnataka',
    roasterName: 'Arjun M. (Head Roaster)',
    roastDate: '26 Dec 2026',
    batchSizeKg: 12,
    qScore: 86.75,
    agtronWhole: 74,
    agtronGround: 84,
    chargeTempC: 196,
    turningPointSec: 88,
    firstCrackSec: 468,
    dropSec: 558,
    dropTempC: 205.8,
    developmentPct: 16.1,
    beanTempCurve: [196, 86, 118, 141, 160, 176, 189, 198, 204, 205.8],
    rorCurve: [0, 16, 18, 17, 15, 13, 10.5, 8.2, 6.4, 5.1],
    qcNotes: 'Clean jasmine aromatics, crisp bergamot acidity, silky peach finish at 24h rest.',
  },
  {
    batchCode: 'KRA-2612-02',
    batchId: 'batch-araku-honey',
    name: 'Araku Valley Red Honey',
    origin: 'Padmapuram Collective, AP',
    roasterName: 'Nisha K. (QC & Roast)',
    roastDate: '27 Dec 2026',
    batchSizeKg: 15,
    qScore: 85.5,
    agtronWhole: 68,
    agtronGround: 78,
    chargeTempC: 201,
    turningPointSec: 84,
    firstCrackSec: 486,
    dropSec: 588,
    dropTempC: 209.2,
    developmentPct: 17.3,
    beanTempCurve: [201, 89, 122, 146, 164, 179, 191, 200, 206, 209.2],
    rorCurve: [0, 15, 19, 17.5, 14.8, 12.2, 9.8, 7.6, 5.8, 4.4],
    qcNotes: 'Rounded jaggery sweetness, fig jam mid-palate, lingering cacao nib dryness.',
  },
  {
    batchCode: 'KRA-2612-03',
    batchId: 'batch-biligiri-natural',
    name: 'Biligiri Hills Anaerobic',
    origin: 'B.R. Hills, Coorg',
    roasterName: 'Arjun M. (Head Roaster)',
    roastDate: '25 Dec 2026',
    batchSizeKg: 10,
    qScore: 87.25,
    agtronWhole: 64,
    agtronGround: 74,
    chargeTempC: 199,
    turningPointSec: 86,
    firstCrackSec: 495,
    dropSec: 604,
    dropTempC: 211.4,
    developmentPct: 18.0,
    beanTempCurve: [199, 87, 120, 143, 162, 178, 190, 200, 207, 211.4],
    rorCurve: [0, 14.5, 18.5, 17, 14.2, 11.8, 9.4, 7.2, 5.6, 4.1],
    qcNotes: 'Plum liqueur aroma, heavy velvety body, warming green cardamom finish.',
  },
];

export interface HourlyCrowdSlot {
  hourLabel: string;
  loadPct: number; // 0..100
  vibe: 'quiet' | 'buzzing' | 'full';
  note: string;
}

export const HOURLY_CROWD_SBR: readonly HourlyCrowdSlot[] = [
  { hourLabel: '8a', loadPct: 28, vibe: 'quiet', note: 'Morning calm · Best for laptops' },
  { hourLabel: '9a', loadPct: 48, vibe: 'buzzing', note: 'First pour-over rush' },
  { hourLabel: '10a', loadPct: 62, vibe: 'buzzing', note: 'Bakery rack opens warm' },
  { hourLabel: '11a', loadPct: 54, vibe: 'buzzing', note: 'Cupping table active' },
  { hourLabel: '12p', loadPct: 42, vibe: 'quiet', note: 'Midday courtyard lull' },
  { hourLabel: '1p', loadPct: 38, vibe: 'quiet', note: 'Quiet lunch seating' },
  { hourLabel: '2p', loadPct: 34, vibe: 'quiet', note: 'Best reading hour' },
  { hourLabel: '3p', loadPct: 52, vibe: 'buzzing', note: 'Afternoon roast aroma' },
  { hourLabel: '4p', loadPct: 72, vibe: 'buzzing', note: 'Sourdough boule drop' },
  { hourLabel: '5p', loadPct: 86, vibe: 'full', note: 'Evening terrace filling' },
  { hourLabel: '6p', loadPct: 94, vibe: 'full', note: 'Peak Sindhu Bhavan hour' },
  { hourLabel: '7p', loadPct: 90, vibe: 'full', note: 'Basque cake rush' },
  { hourLabel: '8p', loadPct: 74, vibe: 'buzzing', note: 'Warm lights, steady hum' },
  { hourLabel: '9p', loadPct: 48, vibe: 'quiet', note: 'Decaf & night wind-down' },
];
