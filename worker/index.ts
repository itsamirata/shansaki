import { createEitaaHandler } from '../server/eitaaHandler.ts';

export interface ShanskiWorkerEnv {
  EITAA_APP_TOKEN?: string;
  EITAA_ALLOWED_ORIGINS?: string;
  EITAA_INIT_DATA_MAX_AGE_SECONDS?: string;
  ADLY_API_KEY?: string;
}

// Reused per isolate so sliding-window rate limits persist across warm requests
const handler = createEitaaHandler();

export default {
  fetch(request: Request, env: ShanskiWorkerEnv): Promise<Response> | Response {
    const config = {
      appToken: typeof env.EITAA_APP_TOKEN === 'string' ? env.EITAA_APP_TOKEN : '',
      allowedOriginsRaw:
        typeof env.EITAA_ALLOWED_ORIGINS === 'string' ? env.EITAA_ALLOWED_ORIGINS : undefined,
      maxAgeSecondsRaw: env.EITAA_INIT_DATA_MAX_AGE_SECONDS,
    };

    const url = new URL(request.url);
    if (url.pathname === '/api/adly/config' && request.method === 'GET') {
      const headers = handler.buildBaseHeaders(request, config);
      headers.set('Content-Type', 'application/json; charset=utf-8');
      headers.set('Cache-Control', 'no-store');

      return new Response(
        JSON.stringify({
          ok: true,
          configured: typeof env.ADLY_API_KEY === 'string' && env.ADLY_API_KEY.trim().length > 0,
          barnamk: 'shansaki_app',
          appRef: 211,
        }),
        { status: 200, headers }
      );
    }

    return handler.fetch(request, { getConfig: () => config });
  },
} satisfies ExportedHandler<ShanskiWorkerEnv>;
