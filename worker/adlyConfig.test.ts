import assert from 'node:assert/strict';
import test from 'node:test';
import worker from './index.ts';

const TEST_SECRET = 'test-only-adly-secret';
const env = {
  ADLY_API_KEY: TEST_SECRET,
  EITAA_ALLOWED_ORIGINS: 'https://itsamirata.github.io',
};

test('Adly config route returns public settings without returning the secret', async () => {
  const response = await worker.fetch(
    new Request('https://worker.example/api/adly/config', {
      headers: { Origin: 'https://itsamirata.github.io' },
    }),
    env
  );
  const body = await response.text();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://itsamirata.github.io');
  assert.deepEqual(JSON.parse(body), {
    ok: true,
    configured: true,
    barnamk: 'shansaki_app',
    appRef: 211,
  });
  assert.equal(body.includes(TEST_SECRET), false);
});

test('Adly config route reports missing secret without exposing a value', async () => {
  const response = await worker.fetch(
    new Request('https://worker.example/api/adly/config'),
    {}
  );

  assert.deepEqual(await response.json(), {
    ok: true,
    configured: false,
    barnamk: 'shansaki_app',
    appRef: 211,
  });
});
