export interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  TENANT_SLUG: string;
  DEMO_MODE: string;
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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();

    if (method !== 'GET' && method !== 'HEAD') {
      return withSecurityHeaders(
        Response.json({ ok: false, error: 'Method Not Allowed' }, { status: 405 }),
        { Allow: 'GET, HEAD', 'X-Robots-Tag': 'noindex' }
      );
    }

    if (url.pathname === '/api/health') {
      return withSecurityHeaders(
        Response.json({
          ok: true,
          service: 'kora-roastery',
          tenant: env.TENANT_SLUG,
          demoMode: env.DEMO_MODE === 'true',
          location: 'Sindhu Bhavan Road, Ahmedabad',
          securityHeaders: true,
          timestamp: new Date().toISOString(),
        }),
        {
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow',
        }
      );
    }

    if (url.pathname.startsWith('/api/')) {
      return withSecurityHeaders(
        Response.json({ ok: false, error: 'Endpoint not found' }, { status: 404 }),
        { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
      );
    }

    const assetResponse = await env.ASSETS.fetch(request);

    if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/media/')) {
      return withSecurityHeaders(assetResponse, {
        'Cache-Control': 'public, max-age=31536000, immutable',
      });
    }

    if (url.pathname === '/sw.js' || url.pathname === '/manifest.webmanifest') {
      return withSecurityHeaders(assetResponse, {
        'Cache-Control': 'public, max-age=0, must-revalidate',
      });
    }

    return withSecurityHeaders(assetResponse, {
      'Cache-Control': 'public, max-age=300, must-revalidate',
    });
  },
};
