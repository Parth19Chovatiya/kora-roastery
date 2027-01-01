export interface IndianOriginEstate {
  id: string;
  region: string;
  state: string;
  estate: string;
  elevation: string;
  harvest: string;
  process: string;
  shadeCanopy: string;
  cupSummary: string;
  story: string;
  batchCode: string;
  recommendedSlideIdx: number;
}

export const INDIAN_ORIGINS: readonly IndianOriginEstate[] = [
  {
    id: 'chikmagalur',
    region: 'Chikmagalur',
    state: 'Karnataka',
    estate: 'Ratnagiri Estate · Lot 14',
    elevation: '1,380 masl',
    harvest: 'Nov – Feb',
    process: 'Washed',
    shadeCanopy: 'Silver oak, wild fig & Malabar black pepper',
    cupSummary: 'Bergamot · White Peach · Roasted Almond',
    story:
      'Picked ripe along misty Western Ghats slopes where monsoon cloud cover slows cherry maturation for bright, tea-like clarity in a V60 pour-over.',
    batchCode: 'KRA-2612-01',
    recommendedSlideIdx: 0,
  },
  {
    id: 'araku',
    region: 'Araku Valley',
    state: 'Andhra Pradesh',
    estate: 'Padmapuram Collective',
    elevation: '1,220 masl',
    harvest: 'Dec – Mar',
    process: 'Red Honey',
    shadeCanopy: 'Native jackfruit, mango & pepper trellises',
    cupSummary: 'Jaggery · Dried Fig · Cocoa Nib',
    story:
      'Smallholder tribal farmers in the Eastern Ghats sun-dry pulped cherries on raised bamboo beds, preserving natural mucilage sweetness ideal for cold brew.',
    batchCode: 'KRA-2612-02',
    recommendedSlideIdx: 2,
  },
  {
    id: 'coorg',
    region: 'Kodagu (Coorg)',
    state: 'Karnataka',
    estate: 'Biligiri Hills Micro-Lot',
    elevation: '1,460 masl',
    harvest: 'Dec – Feb',
    process: 'Anaerobic Natural',
    shadeCanopy: 'Dense rainforest canopy & cardamom undergrowth',
    cupSummary: 'Black Plum · Dark Cacao · Green Cardamom',
    story:
      'Sealed 72-hour cherry fermentation followed by slow patio drying yields heavy, syrupy body and warm spice tailored to espresso and Basque cake pairings.',
    batchCode: 'KRA-2612-03',
    recommendedSlideIdx: 5,
  },
  {
    id: 'nilgiris',
    region: 'Nilgiris',
    state: 'Tamil Nadu',
    estate: 'High-Range Roast Lot',
    elevation: '1,520 masl',
    harvest: 'Jan – Mar',
    process: 'Classic Pulped Natural',
    shadeCanopy: 'Eucalyptus ridge & native shola forest',
    cupSummary: 'Toasted Hazelnut · Palm Sugar · Dark Caramel',
    story:
      'Our tribute to classic South Indian filter kaapi — roasted medium-dark, 100% chicory-free, brewed thick through brass filters and pulled brisk in a davara.',
    batchCode: 'KRA-2612-02',
    recommendedSlideIdx: 1,
  },
];

export interface CafeSpecialItem {
  id: string;
  name: string;
  gujarati?: string;
  description: string;
  priceInr: number;
  tags: readonly string[];
}

export const INDIAN_HOUSE_SPECIALS: readonly CafeSpecialItem[] = [
  {
    id: 'sp-kaapi',
    name: 'SBR Brass Filter Kaapi',
    gujarati: 'ફિલ્ટર કાફી',
    description: 'Chicory-free Nilgiris decoction pulled high with frothy A2 farm milk and palm jaggery.',
    priceInr: 190,
    tags: ['100% VEG', 'SIGNATURE'],
  },
  {
    id: 'sp-jaggery-cb',
    name: 'Kolhapuri Jaggery Cold Brew',
    gujarati: 'ગોળ કોલ્ડ બ્રૂ',
    description: '18-hour Araku cold brew stirred with smoked sugarcane jaggery syrup and orange rind.',
    priceInr: 270,
    tags: ['VEGAN', 'DAIRY-FREE'],
  },
  {
    id: 'sp-masala-affogato',
    name: 'Cardamom Chai Affogato',
    description: 'House vanilla bean gelato drowned in a warm spiced espresso-masala shot.',
    priceInr: 290,
    tags: ['EGGLESS', '100% VEG'],
  },
  {
    id: 'sp-bun-maska',
    name: 'Sourdough Bun Maska',
    gujarati: 'બન મસ્કા',
    description: 'Soft brioche-style sourdough roll split warm with whipped cultured white butter & sea salt.',
    priceInr: 210,
    tags: ['EGGLESS', 'JAIN OPTION'],
  },
];

export interface DietaryInfo {
  badge: string;
  jainFriendly?: boolean;
  eggless?: boolean;
}

export const SIGNATURE_DIETARY: Record<string, DietaryInfo> = {
  'ratnagiri-pourover': { badge: 'VEGAN · DAIRY-FREE', jainFriendly: true },
  'sbr-house-espresso': { badge: 'VEGAN · OAT OPTION', jainFriendly: true },
  'araku-cold-brew': { badge: 'VEGAN · 18H STEEP', jainFriendly: true },
  'pistachio-cardamom-tart': { badge: '100% VEG · EGGLESS', eggless: true },
  'country-sourdough': { badge: 'VEGAN · 36H PROOF', jainFriendly: true },
  'burnt-basque': { badge: '100% VEG · EGGLESS', eggless: true },
};

export interface RoasteryEvent {
  id: string;
  day: string;
  time: string;
  title: string;
  spot: string;
  fee: string;
  seatsTotal: number;
  seatsTaken: number;
  description: string;
}

export const ROASTERY_EVENTS: readonly RoasteryEvent[] = [
  {
    id: 'evt-kaapi',
    day: 'Every Saturday',
    time: '10:30 AM',
    title: 'Brass Filter Kaapi & Grind Lab',
    spot: 'Tasting Counter',
    fee: 'Complimentary',
    seatsTotal: 12,
    seatsTaken: 8,
    description: 'Dial decoction grind size, compare brass vs. V60 extraction, and taste fresh palm jaggery pairings.',
  },
  {
    id: 'evt-run',
    day: 'Every Sunday',
    time: '07:30 AM',
    title: 'SBR Morning Run + Cold Brew Shot',
    spot: 'Quiet Courtyard',
    fee: 'Free · Open to All',
    seatsTotal: 30,
    seatsTaken: 19,
    description: 'Easy 5 km neighborhood loop along Sindhu Bhavan Road finishing with chilled Araku jaggery shots.',
  },
  {
    id: 'evt-sourdough',
    day: 'First Sunday',
    time: '04:30 PM',
    title: 'Sourdough Scoring & Acoustic Courtyard',
    spot: 'Bakery Vault',
    fee: '₹450 (redeemable on loaf)',
    seatsTotal: 16,
    seatsTaken: 11,
    description: 'Learn starter maintenance and hearth scoring, followed by a stripped-down acoustic evening set.',
  },
];

export interface GuestNote {
  id: string;
  quote: string;
  author: string;
  context: string;
}

export const GUEST_NOTES: readonly GuestNote[] = [
  {
    id: 'gn-1',
    quote: 'The only place on Sindhu Bhavan Road where you can actually check the roast curve before ordering your V60.',
    author: 'R. Shah (Demo)',
    context: 'Weekend Regular · Bodakdev',
  },
  {
    id: 'gn-2',
    quote: 'Quiet morning courtyard, fast Wi-Fi, and eggless pistachio cardamom tart straight off the deck oven.',
    author: 'N. Mehta (Demo)',
    context: 'Architect · Thaltej',
  },
  {
    id: 'gn-3',
    quote: 'Finally a specialty roaster treating Chikmagalur and Araku estates with real respect — and great filter kaapi too.',
    author: 'V. Iyer (Demo)',
    context: 'Coffee Enthusiast · Prahlad Nagar',
  },
];

export const CAFE_INFO = {
  addressLine1: 'Plot 14, Off Sindhu Bhavan Road',
  addressLine2: 'Bodakdev, Ahmedabad, Gujarat 380054',
  hoursDisplay: 'Daily · 8:00 AM – 11:00 PM IST',
  phoneDisplay: '+91 79 XXXX 4210 (Demo)',
  emailDisplay: 'hello@kora-roastery-demo.invalid',
  fssaiNotice: 'FSSAI Reg. Placeholder: 107XXXXXXXXXX (Local Demo)',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Sindhu+Bhavan+Road+Bodakdev+Ahmedabad+380054',
  openHourIst: 8,
  closeHourIst: 23,
} as const;
