import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';
import { createEitaaApp } from '../server/createEitaaApp.ts';
import { createD1WelcomeStore, type D1LikeDatabase } from '../server/d1WelcomeStore.ts';

interface ShanskiWorkerEnv {
  EITAA_APP_TOKEN?: string;
  EITAA_SESSION_SECRET?: string;
  EITAA_ALLOWED_ORIGINS?: string;
  EITAA_INIT_DATA_MAX_AGE_SECONDS?: string;
  DB?: D1LikeDatabase;
}

const getWorkerEnv = (): ShanskiWorkerEnv => env as unknown as ShanskiWorkerEnv;

const app = createEitaaApp({
  getConfig: () => {
    const e = getWorkerEnv();
    return {
      appToken: typeof e.EITAA_APP_TOKEN === 'string' ? e.EITAA_APP_TOKEN : '',
      sessionSecret:
        typeof e.EITAA_SESSION_SECRET === 'string' ? e.EITAA_SESSION_SECRET : undefined,
      allowedOriginsRaw:
        typeof e.EITAA_ALLOWED_ORIGINS === 'string' ? e.EITAA_ALLOWED_ORIGINS : undefined,
      maxAgeSecondsRaw: e.EITAA_INIT_DATA_MAX_AGE_SECONDS,
      isProduction: true,
    };
  },
  getWelcomeStore: () => {
    const db = getWorkerEnv().DB;
    if (!db) return null;
    return createD1WelcomeStore(db);
  },
  isStorageConfigured: () => Boolean(getWorkerEnv().DB),
});

app.listen(3000);

export default httpServerHandler({ port: 3000 });
