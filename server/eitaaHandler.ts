import { validateEitaaInitData } from './eitaaAuth.ts';

const DEFAULT_MAX_AGE_SECONDS = 86400; // 24 hours
const MAX_JSON_BODY_BYTES = 16 * 1024; // 16 KiB
const MAX_RATE_BUCKETS = 5000;

export interface EitaaAppConfig {
  appToken: string;
  allowedOriginsRaw?: string;
  maxAgeSecondsRaw?: string | number;
}

export interface EitaaHandlerDeps {
  getConfig: () => EitaaAppConfig;
}

export interface EitaaHandler {
  /** Handles `/api/*` requests and returns `null` for non-API paths so Express can serve static/Vite assets. */
  handleApiRequest(
    request: Request,
    overrideDeps?: EitaaHandlerDeps,
    fallbackClientIp?: string
  ): Promise<Response | null>;
  /** Handles all requests (for Cloudflare Workers), returning JSON 404 for unknown paths. */
  fetch(
    request: Request,
    overrideDeps?: EitaaHandlerDeps,
    fallbackClientIp?: string
  ): Promise<Response>;
  /** Builds security and CORS headers consistent across API and preflight responses. */
  buildBaseHeaders(request: Request, config: EitaaAppConfig): Headers;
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

function extractClientIp(request: Request, fallbackIp?: string): string {
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp && cfIp.trim().length > 0) {
    return cfIp.trim().slice(0, 64);
  }
  if (fallbackIp && fallbackIp.trim().length > 0) {
    return fallbackIp.trim().slice(0, 64);
  }
  return 'unknown';
}

function applySecurityAndCorsHeaders(
  headers: Headers,
  request: Request,
  config: EitaaAppConfig
): Headers {
  // Explicitly avoid X-Frame-Options: sameorigin and CSP frame-ancestors 'self'
  // so Eitaa Web can embed the Mini App inside its iframe as required.
  headers.delete('X-Frame-Options');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  const allowedOrigins = parseAllowedOrigins(config.allowedOriginsRaw);
  const origin = request.headers.get('origin');
  if (origin && allowedOrigins.has(origin)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
    headers.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
  }

  return headers;
}

function jsonResponse(body: unknown, status: number, baseHeaders: Headers): Response {
  const headers = new Headers(baseHeaders);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(body), { status, headers });
}

type ReadJsonResult =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; status: 400 | 413; message: string };

async function readJsonBody(request: Request): Promise<ReadJsonResult> {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader !== null) {
    const parsedLength = Number(contentLengthHeader);
    if (Number.isFinite(parsedLength) && parsedLength > MAX_JSON_BODY_BYTES) {
      return {
        ok: false,
        status: 413,
        message: 'حجم درخواست بیش از حد مجاز است.',
      };
    }
  }

  let bytes: Uint8Array;
  if (!request.body) {
    bytes = new Uint8Array(0);
  } else {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value || value.byteLength === 0) continue;
        total += value.byteLength;
        if (total > MAX_JSON_BODY_BYTES) {
          await reader.cancel().catch(() => undefined);
          return {
            ok: false,
            status: 413,
            message: 'حجم درخواست بیش از حد مجاز است.',
          };
        }
        chunks.push(value);
      }
    } catch {
      return {
        ok: false,
        status: 400,
        message: 'خواندن بدنه درخواست ناموفق بود.',
      };
    }

    bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
  }

  if (bytes.byteLength === 0) {
    return { ok: true, value: {} };
  }

  let parsed: unknown;
  try {
    const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    parsed = JSON.parse(text);
  } catch {
    return {
      ok: false,
      status: 400,
      message: 'فرمت JSON درخواست معتبر نیست.',
    };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: true, value: {} };
  }

  return { ok: true, value: parsed as Record<string, unknown> };
}

/**
 * Pure Web Standards (`Request` / `Response`) Eitaa Mini App API handler shared by:
 * - Cloudflare Workers (`worker/index.ts`) with ZERO Express / Node HTTP dependencies
 * - Local Node.js / Vite server (`server/createEitaaApp.ts` + `server.ts`)
 *
 * Keeps zero dependency on `express`, `body-parser`, `iconv-lite`, `dotenv`, `vite`, or `node:fs`.
 */
export function createEitaaHandler(defaultDeps?: EitaaHandlerDeps): EitaaHandler {
  // Lightweight per-isolate/per-process sliding-window rate limiter
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();

  function pruneRateBuckets(now: number): void {
    if (rateBuckets.size <= MAX_RATE_BUCKETS) return;
    for (const [key, bucket] of rateBuckets) {
      if (now >= bucket.resetAt) {
        rateBuckets.delete(key);
      }
    }
  }

  function checkRateLimit(
    bucketName: string,
    maxRequests: number,
    windowMs: number,
    request: Request,
    fallbackIp: string | undefined,
    baseHeaders: Headers
  ): Response | null {
    const ip = extractClientIp(request, fallbackIp);
    const key = `${bucketName}:${ip}`;
    const now = Date.now();
    pruneRateBuckets(now);
    const bucket = rateBuckets.get(key);

    if (!bucket || now >= bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return null;
    }

    if (bucket.count >= maxRequests) {
      return jsonResponse(
        {
          ok: false,
          message: 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.',
        },
        429,
        baseHeaders
      );
    }

    bucket.count += 1;
    return null;
  }

  function ensureServerConfigured(
    config: EitaaAppConfig,
    baseHeaders: Headers
  ): { config: EitaaAppConfig } | { response: Response } {
    const appToken = config.appToken.trim();
    if (!appToken) {
      return {
        response: jsonResponse(
          {
            ok: false,
            status: 'unconfigured',
            message: 'توکن سرور ایتا (EITAA_APP_TOKEN) هنوز تنظیم نشده است.',
          },
          503,
          baseHeaders
        ),
      };
    }

    return {
      config: {
        ...config,
        appToken,
      },
    };
  }

  function resolveDeps(overrideDeps?: EitaaHandlerDeps): EitaaHandlerDeps {
    const deps = overrideDeps ?? defaultDeps;
    if (!deps) {
      throw new Error('EitaaHandler dependencies are required.');
    }
    return deps;
  }

  function buildBaseHeaders(request: Request, config: EitaaAppConfig): Headers {
    return applySecurityAndCorsHeaders(new Headers(), request, config);
  }

  async function handleApiRequest(
    request: Request,
    overrideDeps?: EitaaHandlerDeps,
    fallbackClientIp?: string
  ): Promise<Response | null> {
    const deps = resolveDeps(overrideDeps);
    const config = deps.getConfig();
    const baseHeaders = buildBaseHeaders(request, config);

    let pathname: string;
    try {
      pathname = new URL(request.url).pathname;
    } catch {
      return jsonResponse({ ok: false, message: 'آدرس درخواست نامعتبر است.' }, 400, baseHeaders);
    }

    const isApiPath = pathname === '/api' || pathname.startsWith('/api/');

    if (request.method === 'OPTIONS') {
      if (!isApiPath) return null;
      return new Response(null, { status: 204, headers: baseHeaders });
    }

    if (!isApiPath) {
      return null;
    }

    // Health check (reports readiness booleans only; never exposes secrets or token values)
    if (request.method === 'GET' && pathname === '/api/eitaa/health') {
      const tokenConfigured = Boolean(config.appToken.trim());

      return jsonResponse(
        {
          ok: true,
          configured: tokenConfigured,
        },
        200,
        baseHeaders
      );
    }

    // Verify Eitaa initData strictly on the server (HMAC-SHA256 + auth_date)
    if (request.method === 'POST' && pathname === '/api/eitaa/auth') {
      const limited = checkRateLimit('auth', 30, 60_000, request, fallbackClientIp, baseHeaders);
      if (limited) return limited;

      const configured = ensureServerConfigured(config, baseHeaders);
      if ('response' in configured) return configured.response;

      const bodyResult = await readJsonBody(request);
      if (!bodyResult.ok) {
        return jsonResponse(
          {
            ok: false,
            status: 'invalid',
            message: bodyResult.message,
          },
          bodyResult.status,
          baseHeaders
        );
      }

      const initData =
        typeof bodyResult.value.initData === 'string' ? bodyResult.value.initData : '';
      const result = validateEitaaInitData(
        initData,
        configured.config.appToken,
        parseMaxAgeSeconds(configured.config.maxAgeSecondsRaw)
      );

      if (!result.ok) {
        return jsonResponse(
          {
            ok: false,
            status: 'invalid',
            message: 'داده‌های ورود ایتا معتبر نیستند یا منقضی شده‌اند.',
          },
          401,
          baseHeaders
        );
      }

      return jsonResponse(
        {
          ok: true,
          status: 'verified',
          user: result.user,
        },
        200,
        baseHeaders
      );
    }

    // Unknown API routes return clean JSON 404
    return jsonResponse({ ok: false, message: 'مسیر API یافت نشد.' }, 404, baseHeaders);
  }

  async function handleFetch(
    request: Request,
    overrideDeps?: EitaaHandlerDeps,
    fallbackClientIp?: string
  ): Promise<Response> {
    const apiResponse = await handleApiRequest(request, overrideDeps, fallbackClientIp);
    if (apiResponse) {
      return apiResponse;
    }

    const deps = resolveDeps(overrideDeps);
    const baseHeaders = buildBaseHeaders(request, deps.getConfig());
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: baseHeaders });
    }
    return jsonResponse({ ok: false, message: 'مسیر یافت نشد.' }, 404, baseHeaders);
  }

  return {
    handleApiRequest,
    fetch: handleFetch,
    buildBaseHeaders,
  };
}
