"use client";

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
    };
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/**
 * Renders nothing if NEXT_PUBLIC_TURNSTILE_SITE_KEY isn't set — CAPTCHA
 * verification fails open server-side in that case too (see
 * lib/security/turnstile.ts), so the auth form stays fully usable either way.
 */
export default function TurnstileWidget({ onToken }: { onToken: (token: string | null) => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const renderedRef = useRef(false);
  const onTokenRef = useRef(onToken);
  const [scriptLoaded, setScriptLoaded] = useState(false);

  // Keeps the ref in sync without mutating it during render (which React's
  // rules disallow) — this effect intentionally has no dependency array.
  useEffect(() => {
    onTokenRef.current = onToken;
  });

  useEffect(() => {
    if (!SITE_KEY) return;
    if (window.turnstile) {
      setScriptLoaded(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
    script.async = true;
    script.defer = true;
    script.onload = () => setScriptLoaded(true);
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (!scriptLoaded || renderedRef.current || !containerRef.current || !window.turnstile || !SITE_KEY) return;
    renderedRef.current = true;
    window.turnstile.render(containerRef.current, {
      sitekey: SITE_KEY,
      callback: (token) => onTokenRef.current(token),
      "expired-callback": () => onTokenRef.current(null),
    });
  }, [scriptLoaded]);

  if (!SITE_KEY) return null;
  return <div ref={containerRef} style={{ margin: "4px 0" }} />;
}
