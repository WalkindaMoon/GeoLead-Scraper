/**
 * Drop-in replacement for `fetch()` against our own /api/* routes that
 * transparently recovers from an expired access token. SessionKeepAlive
 * refreshes proactively every 10 minutes, but that timer can be throttled by
 * the browser when a tab is backgrounded/inactive for a while — long enough
 * to miss the 15-minute token TTL. Rather than surfacing "Not authenticated"
 * to the user for something that's really just a stale token, this catches
 * exactly one 401, attempts a refresh, and retries the original request once
 * before giving up. Do NOT use this for /api/auth/{login,logout,refresh}
 * themselves — wrapping the refresh call would recurse.
 */
export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const res = await fetch(input, init);
  if (res.status !== 401) return res;

  const refreshRes = await fetch("/api/auth/refresh", { method: "POST" }).catch(() => null);
  if (!refreshRes || !refreshRes.ok) return res;

  return fetch(input, init);
}
