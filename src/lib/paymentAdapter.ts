export type PaymentMethod = 'upi' | 'razorpay' | 'counter';

export interface CheckoutOrderRequest {
  amountInr: number;
  customerName: string;
  customerContact: string;
  method: PaymentMethod;
  items: { title: string; variant: string; qty: number; unitPriceInr: number }[];
}

export interface CheckoutOrderResponse {
  ok: boolean;
  mode: 'demo-preview' | 'live';
  orderId: string;
  tokenCode: string;
  amountPaise: number;
  currency: 'INR';
  upiUri: string;
  note: string;
}

export function buildUpiDemoUri(amountInr: number, ref: string): string {
  const safeAmt = Math.max(0, amountInr).toFixed(2);
  // Placeholder VPA for demo preview — replace with live merchant VPA in production.
  const params = new URLSearchParams({
    pa: 'kora-demo@upi',
    pn: 'Kora Roastery & Bakehouse',
    am: safeAmt,
    cu: 'INR',
    tn: `Order ${ref}`,
  });
  return `upi://pay?${params.toString()}`;
}

export async function createCheckoutOrder(
  payload: CheckoutOrderRequest
): Promise<CheckoutOrderResponse> {
  const fallbackToken = `KR-${String(Math.floor(100 + Math.random() * 899))}`;
  const fallbackOrderId = `order_demo_${Date.now().toString(36)}`;
  const amountPaise = Math.round(Math.max(0, payload.amountInr) * 100);

  try {
    const res = await fetch('/api/checkout/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = (await res.json()) as Partial<CheckoutOrderResponse>;
      if (data.ok && data.orderId && data.tokenCode) {
        return {
          ok: true,
          mode: data.mode ?? 'demo-preview',
          orderId: data.orderId,
          tokenCode: data.tokenCode,
          amountPaise: data.amountPaise ?? amountPaise,
          currency: 'INR',
          upiUri: data.upiUri ?? buildUpiDemoUri(payload.amountInr, data.tokenCode),
          note: data.note ?? 'Processed via Worker endpoint.',
        };
      }
    }
  } catch {
    // Graceful local-demo fallback when running static preview without Worker API
  }

  return {
    ok: true,
    mode: 'demo-preview',
    orderId: fallbackOrderId,
    tokenCode: fallbackToken,
    amountPaise,
    currency: 'INR',
    upiUri: buildUpiDemoUri(payload.amountInr, fallbackToken),
    note: 'Demo mode preview — connect RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in Worker secrets for live capture.',
  };
}
