import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  isSessionSecretConfigured,
  issueSessionToken,
  validateEitaaInitData,
  verifySessionToken,
} from './server/eitaaAuth.ts';
import {
  hasWelcomeBeenSent,
  runWithWelcomeLock,
} from './server/welcomeStore.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const EITAA_SEND_MESSAGE_URL = 'https://eitaayar.ir/api/app/sendMessage';
const DEFAULT_MAX_AGE_SECONDS = 86400; // 24 hours

function getAppToken(): string {
  return (process.env.EITAA_APP_TOKEN || '').trim();
}

function getMaxAgeSeconds(): number {
  const raw = Number(process.env.EITAA_INIT_DATA_MAX_AGE_SECONDS);
  if (Number.isFinite(raw) && raw >= 60 && raw <= 60 * 60 * 24 * 7) {
    return Math.floor(raw);
  }
  return DEFAULT_MAX_AGE_SECONDS;
}

function getAllowedOrigins(): Set<string> {
  const set = new Set<string>();
  const raw = process.env.EITAA_ALLOWED_ORIGINS || '';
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

const allowedOrigins = getAllowedOrigins();

// Lightweight per-IP sliding-window rate limiter for auth & welcome endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    const now = Date.now();
    const bucket = rateBuckets.get(ip);

    if (!bucket || now >= bucket.resetAt) {
      rateBuckets.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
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

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Explicitly avoid X-Frame-Options: sameorigin and CSP frame-ancestors 'self'
// so Eitaa Web can embed the Mini App inside its iframe as required.
app.use((req, res, next) => {
  res.removeHeader('X-Frame-Options');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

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

// Health check (never exposes secrets or token values)
app.get('/api/eitaa/health', (_req, res) => {
  const tokenConfigured = Boolean(getAppToken());
  const sessionConfigured = !IS_PRODUCTION || isSessionSecretConfigured();
  res.json({
    ok: true,
    configured: tokenConfigured && sessionConfigured,
    sessionSecretConfigured: isSessionSecretConfigured(),
  });
});

// Verify Eitaa initData strictly on the server (HMAC-SHA256 + auth_date)
app.post('/api/eitaa/auth', rateLimit(30, 60_000), (req, res) => {
  const appToken = getAppToken();
  if (!appToken) {
    res.status(503).json({
      ok: false,
      status: 'unconfigured',
      message: 'توکن سرور ایتا (EITAA_APP_TOKEN) هنوز تنظیم نشده است.',
    });
    return;
  }

  if (IS_PRODUCTION && !isSessionSecretConfigured()) {
    res.status(503).json({
      ok: false,
      status: 'unconfigured',
      message: 'کلید امن نشست سرور (EITAA_SESSION_SECRET) در محیط تولید تنظیم نشده است.',
    });
    return;
  }

  const initData = typeof req.body?.initData === 'string' ? req.body.initData.trim() : '';
  const result = validateEitaaInitData(initData, appToken, getMaxAgeSeconds());

  if (!result.ok) {
    res.status(401).json({
      ok: false,
      status: 'invalid',
      message: 'داده‌های ورود ایتا معتبر نیستند یا منقضی شده‌اند.',
    });
    return;
  }

  const sessionToken = issueSessionToken(result.user.id);
  const welcomeSent = hasWelcomeBeenSent(result.user.id);

  res.json({
    ok: true,
    status: 'verified',
    sessionToken,
    user: result.user,
    welcomeSent,
  });
});

// Send official first-visit welcome message via Eitaa API (with duplicate prevention)
app.post('/api/eitaa/welcome', rateLimit(10, 60_000), async (req, res) => {
  const appToken = getAppToken();
  if (!appToken) {
    res.status(503).json({
      ok: false,
      status: 'unconfigured',
      message: 'توکن سرور ایتا (EITAA_APP_TOKEN) هنوز تنظیم نشده است.',
    });
    return;
  }

  if (IS_PRODUCTION && !isSessionSecretConfigured()) {
    res.status(503).json({
      ok: false,
      status: 'unconfigured',
      message: 'کلید امن نشست سرور (EITAA_SESSION_SECRET) در محیط تولید تنظیم نشده است.',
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

  const session = verifySessionToken(match[1].trim());
  if (!session.ok) {
    res.status(401).json({
      ok: false,
      status: 'forbidden',
      message: 'نشست معتبر نیست یا منقضی شده است.',
    });
    return;
  }

  if (hasWelcomeBeenSent(session.userId)) {
    res.json({
      ok: true,
      alreadySent: true,
      status: 'already-sent',
    });
    return;
  }

  const welcomeText =
    'سلام به **شانسکی** خوش آمدید! 🎲\n\nاز اینجا می‌توانید هر زمان سریع به گردونه شانس، تاس، شیر یا خط، قرعه‌کشی، عدد تصادفی و گروه‌بندی دسترسی داشته باشید.';

  try {
    const outcome = await runWithWelcomeLock<{
      ok: boolean;
      alreadySent: boolean;
      message?: string;
    }>(session.userId, async () => {
      if (hasWelcomeBeenSent(session.userId)) {
        return { sent: false, value: { ok: true, alreadySent: true } };
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);

      try {
        const apiRes = await fetch(EITAA_SEND_MESSAGE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token: appToken,
            chat_id: session.userId,
            text: welcomeText,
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
          return { sent: true, value: { ok: true, alreadySent: false } };
        }

        return {
          sent: false,
          value: {
            ok: false,
            alreadySent: false,
            message: 'ارسال پیام توسط سرویس ایتا پذیرفته نشد.',
          },
        };
      } finally {
        clearTimeout(timeout);
      }
    });

    if (outcome === 'already-in-flight') {
      res.json({ ok: true, alreadySent: true, status: 'already-sent' });
      return;
    }

    if (outcome.ok) {
      res.json({
        ok: true,
        alreadySent: outcome.alreadySent,
        status: outcome.alreadySent ? 'already-sent' : 'sent',
      });
      return;
    }

    res.status(502).json({
      ok: false,
      status: 'failed',
      message: outcome.message || 'ارسال پیام خوش‌آمدگویی انجام نشد.',
    });
  } catch {
    res.status(502).json({
      ok: false,
      status: 'failed',
      message: 'ارتباط با سرویس ارسال پیام ایتا برقرار نشد.',
    });
  }
});

// Unknown API routes return clean JSON 404
app.all('/api/*', (_req, res) => {
  res.status(404).json({ ok: false, message: 'مسیر API یافت نشد.' });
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
