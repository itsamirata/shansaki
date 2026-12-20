import { createEitaaHandler } from '../server/eitaaHandler.ts';

export interface ShanskiWorkerEnv {
  EITAA_APP_TOKEN?: string;
  EITAA_ALLOWED_ORIGINS?: string;
  EITAA_INIT_DATA_MAX_AGE_SECONDS?: string;
}

// Reused per isolate so sliding-window rate limits persist across warm requests
const handler = createEitaaHandler();

export default {
  fetch(request: Request, env: ShanskiWorkerEnv): Promise<Response> {
    return handler.fetch(request, {
      getConfig: () => ({
        appToken: typeof env.EITAA_APP_TOKEN === 'string' ? env.EITAA_APP_TOKEN : '',
        allowedOriginsRaw:
          typeof env.EITAA_ALLOWED_ORIGINS === 'string' ? env.EITAA_ALLOWED_ORIGINS : undefined,
        maxAgeSecondsRaw: env.EITAA_INIT_DATA_MAX_AGE_SECONDS,
      }),
    });
  },
} satisfies ExportedHandler<ShanskiWorkerEnv>;
