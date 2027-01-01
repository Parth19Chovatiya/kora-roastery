export interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  TENANT_SLUG: string;
  DEMO_MODE: string;
  RESEND_API_KEY?: string;
  WHATSAPP_TOKEN?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
}

const SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Content-Security-Policy': [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob:",
    "connect-src 'self'",
    "worker-src 'self'",
    "manifest-src 'self'",
  ].join('; '),
};

function withSecurityHeaders(response: Response, extra: Record<string, string> = {}): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value);
  }
  for (const [key, value] of Object.entries(extra)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function readSafeJson(request: Request): Promise<Record<string, unknown> | null> {
  const len = Number(request.headers.get('content-length') || '0');
  if (len > 24_576) return null;
  try {
    const raw = await request.text();
    if (raw.length > 24_576) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();

    if (url.pathname === '/api/health') {
      if (method !== 'GET' && method !== 'HEAD') {
        return withSecurityHeaders(
          Response.json({ ok: false, error: 'Method Not Allowed' }, { status: 405 }),
          { Allow: 'GET, HEAD', 'X-Robots-Tag': 'noindex' }
        );
      }
      return withSecurityHeaders(
        Response.json({
          ok: true,
          service: 'kora-roastery',
          tenant: env.TENANT_SLUG,
          demoMode: env.DEMO_MODE === 'true',
          location: 'Sindhu Bhavan Road, Ahmedabad',
          integrations: {
            payments: env.RAZORPAY_KEY_ID ? 'configured' : 'demo-preview',
            emailAlerts: env.RESEND_API_KEY ? 'configured' : 'demo-preview',
            whatsappAlerts: env.WHATSAPP_TOKEN ? 'configured' : 'demo-preview',
          },
          securityHeaders: true,
          timestamp: new Date().toISOString(),
        }),
        { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }
      );
    }

    if (url.pathname === '/api/notify' && method === 'POST') {
      const body = await readSafeJson(request);
      if (!body || typeof body.event !== 'string' || typeof body.summary !== 'string') {
        return withSecurityHeaders(
          Response.json({ ok: false, error: 'Invalid notification payload' }, { status: 400 }),
          { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
        );
      }

      const liveConfigured = Boolean(env.RESEND_API_KEY || env.WHATSAPP_TOKEN);
      return withSecurityHeaders(
        Response.json({
          ok: true,
          mode: liveConfigured ? 'live' : 'demo-preview',
          event: body.event.slice(0, 48),
          queued: true,
          timestamp: new Date().toISOString(),
        }),
        { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
      );
    }

    if (url.pathname === '/api/checkout/order' && method === 'POST') {
      const body = await readSafeJson(request);
      const amountInr = Number(body?.amountInr ?? 0);
      if (!body || !Number.isFinite(amountInr) || amountInr <= 0 || amountInr > 250_000) {
        return withSecurityHeaders(
          Response.json({ ok: false, error: 'Invalid checkout amount' }, { status: 400 }),
          { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
        );
      }

      const tokenCode = `KR-${String(Math.floor(100 + Math.random() * 899))}`;
      const orderId = `order_${Date.now().toString(36)}`;
      const amountPaise = Math.round(amountInr * 100);
      const upiUri = `upi://pay?pa=kora-demo@upi&pn=Kora+Roastery&am=${amountInr.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Order ${tokenCode}`)}`;
      const livePayments = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);

      return withSecurityHeaders(
        Response.json({
          ok: true,
          mode: livePayments ? 'live' : 'demo-preview',
          orderId,
          tokenCode,
          amountPaise,
          currency: 'INR',
          upiUri,
          note: livePayments
            ? 'Live Razorpay credentials detected.'
            : 'Demo preview order — set RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET for live capture.',
        }),
        { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
      );
    }

    if (url.pathname.startsWith('/api/')) {
      return withSecurityHeaders(
        Response.json({ ok: false, error: 'Endpoint not found' }, { status: 404 }),
        { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
      );
    }

    if (method !== 'GET' && method !== 'HEAD') {
      return withSecurityHeaders(
        Response.json({ ok: false, error: 'Method Not Allowed' }, { status: 405 }),
        { Allow: 'GET, HEAD', 'X-Robots-Tag': 'noindex' }
      );
    }

    const assetResponse = await env.ASSETS.fetch(request);
    return withSecurityHeaders(assetResponse);
  },
};
