import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import {
  isSessionSecretConfigured,
  issueSessionToken,
  validateEitaaInitData,
  verifySessionToken,
} from './eitaaAuth.ts';
import type { WelcomeStore } from './welcomeStoreTypes.ts';

const EITAA_SEND_MESSAGE_URL = 'https://eitaayar.ir/api/app/sendMessage';
const DEFAULT_MAX_AGE_SECONDS = 86400; // 24 hours
const WELCOME_TEXT =
  'سلام به **شانسکی** خوش آمدید! 🎲\n\nاز اینجا می‌توانید هر زمان سریع به گردونه شانس، تاس، شیر یا خط، قرعه‌کشی، عدد تصادفی و گروه‌بندی دسترسی داشته باشید.';

export interface EitaaAppConfig {
  appToken: string;
  sessionSecret?: string;
  allowedOriginsRaw?: string;
  maxAgeSecondsRaw?: string | number;
  isProduction: boolean;
}

export interface CreateEitaaAppDeps {
  getConfig: () => EitaaAppConfig;
  getWelcomeStore: () => WelcomeStore | null;
  fetchImpl?: typeof fetch;
  /** Optional hook to verify storage/config readiness in health responses without exposing secrets. */
  isStorageConfigured?: () => boolean;
}

function parseMaxAgeSeconds(raw: string | number | undefined): number {
  const num = Number(raw);
  if (Number.isFinite(num) && num >= 60 && num <= 60 * 60 * 24 * 7) {
    return Math.floor(num);
  }
  return DEFAULT_MAX_AGE_SECONDS;
}

function parseAllowedOrigins(raw: string | undefined): Set<string> {
  const set = new Set<string>();
  if (!raw) return set;
  for (const item of raw.split(',')) {
    const trimmed = item.trim().replace(/\/+$/, '');
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:') {
        set.add(parsed.origin);
      }
    } catch {
      // Ignore invalid origin entries
    }
  }
  return set;
}

function extractClientIp(req: Request): string {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim().length > 0) {
    return cfIp.trim().slice(0, 64);
  }
  return (req.ip || req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

/**
 * Shared runtime-agnostic Express 4 app factory used by both:
 * - Local Node.js / Vite server (`server.ts`)
 * - Cloudflare Workers (`worker/index.ts` via `httpServerHandler`)
 *
 * Keeps zero dependency on `dotenv`, `vite`, or `node:fs`.
 */
export function createEitaaApp(deps: CreateEitaaAppDeps): Express {
  const fetchFn = deps.fetchImpl ?? fetch;

  // Lightweight per-isolate/per-process sliding-window rate limiter
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();

  function rateLimit(bucketName: string, maxRequests: number, windowMs: number) {
    return (req: Request, res: Response, next: NextFunction) => {
      const ip = extractClientIp(req);
      const key = `${bucketName}:${ip}`;
      const now = Date.now();
      const bucket = rateBuckets.get(key);

      if (!bucket || now >= bucket.resetAt) {
        rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
        next();
        return;
      }

      if (bucket.count >= maxRequests) {
        res.status(429).json({
          ok: false,
          message: 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.',
        });
        return;
      }

      bucket.count += 1;
      next();
    };
  }

  function ensureServerConfigured(res: Response): EitaaAppConfig | null {
    const config = deps.getConfig();
    const appToken = config.appToken.trim();
    if (!appToken) {
      res.status(503).json({
        ok: false,
        status: 'unconfigured',
        message: 'توکن سرور ایتا (EITAA_APP_TOKEN) هنوز تنظیم نشده است.',
      });
      return null;
    }

    if (config.isProduction && !isSessionSecretConfigured(config.sessionSecret)) {
      res.status(503).json({
        ok: false,
        status: 'unconfigured',
        message: 'کلید امن نشست سرور (EITAA_SESSION_SECRET) در محیط تولید تنظیم نشده است.',
      });
      return null;
    }

    return {
      ...config,
      appToken,
    };
  }

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Explicitly avoid X-Frame-Options: sameorigin and CSP frame-ancestors 'self'
  // so Eitaa Web can embed the Mini App inside its iframe as required.
  app.use((req, res, next) => {
    res.removeHeader('X-Frame-Options');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    const config = deps.getConfig();
    const allowedOrigins = parseAllowedOrigins(config.allowedOriginsRaw);
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  });

  app.use(express.json({ limit: '16kb' }));

  // Health check (reports readiness booleans only; never exposes secrets or token values)
  app.get('/api/eitaa/health', (_req, res) => {
    const config = deps.getConfig();
    const tokenConfigured = Boolean(config.appToken.trim());
    const sessionSecretConfigured = isSessionSecretConfigured(config.sessionSecret);
    const sessionReady = !config.isProduction || sessionSecretConfigured;
    const storageConfigured = deps.isStorageConfigured
      ? deps.isStorageConfigured()
      : Boolean(deps.getWelcomeStore());

    res.json({
      ok: true,
      configured: tokenConfigured && sessionReady && storageConfigured,
      sessionSecretConfigured,
      storageConfigured,
    });
  });

  // Verify Eitaa initData strictly on the server (HMAC-SHA256 + auth_date)
  app.post('/api/eitaa/auth', rateLimit('auth', 30, 60_000), async (req, res) => {
    const config = ensureServerConfigured(res);
    if (!config) return;

    const initData = typeof req.body?.initData === 'string' ? req.body.initData.trim() : '';
    const result = validateEitaaInitData(
      initData,
      config.appToken,
      parseMaxAgeSeconds(config.maxAgeSecondsRaw)
    );

    if (!result.ok) {
      res.status(401).json({
        ok: false,
        status: 'invalid',
        message: 'داده‌های ورود ایتا معتبر نیستند یا منقضی شده‌اند.',
      });
      return;
    }

    const sessionToken = issueSessionToken(
      result.user.id,
      config.sessionSecret,
      config.isProduction
    );

    let welcomeSent = false;
    const store = deps.getWelcomeStore();
    if (store) {
      try {
        welcomeSent = await store.hasSent(result.user.id);
      } catch {
        // Keep auth functional even if welcome storage lookup briefly fails
        welcomeSent = false;
      }
    }

    res.json({
      ok: true,
      status: 'verified',
      sessionToken,
      user: result.user,
      welcomeSent,
    });
  });

  // Send official first-visit welcome message via Eitaa API (ownership-guarded atomic deduplication)
  app.post('/api/eitaa/welcome', rateLimit('welcome', 10, 60_000), async (req, res) => {
    const config = ensureServerConfigured(res);
    if (!config) return;

    const store = deps.getWelcomeStore();
    if (!store) {
      res.status(503).json({
        ok: false,
        status: 'unconfigured',
        message: 'ذخیره‌سازی وضعیت پیام خوش‌آمدگویی (D1) هنوز پیکربندی نشده است.',
      });
      return;
    }

    const authHeader = req.headers.authorization || '';
    const match = /^Bearer\s+(.+)$/i.exec(authHeader);
    if (!match) {
      res.status(401).json({
        ok: false,
        status: 'forbidden',
        message: 'نشست معتبر ارسال نشده است.',
      });
      return;
    }

    const session = verifySessionToken(
      match[1].trim(),
      config.sessionSecret,
      config.isProduction
    );
    if (!session.ok) {
      res.status(401).json({
        ok: false,
        status: 'forbidden',
        message: 'نشست معتبر نیست یا منقضی شده است.',
      });
      return;
    }

    let claimResult;
    try {
      claimResult = await store.claim(session.userId);
    } catch {
      res.status(503).json({
        ok: false,
        status: 'failed',
        message: 'دسترسی به ذخیره‌سازی وضعیت پیام خوش‌آمدگویی ممکن نشد.',
      });
      return;
    }

    if (claimResult.state === 'already-sent' || claimResult.state === 'in-flight') {
      res.json({
        ok: true,
        alreadySent: true,
        status: 'already-sent',
      });
      return;
    }

    const { claimId } = claimResult;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    try {
      const apiRes = await fetchFn(EITAA_SEND_MESSAGE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: config.appToken,
          chat_id: session.userId,
          text: WELCOME_TEXT,
        }),
        signal: controller.signal,
      });

      let payload: { ok?: boolean; description?: string } | null = null;
      try {
        payload = (await apiRes.json()) as { ok?: boolean; description?: string };
      } catch {
        payload = null;
      }

      if (apiRes.ok && payload?.ok !== false) {
        try {
          await store.markSent(session.userId, claimId);
        } catch {
          // Do not release a claim after Eitaa already accepted the send; leave pending until lease expiry
        }
        res.json({
          ok: true,
          alreadySent: false,
          status: 'sent',
        });
        return;
      }

      // Definite non-accepted response from Eitaa API: safely release ONLY our own claim
      try {
        await store.releaseClaim(session.userId, claimId);
      } catch {
        // Ignore cleanup failure; lease will expire safely
      }

      res.status(502).json({
        ok: false,
        status: 'failed',
        message: 'ارسال پیام توسط سرویس ایتا پذیرفته نشد.',
      });
    } catch {
      // Network/timeout failure: release ONLY our own claim so a retry is possible cleanly
      try {
        await store.releaseClaim(session.userId, claimId);
      } catch {
        // Ignore cleanup failure; lease will expire safely
      }

      res.status(502).json({
        ok: false,
        status: 'failed',
        message: 'ارتباط با سرویس ارسال پیام ایتا برقرار نشد.',
      });
    } finally {
      clearTimeout(timeout);
    }
  });

  // Unknown API routes return clean JSON 404
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ ok: false, message: 'مسیر API یافت نشد.' });
  });

  return app;
}
