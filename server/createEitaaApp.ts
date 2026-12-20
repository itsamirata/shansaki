import express, { type Express, type Request, type Response } from 'express';
import {
  createEitaaHandler,
  type EitaaAppConfig,
  type EitaaHandlerDeps,
} from './eitaaHandler.ts';

export type { EitaaAppConfig };
export type CreateEitaaAppDeps = EitaaHandlerDeps;

const MAX_EXPRESS_BODY_BYTES = 16 * 1024;

function toWebHeaders(req: Request): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        headers.append(key, item);
      }
    } else {
      headers.set(key, value);
    }
  }
  return headers;
}

function readNodeRequestBody(
  req: Request
): Promise<{ ok: true; body: Uint8Array<ArrayBuffer> } | { ok: false }> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    const finish = (
      result: { ok: true; body: Uint8Array<ArrayBuffer> } | { ok: false }
    ) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.byteLength;
      if (total > MAX_EXPRESS_BODY_BYTES) {
        finish({ ok: false });
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      const combined = Buffer.concat(chunks);
      const body = new Uint8Array(new ArrayBuffer(combined.byteLength));
      body.set(combined);
      finish({ ok: true, body });
    });

    req.on('error', () => finish({ ok: false }));
  });
}

function toWebRequest(req: Request, body?: Uint8Array<ArrayBuffer>): globalThis.Request {
  const host = req.headers.host || 'localhost';
  const protocol = req.protocol === 'https' ? 'https' : 'http';
  const url = `${protocol}://${host}${req.originalUrl || req.url}`;
  const method = req.method.toUpperCase();
  const hasBody =
    method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS' && body && body.byteLength > 0;

  return new globalThis.Request(url, {
    method,
    headers: toWebHeaders(req),
    body: hasBody ? body : undefined,
  });
}

async function sendWebResponse(res: Response, webRes: globalThis.Response): Promise<void> {
  res.status(webRes.status);
  webRes.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  if (webRes.status === 204 || !webRes.body) {
    res.end();
    return;
  }
  const bytes = new Uint8Array(await webRes.arrayBuffer());
  res.end(Buffer.from(bytes));
}

/**
 * Local Node.js / Vite Express adapter wrapping the shared Web Standards Eitaa API handler.
 * Cloudflare Workers (`worker/index.ts`) calls `createEitaaHandler` directly without Express.
 */
export function createEitaaApp(deps: CreateEitaaAppDeps): Express {
  const handler = createEitaaHandler(deps);
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Apply security & CORS headers across routes and handle OPTIONS preflight cleanly
  app.use((req, res, next) => {
    const webReq = new globalThis.Request(
      `${req.protocol === 'https' ? 'https' : 'http'}://${req.headers.host || 'localhost'}${req.originalUrl || req.url}`,
      {
        method: req.method.toUpperCase(),
        headers: toWebHeaders(req),
      }
    );
    const baseHeaders = handler.buildBaseHeaders(webReq, deps.getConfig());
    res.removeHeader('X-Frame-Options');
    baseHeaders.forEach((value, key) => {
      res.setHeader(key, value);
    });

    if (req.method.toUpperCase() === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  });

  // Delegate all `/api` and `/api/*` routes directly to the shared Web Standards handler
  app.all(/^\/api(\/.*)?$/, async (req, res) => {
    const method = req.method.toUpperCase();
    let body: Uint8Array<ArrayBuffer> | undefined;

    if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
      const readResult = await readNodeRequestBody(req);
      if (!readResult.ok) {
        const webReq = toWebRequest(req);
        const baseHeaders = handler.buildBaseHeaders(webReq, deps.getConfig());
        res.status(413);
        baseHeaders.forEach((value, key) => res.setHeader(key, value));
        res.json({
          ok: false,
          status: 'invalid',
          message: 'حجم درخواست بیش از حد مجاز است.',
        });
        return;
      }
      body = readResult.body;
    }

    const webReq = toWebRequest(req, body);
    const fallbackIp = req.ip || req.socket?.remoteAddress || 'unknown';
    const webRes = await handler.handleApiRequest(webReq, deps, fallbackIp);
    if (!webRes) {
      res.status(404).json({ ok: false, message: 'مسیر API یافت نشد.' });
      return;
    }
    await sendWebResponse(res, webRes);
  });

  return app;
}
