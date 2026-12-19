"use client";

import { useEffect } from "react";

/**
 * Counts clicks on a public link page. Links keep their real addresses;
 * a click is reported in the background with sendBeacon, which the browser
 * delivers even as it leaves the page.
 */
export function LinkClickTracker({ page }: { page: string }) {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest<HTMLAnchorElement>("a[data-link-id]");
      const id = Number(a?.dataset.linkId);
      if (!a || !Number.isInteger(id)) return;
      const body = new Blob([JSON.stringify({ page, link: id })], { type: "application/json" });
      if (!navigator.sendBeacon?.("/api/link-click", body)) {
        void fetch("/api/link-click", { method: "POST", body, keepalive: true }).catch(() => undefined);
      }
    };
    // Middle clicks open links too.
    document.addEventListener("click", onClick);
    document.addEventListener("auxclick", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("auxclick", onClick);
    };
  }, [page]);
  return null;
}
