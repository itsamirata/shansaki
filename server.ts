import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createEitaaApp } from './server/createEitaaApp.ts';
import { isSessionSecretConfigured } from './server/eitaaAuth.ts';
import { createLocalWelcomeStore } from './server/welcomeStore.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const localWelcomeStore = createLocalWelcomeStore();

const app = createEitaaApp({
  getConfig: () => ({
    appToken: process.env.EITAA_APP_TOKEN || '',
    sessionSecret: process.env.EITAA_SESSION_SECRET,
    allowedOriginsRaw: process.env.EITAA_ALLOWED_ORIGINS,
    maxAgeSecondsRaw: process.env.EITAA_INIT_DATA_MAX_AGE_SECONDS,
    isProduction: IS_PRODUCTION,
  }),
  getWelcomeStore: () => localWelcomeStore,
  isStorageConfigured: () => true,
});

async function start() {
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Shansaki server listening on http://localhost:${PORT}`);
    if (IS_PRODUCTION && !isSessionSecretConfigured()) {
      console.warn(
        'Warning: EITAA_SESSION_SECRET is missing or shorter than 16 characters; /api/eitaa/auth and /api/eitaa/welcome will return 503 until configured.'
      );
    }
  });
}

void start();
