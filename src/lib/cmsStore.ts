import { SIGNATURES, type SignatureItem } from '../data/signatures.ts';

export interface CmsItemOverride {
  priceInr?: number;
  soldOut?: boolean;
}

export interface PickupOrderRecord {
  id: string;
  tokenCode: string;
  orderId: string;
  fulfillment: 'pickup' | 'dine-in';
  pickupSlot: string;
  paymentMethod: 'upi' | 'razorpay' | 'counter';
  guestName: string;
  subtotalInr: number;
  gstInr: number;
  totalInr: number;
  mode: 'demo-preview' | 'live';
  items: { title: string; variant: string; qty: number; unitPriceInr: number }[];
  createdAt: string;
}

export interface KoraCmsState {
  bannerEnabled: boolean;
  bannerText: string;
  items: Record<string, CmsItemOverride>;
  orders: PickupOrderRecord[];
}

export const CMS_STORAGE_KEY = 'kora_owner_cms_v1';

export const DEFAULT_CMS_STATE: KoraCmsState = {
  bannerEnabled: true,
  bannerText: 'Warm deck-oven sourdough drops daily at 4:30 PM · Pre-order in Counter Bag',
  items: {},
  orders: [],
};

export function loadCmsState(): KoraCmsState {
  if (typeof window === 'undefined') return DEFAULT_CMS_STATE;
  try {
    const raw = window.localStorage.getItem(CMS_STORAGE_KEY);
    if (!raw) return DEFAULT_CMS_STATE;
    const parsed = JSON.parse(raw) as Partial<KoraCmsState>;
    return {
      bannerEnabled: typeof parsed.bannerEnabled === 'boolean' ? parsed.bannerEnabled : true,
      bannerText: typeof parsed.bannerText === 'string' ? parsed.bannerText : DEFAULT_CMS_STATE.bannerText,
      items: parsed.items && typeof parsed.items === 'object' ? parsed.items : {},
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
  } catch {
    return DEFAULT_CMS_STATE;
  }
}

export function saveCmsState(state: KoraCmsState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export function applyCmsToSignatures(cms: KoraCmsState): (SignatureItem & { soldOut: boolean })[] {
  return SIGNATURES.map((item) => {
    const ov = cms.items[item.id];
    return {
      ...item,
      priceInr: ov?.priceInr && ov.priceInr > 0 ? ov.priceInr : item.priceInr,
      soldOut: Boolean(ov?.soldOut),
    };
  });
}
