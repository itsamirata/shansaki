import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { validateEitaaInitData } from './eitaaAuth.ts';
import { createEitaaHandler } from './eitaaHandler.ts';

const APP_TOKEN = 'test-eitaa-token';

function createInitData(
  authDate: number | string,
  user = { id: 12345, first_name: 'Shansaki' }
): string {
  const entries: Array<[string, string]> = [
    ['auth_date', String(authDate)],
    ['user', JSON.stringify(user)],
  ];
  const dataCheckString = entries
    .slice()
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(APP_TOKEN).digest();
  const hash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
  return new URLSearchParams([...entries, ['hash', hash]]).toString();
}

test('accepts a valid hash and returns only verified user fields', () => {
  const authDate = Math.floor(Date.now() / 1000);
  const result = validateEitaaInitData(createInitData(authDate), APP_TOKEN, 86400);

  assert.deepEqual(result, {
    ok: true,
    authDate,
    user: { id: 12345, firstName: 'Shansaki' },
  });
});

test('rejects tampered, duplicate, and malformed initData parameters', () => {
  const authDate = Math.floor(Date.now() / 1000);
  const initData = createInitData(authDate);

  assert.deepEqual(
    validateEitaaInitData(`${initData}&user=%7B%22id%22%3A1%7D`, APP_TOKEN, 86400),
    { ok: false, reason: 'invalid_parameters' }
  );
  assert.deepEqual(
    validateEitaaInitData(`${initData}%`, APP_TOKEN, 86400),
    { ok: false, reason: 'invalid_parameters' }
  );
  assert.deepEqual(
    validateEitaaInitData(initData.replace('Shansaki', 'Tampered'), APP_TOKEN, 86400),
    { ok: false, reason: 'invalid_signature' }
  );
});

test('rejects expired and unreasonably future auth_date values', () => {
  const now = Math.floor(Date.now() / 1000);

  assert.deepEqual(
    validateEitaaInitData(createInitData(now - 86401), APP_TOKEN, 86400),
    { ok: false, reason: 'expired_auth_date' }
  );
  assert.deepEqual(
    validateEitaaInitData(createInitData(now + 61), APP_TOKEN, 86400),
    { ok: false, reason: 'future_auth_date' }
  );
  assert.deepEqual(
    validateEitaaInitData(createInitData('1e3'), APP_TOKEN, 86400),
    { ok: false, reason: 'missing_auth_date' }
  );
});

test('auth endpoint verifies each request and returns no browser session token', async () => {
  const handler = createEitaaHandler({
    getConfig: () => ({
      appToken: APP_TOKEN,
      maxAgeSecondsRaw: 86400,
      allowedOriginsRaw: 'https://shansaki.example',
    }),
  });
  const makeRequest = (initData: string) =>
    new Request('https://worker.example/api/eitaa/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData }),
    });

  const validResponse = await handler.fetch(
    makeRequest(createInitData(Math.floor(Date.now() / 1000)))
  );
  const validBody = await validResponse.json();
  assert.equal(validResponse.status, 200);
  assert.deepEqual(validBody, {
    ok: true,
    status: 'verified',
    user: { id: 12345, firstName: 'Shansaki' },
  });

  const invalidResponse = await handler.fetch(makeRequest('initData=forged'));
  assert.equal(invalidResponse.status, 401);
});
