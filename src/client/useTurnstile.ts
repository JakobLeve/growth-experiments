import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: {
      render(el: HTMLElement, opts: { sitekey: string; callback: (t: string) => void; "expired-callback"?: () => void; appearance?: "always" | "execute" | "interaction-only"; theme?: "light" | "dark" | "auto" }): string;
      reset(id?: string): void;
    };
  }
}

/** How long to wait for the Turnstile script before giving up and showing errors.bot. */
const LOAD_TIMEOUT_MS = 10_000;

export function useTurnstile(siteKey: string) {
  const ref = useRef<HTMLDivElement>(null);
  const idRef = useRef<string | null>(null);
  const [token, setToken] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = Date.now();
    const tryRender = () => {
      if (cancelled || !ref.current || idRef.current) return;
      if (!window.turnstile) {
        if (Date.now() - startedAt >= LOAD_TIMEOUT_MS) {
          setError(true);
          return;
        }
        timer = setTimeout(tryRender, 200);
        return;
      }
      idRef.current = window.turnstile.render(ref.current, {
        sitekey: siteKey,
        callback: setToken,
        "expired-callback": () => setToken(""),
        appearance: "interaction-only",
        theme: "dark",
      });
    };
    tryRender();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [siteKey]);

  const reset = () => {
    setToken("");
    if (idRef.current) window.turnstile?.reset(idRef.current);
  };

  return { ref, token, reset, error };
}
