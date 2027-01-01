export type DrawerTabId =
  | 'walkthrough'
  | 'bookings'
  | 'studio'
  | 'member-pass'
  | 'wholesale'
  | 'live-floor'
  | 'owner-cms';

export interface SignatureItem {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  region: string;
  subtitle: string;
  watermark: string;
  tagline: string;
  theme: 'light' | 'dark';
  plateUrl: string;
  itemUrl: string;
  priceInr: number;
  description: string;
  menuLine1: string;
  menuLine2: string;
  notes: readonly [string, string, string];
  ctaLabel: string;
  ctaTab: DrawerTabId;
}

export const HERO_MEDIA = {
  introUrl: '/media/intro-lane.webp',
  heroUrl: '/media/hero.webp',
  heroItemUrl: '/media/item-pourover.webp',
  smearUrl: '/media/smear.webp',
  branchCornerUrl: '/media/plate-pourover.webp',
} as const;

export const SIGNATURES: readonly SignatureItem[] = [
  {
    id: 'ratnagiri-pourover',
    number: '01',
    title: 'RATNAGIRI POUR',
    shortTitle: 'POUR-OVER',
    region: 'CHIKMAGALUR · V60',
    subtitle: 'Single-Origin Washed · 93°C',
    watermark: 'POUR',
    tagline: 'Slow Bloom, Clean Finish.',
    theme: 'light',
    plateUrl: '/media/plate-pourover.webp',
    itemUrl: '/media/item-pourover.webp',
    priceInr: 280,
    description:
      'High-elevation washed lot from Ratnagiri Estate, hand-poured over a Hario V60 for bright bergamot aroma and a clean white-peach finish.',
    menuLine1: 'Bergamot, white peach and clean clarity.',
    menuLine2: 'Hand-poured to order at the counter.',
    notes: ['BERGAMOT', 'WHITE PEACH', 'ALMOND'],
    ctaLabel: 'OPEN BREW RATIO',
    ctaTab: 'studio',
  },
  {
    id: 'sbr-house-espresso',
    number: '02',
    title: 'HOUSE ESPRESSO',
    shortTitle: 'ESPRESSO',
    region: 'ROASTERY · DOUBLE',
    subtitle: 'Roasted Small-Batch · 1:2.2',
    watermark: 'CREMA',
    tagline: 'Roasted Deep, Pulled Velvet.',
    theme: 'dark',
    plateUrl: '/media/plate-espresso.webp',
    itemUrl: '/media/item-espresso.webp',
    priceInr: 210,
    description:
      'Our twice-weekly house roast pulled as a syrupy double shot in dark stoneware, balancing dark cacao bitterness with toasted hazelnut sweetness.',
    menuLine1: 'Velvet crema, cacao and toasted nut.',
    menuLine2: 'Dialed every morning on the bar.',
    notes: ['DARK CACAO', 'HAZELNUT', 'JAGGERY'],
    ctaLabel: 'RESERVE BAR SEAT',
    ctaTab: 'bookings',
  },
  {
    id: 'araku-cold-brew',
    number: '03',
    title: 'ARAKU COLD BREW',
    shortTitle: 'COLD BREW',
    region: 'ARAKU VALLEY · 18H',
    subtitle: 'Red Honey · Clear Ice',
    watermark: 'CHILL',
    tagline: 'Steeped Cold, Bright Peel.',
    theme: 'dark',
    plateUrl: '/media/plate-coldbrew.webp',
    itemUrl: '/media/item-coldbrew.webp',
    priceInr: 260,
    description:
      'Eighteen-hour slow cold extraction of Araku red-honey beans served over hand-cut clear ice with a fresh twist of Nagpur orange zest.',
    menuLine1: 'Chilled honey sweetness with citrus lift.',
    menuLine2: 'Built for warm Ahmedabad afternoons.',
    notes: ['ORANGE ZEST', 'DRIED FIG', 'COCOA NIB'],
    ctaLabel: 'CHECK LIVE FLOOR',
    ctaTab: 'live-floor',
  },
  {
    id: 'pistachio-cardamom-tart',
    number: '04',
    title: 'PISTACHIO TART',
    shortTitle: 'TART',
    region: 'BAKEHOUSE · WARM',
    subtitle: 'Green Cardamom · Frangipane',
    watermark: 'TART',
    tagline: 'Toasted Crunch, Gentle Spice.',
    theme: 'light',
    plateUrl: '/media/plate-tart.webp',
    itemUrl: '/media/item-tart.webp',
    priceInr: 340,
    description:
      'Crisp laminated pâte sucrée filled with stone-ground pistachio frangipane, freshly bruised green cardamom, and a whisper of gold leaf.',
    menuLine1: 'Roasted pistachio, butter crust and spice.',
    menuLine2: 'Finished crisp from the morning rack.',
    notes: ['PISTACHIO', 'CARDAMOM', 'GOLD LEAF'],
    ctaLabel: 'VIEW MEMBER PASS',
    ctaTab: 'member-pass',
  },
  {
    id: 'country-sourdough',
    number: '05',
    title: 'COUNTRY LOAF',
    shortTitle: 'SOURDOUGH',
    region: 'DECK OVEN · 36H',
    subtitle: 'Stone-Milled · Naturally Leavened',
    watermark: 'CRUST',
    tagline: 'Crackling Ear, Open Crumb.',
    theme: 'light',
    plateUrl: '/media/plate-sourdough.webp',
    itemUrl: '/media/item-sourdough.webp',
    priceInr: 290,
    description:
      'Thirty-six hour cold-fermented sourdough boule baked on hearth stone until deeply blistered outside and soft, custardy, and aromatic within.',
    menuLine1: 'Blistered amber crust and wild tang.',
    menuLine2: 'Dropped fresh every afternoon.',
    notes: ['WHOLE WHEAT', 'SEA SALT', 'STARTER'],
    ctaLabel: 'WHOLESALE LOAVES',
    ctaTab: 'wholesale',
  },
  {
    id: 'burnt-basque',
    number: '06',
    title: 'BURNT BASQUE',
    shortTitle: 'BASQUE',
    region: 'PATISSERIE · SLICE',
    subtitle: 'Caramelized Top · Flaky Salt',
    watermark: 'CAKE',
    tagline: 'Charred Crown, Silk Center.',
    theme: 'dark',
    plateUrl: '/media/plate-basque.webp',
    itemUrl: '/media/item-basque.webp',
    priceInr: 380,
    description:
      'High-heat caramelized cheesecake with deeply toasted smoky edges, a cool custard center, and a restrained pinch of flaky sea salt.',
    menuLine1: 'Smoky caramel crust and molten custard.',
    menuLine2: 'The quiet close to the evening.',
    notes: ['CARAMEL', 'VANILLA BEAN', 'FLAKY SALT'],
    ctaLabel: 'BOOK TASTING',
    ctaTab: 'bookings',
  },
] as const;
