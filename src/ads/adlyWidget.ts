export const ADLY_SCRIPT_URL = 'https://myadino.ir/widget/adly-widget.js';

export interface AdlyWidgetOptions {
  apiKey: string;
  containerId: string;
  barnamk: 'shansaki_app';
  appRef: 211;
}

export interface AdlyWidgetApi {
  init(options: AdlyWidgetOptions): void;
}

interface AdlyScriptLike {
  src: string;
  async: boolean;
  onload: ((event: Event) => unknown) | null;
  onerror: ((event: Event) => unknown) | null;
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
}

interface AdlyScriptHost<TScript extends AdlyScriptLike> {
  getWidget(): AdlyWidgetApi | undefined;
  findScript(): TScript | null;
  createScript(): TScript;
  appendScript(script: TScript): void;
}

export function createAdlyScriptLoader<TScript extends AdlyScriptLike>(
  host: AdlyScriptHost<TScript>
): () => Promise<AdlyWidgetApi> {
  let loadPromise: Promise<AdlyWidgetApi> | null = null;

  return () => {
    const widget = host.getWidget();
    if (widget) return Promise.resolve(widget);
    if (loadPromise) return loadPromise;

    loadPromise = new Promise<AdlyWidgetApi>((resolve, reject) => {
      let script = host.findScript();
      const shouldAppend = !script;

      if (!script) {
        script = host.createScript();
        script.src = ADLY_SCRIPT_URL;
        script.async = true;
      }

      if (script.getAttribute('data-adly-loaded') === 'true') {
        reject(new Error('Adly script loaded without exposing its widget API.'));
        return;
      }
      if (script.getAttribute('data-adly-failed') === 'true') {
        reject(new Error('Adly script previously failed to load.'));
        return;
      }

      script.onload = () => {
        script?.setAttribute('data-adly-loaded', 'true');
        const loadedWidget = host.getWidget();
        if (loadedWidget) {
          resolve(loadedWidget);
        } else {
          reject(new Error('Adly script loaded without exposing its widget API.'));
        }
      };
      script.onerror = () => {
        script?.setAttribute('data-adly-failed', 'true');
        reject(new Error('Adly script failed to load.'));
      };

      if (shouldAppend) host.appendScript(script);
    });

    return loadPromise;
  };
}

const loadAdlyScript = createAdlyScriptLoader<HTMLScriptElement>({
  getWidget: () => (typeof window === 'undefined' ? undefined : window.AdlyWidget),
  findScript: () =>
    typeof document === 'undefined'
      ? null
      : Array.from(document.scripts).find((script) => script.src === ADLY_SCRIPT_URL) ?? null,
  createScript: () => document.createElement('script'),
  appendScript: (script) => document.head.appendChild(script),
});

export function loadAdlyWidget(): Promise<AdlyWidgetApi> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Adly widget is only available in a browser.'));
  }
  return loadAdlyScript();
}

export function initializeAdlyWidget(options: AdlyWidgetOptions): void {
  const widget = typeof window === 'undefined' ? undefined : window.AdlyWidget;
  if (!widget) throw new Error('Adly widget API is unavailable.');
  widget.init(options);
}

declare global {
  interface Window {
    AdlyWidget?: AdlyWidgetApi;
  }
}
