import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { loadAdlyWidget } from '../ads/adlyWidget';

type AdlyPlacementName = 'home' | 'tool';

const initializedContainers = new Set<string>();
const EMPTY_TIMEOUT_MS = 6000;
const IGNORED_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE']);
const MEDIA_TAGS = new Set(['IMG', 'IFRAME', 'VIDEO', 'CANVAS', 'SVG', 'OBJECT', 'EMBED']);

interface AdlyPlacementProps {
  placement: AdlyPlacementName;
  children: ReactNode;
}

/**
 * Checks whether the Adly mount container holds real, visible ad content.
 * Prevents showing an empty Liquid Glass frame when no ad is served or while loading.
 */
function hasVisibleAdContent(container: HTMLElement | null): boolean {
  if (!container) return false;
  if (container.childNodes.length === 0) return false;

  const win = container.ownerDocument?.defaultView ?? window;
  const elements = Array.from(container.querySelectorAll<HTMLElement>('*'));

  for (const el of elements) {
    if (IGNORED_TAGS.has(el.tagName)) continue;

    const style = win.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      continue;
    }

    if (MEDIA_TAGS.has(el.tagName)) {
      if (el.tagName === 'IFRAME') {
        const src = el.getAttribute('src')?.trim() ?? '';
        if (src.length > 0 || el.scrollHeight > 12) return true;
      } else if (el.tagName === 'IMG') {
        const src = el.getAttribute('src')?.trim() ?? '';
        if (src.length > 0) return true;
      } else if (el.getBoundingClientRect().height > 8 || el.scrollHeight > 8) {
        return true;
      }
      continue;
    }

    const ownText = Array.from(el.childNodes)
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent?.trim() ?? '')
      .join('');
    if (ownText.length > 0) {
      return true;
    }
  }

  const directText = Array.from(container.childNodes)
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent?.trim() ?? '')
    .join('');

  return directText.length > 0;
}

export function AdlyPlacement({ placement, children }: AdlyPlacementProps) {
  const reactId = useId();
  const containerId = `adly-${placement}-${reactId.replace(/:/g, '')}`;
  const apiKey = import.meta.env.VITE_ADLY_API_KEY?.trim() ?? '';
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [status, setStatus] = useState<'loading' | 'ready' | 'failed' | 'empty'>(() =>
    apiKey ? 'loading' : 'failed'
  );
  const [hasAd, setHasAd] = useState(false);

  const evaluateContent = useCallback(() => {
    const visible = hasVisibleAdContent(containerRef.current);
    setHasAd(visible);
    return visible;
  }, []);

  useEffect(() => {
    if (!apiKey) {
      setStatus('failed');
      setHasAd(false);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    let active = true;
    let emptyTimer: number | null = null;

    const clearEmptyTimer = () => {
      if (emptyTimer !== null) {
        window.clearTimeout(emptyTimer);
        emptyTimer = null;
      }
    };

    const syncVisibility = () => {
      if (!active) return;
      if (evaluateContent()) {
        clearEmptyTimer();
      }
    };

    const mutationObserver = new MutationObserver(syncVisibility);
    mutationObserver.observe(container, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'src', 'hidden'],
      characterData: true,
    });

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncVisibility) : null;
    resizeObserver?.observe(container);

    const scheduleEmptyCheck = () => {
      clearEmptyTimer();
      emptyTimer = window.setTimeout(() => {
        if (!active) return;
        if (!evaluateContent()) {
          setStatus('empty');
          setHasAd(false);
        }
      }, EMPTY_TIMEOUT_MS);
    };

    if (initializedContainers.has(containerId)) {
      setStatus('ready');
      if (!evaluateContent()) {
        scheduleEmptyCheck();
      }
    } else {
      void loadAdlyWidget()
        .then((widget) => {
          if (!active || initializedContainers.has(containerId)) return;
          initializedContainers.add(containerId);
          try {
            widget.init({
              apiKey,
              containerId,
              barnamk: 'shansaki_app',
              appRef: 211,
            });
            setStatus('ready');
            if (!evaluateContent()) {
              scheduleEmptyCheck();
            }
          } catch {
            initializedContainers.delete(containerId);
            setStatus('failed');
            setHasAd(false);
          }
        })
        .catch(() => {
          if (!active) return;
          setStatus('failed');
          setHasAd(false);
        });
    }

    return () => {
      active = false;
      clearEmptyTimer();
      mutationObserver.disconnect();
      resizeObserver?.disconnect();
    };
  }, [apiKey, containerId, evaluateContent]);

  const shouldMountAdSlot = Boolean(apiKey) && status !== 'failed' && status !== 'empty';

  return (
    <>
      {shouldMountAdSlot && (
        <div
          className={hasAd ? 'adly-glass-box' : undefined}
          aria-hidden={!hasAd || undefined}
        >
          {hasAd && <div className="adly-glass-label">تبلیغات</div>}
          <div
            ref={containerRef}
            id={containerId}
            className={hasAd ? 'adly-mount-visible' : 'adly-mount-hidden'}
          />
        </div>
      )}
      {children}
    </>
  );
}
