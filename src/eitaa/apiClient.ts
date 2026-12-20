import type { EitaaAuthResponse, EitaaWelcomeResponse } from './types';

function resolveApiBaseUrl(): string {
  const raw = (import.meta.env.VITE_EITAA_API_BASE_URL as string | undefined)?.trim() || '';
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (parsed.protocol === 'https:' || isLocal) {
      return raw.replace(/\/+$/, '');
    }
    return '';
  } catch {
    return '';
  }
}

async function fetchJsonWithTimeout<T>(
  path: string,
  options: RequestInit,
  timeoutMs = 6000
): Promise<{ status: number; data: T | null }> {
  const base = resolveApiBaseUrl();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${base}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    let data: T | null = null;
    try {
      data = (await response.json()) as T;
    } catch {
      data = null;
    }
    return { status: response.status, data };
  } catch {
    return { status: 0, data: null };
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Sends raw initData to the secure backend for HMAC-SHA256 verification and auth_date check.
 * Never trusts initDataUnsafe on the client.
 */
export async function verifyEitaaInitData(initData: string): Promise<EitaaAuthResponse> {
  const { status, data } = await fetchJsonWithTimeout<EitaaAuthResponse>('/api/eitaa/auth', {
    method: 'POST',
    body: JSON.stringify({ initData }),
  });

  if (status === 200 && data?.ok && data.sessionToken) {
    return {
      ok: true,
      status: 'verified',
      sessionToken: data.sessionToken,
      user: data.user,
      welcomeSent: Boolean(data.welcomeSent),
    };
  }

  if (status === 503) {
    return {
      ok: false,
      status: 'unconfigured',
      message: data?.message,
    };
  }

  if (status === 401 || status === 400) {
    return {
      ok: false,
      status: 'invalid',
      message: data?.message,
    };
  }

  return {
    ok: false,
    status: 'unavailable',
  };
}

/**
 * Asks the secure backend to send the official first-visit welcome message.
 * Uses the short-lived Bearer token held strictly in JS memory.
 */
export async function requestEitaaWelcomeMessage(
  sessionToken: string
): Promise<EitaaWelcomeResponse> {
  const { status, data } = await fetchJsonWithTimeout<EitaaWelcomeResponse>(
    '/api/eitaa/welcome',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
    },
    8000
  );

  if (
    status === 200 &&
    data?.ok === true &&
    (data.status === 'sent' || data.status === 'already-sent')
  ) {
    const alreadySent = data.status === 'already-sent' || Boolean(data.alreadySent);
    return {
      ok: true,
      alreadySent,
      status: alreadySent ? 'already-sent' : 'sent',
      message: data.message,
    };
  }

  if (status === 503) {
    return { ok: false, status: 'unconfigured', message: data?.message };
  }
  if (status === 403 || status === 401) {
    return { ok: false, status: 'forbidden', message: data?.message };
  }
  if (status === 0 || status === 404) {
    return { ok: false, status: 'unavailable' };
  }
  return { ok: false, status: 'failed', message: data?.message };
}
