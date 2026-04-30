'use client';

import { useEffect, useRef, useCallback } from 'react';

declare global {
  interface Window {
    turnstile: {
      render: (el: HTMLElement, opts: any) => string;
      reset: (id: string) => void;
      remove: (id: string) => void;
    };
    onloadTurnstileCallback: () => void;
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

  const mount = useCallback(() => {
    if (!ref.current || !window.turnstile) return;
    if (!SITE_KEY) {
      onToken('bypass');
      return;
    }
    if (widgetId.current !== null) return;
    widgetId.current = window.turnstile.render(ref.current, {
      sitekey: SITE_KEY,
      theme: 'auto',
      callback: onToken,
      'error-callback': onError ?? (() => {}),
      'expired-callback': () => {
        if (widgetId.current !== null) window.turnstile.reset(widgetId.current);
      },
    });
  }, [onToken, onError]);

  useEffect(() => {
    if (!SITE_KEY) {
      onToken('bypass');
      return;
    }
    if (typeof window !== 'undefined' && window.turnstile) {
      mount();
    } else {
      window.onloadTurnstileCallback = mount;
    }
    return () => {
      if (widgetId.current !== null) {
        window.turnstile?.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (resetKey !== undefined && widgetId.current !== null && window.turnstile) {
      window.turnstile.reset(widgetId.current);
    }
  }, [resetKey]);

  if (!SITE_KEY) return null;
  return <div ref={ref} className="mt-1" />;
}
