import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ADLY_SCRIPT_URL,
  createAdlyScriptLoader,
  type AdlyWidgetApi,
} from './adlyWidget.ts';

class FakeScript {
  src = '';
  async = false;
  onload: ((event: Event) => unknown) | null = null;
  onerror: ((event: Event) => unknown) | null = null;
  attributes = new Map<string, string>();

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }
}

test('Adly script loader appends one script for concurrent callers', async () => {
  const script = new FakeScript();
  let widget: AdlyWidgetApi | undefined;
  let appendCount = 0;
  const load = createAdlyScriptLoader({
    getWidget: () => widget,
    findScript: () => (appendCount ? script : null),
    createScript: () => script,
    appendScript: () => {
      appendCount += 1;
    },
  });

  const first = load();
  const second = load();
  assert.equal(first, second);
  assert.equal(appendCount, 1);
  assert.equal(script.src, ADLY_SCRIPT_URL);
  assert.equal(script.async, true);

  widget = { init: () => undefined };
  script.onload?.(new Event('load'));
  assert.equal(await first, widget);
  assert.equal(await load(), widget);
  assert.equal(appendCount, 1);
});

test('Adly script load failure rejects and does not append another script', async () => {
  const script = new FakeScript();
  let appendCount = 0;
  const load = createAdlyScriptLoader({
    getWidget: () => undefined,
    findScript: () => (appendCount ? script : null),
    createScript: () => script,
    appendScript: () => {
      appendCount += 1;
    },
  });

  const result = load();
  script.onerror?.(new Event('error'));
  await assert.rejects(result, /failed to load/);
  await assert.rejects(load(), /failed to load/);
  assert.equal(appendCount, 1);
});
