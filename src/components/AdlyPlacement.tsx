import { useEffect, useId, useState, type ReactNode } from 'react';
import { loadAdlyWidget } from '../ads/adlyWidget';

type AdlyPlacementName = 'home' | 'tool';

const initializedContainers = new Set<string>();

interface AdlyPlacementProps {
  placement: AdlyPlacementName;
  children: ReactNode;
}

export function AdlyPlacement({ placement, children }: AdlyPlacementProps) {
  const reactId = useId();
  const containerId = `adly-${placement}-${reactId.replace(/:/g, '')}`;
  const apiKey = import.meta.env.VITE_ADLY_API_KEY?.trim() ?? '';
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    if (!apiKey) {
      setStatus('failed');
      return;
    }

    if (initializedContainers.has(containerId)) {
      setStatus('ready');
      return;
    }

    let active = true;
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
        } catch {
          initializedContainers.delete(containerId);
          setStatus('failed');
        }
      })
      .catch(() => {
        if (active) setStatus('failed');
      });

    return () => {
      active = false;
    };
  }, [apiKey, containerId]);

  return (
    <>
      {apiKey && status !== 'failed' && <div id={containerId} aria-hidden="true" />}
      <div style={{ marginTop: status === 'ready' ? '16px' : undefined }}>{children}</div>
    </>
  );
}
