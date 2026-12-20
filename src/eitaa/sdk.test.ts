import assert from 'node:assert/strict';
import test from 'node:test';
import { eitaaSdk } from './sdk';

test('BackButton visibility and click listeners use the Eitaa SDK once and clean up', () => {
  let visible = false;
  let showCount = 0;
  let hideCount = 0;
  const clickHandlers = new Set<() => void>();
  let registerCount = 0;
  let unregisterCount = 0;

  const fakeWindow = {
    Eitaa: {
      WebApp: {
        platform: 'android',
        initData: ' raw-init-data ',
        BackButton: {
          get isVisible() {
            return visible;
          },
          show() {
            visible = true;
            showCount += 1;
          },
          hide() {
            visible = false;
            hideCount += 1;
          },
          onClick(callback: () => void) {
            clickHandlers.add(callback);
            registerCount += 1;
          },
          offClick(callback: () => void) {
            clickHandlers.delete(callback);
            unregisterCount += 1;
          },
        },
      },
    },
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, value: fakeWindow });

  assert.equal(eitaaSdk.getInitData(), ' raw-init-data ');
  eitaaSdk.setBackButtonVisible(true);
  eitaaSdk.setBackButtonVisible(true);
  assert.equal(showCount, 1);
  assert.equal(visible, true);

  let clickCount = 0;
  const handler = () => {
    clickCount += 1;
  };
  const cleanup = eitaaSdk.onBackButtonClick(handler);
  [...clickHandlers][0]?.();
  cleanup();

  assert.equal(clickCount, 1);
  assert.equal(clickHandlers.size, 0);
  assert.equal(registerCount, 1);
  assert.equal(unregisterCount, 1);

  eitaaSdk.setBackButtonVisible(false);
  eitaaSdk.setBackButtonVisible(false);
  assert.equal(hideCount, 1);
  assert.equal(visible, false);

  Reflect.deleteProperty(globalThis, 'window');
});
