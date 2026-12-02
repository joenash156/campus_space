"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";

type TurnstileRenderOptions = {
  sitekey: string;
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
      remove: (widgetId: string) => void;
    };
  }
}

type TurnstileWidgetProps = {
  onToken: (token: string) => void;
};

const SCRIPT_ID = "cloudflare-turnstile-api";
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export function TurnstileWidget({ onToken }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onTokenRef = useRef(onToken);
  const [error, setError] = useState<string | null>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    if (!siteKey) {
      onTokenRef.current("dev");
      return;
    }

    let widgetId: string | undefined;
    const container = containerRef.current;
    if (scriptReady && container && window.turnstile && !widgetId) {
      widgetId = window.turnstile.render(container, {
        sitekey: siteKey,
        callback: (token) => onTokenRef.current(token),
        "expired-callback": () => onTokenRef.current(""),
        "error-callback": () => {
          onTokenRef.current("");
          setError("Verification could not load. Please try again.");
        },
      });
      setError(null);
    }

    return () => {
      if (widgetId) window.turnstile?.remove(widgetId);
    };
  }, [siteKey, scriptReady]);

  if (!siteKey) return null;

  return (
    <div>
      <Script
        id={SCRIPT_ID}
        src={SCRIPT_URL}
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
        onError={() => setError("Verification could not load. Please try again.")}
      />
      <div ref={containerRef} />
      {error && <p role="status" className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
