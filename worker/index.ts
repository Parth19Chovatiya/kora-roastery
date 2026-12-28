export interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  TENANT_SLUG: string;
  DEMO_MODE: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return Response.json({
        ok: true,
        service: 'kora-roastery',
        tenant: env.TENANT_SLUG,
        demoMode: env.DEMO_MODE === 'true',
        location: 'Sindhu Bhavan Road, Ahmedabad',
        timestamp: new Date().toISOString(),
      });
    }

    return env.ASSETS.fetch(request);
  },
};
