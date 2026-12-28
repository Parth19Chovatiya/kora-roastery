export type TenantConfig = {
  tenantSlug: string;
  brandName: string;
  locationLine: string;
  city: string;
  stateCode: string;
  gstinDemo: string;
  demoMode: boolean;
};

/* -------------------------------------------------------------------------- */
/* 1. Spatial Roastery Walk-Through State                                     */
/* -------------------------------------------------------------------------- */

export type WalkthroughStopId =
  | 'roasting-floor'
  | 'tasting-counter'
  | 'bakery-vault'
  | 'quiet-courtyard';

export type TransitionDirection = 'forward' | 'backward' | 'none';
export type TransitionSource = 'scroll' | 'step' | 'jump' | 'keyboard';

export interface WalkthroughStop {
  id: WalkthroughStopId;
  index: number;
  label: string;
  shortLabel: string;
  summary: string;
  scrollRange: readonly [number, number]; // [startInclusive, endInclusive] in 0..1
  anchorProgress: number;
  capabilities: readonly string[];
}

export interface WalkthroughState {
  activeStopId: WalkthroughStopId;
  activeIndex: number;
  progress: number; // normalized 0..1 across entire walk-through
  localProgress: number; // normalized 0..1 inside the active stop range
  direction: TransitionDirection;
  lastTransitionSource: TransitionSource;
  transitionCount: number;
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/* 2. Booking & Subscription Engine                                           */
/* -------------------------------------------------------------------------- */

export type BookingKind = 'tasting-bar' | 'cupping-flight';
export type BookingStatus = 'confirmed' | 'cancelled';

export interface TimeSlotDefinition {
  id: string;
  label: string;
  kind: BookingKind;
  capacity: number;
}

export interface BookingInput {
  kind: BookingKind;
  date: string; // YYYY-MM-DD
  slotId: string;
  partySize: number;
  guestName: string;
  guestContact: string;
  notes?: string;
}

export interface BookingRecord {
  id: string;
  confirmationId: string;
  kind: BookingKind;
  date: string;
  slotId: string;
  slotLabel: string;
  partySize: number;
  guestName: string;
  guestContact: string;
  notes: string;
  status: BookingStatus;
  createdAt: string;
}

export type SubscriptionFrequency = 'weekly' | 'biweekly' | 'monthly';
export type SubscriptionStatus = 'active' | 'paused';

export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  bagWeightGrams: number;
  frequency: SubscriptionFrequency;
  priceInr: number;
  status: SubscriptionStatus;
  nextDispatchDate: string; // YYYY-MM-DD
  grindProfile: 'whole-bean' | 'pour-over' | 'espresso' | 'aeropress';
  updatedAt: string;
}

export interface BookingSubscriptionState {
  slots: TimeSlotDefinition[];
  bookings: BookingRecord[];
  plans: SubscriptionPlan[];
  ownerMode: boolean;
}

/* -------------------------------------------------------------------------- */
/* 3. Barista & Roast Studio State                                            */
/* -------------------------------------------------------------------------- */

export type BrewMethod = 'v60' | 'aeropress' | 'espresso';

export interface BrewMethodDefaults {
  method: BrewMethod;
  label: string;
  grindSetting: string;
  waterTempC: number;
  defaultDoseGrams: number;
  defaultRatio: number; // output grams per 1g coffee
  targetTimeSeconds: number;
  bloomMultiplier: number; // e.g. 2.5x dose for pour-over; 0 for espresso
  steps: readonly { label: string; atSecond: number }[];
}

export interface OriginBatch {
  id: string;
  batchCode: string;
  name: string;
  estate: string;
  region: string;
  process: string;
  roastLevel: 'light' | 'medium-light' | 'medium' | 'medium-dark';
  elevationMasl: number;
  roastDate: string; // YYYY-MM-DD
  tastingNotes: readonly string[];
  methodDefaults: Record<BrewMethod, BrewMethodDefaults>;
}

export interface RatioCalculationInput {
  method: BrewMethod;
  doseGrams?: number;
  outputGrams?: number;
  ratio?: number;
  defaults: BrewMethodDefaults;
}

export interface RatioCalculationResult {
  method: BrewMethod;
  doseGrams: number;
  outputGrams: number;
  ratio: number;
  bloomGrams: number;
  waterTempC: number;
  grindSetting: string;
  targetTimeSeconds: number;
}

export type BrewTimerPhase = 'idle' | 'running' | 'paused' | 'completed';

export interface BrewTimerState {
  method: BrewMethod;
  targetSeconds: number;
  elapsedSeconds: number;
  remainingSeconds: number;
  phase: BrewTimerPhase;
  startedAtMs: number | null;
  accumulatedMs: number;
}

export interface BaristaStudioState {
  batches: OriginBatch[];
  activeBatchId: string;
  activeMethod: BrewMethod;
  customDoseGrams: number | null;
  customOutputGrams: number | null;
  customRatio: number | null;
}

/* -------------------------------------------------------------------------- */
/* 4. Member QR Bean Pass                                                     */
/* -------------------------------------------------------------------------- */

export interface MemberProfile {
  id: string;
  memberCode: string;
  displayName: string;
  maskedPhone: string;
  joinedDate: string;
  stampBalance: number;
  lifetimeVisits: number;
}

export interface StampVisit {
  id: string;
  memberId: string;
  timestamp: string;
  stampsDelta: number;
  reason: string;
  verifiedTokenNonce: string | null;
  source: 'qr-scan' | 'manual-override' | 'offline-sync' | 'redemption';
}

export interface RewardCatalogItem {
  id: string;
  name: string;
  stampsCost: number;
  description: string;
}

export type RedemptionStatus = 'pending' | 'claimed' | 'cancelled';

export interface RewardRedemptionRecord {
  id: string;
  rewardId: string;
  rewardName: string;
  stampsCost: number;
  status: RedemptionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface QrPassPayload {
  v: 1;
  tenant: string;
  memberId: string;
  memberCode: string;
  nonce: string;
  issuedAt: number; // unix epoch ms
  expiresAt: number; // unix epoch ms
  sig: string;
}

export interface QrVerificationResult {
  valid: boolean;
  reason:
    | 'ok'
    | 'malformed'
    | 'wrong-tenant'
    | 'expired'
    | 'invalid-signature'
    | 'replay-detected';
  payload: QrPassPayload | null;
}

export interface OfflineQueueEntry {
  id: string;
  rawPayload: string;
  queuedAt: string;
  stampsToAdd: number;
  note: string;
  synced: boolean;
}

export interface MemberPassState {
  member: MemberProfile;
  visits: StampVisit[];
  rewards: RewardCatalogItem[];
  redemptions: RewardRedemptionRecord[];
  consumedNonces: string[];
  ttlSeconds: number;
}

/* -------------------------------------------------------------------------- */
/* 5. Wholesale & GST Ledger                                                  */
/* -------------------------------------------------------------------------- */

export type WholesaleInquiryStatus = 'new' | 'reviewing' | 'quoted' | 'approved' | 'declined';

export interface WholesaleInquiryInput {
  businessName: string;
  contactName: string;
  contactEmail: string;
  gstin: string;
  stateCode: string;
  estimatedKgPerMonth: number;
  preferredProducts: string;
  notes?: string;
}

export interface WholesaleInquiry extends WholesaleInquiryInput {
  id: string;
  inquiryCode: string;
  status: WholesaleInquiryStatus;
  createdAt: string;
}

export type WholesaleOrderStatus = 'queued' | 'roasting' | 'packed' | 'dispatched' | 'invoiced';

export interface WholesaleLineItem {
  id: string;
  sku: string;
  description: string;
  hsnCode: string;
  quantity: number;
  unit: string;
  unitPriceInr: number;
  gstRatePercent: number; // e.g. 5, 12, 18
  discountPercent?: number;
}

export interface GstLineBreakdown {
  lineId: string;
  sku: string;
  description: string;
  hsnCode: string;
  quantity: number;
  grossInr: number;
  discountInr: number;
  taxableValueInr: number;
  gstRatePercent: number;
  cgstInr: number;
  sgstInr: number;
  igstInr: number;
  totalTaxInr: number;
  lineTotalInr: number;
}

export interface WholesaleGstSummary {
  supplyType: 'intra-state' | 'inter-state';
  supplierStateCode: string;
  placeOfSupplyStateCode: string;
  lines: GstLineBreakdown[];
  grossSubtotalInr: number;
  discountTotalInr: number;
  taxableTotalInr: number;
  cgstTotalInr: number;
  sgstTotalInr: number;
  igstTotalInr: number;
  taxTotalInr: number;
  grandTotalInr: number;
}

export interface WholesaleOrder {
  id: string;
  orderNumber: string;
  invoiceNumber: string | null;
  buyerName: string;
  buyerGstin: string;
  placeOfSupplyStateCode: string;
  status: WholesaleOrderStatus;
  createdAt: string;
  dueDate: string;
  items: WholesaleLineItem[];
}

export interface WholesaleLedgerState {
  inquiries: WholesaleInquiry[];
  orders: WholesaleOrder[];
}

/* -------------------------------------------------------------------------- */
/* 6. Live Floor & Batch Status                                               */
/* -------------------------------------------------------------------------- */

export type OccupancyLevel = 'quiet' | 'buzzing' | 'full';

export interface ScheduleDrop {
  id: string;
  kind: 'roast-batch' | 'bakehouse-drop';
  label: string;
  batchRef: string;
  targetIso: string; // ISO timestamp for next drop
  intervalMinutes: number;
}

export interface BatchCountdownSnapshot {
  id: string;
  label: string;
  batchRef: string;
  remainingMs: number;
  totalSeconds: number;
  hours: number;
  minutes: number;
  seconds: number;
  isDue: boolean;
  formatted: string; // HH:MM:SS
}

export interface LiveFloorState {
  occupancy: OccupancyLevel;
  seatedGuests: number;
  maxCapacity: number;
  staffNote: string;
  overrideReason: string;
  nextRoastBatch: ScheduleDrop;
  nextBakehouseDrop: ScheduleDrop;
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/* Cross-cutting Audit Log & Root Store                                       */
/* -------------------------------------------------------------------------- */

export type AuditDomain =
  | 'walkthrough'
  | 'booking'
  | 'subscription'
  | 'studio'
  | 'member-pass'
  | 'wholesale'
  | 'live-floor';

export interface AuditEntry {
  id: string;
  timestamp: string;
  domain: AuditDomain;
  action: string;
  actor: 'guest' | 'member' | 'barista' | 'owner' | 'system';
  summary: string;
  reason?: string;
}

export interface KoraStoreState {
  version: 1;
  tenant: TenantConfig;
  walkthrough: WalkthroughState;
  bookings: BookingSubscriptionState;
  studio: BaristaStudioState;
  memberPass: MemberPassState;
  wholesale: WholesaleLedgerState;
  liveFloor: LiveFloorState;
  auditLog: AuditEntry[];
}
