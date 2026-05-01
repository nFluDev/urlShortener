'use client';

import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    turnstile: {
      render: (el: HTMLElement, opts: any) => string;
      reset: (id: string) => void;
      remove: (id: string) => void;
    };
  }
}

interface Props {
  onToken: (token: string) => void;
  onError?: () => void;
  resetKey?: number;
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export function TurnstileWidget({ onToken, onError, resetKey }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;

    if (!SITE_KEY) {
      onToken('bypass');
      return;
    }

    let intervalId: ReturnType<typeof setInterval>;

    const tryRender = () => {
      if (!mounted.current || !ref.current || widgetId.current !== null) return;
      if (typeof window === 'undefined' || !window.turnstile) return;
      clearInterval(intervalId);
      widgetId.current = window.turnstile.render(ref.current, {
        sitekey: SITE_KEY,
        theme: 'auto',
        size: 'compact',
        retry: 'auto',
        'retry-interval': 8000,
        callback: (token: string) => { if (mounted.current) onToken(token); },
        'error-callback': () => { if (mounted.current) onError?.(); },
        'expired-callback': () => {
          if (widgetId.current !== null && window.turnstile) {
            window.turnstile.reset(widgetId.current);
          }
        },
      });
    };

    if (typeof window !== 'undefined' && window.turnstile) {
      tryRender();
    } else {
      intervalId = setInterval(tryRender, 100);
    }

    return () => {
      mounted.current = false;
      clearInterval(intervalId);
      if (widgetId.current !== null && typeof window !== 'undefined' && window.turnstile) {
        window.turnstile.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (resetKey === undefined || widgetId.current === null) return;
    if (typeof window !== 'undefined' && window.turnstile) {
      window.turnstile.reset(widgetId.current);
    }
  }, [resetKey]);

  if (!SITE_KEY) return null;
  return (
    <div
      style={{
        isolation: 'isolate',
        contain: 'layout style',
        touchAction: 'manipulation',
      }}
    >
      <div ref={ref} />
    </div>
  );
}
