"use client";

import { useEffect } from "react";

// Access tokens expire after 15 minutes and nothing else refreshes them --
// a plain <a href> download link (like the export buttons) can't be
// intercepted and retried the way a fetch() call could, so an expired token
// just fails outright ("Not authenticated") with no recovery. Refresh well
// under the TTL so an open tab's session never actually goes stale.
const REFRESH_INTERVAL_MS = 10 * 60 * 1000;

export default function SessionKeepAlive() {
  useEffect(() => {
    const interval = setInterval(() => {
      fetch("/api/auth/refresh", { method: "POST" }).catch(() => {});
    }, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);

  return null;
}
