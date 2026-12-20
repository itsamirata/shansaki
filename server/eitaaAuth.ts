import crypto from 'node:crypto';

export interface VerifiedEitaaUser {
  id: number;
  firstName: string;
  allowsWriteToPm: boolean;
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
const SESSION_TTL_SECONDS = 60 * 60 * 2; // 2 hours

const MIN_SESSION_SECRET_LENGTH = 16;

// Only used in non-production local development when EITAA_SESSION_SECRET is unset
let devFallbackSessionSecret: Buffer | null = null;

function isProductionEnv(isProductionOverride?: boolean): boolean {
  if (typeof isProductionOverride === 'boolean') return isProductionOverride;
  return process.env.NODE_ENV === 'production';
}

export function isSessionSecretConfigured(explicitSecret?: string): boolean {
  const raw = explicitSecret !== undefined ? explicitSecret : process.env.EITAA_SESSION_SECRET;
  const fromEnv = raw?.trim();
  return Boolean(fromEnv && fromEnv.length >= MIN_SESSION_SECRET_LENGTH);
}

function getSessionSecret(explicitSecret?: string, isProductionOverride?: boolean): Buffer {
  const raw = explicitSecret !== undefined ? explicitSecret : process.env.EITAA_SESSION_SECRET;
  const fromEnv = raw?.trim();
  if (fromEnv && fromEnv.length >= MIN_SESSION_SECRET_LENGTH) {
    return crypto.createHash('sha256').update(fromEnv).digest();
  }
  if (isProductionEnv(isProductionOverride)) {
    throw new Error('EITAA_SESSION_SECRET must be set (min 16 characters) in production.');
  }
  if (!devFallbackSessionSecret) {
    devFallbackSessionSecret = crypto.randomBytes(32);
  }
  return devFallbackSessionSecret;
}

/**
 * Validates raw Eitaa Mini App initData using the official HMAC-SHA256 algorithm:
 *   secret_key = HMAC-SHA256("WebAppData", appToken)
 *   expected_hash = HMAC-SHA256(secret_key, sorted_data_check_string).hex()
 * Also enforces auth_date expiration and clock-skew bounds.
 */
export function validateEitaaInitData(
  rawInitData: string,
  appToken: string,
  maxAgeSeconds: number
): InitDataValidationResult {
  if (!rawInitData || typeof rawInitData !== 'string' || rawInitData.length > 8192) {
    return { ok: false, reason: 'missing_init_data' };
  }

  const params = new URLSearchParams(rawInitData);
  const receivedHash = params.get('hash');
  if (!receivedHash) {
    return { ok: false, reason: 'missing_hash' };
  }
  if (!HEX_64_RE.test(receivedHash)) {
    return { ok: false, reason: 'invalid_hash_format' };
  }

  const pairs: string[] = [];
  params.forEach((value, key) => {
    if (key !== 'hash') {
      pairs.push(`${key}=${value}`);
    }
  });
  pairs.sort((a, b) => a.localeCompare(b, 'en'));
  const dataCheckString = pairs.join('\n');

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
  const authDate = rawAuthDate ? Number(rawAuthDate) : NaN;
  if (!Number.isInteger(authDate) || authDate <= 0) {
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
    allows_write_to_pm?: unknown;
  };

  if (typeof candidate.id !== 'number' || !Number.isInteger(candidate.id) || candidate.id <= 0) {
    return { ok: false, reason: 'missing_user' };
  }

  // Extract strictly the minimal fields needed for session verification & welcome message
  const firstName =
    typeof candidate.first_name === 'string' ? candidate.first_name.trim().slice(0, 80) : '';
  const allowsWriteToPm = candidate.allows_write_to_pm === true;

  return {
    ok: true,
    user: {
      id: candidate.id,
      firstName,
      allowsWriteToPm,
    },
    authDate,
  };
}

interface SessionPayload {
  uid: number;
  exp: number;
}

export function issueSessionToken(
  userId: number,
  explicitSecret?: string,
  isProductionOverride?: boolean
): string {
  const payload: SessionPayload = {
    uid: userId,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret(explicitSecret, isProductionOverride))
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

export function verifySessionToken(
  token: string,
  explicitSecret?: string,
  isProductionOverride?: boolean
): { ok: true; userId: number } | { ok: false } {
  if (!token || typeof token !== 'string' || token.length > 512) return { ok: false };
  if (isProductionEnv(isProductionOverride) && !isSessionSecretConfigured(explicitSecret)) {
    return { ok: false };
  }
  const parts = token.split('.');
  if (parts.length !== 2) return { ok: false };
  const [encodedPayload, receivedSig] = parts;
  if (!encodedPayload || !receivedSig) return { ok: false };

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret(explicitSecret, isProductionOverride))
    .update(encodedPayload)
    .digest('base64url');

  const receivedBuf = Buffer.from(receivedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    receivedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(receivedBuf, expectedBuf)
  ) {
    return { ok: false };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (
      typeof parsed.uid !== 'number' ||
      !Number.isInteger(parsed.uid) ||
      parsed.uid <= 0 ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return { ok: false };
    }
    return { ok: true, userId: parsed.uid };
  } catch {
    return { ok: false };
  }
}

export function hashUserIdForStorage(userId: number): string {
  return crypto.createHash('sha256').update(`eitaa-welcome:${userId}`).digest('hex');
}
