"use client";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id: string) => void;
    };
    __turnstileLoading?: Promise<void>;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const WAIT_MS = 8000;

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  window.__turnstileLoading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      window.__turnstileLoading = undefined;
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(s);
  });
  return window.__turnstileLoading;
}

/** Turnstile error codes that mean "this site address isn't allowed for the key". */
function explain(code: string | null): string {
  const ref = code && code !== "load" ? ` (Turnstile error ${code})` : "";
  if (code === "110200") {
    return `The bot check isn't allowed on ${window.location.hostname}. Add this exact hostname to the Turnstile widget in Cloudflare${ref}.`;
  }
  if (code === "110100" || code === "110110" || code?.startsWith("1101")) {
    return `The bot check's site key is invalid or doesn't match a Turnstile widget. Check NEXT_PUBLIC_TURNSTILE_SITE_KEY and redeploy${ref}.`;
  }
  if (code === "load") return "The bot check couldn't load. Check your connection or turn off content blockers, then try again.";
  return `The bot check didn't complete. Reload the page and try again${ref}.`;
}

export type TurnstileStatus = "loading" | "ready" | "error";

/**
 * Cloudflare Turnstile as a hook. Invisible unless Cloudflare needs the visitor to interact.
 * Without a site key (local dev) the token is "dev"; the server accepts that only when
 * TURNSTILE_SECRET_KEY is also unset outside production.
 */
export function useTurnstile(): {
  ref: RefObject<HTMLDivElement | null>;
  status: TurnstileStatus;
  error: string | null;
  /** Resolves with a fresh token, waiting for the widget if it's still running. */
  getToken: () => Promise<string>;
  /** Tokens are single-use: call after each submit. */
  reset: () => void;
} {
  const ref = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const token = useRef<string | null>(SITE_KEY ? null : "dev");
  const waiters = useRef<((t: string | null) => void)[]>([]);
  const [status, setStatus] = useState<TurnstileStatus>(SITE_KEY ? "loading" : "ready");
  const [error, setErrorState] = useState<string | null>(null);
  const errorRef = useRef<string | null>(null);
  const setError = useCallback((e: string | null) => {
    errorRef.current = e;
    setErrorState(e);
  }, []);

  const settle = useCallback((t: string | null) => {
    token.current = t;
    for (const w of waiters.current.splice(0)) w(t);
  }, []);

  useEffect(() => {
    if (!SITE_KEY) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !ref.current || !window.turnstile) return;
        widgetId.current = window.turnstile.render(ref.current, {
          sitekey: SITE_KEY,
          appearance: "interaction-only",
          theme: "light",
          "retry-interval": 2000,
          callback: (t: string) => {
            setStatus("ready");
            setError(null);
            settle(t);
          },
          "expired-callback": () => {
            token.current = null;
            if (widgetId.current) window.turnstile?.reset(widgetId.current);
          },
          "error-callback": (code: string) => {
            setStatus("error");
            setError(explain(String(code)));
            settle(null);
            return true; // handled: stops Turnstile logging the error as uncaught
          },
        });
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("error");
        setError(explain("load"));
        settle(null);
      });
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, [settle, setError]);

  const getToken = useCallback(async () => {
    if (token.current) return token.current;
    if (errorRef.current) throw new Error(errorRef.current);
    const t = await new Promise<string | null>((resolve) => {
      waiters.current.push(resolve);
      setTimeout(() => resolve(token.current), WAIT_MS);
    });
    if (!t) throw new Error(errorRef.current ?? "The bot check is taking too long. Reload the page and try again.");
    return t;
  }, []);

  const reset = useCallback(() => {
    if (!SITE_KEY) return;
    token.current = null;
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
  }, []);

  return { ref, status, error, getToken, reset };
}

/** Where Turnstile draws its (usually invisible) widget, plus a visible error if it fails. */
export function TurnstileSlot({
  containerRef,
  error,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
  error: string | null;
}) {
  return (
    <>
      <div ref={containerRef} className="empty:hidden" />
      {error && (
        <p role="alert" className="mt-2 rounded-md bg-closed-tint px-3 py-2 text-[13px] text-ink">
          {error}
        </p>
      )}
    </>
  );
}
