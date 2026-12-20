import { createD1WelcomeStore, type D1LikeDatabase } from '../server/d1WelcomeStore.ts';
import { createEitaaHandler } from '../server/eitaaHandler.ts';

export interface ShanskiWorkerEnv {
  EITAA_APP_TOKEN?: string;
  EITAA_SESSION_SECRET?: string;
  EITAA_ALLOWED_ORIGINS?: string;
  EITAA_INIT_DATA_MAX_AGE_SECONDS?: string;
  DB?: D1LikeDatabase;
}

// Reused per isolate so sliding-window rate limits persist across warm requests
const handler = createEitaaHandler();

export default {
  fetch(request: Request, env: ShanskiWorkerEnv): Promise<Response> {
    return handler.fetch(request, {
      getConfig: () => ({
        appToken: typeof env.EITAA_APP_TOKEN === 'string' ? env.EITAA_APP_TOKEN : '',
        sessionSecret:
          typeof env.EITAA_SESSION_SECRET === 'string' ? env.EITAA_SESSION_SECRET : undefined,
        allowedOriginsRaw:
          typeof env.EITAA_ALLOWED_ORIGINS === 'string' ? env.EITAA_ALLOWED_ORIGINS : undefined,
        maxAgeSecondsRaw: env.EITAA_INIT_DATA_MAX_AGE_SECONDS,
        isProduction: true,
      }),
      getWelcomeStore: () => {
        if (!env.DB) return null;
        return createD1WelcomeStore(env.DB);
      },
      isStorageConfigured: () => Boolean(env.DB),
    });
  },
} satisfies ExportedHandler<ShanskiWorkerEnv>;
