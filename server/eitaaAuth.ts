import crypto from 'node:crypto';

export interface VerifiedEitaaUser {
  id: number;
  firstName: string;
}

export interface InitDataValidationSuccess {
  ok: true;
  user: VerifiedEitaaUser;
  authDate: number;
}

export interface InitDataValidationFailure {
  ok: false;
  reason:
    | 'missing_init_data'
    | 'invalid_parameters'
    | 'missing_hash'
    | 'invalid_hash_format'
    | 'invalid_signature'
    | 'missing_auth_date'
    | 'expired_auth_date'
    | 'future_auth_date'
    | 'missing_user';
}

export type InitDataValidationResult = InitDataValidationSuccess | InitDataValidationFailure;

const HEX_64_RE = /^[0-9a-f]{64}$/i;
const MAX_CLOCK_SKEW_SECONDS = 60;

/**
 * Validates raw Eitaa Mini App initData using the official Authorization Via Hash algorithm.
 */
export function validateEitaaInitData(
  rawInitData: string,
  appToken: string,
  maxAgeSeconds: number
): InitDataValidationResult {
  if (!rawInitData || typeof rawInitData !== 'string' || rawInitData.length > 8192) {
    return { ok: false, reason: 'missing_init_data' };
  }
  if (/%(?![0-9a-f]{2})/i.test(rawInitData)) {
    return { ok: false, reason: 'invalid_parameters' };
  }

  const params = new URLSearchParams(rawInitData);
  const entries = Array.from(params.entries());
  const keys = new Set<string>();
  for (const [key] of entries) {
    if (!key || keys.has(key)) {
      return { ok: false, reason: 'invalid_parameters' };
    }
    keys.add(key);
  }

  const receivedHash = params.get('hash');
  if (!receivedHash) {
    return { ok: false, reason: 'missing_hash' };
  }
  if (!HEX_64_RE.test(receivedHash)) {
    return { ok: false, reason: 'invalid_hash_format' };
  }

  const dataCheckString = entries
    .filter(([key]) => key !== 'hash')
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(appToken).digest();
  const calculatedHash = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  const receivedBuf = Buffer.from(receivedHash.toLowerCase(), 'hex');
  const calculatedBuf = Buffer.from(calculatedHash.toLowerCase(), 'hex');
  if (
    receivedBuf.length !== calculatedBuf.length ||
    !crypto.timingSafeEqual(receivedBuf, calculatedBuf)
  ) {
    return { ok: false, reason: 'invalid_signature' };
  }

  const rawAuthDate = params.get('auth_date');
  const authDate = rawAuthDate && /^\d+$/.test(rawAuthDate) ? Number(rawAuthDate) : NaN;
  if (!Number.isSafeInteger(authDate) || authDate <= 0) {
    return { ok: false, reason: 'missing_auth_date' };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (authDate > nowSeconds + MAX_CLOCK_SKEW_SECONDS) {
    return { ok: false, reason: 'future_auth_date' };
  }
  if (nowSeconds - authDate > maxAgeSeconds) {
    return { ok: false, reason: 'expired_auth_date' };
  }

  const rawUser = params.get('user');
  if (!rawUser) {
    return { ok: false, reason: 'missing_user' };
  }

  let parsedUser: unknown;
  try {
    parsedUser = JSON.parse(rawUser);
  } catch {
    return { ok: false, reason: 'missing_user' };
  }

  if (!parsedUser || typeof parsedUser !== 'object') {
    return { ok: false, reason: 'missing_user' };
  }

  const candidate = parsedUser as {
    id?: unknown;
    first_name?: unknown;
  };

  if (typeof candidate.id !== 'number' || !Number.isInteger(candidate.id) || candidate.id <= 0) {
    return { ok: false, reason: 'missing_user' };
  }

  // Return only the minimal verified fields needed by the application.
  const firstName =
    typeof candidate.first_name === 'string' ? candidate.first_name.trim().slice(0, 80) : '';

  return {
    ok: true,
    user: {
      id: candidate.id,
      firstName,
    },
    authDate,
  };
}
